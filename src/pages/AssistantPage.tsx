import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  Camera,
  Crop,
  Download,
  FileText,
  ImagePlus,
  Loader2,
  Lock,
  Paperclip,
  Plus,
  Sliders,
  Sparkles,
  WifiOff,
  X,
} from 'lucide-react';
import { AiErrorBanner } from '../components/AiErrorBanner';
import { FreeImageEditorModal } from '../components/FreeImageEditorModal';
import { RichAnswer } from '../components/RichAnswer';
import { VoiceInputButton } from '../components/VoiceControls';
import { useUiLanguage } from '../contexts/UiLanguageContext';
import { AiClientError, streamAiSse } from '../utils/api';
import type {
  AiErrorCode,
  ChatConversation,
  ChatMessage,
  GeminiModelId,
  GeminiModelOption,
  QuotaState,
  ResponseLanguageCode,
} from '../types';

interface AssistantPageProps {
  enabled?: boolean;
  isOnline?: boolean;
  conversations: ChatConversation[];
  activeConversationId: string | null;
  onSelectConversation: (id: string | null) => void;
  onConversationsChange: (conversations: ChatConversation[]) => void;
  responseLanguage: ResponseLanguageCode;
  activeModel: GeminiModelId;
  availableModels: GeminiModelOption[];
  onSwitchModel: (modelId: GeminiModelId) => Promise<void> | void;
  onBusyChange: (busy: boolean) => void;
  onQuotaUpdate: (quota: QuotaState) => void;
  autoSpeak?: boolean;
}

interface AttachedFilePayload {
  fileName: string;
  fileMimeType: string;
  fileTextContent?: string;
  fileBase64?: string;
  sizeBytes: number;
}

interface PendingPayload {
  conversationId: string | null;
  message: string;
  imageBase64?: string;
  imageMimeType?: string;
  imageDataUrl?: string;
  fileName?: string;
  fileMimeType?: string;
  fileTextContent?: string;
  fileBase64?: string;
  responseLanguage: ResponseLanguageCode;
  modelId?: GeminiModelId;
}

interface FreeModeImageNotice {
  id: string;
  userText: string;
  userImageDataUrl?: string;
  attachedBase64?: string;
  attachedMimeType?: string;
  isEditRequest: boolean;
}

async function prepareImagePayload(file: File): Promise<{
  base64: string;
  mimeType: string;
  thumbDataUrl: string;
}> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.readAsDataURL(file);
  });

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const renderScaled = (maxDim: number, quality: number): string => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return rawDataUrl;
        ctx.drawImage(img, 0, 0, w, h);
        return canvas.toDataURL('image/jpeg', quality);
      };

      const aiDataUrl = renderScaled(1024, 0.86);
      const thumbDataUrl = renderScaled(480, 0.78);
      const commaIdx = aiDataUrl.indexOf(',');
      resolve({
        base64: commaIdx >= 0 ? aiDataUrl.slice(commaIdx + 1) : aiDataUrl,
        mimeType: 'image/jpeg',
        thumbDataUrl,
      });
    };
    img.onerror = () => {
      const commaIdx = rawDataUrl.indexOf(',');
      resolve({
        base64: commaIdx >= 0 ? rawDataUrl.slice(commaIdx + 1) : rawDataUrl,
        mimeType: file.type || 'image/jpeg',
        thumbDataUrl: rawDataUrl.length < 260000 ? rawDataUrl : '',
      });
    };
    img.src = rawDataUrl;
  });
}

function isTextReadableFile(file: File): boolean {
  const name = file.name.toLowerCase();
  const type = (file.type || '').toLowerCase();
  if (type.startsWith('text/')) return true;
  if (
    type === 'application/json' ||
    type === 'application/xml' ||
    type === 'application/javascript' ||
    type === 'application/typescript'
  ) {
    return true;
  }
  return /\.(txt|md|markdown|csv|tsv|json|xml|html|htm|css|js|jsx|ts|tsx|py|java|c|cpp|h|sql|yaml|yml|log|env)$/i.test(
    name
  );
}

async function prepareDocumentPayload(file: File): Promise<AttachedFilePayload> {
  if (isTextReadableFile(file)) {
    if (file.size > 2 * 1024 * 1024) {
      throw new Error('Text file must be under 2 MB.');
    }
    const text = await file.text();
    return {
      fileName: file.name,
      fileMimeType: file.type || 'text/plain',
      fileTextContent: text.slice(0, 60000),
      sizeBytes: file.size,
    };
  }

  if (file.size > 8 * 1024 * 1024) {
    throw new Error('File must be under 8 MB.');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });

  const commaIdx = dataUrl.indexOf(',');
  return {
    fileName: file.name,
    fileMimeType: file.type || 'application/pdf',
    fileBase64: commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl,
    sizeBytes: file.size,
  };
}

function detectPaidImageIntent(
  message: string,
  hasAttachedImage: boolean
): boolean {
  const trimmed = message.trim();
  if (/^\/(image|img|edit)\b/i.test(trimmed)) return true;

  // Text-to-image generation prompts
  const textToImageMatch =
    /\b(generate|create|draw|paint|render|make|design|sketch|illustrate|produce)\b.*\b(image|picture|photo|pic|portrait|wallpaper|illustration|poster|logo|avatar|artwork|thumbnail|banner|drawing)\b/i.test(
      trimmed
    ) ||
    /(ছবি|ইমেজ|পোস্টার|লোগো|চিত্র|থাম্বনেইল).*(তৈরি|বানাও|বানিয়ে|আঁকো|আঁক|দাও|করো)|(তৈরি\s*করো|বানাও).*(ছবি|ইমেজ|পোস্টার|লোগো)/.test(
      trimmed
    );

  if (textToImageMatch) return true;

  // Image-to-image editing intents when a photo/image is uploaded
  if (hasAttachedImage) {
    const hasEditVerb =
      /\b(edit|modify|alter|change|replace|remove|erase|delete|clean|retouch|restore|fix|repair|enhance|upscale|improve|sharpen|brighten|darken|colorize|recolor|blur|unblur|crop|swap|put|place|add|wear|dress|turn|convert|transform|make)\b/i.test(
        trimmed
      );
    const hasEditTarget =
      /\b(background|bg|backdrop|clothes|clothing|outfit|shirt|t-shirt|pant|pants|dress|saree|sari|panjabi|hijab|suit|jacket|coat|hair|beard|glasses|sunglasses|hat|sky|object|person|people|man|woman|boy|girl|car|watermark|blemish|wrinkle|noise|quality|resolution|lighting|color|colour|old\s+photo|vintage\s+photo|this\s+photo|the\s+photo|this\s+image|the\s+image|this\s+picture|the\s+picture|portrait|selfie)\b/i.test(
        trimmed
      );
    const directEditCommand =
      /\b(edit|retouch|restore|enhance|upscale|colorize|recolor|photoshop|crop|remove\s+the\s+background|change\s+the\s+background|blur\s+the\s+background)\b/i.test(
        trimmed
      );
    const bengaliEditMatch =
      /(ব্যাকগ্রাউন্ড|পটভূমি|জামা|পোশাক|শার্ট|শাড়ি|পাঞ্জাবি|রং|রঙ|কোয়ালিটি|মান|অবজেক্ট|বস্তু|পুরনো\s*ছবি|সাদাকালো|ছবিটা|ছবিটি).*(বদলা|পরিবর্তন|চেঞ্জ|সরা|মুছ|রিমুভ|এডিট|ঠিক|পরিষ্কার|উন্নত|বাড়া|রঙিন|ব্লার|দাও|করো|করুন)|(বদলাও|বদলে\s*দাও|পরিবর্তন\s*করো|রিমুভ\s*করো|সরিয়ে\s*দাও|এডিট\s*করো|পরিষ্কার\s*করো|রঙিন\s*করো)/.test(
        trimmed
      );

    if (directEditCommand || (hasEditVerb && hasEditTarget) || bengaliEditMatch) {
      return true;
    }
  }

  return false;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const AssistantPage: React.FC<AssistantPageProps> = ({
  enabled = true,
  isOnline = true,
  conversations,
  activeConversationId,
  onSelectConversation,
  onConversationsChange,
  responseLanguage,
  activeModel,
  availableModels,
  onSwitchModel,
  onBusyChange,
  onQuotaUpdate,
  autoSpeak = false,
}) => {
  const { t } = useUiLanguage();

  const [inputText, setInputText] = useState('');
  const [imageBase64, setImageBase64] = useState<string | undefined>(undefined);
  const [imageMimeType, setImageMimeType] = useState<string | undefined>(undefined);
  const [imagePreview, setImagePreview] = useState<string | undefined>(undefined);
  const [attachedFile, setAttachedFile] = useState<AttachedFilePayload | null>(null);
  const [plusMenuOpen, setPlusMenuOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorInitialUrl, setEditorInitialUrl] = useState<string | undefined>(undefined);
  const [freeModeNotices, setFreeModeNotices] = useState<FreeModeImageNotice[]>([]);

  const [autoSpeakMsgId, setAutoSpeakMsgId] = useState<string | undefined>(undefined);
  const [sending, setSending] = useState(false);
  const [optimisticUserMsg, setOptimisticUserMsg] = useState<ChatMessage | null>(null);
  const [streamingText, setStreamingText] = useState<string>('');

  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<AiErrorCode | undefined>(undefined);
  const [retryAfterSec, setRetryAfterSec] = useState<number | undefined>(undefined);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const inFlightRef = useRef(false);
  const lastFailedPayloadRef = useRef<PendingPayload | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const plusMenuRef = useRef<HTMLDivElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) ?? null,
    [conversations, activeConversationId]
  );

  const messages = activeConversation?.messages ?? [];

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, freeModeNotices.length, streamingText, optimisticUserMsg]);

  useEffect(() => {
    setFreeModeNotices([]);
  }, [activeConversationId]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [inputText]);

  useEffect(() => {
    if (!plusMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (plusMenuRef.current && !plusMenuRef.current.contains(e.target as Node)) {
        setPlusMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    return () => window.removeEventListener('mousedown', onPointerDown);
  }, [plusMenuOpen]);

  if (!enabled) {
    return (
      <div className="flex-1 flex items-center justify-center bg-black px-4 py-12">
        <div className="max-w-md w-full rounded-2xl bg-[#0d0d10] border border-white/10 p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-400 mx-auto flex items-center justify-center">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-bold text-white">
            {t('General Chat Mode is Currently Disabled', 'জেনারেল চ্যাট মোড বর্তমানে বন্ধ রয়েছে')}
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400">
            {t(
              'General Chat Mode has been turned off by the Administrator from the Admin Panel.',
              'অ্যাডমিন প্যানেল থেকে জেনারেল এআই চ্যাট মোড সাময়িকভাবে বন্ধ করা হয়েছে।'
            )}
          </p>
        </div>
      </div>
    );
  }

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    setPlusMenuOpen(false);
    if (!file) return;
    try {
      const prepared = await prepareImagePayload(file);
      setImageBase64(prepared.base64);
      setImageMimeType(prepared.mimeType);
      setImagePreview(prepared.thumbDataUrl);
      setError(null);
      setVoiceError(null);
      textareaRef.current?.focus();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t('Failed to process image.', 'ছবি প্রক্রিয়াকরণে সমস্যা হয়েছে।')
      );
    }
  };

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    setPlusMenuOpen(false);
    if (!file) return;

    if (file.type.startsWith('image/')) {
      try {
        const prepared = await prepareImagePayload(file);
        setImageBase64(prepared.base64);
        setImageMimeType(prepared.mimeType);
        setImagePreview(prepared.thumbDataUrl);
        setError(null);
        textareaRef.current?.focus();
      } catch (err) {
        setError(err instanceof Error ? err.message : t('Failed to read image.', 'ছবি পড়তে ব্যর্থ।'));
      }
      return;
    }

    try {
      const preparedDoc = await prepareDocumentPayload(file);
      setAttachedFile(preparedDoc);
      setError(null);
      setVoiceError(null);
      textareaRef.current?.focus();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t('Failed to read attached file.', 'ফাইল পড়তে সমস্যা হয়েছে।')
      );
    }
  };

  const clearAttachedImage = () => {
    setImageBase64(undefined);
    setImageMimeType(undefined);
    setImagePreview(undefined);
  };

  const clearAttachedFile = () => {
    setAttachedFile(null);
  };

  const openFreeEditor = (imageUrl?: string) => {
    setPlusMenuOpen(false);
    setEditorInitialUrl(imageUrl);
    setEditorOpen(true);
  };

  const handleApplyEditedImage = (dataUrl: string) => {
    const commaIdx = dataUrl.indexOf(',');
    const header = commaIdx >= 0 ? dataUrl.slice(0, commaIdx) : '';
    const mimeMatch = /data:([^;]+);/i.exec(header);
    setImageBase64(commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl);
    setImageMimeType(mimeMatch?.[1] || 'image/jpeg');
    setImagePreview(dataUrl);
    setError(null);
    setVoiceError(null);
    textareaRef.current?.focus();
  };

  const sendPayload = async (payload: PendingPayload) => {
    if (inFlightRef.current) return;
    if (!isOnline) {
      setError(
        t(
          'You are offline — reading saved chats. Reconnect to send new messages.',
          'আপনি অফলাইনে আছেন — সংরক্ষিত চ্যাট পড়ছেন। নতুন বার্তা পাঠাতে ইন্টারনেট চালু করুন।'
        )
      );
      return;
    }

    inFlightRef.current = true;
    setSending(true);
    onBusyChange(true);
    setError(null);
    setErrorCode(undefined);
    setRetryAfterSec(undefined);
    setVoiceError(null);
    lastFailedPayloadRef.current = payload;

    const cleanMessage = payload.message.replace(/^\/(image|img|edit)\s+/i, '').trim();

    setOptimisticUserMsg({
      id: `TEMP-${Date.now()}`,
      role: 'user',
      text:
        cleanMessage ||
        (payload.fileName
          ? `Analyze file: ${payload.fileName}`
          : t('Analyze this image', 'ছবিটি বিশ্লেষণ করুন')),
      imageDataUrl: payload.imageDataUrl,
      fileName: payload.fileName,
      fileMimeType: payload.fileMimeType,
      language: payload.responseLanguage,
      createdAt: new Date().toISOString(),
    });
    setStreamingText('');

    let completed = false;
    try {
      await streamAiSse<{
        answer: string;
        modelUsed?: string;
        cached?: boolean;
        conversation: ChatConversation;
        conversations: ChatConversation[];
        quota: QuotaState;
      }>(
        '/api/ai/chat',
        {
          conversationId: payload.conversationId,
          message: cleanMessage,
          imageBase64: payload.imageBase64,
          imageMimeType: payload.imageMimeType,
          imageDataUrl: payload.imageDataUrl,
          fileName: payload.fileName,
          fileMimeType: payload.fileMimeType,
          fileTextContent: payload.fileTextContent,
          fileBase64: payload.fileBase64,
          responseLanguage: payload.responseLanguage,
          modelId: activeModel,
        },
        {
          onDelta: (chunk) => {
            setStreamingText((prev) => prev + chunk);
          },
          onDone: (data) => {
            completed = true;
            lastFailedPayloadRef.current = null;
            onConversationsChange(data.conversations);
            onSelectConversation(data.conversation.id);
            onQuotaUpdate(data.quota);
            setOptimisticUserMsg(null);
            setStreamingText('');
            if (autoSpeak) {
              const latestAssistant = [...data.conversation.messages]
                .reverse()
                .find((m) => m.role === 'assistant');
              if (latestAssistant) {
                setAutoSpeakMsgId(latestAssistant.id);
              }
            }
          },
        }
      );
    } catch (err) {
      setOptimisticUserMsg(null);
      setStreamingText('');
      if (err instanceof AiClientError) {
        setError(err.message);
        setErrorCode(err.errorCode);
        setRetryAfterSec(err.retryAfterSec);
      } else {
        setError(
          err instanceof Error
            ? err.message
            : t('Unexpected error occurred.', 'অপ্রত্যাশিত ত্রুটি হয়েছে।')
        );
        setErrorCode('unknown');
      }
    } finally {
      if (completed) {
        setInputText('');
        clearAttachedImage();
        clearAttachedFile();
      }
      inFlightRef.current = false;
      setSending(false);
      onBusyChange(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed && !imageBase64 && !attachedFile) {
      return;
    }

    const paidImageRequested =
      detectPaidImageIntent(trimmed, Boolean(imageBase64)) && !attachedFile;

    if (paidImageRequested) {
      const fullDataUrl =
        imageBase64 && imageMimeType
          ? `data:${imageMimeType};base64,${imageBase64}`
          : imagePreview;
      setFreeModeNotices((prev) => [
        ...prev,
        {
          id: `FREE-IMG-${Date.now()}`,
          userText: trimmed,
          userImageDataUrl: fullDataUrl,
          attachedBase64: imageBase64,
          attachedMimeType: imageMimeType,
          isEditRequest: Boolean(imageBase64),
        },
      ]);
      setInputText('');
      clearAttachedImage();
      setError(null);
      setVoiceError(null);
      return;
    }

    await sendPayload({
      conversationId: activeConversation?.id ?? null,
      message: trimmed,
      imageBase64,
      imageMimeType,
      imageDataUrl: imagePreview,
      fileName: attachedFile?.fileName,
      fileMimeType: attachedFile?.fileMimeType,
      fileTextContent: attachedFile?.fileTextContent,
      fileBase64: attachedFile?.fileBase64,
      responseLanguage,
      modelId: activeModel,
    });
  };

  const handleAnalyzeNoticeImage = async (notice: FreeModeImageNotice) => {
    if (!notice.attachedBase64 || !notice.attachedMimeType) return;
    setFreeModeNotices((prev) => prev.filter((n) => n.id !== notice.id));
    await sendPayload({
      conversationId: activeConversation?.id ?? null,
      message: t(
        'Analyze this image in detail and suggest improvements or useful details.',
        'এই ছবিটি বিস্তারিত বিশ্লেষণ করুন এবং ছবির বিষয়বস্তু ও উন্নতির পরামর্শ দিন।'
      ),
      imageBase64: notice.attachedBase64,
      imageMimeType: notice.attachedMimeType,
      imageDataUrl: notice.userImageDataUrl,
      responseLanguage,
      modelId: activeModel,
    });
  };

  const handleRetryFailed = async () => {
    if (lastFailedPayloadRef.current) {
      await sendPayload({
        ...lastFailedPayloadRef.current,
        responseLanguage,
        modelId: activeModel,
      });
    }
  };

  const handleVoiceTranscript = (transcript: string) => {
    setVoiceError(null);
    setInputText((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript));
    textareaRef.current?.focus();
  };

  const handleVoiceError = (err: AiClientError | string) => {
    if (typeof err === 'string') {
      setVoiceError(err);
      return;
    }
    setError(err.message);
    setErrorCode(err.errorCode);
    setRetryAfterSec(err.retryAfterSec);
  };

  const hasContentReady = Boolean(inputText.trim() || imageBase64 || attachedFile);

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-black text-white">
      {/* Hidden File Inputs */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        onChange={handleImagePick}
        className="hidden"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleImagePick}
        className="hidden"
      />
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.txt,.md,.markdown,.csv,.json,.xml,.html,.js,.jsx,.ts,.tsx,.py,.css,text/*,application/pdf"
        onChange={handleFilePick}
        className="hidden"
      />

      {/* Scrollable Message Viewport */}
      <div className="flex-1 overflow-y-auto px-3 sm:px-4 py-6">
        <div className="max-w-3xl mx-auto w-full space-y-6">
          {messages.length === 0 && freeModeNotices.length === 0 && !optimisticUserMsg && (
            <div className="min-h-[58vh] flex flex-col items-center justify-center text-center px-4 select-none">
              <img
                src="/sathi-logo.png"
                alt="Sathi AI BD"
                className="w-12 h-12 rounded-2xl object-cover border border-white/10 mb-4"
              />
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-white">
                {t('How can I help?', 'কীভাবে সাহায্য করতে পারি?')}
              </h1>
            </div>
          )}

          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                {isUser ? (
                  <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl bg-[#1e1e22] border border-white/10 px-4 py-3 text-white space-y-2.5">
                    {msg.imageDataUrl && (
                      <div className="space-y-1.5">
                        <img
                          src={msg.imageDataUrl}
                          alt={t('Uploaded image', 'আপলোড করা ছবি')}
                          className="max-h-60 rounded-xl object-contain border border-white/10"
                        />
                        <button
                          type="button"
                          onClick={() => openFreeEditor(msg.imageDataUrl!)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/50 hover:bg-black/80 border border-white/10 text-[11px] font-medium text-zinc-200 transition-colors"
                        >
                          <Sliders className="w-3 h-3 text-blue-400" />
                          <span>{t('Open Free Editor', 'ফ্রি এডিটর')}</span>
                        </button>
                      </div>
                    )}
                    {msg.fileName && (
                      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/50 border border-white/10 text-xs text-zinc-200">
                        <FileText className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                        <span className="truncate max-w-[200px]">{msg.fileName}</span>
                      </div>
                    )}
                    <p dir="auto" className="text-sm sm:text-[15px] whitespace-pre-wrap leading-relaxed">
                      {msg.text}
                    </p>
                  </div>
                ) : (
                  <div className="w-full text-zinc-100 space-y-3">
                    {msg.imageDataUrl && (
                      <div className="space-y-2">
                        <img
                          src={msg.imageDataUrl}
                          alt={t('Image attachment', 'সংযুক্ত ছবি')}
                          className="max-w-full sm:max-w-md rounded-2xl border border-white/10 object-contain bg-[#0d0d10]"
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={msg.imageDataUrl}
                            download={`sathi-ai-${msg.id}.png`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#171719] hover:bg-white/10 border border-white/10 text-xs font-medium text-zinc-200 transition-colors"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>{t('Download', 'ডাউনলোড')}</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => openFreeEditor(msg.imageDataUrl!)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#171719] hover:bg-white/10 border border-white/10 text-xs font-medium text-zinc-200 transition-colors"
                          >
                            <Sliders className="w-3.5 h-3.5 text-blue-400" />
                            <span>{t('Open Free Editor', 'ফ্রি এডিটরে খুলুন')}</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {msg.text && (
                      <RichAnswer
                        content={msg.text}
                        language={msg.language || responseLanguage}
                        autoSpeakKey={autoSpeakMsgId === msg.id ? msg.id : undefined}
                        showTopActions={false}
                      />
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {optimisticUserMsg && (
            <div className="flex justify-end">
              <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl bg-[#1e1e22] border border-white/10 px-4 py-3 text-white space-y-2.5">
                {optimisticUserMsg.imageDataUrl && (
                  <img
                    src={optimisticUserMsg.imageDataUrl}
                    alt={t('Uploaded image', 'আপলোড করা ছবি')}
                    className="max-h-60 rounded-xl object-contain border border-white/10"
                  />
                )}
                {optimisticUserMsg.fileName && (
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/50 border border-white/10 text-xs text-zinc-200">
                    <FileText className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                    <span className="truncate max-w-[200px]">{optimisticUserMsg.fileName}</span>
                  </div>
                )}
                <p dir="auto" className="text-sm sm:text-[15px] whitespace-pre-wrap leading-relaxed">
                  {optimisticUserMsg.text}
                </p>
              </div>
            </div>
          )}

          {freeModeNotices.map((notice) => (
            <div key={notice.id} className="space-y-4">
              <div className="flex justify-end">
                <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl bg-[#1e1e22] border border-white/10 px-4 py-3 text-white space-y-2.5">
                  {notice.userImageDataUrl && (
                    <img
                      src={notice.userImageDataUrl}
                      alt={t('Uploaded image', 'আপলোড করা ছবি')}
                      className="max-h-60 rounded-xl object-contain border border-white/10"
                    />
                  )}
                  <p dir="auto" className="text-sm sm:text-[15px] whitespace-pre-wrap leading-relaxed">
                    {notice.userText}
                  </p>
                </div>
              </div>

              <div className="flex justify-start">
                <div className="w-full rounded-2xl bg-[#111115] border border-amber-500/30 p-4 space-y-3 text-zinc-200">
                  <div className="flex items-start gap-2.5">
                    <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div className="space-y-1 text-xs sm:text-sm leading-relaxed">
                      <p className="font-semibold text-white">
                        {notice.isEditRequest
                          ? t(
                              'AI Generative Photo Editing is Disabled in 100% Free Mode',
                              '১০০% ফ্রি মোডে AI জেনারেটিভ ফটো এডিটিং বন্ধ রয়েছে'
                            )
                          : t(
                              'AI Image Generation is Disabled in 100% Free Mode',
                              '১০০% ফ্রি মোডে AI ছবি তৈরি বন্ধ রয়েছে'
                            )}
                      </p>
                      <p className="text-zinc-300">
                        {t(
                          'Creating images or AI-replacing clothes, objects, and complex scenes requires a Paid API with billing enabled. To strictly avoid any charges, generative image calls are disabled. You can still use the 100% Free Canvas Editor (Crop, Resize, Brightness, Contrast, Saturation, Filters, Solid-BG Cutout, Download) or ask the Free AI to analyze your photo.',
                          'প্রম্পট দিয়ে নতুন ছবি তৈরি বা পোশাক/বস্তু/জটিল ব্যাকগ্রাউন্ড পরিবর্তন করতে পেইড বিলিং API প্রয়োজন হয়। কোনো পেইড চার্জ এড়াতে এটি বন্ধ রাখা হয়েছে। তবে আপনি সম্পূর্ণ ফ্রি ক্যানভাস এডিটর (ক্রপ, রিসাইজ, ব্রাইটনেস, কনট্রাস্ট, স্যাচুরেশন, ফিল্টার, সলিড-BG কাটআউট, ডাউনলোড) অথবা ফ্রি AI দিয়ে ছবি বিশ্লেষণ করতে পারেন।'
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pl-6">
                    <button
                      type="button"
                      onClick={() => openFreeEditor(notice.userImageDataUrl)}
                      className="min-h-[38px] px-3.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Crop className="w-3.5 h-3.5" />
                      <span>
                        {t(
                          'Open Free Canvas Editor (Crop, Resize, Filters)',
                          'ফ্রি ক্যানভাস এডিটর খুলুন (ক্রপ, রিসাইজ, ফিল্টার)'
                        )}
                      </span>
                    </button>

                    {notice.attachedBase64 && (
                      <button
                        type="button"
                        onClick={() => void handleAnalyzeNoticeImage(notice)}
                        className="min-h-[38px] px-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-zinc-100 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                        <span>
                          {t('Analyze Image with Free AI', 'ফ্রি AI দিয়ে ছবি বিশ্লেষণ করুন')}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}

          {sending && (
            <div className="flex justify-start">
              <div className="w-full text-zinc-100">
                {streamingText ? (
                  <RichAnswer
                    content={streamingText}
                    isStreaming
                    language={responseLanguage}
                    showTopActions={false}
                  />
                ) : (
                  <div className="flex items-center gap-2.5 text-sm text-zinc-400 py-2">
                    <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
                    <span>{t('Thinking...', 'উত্তর তৈরি হচ্ছে...')}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          <div ref={chatEndRef} className="h-2" />
        </div>
      </div>

      {/* Bottom Fixed Rounded Input Bar */}
      <div className="shrink-0 bg-black border-t border-white/5 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] px-3 sm:px-4">
        <div className="max-w-3xl mx-auto w-full space-y-2">
          {!isOnline && (
            <div className="px-3.5 py-2 rounded-xl bg-amber-950/40 border border-amber-500/30 flex items-center gap-2 text-xs text-amber-200">
              <WifiOff className="w-4 h-4 shrink-0" />
              <span>
                {t(
                  'Offline — viewing saved chats.',
                  'অফলাইন — সংরক্ষিত চ্যাট দেখছেন।'
                )}
              </span>
            </div>
          )}

          {(error || voiceError) && (
            <div className="space-y-2">
              <AiErrorBanner
                error={error}
                errorCode={errorCode}
                retryAfterSec={retryAfterSec}
                onRetry={lastFailedPayloadRef.current ? handleRetryFailed : undefined}
                retrying={sending}
                activeModel={activeModel}
                availableModels={availableModels}
                onSwitchModel={onSwitchModel}
              />
              {voiceError && (
                <div className="px-3.5 py-2 rounded-xl bg-amber-950/40 border border-amber-500/30 text-xs text-amber-200 flex items-center justify-between gap-2">
                  <span>{voiceError}</span>
                  <button
                    type="button"
                    onClick={() => setVoiceError(null)}
                    aria-label={t('Dismiss notice', 'বার্তা বন্ধ করুন')}
                    className="p-1 rounded-lg hover:bg-white/10"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Pending Attachments Pill */}
          {(imagePreview || attachedFile) && (
            <div className="flex flex-wrap items-center gap-2">
              {imagePreview && (
                <div className="flex items-center gap-2 p-1.5 pr-2.5 rounded-2xl bg-[#171719] border border-white/15">
                  <img
                    src={imagePreview}
                    alt={t('Attached', 'সংযুক্ত ছবি')}
                    className="w-10 h-10 rounded-xl object-cover"
                  />
                  <span className="text-xs text-zinc-200">
                    {t('Image ready', 'ছবি সংযুক্ত')}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      openFreeEditor(
                        imageBase64 && imageMimeType
                          ? `data:${imageMimeType};base64,${imageBase64}`
                          : imagePreview
                      )
                    }
                    className="px-2.5 py-1 rounded-lg bg-blue-600/20 hover:bg-blue-600/35 border border-blue-500/40 text-[11px] font-semibold text-blue-300 inline-flex items-center gap-1"
                  >
                    <Sliders className="w-3 h-3" />
                    <span>{t('Edit', 'এডিট')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={clearAttachedImage}
                    aria-label={t('Remove image', 'ছবি সরান')}
                    className="w-6 h-6 rounded-full hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {attachedFile && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-2xl bg-[#171719] border border-white/15 text-xs text-zinc-200">
                  <FileText className="w-4 h-4 text-blue-400 shrink-0" />
                  <span className="truncate max-w-[180px] font-medium">{attachedFile.fileName}</span>
                  <span className="text-zinc-500">{formatFileSize(attachedFile.sizeBytes)}</span>
                  <button
                    type="button"
                    onClick={clearAttachedFile}
                    aria-label={t('Remove file', 'ফাইল সরান')}
                    className="w-5 h-5 rounded-full hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ChatGPT-Style Rounded Input Pill */}
          <form
            onSubmit={handleSubmit}
            className="relative bg-[#171719] border border-white/15 focus-within:border-white/30 rounded-[28px] px-2 sm:px-2.5 py-1.5 sm:py-2 flex items-end gap-0.5 sm:gap-1.5 transition-colors"
          >
            {/* Left Side: Plus (+), Image Upload, File Upload */}
            <div ref={plusMenuRef} className="relative flex items-center shrink-0 pb-0.5">
              <button
                type="button"
                onClick={() => setPlusMenuOpen((v) => !v)}
                aria-label={t('More options', 'আরও অপশন')}
                className="w-9 h-10 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-zinc-300 hover:text-white hover:bg-white/10 transition-colors"
              >
                <Plus className="w-5 h-5" />
              </button>

              {plusMenuOpen && (
                <div className="absolute bottom-12 left-0 w-60 rounded-2xl bg-[#18181b] border border-white/15 shadow-2xl p-1.5 z-50 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl hover:bg-white/10 text-xs text-zinc-200 flex items-center gap-2.5 text-left"
                  >
                    <ImagePlus className="w-4 h-4 text-blue-400" />
                    <span>{t('Upload Image', 'ছবি আপলোড')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl hover:bg-white/10 text-xs text-zinc-200 flex items-center gap-2.5 text-left"
                  >
                    <Paperclip className="w-4 h-4 text-emerald-400" />
                    <span>{t('Upload File (PDF / Doc)', 'ফাইল আপলোড (PDF / টেক্সট)')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl hover:bg-white/10 text-xs text-zinc-200 flex items-center gap-2.5 text-left"
                  >
                    <Camera className="w-4 h-4 text-amber-400" />
                    <span>{t('Take Photo', 'ক্যামেরা')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openFreeEditor(
                        imageBase64 && imageMimeType
                          ? `data:${imageMimeType};base64,${imageBase64}`
                          : imagePreview
                      )
                    }
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl hover:bg-white/10 text-xs text-zinc-200 flex items-center gap-2.5 text-left"
                  >
                    <Sliders className="w-4 h-4 text-purple-400" />
                    <span>{t('Free Photo Editor', 'ফ্রি ফটো এডিটর')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setInputText((prev) =>
                        prev.trim()
                          ? prev
                          : 'Write a detailed, high-quality prompt for: '
                      );
                      setPlusMenuOpen(false);
                      textareaRef.current?.focus();
                    }}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl hover:bg-white/10 text-xs text-zinc-200 flex items-center gap-2.5 text-left"
                  >
                    <Sparkles className="w-4 h-4 text-sky-400" />
                    <span>{t('Prompt Writer', 'প্রম্পট রাইটার')}</span>
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                disabled={sending}
                aria-label={t('Upload image', 'ছবি আপলোড')}
                title={t('Upload image', 'ছবি আপলোড')}
                className="w-9 h-10 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-zinc-300 hover:text-white hover:bg-white/10 disabled:opacity-50 transition-colors"
              >
                <ImagePlus className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={sending}
                aria-label={t('Upload file', 'ফাইল আপলোড')}
                title={t('Upload file', 'ফাইল আপলোড')}
                className="w-9 h-10 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-zinc-300 hover:text-white hover:bg-white/10 disabled:opacity-50 transition-colors"
              >
                <Paperclip className="w-4 h-4" />
              </button>
            </div>

            {/* Center: Typing Field */}
            <textarea
              ref={textareaRef}
              rows={1}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void handleSubmit(e);
                }
              }}
              placeholder="Message Sathi AI..."
              className="flex-1 min-w-0 bg-transparent text-sm sm:text-[15px] text-white placeholder-zinc-500 py-2 px-1 focus:outline-none resize-none max-h-40 leading-6"
            />

            {/* Right Side: Voice Input Microphone + Send Arrow */}
            <div className="flex items-center gap-0.5 sm:gap-1 shrink-0 pb-0.5">
              <VoiceInputButton
                language={responseLanguage}
                onTranscript={handleVoiceTranscript}
                onError={handleVoiceError}
                disabled={sending}
                iconOnly
              />

              <button
                type="submit"
                disabled={sending || !isOnline || !hasContentReady}
                aria-label={t('Send message', 'বার্তা পাঠান')}
                className="w-9 h-10 sm:w-9 sm:h-9 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] disabled:bg-[#2563EB]/40 disabled:text-white/50 text-white flex items-center justify-center transition-colors"
              >
                {sending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ArrowUp className="w-5 h-5 stroke-[2.5]" />
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      <FreeImageEditorModal
        open={editorOpen}
        initialImageUrl={editorInitialUrl}
        onClose={() => setEditorOpen(false)}
        onApplyToChat={handleApplyEditedImage}
      />
    </div>
  );
};
