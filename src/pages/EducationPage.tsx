import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Loader2,
  Lock,
  Send,
  WifiOff,
} from 'lucide-react';
import { AiErrorBanner } from '../components/AiErrorBanner';
import { RichAnswer } from '../components/RichAnswer';
import { SCHOOL_CLASSES } from '../data/educationCatalog';
import { useUiLanguage } from '../contexts/UiLanguageContext';
import { AiClientError, streamAiSse } from '../utils/api';
import type {
  AiErrorCode,
  GeminiModelId,
  GeminiModelOption,
  HistoryItem,
  QuotaState,
  ResponseLanguageCode,
} from '../types';

interface EducationPageProps {
  enabled?: boolean;
  isOnline: boolean;
  educationHistory?: HistoryItem[];
  initialQuestion?: string;
  responseLanguage: ResponseLanguageCode;
  activeModel: GeminiModelId;
  availableModels: GeminiModelOption[];
  onSwitchModel: (modelId: GeminiModelId) => Promise<void> | void;
  onClearInitialQuestion: () => void;
  onBusyChange: (busy: boolean) => void;
  onResultSuccess: (item: HistoryItem, quota: QuotaState) => void;
}

const SUBJECTS = [
  { id: 'Mathematics', en: 'Mathematics', bn: 'গণিত (সাধারণ ও উচ্চতর)' },
  { id: 'Physics', en: 'Physics', bn: 'পদার্থবিজ্ঞান' },
  { id: 'Chemistry', en: 'Chemistry', bn: 'রসায়ন' },
  { id: 'Biology', en: 'Biology', bn: 'জীববিজ্ঞান' },
  { id: 'English Grammar', en: 'English', bn: 'ইংরেজি' },
  { id: 'Bangla Grammar', en: 'Bangla', bn: 'বাংলা' },
  { id: 'ICT', en: 'ICT', bn: 'আইসিটি (ICT)' },
];

const LEVELS = [
  { id: 'Class 6-8', en: 'Class 6–8', bn: 'ষষ্ঠ–অষ্টম শ্রেণি (Class 6–8)' },
  { id: 'SSC', en: 'SSC (Class 9–10)', bn: 'এসএসসি (SSC / নবম–দশম)' },
  { id: 'HSC', en: 'HSC (Class 11–12)', bn: 'এইচএসসি (HSC / একাদশ–দ্বাদশ)' },
  { id: 'Admission', en: 'Admission & Job Exams', bn: 'ভর্তি ও চাকরি পরীক্ষা' },
];

export const EducationPage: React.FC<EducationPageProps> = ({
  enabled = true,
  isOnline,
  educationHistory = [],
  initialQuestion,
  responseLanguage,
  activeModel,
  availableModels,
  onSwitchModel,
  onClearInitialQuestion,
  onBusyChange,
  onResultSuccess,
}) => {
  const { uiLang, t, formatDate } = useUiLanguage();
  const [subject, setSubject] = useState(SUBJECTS[0].id);
  const [level, setLevel] = useState('SSC');
  const [selectedTopic, setSelectedTopic] = useState('');
  const [question, setQuestion] = useState(initialQuestion || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<AiErrorCode | undefined>(undefined);
  const [retryAfterSec, setRetryAfterSec] = useState<number | undefined>(undefined);
  const [answer, setAnswer] = useState<string | null>(null);
  const [expandedNoteId, setExpandedNoteId] = useState<string | null>(null);

  const inFlightRef = useRef(false);

  useEffect(() => {
    if (initialQuestion) {
      setQuestion(initialQuestion);
      onClearInitialQuestion();
    }
  }, [initialQuestion, onClearInitialQuestion]);

  if (!enabled) {
    return (
      <div className="max-w-3xl mx-auto rounded-2xl bg-[#111115] border border-white/10 p-8 text-center space-y-3">
        <Lock className="w-6 h-6 text-amber-400 mx-auto" />
        <h1 className="text-lg font-bold text-white">
          {t('Education Mode is Currently Disabled', 'শিক্ষা AI মোড বর্তমানে বন্ধ রয়েছে')}
        </h1>
        <p className="text-xs sm:text-sm text-zinc-400">
          {t(
            'Education Mode has been turned off by the Administrator.',
            'অ্যাডমিন প্যানেল থেকে শিক্ষা AI মোড সাময়িকভাবে বন্ধ করা হয়েছে।'
          )}
        </p>
      </div>
    );
  }

  const activeSchoolCurriculum =
    SCHOOL_CLASSES.find((c) => c.id === level) ?? SCHOOL_CLASSES[0];

  const allTopicsForLevel = activeSchoolCurriculum.books.flatMap((book) =>
    book.chapters.map((ch) => `${book.title}: ${ch}`)
  );

  const executeSolve = async (customQuestion?: string) => {
    if (inFlightRef.current) return;
    const textToSend = (customQuestion ?? question).trim();
    if (!isOnline) {
      setError(
        t(
          'You are offline. Saved study notes are available below.',
          'আপনি অফলাইনে আছেন। নিচে সংরক্ষিত নোট পড়তে পারেন।'
        )
      );
      return;
    }
    if (!textToSend) {
      setError(t('Please enter a study question.', 'অনুগ্রহ করে একটি প্রশ্ন লিখুন।'));
      setErrorCode(undefined);
      setRetryAfterSec(undefined);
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
          subject,
          level,
          question: textToSend,
          responseLanguage,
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
        setError(err instanceof Error ? err.message : t('Unexpected error occurred.', 'ত্রুটি হয়েছে।'));
      }
      setAnswer(null);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
      onBusyChange(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await executeSolve();
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold text-white">
          {t('School (Class 6 to HSC)', 'স্কুল (Class 6 to HSC)')}
        </h1>
        <p className="text-xs text-zinc-400 mt-0.5">
          {t('Select class, subject and ask any question', 'শ্রেণি ও বিষয় নির্বাচন করে যেকোনো প্রশ্ন জিজ্ঞেস করুন')}
        </p>
      </div>

      {!isOnline && (
        <div className="px-4 py-2.5 rounded-xl bg-amber-950/40 border border-amber-500/30 flex items-center gap-2 text-xs text-amber-200">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>{t('Offline — saved notes are readable below.', 'অফলাইন — নিচে সংরক্ষিত নোট পড়া যাবে।')}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-[#111115] border border-white/10 p-4 sm:p-5 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">
              {t('Class / Level', 'শ্রেণি / স্তর')}
            </label>
            <select
              value={level}
              onChange={(e) => {
                setLevel(e.target.value);
                setSelectedTopic('');
              }}
              className="w-full min-h-[42px] px-3 rounded-xl bg-black border border-white/15 text-sm text-white focus:outline-none focus:border-blue-500"
            >
              {LEVELS.map((l) => (
                <option key={l.id} value={l.id}>
                  {uiLang === 'bn' ? l.bn : l.en}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">
              {t('Subject', 'বিষয়')}
            </label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl bg-black border border-white/15 text-sm text-white focus:outline-none focus:border-blue-500"
            >
              {SUBJECTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {uiLang === 'bn' ? s.bn : s.en}
                </option>
              ))}
            </select>
          </div>
        </div>

        {allTopicsForLevel.length > 0 && (
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">
              {t('Chapter / Topic (Optional)', 'অধ্যায় / টপিক (ঐচ্ছিক)')}
            </label>
            <select
              value={selectedTopic}
              onChange={(e) => {
                const val = e.target.value;
                setSelectedTopic(val);
                if (val) {
                  setQuestion(`${activeSchoolCurriculum.nameBn} — "${val}" সহজ বাংলায় উদাহরণসহ বুঝিয়ে দাও।`);
                }
              }}
              className="w-full min-h-[42px] px-3 rounded-xl bg-black border border-white/15 text-sm text-white focus:outline-none focus:border-blue-500"
            >
              <option value="">{t('-- Select chapter to auto-fill --', '-- অধ্যায় বেছে নিন (ঐচ্ছিক) --')}</option>
              {allTopicsForLevel.map((topic) => (
                <option key={topic} value={topic}>
                  {topic}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-zinc-400 mb-1.5">
            {t('Your Question', 'আপনার প্রশ্ন')}
          </label>
          <textarea
            rows={4}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={t(
              'Write your class question here...',
              'এখানে আপনার প্রশ্ন লিখুন (যেমন: x² - 7x + 12 = 0 সমাধান করো)...'
            )}
            className="w-full p-3.5 rounded-xl bg-black border border-white/15 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading || !isOnline}
            className="min-h-[42px] px-5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            <span>{loading ? t('Solving...', 'উত্তর তৈরি হচ্ছে...') : t('Get Answer', 'উত্তর দেখুন')}</span>
          </button>
        </div>
      </form>

      <AiErrorBanner
        error={error}
        errorCode={errorCode}
        retryAfterSec={retryAfterSec}
        onRetry={() => void executeSolve()}
        retrying={loading}
        activeModel={activeModel}
        availableModels={availableModels}
        onSwitchModel={onSwitchModel}
      />

      {loading && !answer && (
        <div className="rounded-2xl bg-[#111115] border border-white/10 p-5 flex items-center gap-3 text-sm text-zinc-300">
          <Loader2 className="w-4 h-4 animate-spin text-blue-400 shrink-0" />
          <span>{t('Generating answer...', 'উত্তর তৈরি হচ্ছে...')}</span>
        </div>
      )}

      {Boolean(answer) && answer && (
        <div className="rounded-2xl bg-[#111115] border border-white/10 p-5">
          <RichAnswer content={answer} isStreaming={loading} language={responseLanguage} />
        </div>
      )}

      {educationHistory.length > 0 && (
        <section className="rounded-2xl bg-[#111115] border border-white/10 divide-y divide-white/10 overflow-hidden">
          <div className="px-4 py-3 text-xs font-semibold text-zinc-400">
            {t('Saved Study Notes', 'সংরক্ষিত নোট')} ({educationHistory.length})
          </div>
          {educationHistory.slice(0, 10).map((note) => {
            const isOpen = expandedNoteId === note.id;
            return (
              <div key={note.id}>
                <button
                  type="button"
                  onClick={() => setExpandedNoteId(isOpen ? null : note.id)}
                  className="w-full px-4 py-3 text-left flex items-center justify-between gap-3 hover:bg-white/5 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{note.title}</p>
                    <p className="text-[11px] text-zinc-500 tabular-nums">{formatDate(note.createdAt, true)}</p>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-zinc-400 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-zinc-400 shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 pt-2 border-t border-white/10 space-y-2.5 bg-black/40">
                    <p className="text-xs text-zinc-400">{note.prompt}</p>
                    <RichAnswer content={note.response} language={responseLanguage} />
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
};
