import React, { useRef, useState } from 'react';
import {
  Camera,
  ImagePlus,
  Loader2,
  Send,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { AiErrorBanner } from '../components/AiErrorBanner';
import { ClassStudyKitPanel } from '../components/ClassStudyKitPanel';
import { RichAnswer } from '../components/RichAnswer';
import { VoiceInputButton } from '../components/VoiceControls';
import { ALIA_CLASSES, QAWMI_CLASSES } from '../data/educationCatalog';
import { AiClientError, streamAiSse } from '../utils/api';
import type {
  AiErrorCode,
  GeminiModelId,
  GeminiModelOption,
  HistoryItem,
  QuotaState,
  ResponseLanguageCode,
} from '../types';

interface MadrasahPageProps {
  board: 'qawmi' | 'alia';
  isOnline: boolean;
  responseLanguage: ResponseLanguageCode;
  activeModel: GeminiModelId;
  availableModels: GeminiModelOption[];
  onSwitchModel: (modelId: GeminiModelId) => Promise<void> | void;
  onBusyChange: (busy: boolean) => void;
  onResultSuccess: (item: HistoryItem, quota: QuotaState) => void;
}

export const MadrasahPage: React.FC<MadrasahPageProps> = ({
  board,
  isOnline,
  responseLanguage,
  activeModel,
  availableModels,
  onSwitchModel,
  onBusyChange,
  onResultSuccess,
}) => {
  const classes = board === 'qawmi' ? QAWMI_CLASSES : ALIA_CLASSES;
  const [selectedClassId, setSelectedClassId] = useState(classes[0].id);
  const [question, setQuestion] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | undefined>(undefined);
  const [imageMimeType, setImageMimeType] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<AiErrorCode | undefined>(undefined);
  const [retryAfterSec, setRetryAfterSec] = useState<number | undefined>(undefined);
  const [answer, setAnswer] = useState<string | null>(null);

  const inFlightRef = useRef(false);
  const activeClass = classes.find((c) => c.id === selectedClassId) ?? classes[0];

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setImagePreview(dataUrl);
      const [meta, base64] = dataUrl.split(',');
      const mimeMatch = meta.match(/data:(.*);base64/);
      setImageMimeType(mimeMatch ? mimeMatch[1] : file.type);
      setImageBase64(base64);
    };
    reader.readAsDataURL(file);
  };

  const runAiRequest = async (promptToSend: string, modeLabel = 'মাদ্রাসা AI') => {
    if (inFlightRef.current) return;
    if (!isOnline) {
      setError('ইন্টারনেট নেই। তবে নিচের বই, সাজেশন, মডেল টেস্ট ও নোট অফলাইনে পড়া যাবে।');
      return;
    }
    if (!promptToSend.trim() && !imageBase64) {
      setError('কিতাবের প্রশ্ন লিখুন অথবা কিতাবের পাতার ছবি দিন।');
      return;
    }

    inFlightRef.current = true;
    setLoading(true);
    onBusyChange(true);
    setError(null);
    setErrorCode(undefined);
    setRetryAfterSec(undefined);
    setAnswer('');

    try {
      await streamAiSse<{ answer: string; historyItem: HistoryItem; quota: QuotaState }>(
        '/api/ai/education',
        {
          subject: `${board === 'qawmi' ? 'কওমি মাদ্রাসা' : 'আলিয়া মাদ্রাসা'} — ${modeLabel}`,
          level: activeClass.nameBn,
          question: promptToSend,
          imageBase64,
          imageMimeType,
          responseLanguage: responseLanguage === 'en' ? 'bn' : responseLanguage,
          modelId: activeModel,
        },
        {
          onDelta: (chunk) => setAnswer((prev) => (prev ?? '') + chunk),
          onDone: (data) => {
            setAnswer(data.answer);
            onResultSuccess(data.historyItem, data.quota);
          },
        }
      );
    } catch (err) {
      if (err instanceof AiClientError) {
        setError(err.message);
        setErrorCode(err.errorCode);
        setRetryAfterSec(err.retryAfterSec);
      } else {
        setError(err instanceof Error ? err.message : 'উত্তর তৈরি করা যায়নি।');
      }
      setAnswer(null);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
      onBusyChange(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runAiRequest(question, activeClass.nameBn);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold text-white">
          {board === 'qawmi' ? 'কওমি মাদ্রাসা' : 'আলিয়া মাদ্রাসা'}
        </h1>
        <p className="text-xs text-zinc-400 mt-0.5">
          {board === 'qawmi' ? 'নূরানী থেকে দাওরায়ে হাদিস' : 'ইবতেদায়ী থেকে কামিল'}
        </p>
      </div>

      {!isOnline && (
        <div className="px-4 py-2.5 rounded-xl bg-amber-950/40 border border-amber-500/30 flex items-center gap-2 text-xs text-amber-200">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>অফলাইনেও বই, সাজেশন, মডেল টেস্ট ও নোট পড়া যাবে।</span>
        </div>
      )}

      {/* Simple Class/Jamat Dropdown */}
      <div className="rounded-2xl bg-[#111115] border border-white/10 p-4 space-y-2">
        <label className="block text-xs font-medium text-zinc-400">
          জামাত / শ্রেণি নির্বাচন করুন
        </label>
        <select
          value={selectedClassId}
          onChange={(e) => setSelectedClassId(e.target.value)}
          className="w-full min-h-[42px] px-3 rounded-xl bg-black border border-white/15 text-sm text-white focus:outline-none focus:border-emerald-500"
        >
          {classes.map((cls) => (
            <option key={cls.id} value={cls.id}>
              {cls.nameBn} ({cls.badgeBn})
            </option>
          ))}
        </select>
      </div>

      {/* Study Kit Panel */}
      <ClassStudyKitPanel
        key={activeClass.id}
        curriculum={activeClass}
        disabled={loading}
        onTriggerAiPrompt={(promptText, label) => {
          setQuestion(promptText);
          void runAiRequest(promptText, label);
        }}
      />

      {/* Ask Kitab Question / Voice / Photo */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-[#111115] border border-white/10 p-4 sm:p-5 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <label className="text-sm font-semibold text-white">
            কিতাবের ইবারত, অনুবাদ বা প্রশ্ন
          </label>
          <VoiceInputButton
            language="bn"
            onTranscript={(txt) => setQuestion((prev) => (prev.trim() ? `${prev.trim()} ${txt}` : txt))}
            onError={(err) => setError(typeof err === 'string' ? err : err.message)}
            disabled={loading || !isOnline}
            compact
          />
        </div>

        <textarea
          rows={3}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="কিতাবের প্রশ্ন বা ইবারত লিখুন..."
          className="w-full p-3.5 rounded-xl bg-black border border-white/15 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl border border-white/15 bg-black hover:bg-white/5 text-xs text-zinc-200">
              <Camera className="w-4 h-4 text-emerald-400" />
              <span>ক্যামেরা</span>
              <input type="file" accept="image/*" capture="environment" onChange={handleImageUpload} className="hidden" />
            </label>
            <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl border border-white/15 bg-black hover:bg-white/5 text-xs text-zinc-200">
              <ImagePlus className="w-4 h-4 text-blue-400" />
              <span>ছবি</span>
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>

            {imagePreview && (
              <div className="flex items-center gap-1.5">
                <img src={imagePreview} alt="ছবি" className="w-9 h-9 rounded-lg object-cover border border-white/15" />
                <button
                  type="button"
                  onClick={() => {
                    setImagePreview(null);
                    setImageBase64(undefined);
                    setImageMimeType(undefined);
                  }}
                  aria-label="ছবি সরান"
                  className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || !isOnline}
            className="min-h-[42px] px-5 rounded-xl bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            <span>{loading ? 'তৈরি হচ্ছে...' : 'উত্তর দেখুন'}</span>
          </button>
        </div>
      </form>

      <AiErrorBanner
        error={error}
        errorCode={errorCode}
        retryAfterSec={retryAfterSec}
        onRetry={() => void runAiRequest(question, activeClass.nameBn)}
        retrying={loading}
        activeModel={activeModel}
        availableModels={availableModels}
        onSwitchModel={onSwitchModel}
      />

      {loading && !answer && (
        <div className="rounded-2xl bg-[#111115] border border-white/10 p-5 flex items-center gap-3 text-sm text-zinc-300">
          <Loader2 className="w-4 h-4 animate-spin text-emerald-400 shrink-0" />
          <span>উত্তর তৈরি হচ্ছে...</span>
        </div>
      )}

      {Boolean(answer) && answer && (
        <div className="rounded-2xl bg-[#111115] border border-white/10 p-5">
          <RichAnswer content={answer} isStreaming={loading} language="bn" />
        </div>
      )}
    </div>
  );
};
