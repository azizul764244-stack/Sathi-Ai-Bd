import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import {
  OFFLINE_FALLBACK_SURAHS,
  QURAN_SURAHS,
  type QuranAyahItem,
  type QuranSurahMeta,
} from '../data/quranSurahs';
import { transliterateQuranToBengali } from '../utils/quranTransliteration';

const SURAH_CACHE_STORAGE_KEY = 'sathi_quran_surah_cache_v3';
const SAVED_SURAHS_STORAGE_KEY = 'sathi_quran_saved_surahs_v1';

type VoiceKind = 'arabic' | 'meaning';

interface ActiveVoiceState {
  surahNumber: number;
  kind: VoiceKind;
  status: 'loading' | 'playing' | 'paused';
  currentTimeSec: number;
  durationSec: number;
}

interface SavedSurahRecord {
  surahNumber: number;
  nameBn: string;
  nameAr: string;
  meaningBn: string;
  revelationBn: 'মক্কী' | 'মাদানী';
  ayahCount: number;
  arabicFull: string;
  pronunciationFull: string;
  meaningFull: string;
  savedAt: string;
}

function toBnDigits(input: number | string): string {
  const bn = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(input).replace(/\d/g, (d) => bn[Number(d)] ?? d);
}

function formatDurationBn(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '০:০০';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${toBnDigits(mins)}:${toBnDigits(String(secs).padStart(2, '0'))}`;
}

function loadCachedSurahAyahs(surahNumber: number): QuranAyahItem[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SURAH_CACHE_STORAGE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, QuranAyahItem[]>;
    const list = map[String(surahNumber)];
    if (!Array.isArray(list) || list.length === 0) return null;
    return list.map((item) => ({
      ...item,
      pronunciationBn:
        item.pronunciationBn || transliterateQuranToBengali(item.transliterationEn || ''),
    }));
  } catch {
    return null;
  }
}

function saveCachedSurahAyahs(surahNumber: number, ayahs: QuranAyahItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(SURAH_CACHE_STORAGE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, QuranAyahItem[]>) : {};
    map[String(surahNumber)] = ayahs;
    window.localStorage.setItem(SURAH_CACHE_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota overflow
  }
}

function loadSavedSurahs(): SavedSurahRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVED_SURAHS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistSavedSurahs(list: SavedSurahRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SAVED_SURAHS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

async function copyPlainText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const el = document.createElement('textarea');
    el.value = text;
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    document.execCommand('copy');
    document.body.removeChild(el);
  }
}

export const QuranPage: React.FC = () => {
  const [viewTab, setViewTab] = useState<'surahs' | 'saved'>('surahs');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSurah, setSelectedSurah] = useState<QuranSurahMeta | null>(null);
  const [ayahs, setAyahs] = useState<QuranAyahItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savedSurahs, setSavedSurahs] = useState<SavedSurahRecord[]>(() => loadSavedSurahs());
  const [activeVoice, setActiveVoice] = useState<ActiveVoiceState | null>(null);
  const [audioError, setAudioError] = useState<{
    surahNumber: number;
    kind: VoiceKind;
    message: string;
  } | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const playTokenRef = useRef<number>(0);
  const selectedSurahRef = useRef<QuranSurahMeta | null>(null);

  useEffect(() => {
    selectedSurahRef.current = selectedSurah;
  }, [selectedSurah]);

  const stopAllPlayback = () => {
    playTokenRef.current += 1;

    if (audioRef.current) {
      try {
        audioRef.current.onplaying = null;
        audioRef.current.oncanplay = null;
        audioRef.current.onwaiting = null;
        audioRef.current.onpause = null;
        audioRef.current.ontimeupdate = null;
        audioRef.current.onloadedmetadata = null;
        audioRef.current.onended = null;
        audioRef.current.onerror = null;
        audioRef.current.pause();
        audioRef.current.removeAttribute('src');
        audioRef.current.load();
      } catch {
        // ignore
      }
      audioRef.current = null;
    }

    setActiveVoice(null);
  };

  useEffect(() => {
    return () => {
      stopAllPlayback();
    };
  }, []);

  const savedSurahSet = useMemo(
    () => new Set(savedSurahs.map((item) => item.surahNumber)),
    [savedSurahs]
  );

  const filteredSurahs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return QURAN_SURAHS;
    return QURAN_SURAHS.filter(
      (s) =>
        String(s.number) === q ||
        toBnDigits(s.number) === q ||
        s.nameBn.toLowerCase().includes(q) ||
        s.nameEn.toLowerCase().includes(q) ||
        s.meaningBn.toLowerCase().includes(q) ||
        s.nameAr.includes(q)
    );
  }, [searchQuery]);

  const arabicFull = useMemo(
    () =>
      ayahs
        .map((a) => a.arabic.trim())
        .filter(Boolean)
        .join(' '),
    [ayahs]
  );

  const pronunciationFull = useMemo(
    () =>
      ayahs
        .map((a) => a.pronunciationBn.trim())
        .filter(Boolean)
        .join(' '),
    [ayahs]
  );

  const meaningFull = useMemo(
    () =>
      ayahs
        .map((a) => a.meaningBn.trim())
        .filter(Boolean)
        .join(' '),
    [ayahs]
  );

  const openSurah = async (surah: QuranSurahMeta) => {
    stopAllPlayback();
    setAudioError(null);
    setSelectedSurah(surah);
    selectedSurahRef.current = surah;
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const cached = loadCachedSurahAyahs(surah.number);
    if (cached && cached.length > 0) {
      setAyahs(cached);
      setLoading(false);
      return;
    }

    setLoading(true);
    setAyahs([]);

    try {
      const res = await fetch(`/api/quran/surah/${surah.number}`);
      const data = (await res.json()) as {
        ayahs?: QuranAyahItem[];
        error?: string;
      };
      if (!res.ok || !Array.isArray(data.ayahs) || data.ayahs.length === 0) {
        throw new Error(data.error || 'সূরাটি লোড করা যায়নি।');
      }
      const normalized = data.ayahs.map((item) => ({
        ...item,
        pronunciationBn:
          item.pronunciationBn || transliterateQuranToBengali(item.transliterationEn || ''),
      }));
      if (selectedSurahRef.current?.number !== surah.number) return;
      setAyahs(normalized);
      saveCachedSurahAyahs(surah.number, normalized);
    } catch (err) {
      if (selectedSurahRef.current?.number !== surah.number) return;
      const fallback = OFFLINE_FALLBACK_SURAHS[surah.number];
      if (fallback) {
        setAyahs(fallback);
      } else {
        setError(
          err instanceof Error
            ? err.message
            : 'ইন্টারনেট সংযোগ না থাকায় সূরাটি লোড করা যায়নি। আবার চেষ্টা করুন।'
        );
      }
    } finally {
      if (selectedSurahRef.current?.number === surah.number) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    persistSavedSurahs(savedSurahs);
  }, [savedSurahs]);

  const handleCopyFullSurah = async (params: {
    id: string;
    nameBn: string;
    nameAr: string;
    arabicText: string;
    pronunciationText: string;
    meaningText: string;
  }) => {
    const formatted = [
      `সূরা ${params.nameBn} (${params.nameAr})`,
      '',
      '১. সম্পূর্ণ আরবি সূরা:',
      params.arabicText,
      '',
      '২. সম্পূর্ণ বাংলা উচ্চারণ:',
      params.pronunciationText,
      '',
      '৩. সম্পূর্ণ বাংলা অর্থ:',
      params.meaningText,
    ].join('\n');

    await copyPlainText(formatted);
    setCopiedId(params.id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === params.id ? null : prev));
    }, 2000);
  };

  const handleToggleSaveSurah = (surah: QuranSurahMeta) => {
    setSavedSurahs((prev) => {
      if (prev.some((item) => item.surahNumber === surah.number)) {
        return prev.filter((item) => item.surahNumber !== surah.number);
      }
      const record: SavedSurahRecord = {
        surahNumber: surah.number,
        nameBn: surah.nameBn,
        nameAr: surah.nameAr,
        meaningBn: surah.meaningBn,
        revelationBn: surah.revelationBn,
        ayahCount: surah.ayahCount,
        arabicFull,
        pronunciationFull,
        meaningFull,
        savedAt: new Date().toISOString(),
      };
      return [record, ...prev];
    });
  };

  const handleRemoveSavedSurah = (surahNumber: number) => {
    setSavedSurahs((prev) => prev.filter((item) => item.surahNumber !== surahNumber));
  };

  /**
   * Starts continuous audio strictly bound to (surah.number, kind) synchronously inside the
   * click gesture so mobile browsers (iOS Safari / Android Chrome) play reliably without blocks.
   */
  const startSurahAudio = (
    surah: QuranSurahMeta,
    kind: VoiceKind,
    attemptCdnFallback = false
  ) => {
    // Always stop any other active audio first so two audios never play together
    stopAllPlayback();
    setAudioError(null);

    const targetSurahNumber = surah.number;
    const token = playTokenRef.current;

    const paddedSurah = String(targetSurahNumber).padStart(3, '0');
    const audioUrl =
      kind === 'arabic'
        ? attemptCdnFallback
          ? `https://cdn.mp3quran.net/audio/mishary-alafasy/r1/${paddedSurah}.mp3`
          : `/api/quran/surah-audio/${targetSurahNumber}`
        : `/api/quran/bn-meaning-audio/${targetSurahNumber}`;

    setActiveVoice({
      surahNumber: targetSurahNumber,
      kind,
      status: 'loading',
      currentTimeSec: 0,
      durationSec: 0,
    });

    const audio = new Audio(audioUrl);
    audio.preload = 'auto';
    audio.setAttribute('playsinline', 'true');
    audioRef.current = audio;

    const isStillValid = () =>
      playTokenRef.current === token &&
      selectedSurahRef.current?.number === targetSurahNumber;

    audio.onloadedmetadata = () => {
      if (!isStillValid()) return;
      const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
      setActiveVoice((prev) =>
        prev && prev.surahNumber === targetSurahNumber && prev.kind === kind
          ? { ...prev, durationSec: dur }
          : prev
      );
    };

    audio.onplaying = () => {
      if (!isStillValid()) return;
      setActiveVoice((prev) =>
        prev && prev.surahNumber === targetSurahNumber && prev.kind === kind
          ? {
              ...prev,
              status: 'playing',
              durationSec: Number.isFinite(audio.duration) ? audio.duration : prev.durationSec,
            }
          : prev
      );
    };

    audio.oncanplay = () => {
      if (!isStillValid()) return;
      setActiveVoice((prev) =>
        prev &&
        prev.surahNumber === targetSurahNumber &&
        prev.kind === kind &&
        prev.status === 'loading'
          ? { ...prev, status: 'playing' }
          : prev
      );
    };

    audio.onwaiting = () => {
      if (!isStillValid()) return;
      setActiveVoice((prev) =>
        prev && prev.surahNumber === targetSurahNumber && prev.kind === kind
          ? { ...prev, status: 'loading' }
          : prev
      );
    };

    audio.ontimeupdate = () => {
      if (!isStillValid()) return;
      setActiveVoice((prev) =>
        prev && prev.surahNumber === targetSurahNumber && prev.kind === kind
          ? {
              ...prev,
              currentTimeSec: audio.currentTime || 0,
              durationSec: Number.isFinite(audio.duration) ? audio.duration : prev.durationSec,
            }
          : prev
      );
    };

    audio.onpause = () => {
      if (!isStillValid() || audio.ended) return;
      setActiveVoice((prev) =>
        prev && prev.surahNumber === targetSurahNumber && prev.kind === kind
          ? { ...prev, status: 'paused' }
          : prev
      );
    };

    audio.onended = () => {
      if (!isStillValid()) return;
      audioRef.current = null;
      setActiveVoice(null);
    };

    audio.onerror = () => {
      if (!isStillValid()) return;
      if (kind === 'arabic' && !attemptCdnFallback) {
        startSurahAudio(surah, kind, true);
        return;
      }
      stopAllPlayback();
      setAudioError({
        surahNumber: targetSurahNumber,
        kind,
        message:
          kind === 'arabic'
            ? 'আরবি তিলাওয়াত অডিও লোড করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।'
            : 'বাংলা অর্থের ভয়েস অডিও লোড করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।',
      });
    };

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch((err: unknown) => {
        if (!isStillValid()) return;
        // AbortError happens when user switches quickly; ignore it cleanly
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (kind === 'arabic' && !attemptCdnFallback) {
          startSurahAudio(surah, kind, true);
          return;
        }
        stopAllPlayback();
        setAudioError({
          surahNumber: targetSurahNumber,
          kind,
          message:
            kind === 'arabic'
              ? 'আরবি তিলাওয়াত চালু করা যায়নি। আবার চেষ্টা করুন।'
              : 'বাংলা অর্থের ভয়েস চালু করা যায়নি। আবার চেষ্টা করুন।',
        });
      });
    }
  };

  const handleTogglePlayPauseResume = (surah: QuranSurahMeta, kind: VoiceKind) => {
    const isSameActive =
      activeVoice &&
      activeVoice.surahNumber === surah.number &&
      activeVoice.kind === kind &&
      audioRef.current !== null;

    if (!isSameActive) {
      startSurahAudio(surah, kind);
      return;
    }

    const audio = audioRef.current!;
    if (activeVoice.status === 'playing') {
      audio.pause();
      setActiveVoice((prev) => (prev ? { ...prev, status: 'paused' } : null));
    } else if (activeVoice.status === 'paused') {
      const p = audio.play();
      setActiveVoice((prev) => (prev ? { ...prev, status: 'playing' } : null));
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          startSurahAudio(surah, kind);
        });
      }
    }
  };

  const handleRestartFromBeginning = (surah: QuranSurahMeta, kind: VoiceKind) => {
    if (
      activeVoice &&
      activeVoice.surahNumber === surah.number &&
      activeVoice.kind === kind &&
      audioRef.current
    ) {
      try {
        audioRef.current.currentTime = 0;
        const p = audioRef.current.play();
        setActiveVoice((prev) =>
          prev ? { ...prev, status: 'playing', currentTimeSec: 0 } : null
        );
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            startSurahAudio(surah, kind);
          });
        }
        return;
      } catch {
        // fall through to clean restart
      }
    }
    startSurahAudio(surah, kind);
  };

  const renderVoiceControlsBar = (surah: QuranSurahMeta, kind: VoiceKind) => {
    const isThisActive =
      activeVoice !== null &&
      activeVoice.surahNumber === surah.number &&
      activeVoice.kind === kind;

    const mainLabel = kind === 'arabic' ? 'আরবি তিলাওয়াত' : 'বাংলা অর্থ';
    const thisError =
      audioError && audioError.surahNumber === surah.number && audioError.kind === kind
        ? audioError.message
        : null;

    return (
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          {!isThisActive ? (
            <button
              type="button"
              onClick={() => startSurahAudio(surah, kind)}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors bg-emerald-700 hover:bg-emerald-600 text-white"
            >
              <Volume2 className="w-4 h-4" />
              <span>{mainLabel}</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => handleTogglePlayPauseResume(surah, kind)}
                disabled={activeVoice.status === 'loading'}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-75 ${
                  activeVoice.status === 'paused'
                    ? 'bg-amber-600 hover:bg-amber-500 text-white'
                    : 'bg-emerald-700 hover:bg-emerald-600 text-white'
                }`}
              >
                {activeVoice.status === 'loading' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : activeVoice.status === 'playing' ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current" />
                )}
                <span>
                  {activeVoice.status === 'loading'
                    ? 'লোড হচ্ছে...'
                    : activeVoice.status === 'playing'
                      ? 'Pause'
                      : 'Resume'}
                </span>
              </button>

              <button
                type="button"
                onClick={stopAllPlayback}
                className="min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors border border-rose-500/30 bg-rose-950/40 text-rose-300 hover:bg-rose-950/70"
              >
                <Square className="w-3 h-3 fill-current" />
                <span>Stop</span>
              </button>

              <button
                type="button"
                onClick={() => handleRestartFromBeginning(surah, kind)}
                className="min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors border border-white/15 bg-black text-zinc-200 hover:bg-white/10"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>শুরু থেকে</span>
              </button>

              <span className="text-xs font-mono text-zinc-400 px-1">
                {formatDurationBn(activeVoice.currentTimeSec)}
                {activeVoice.durationSec > 0
                  ? ` / ${formatDurationBn(activeVoice.durationSec)}`
                  : ''}
              </span>
            </>
          )}
        </div>

        {thisError && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-rose-300 bg-rose-950/40 border border-rose-500/30 rounded-xl px-3 py-2">
            <span>{thisError}</span>
            <button
              type="button"
              onClick={() => startSurahAudio(surah, kind)}
              className="px-2.5 py-1 rounded-lg bg-rose-700 hover:bg-rose-600 text-white font-semibold inline-flex items-center gap-1 shrink-0"
            >
              <RefreshCw className="w-3 h-3" />
              <span>আবার চেষ্টা</span>
            </button>
          </div>
        )}
      </div>
    );
  };

  if (selectedSurah) {
    const prevSurah = QURAN_SURAHS.find((s) => s.number === selectedSurah.number - 1) ?? null;
    const nextSurah = QURAN_SURAHS.find((s) => s.number === selectedSurah.number + 1) ?? null;
    const isSurahSaved = savedSurahSet.has(selectedSurah.number);
    const isSurahCopied = copiedId === `surah:${selectedSurah.number}`;

    return (
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              stopAllPlayback();
              setSelectedSurah(null);
            }}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#111115] border border-white/10 hover:border-white/25 text-xs sm:text-sm font-medium text-zinc-200 inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4 text-emerald-400" />
            <span>১১৪ সূরার তালিকা</span>
          </button>

          <div className="flex items-center gap-2">
            {prevSurah && (
              <button
                type="button"
                onClick={() => void openSurah(prevSurah)}
                className="min-h-[38px] px-3 rounded-xl bg-[#111115] border border-white/10 text-xs font-medium text-zinc-200 hover:border-white/25 inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>আগের</span>
              </button>
            )}
            {nextSurah && (
              <button
                type="button"
                onClick={() => void openSurah(nextSurah)}
                className="min-h-[38px] px-3 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-medium inline-flex items-center gap-1"
              >
                <span>পরের</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="rounded-2xl bg-[#111115] border border-white/10 p-5 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs text-emerald-400 font-medium">
                সূরা {toBnDigits(selectedSurah.number)} · {selectedSurah.revelationBn} ·{' '}
                {toBnDigits(selectedSurah.ayahCount)} আয়াত
              </p>
              <h1 className="text-xl font-bold text-white mt-0.5">
                সূরা {selectedSurah.nameBn} ({selectedSurah.meaningBn})
              </h1>
            </div>

            <p dir="rtl" lang="ar" className="font-quran text-2xl sm:text-3xl font-bold text-emerald-300">
              {selectedSurah.nameAr}
            </p>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              disabled={loading || ayahs.length === 0}
              onClick={() =>
                void handleCopyFullSurah({
                  id: `surah:${selectedSurah.number}`,
                  nameBn: selectedSurah.nameBn,
                  nameAr: selectedSurah.nameAr,
                  arabicText: arabicFull,
                  pronunciationText: pronunciationFull,
                  meaningText: meaningFull,
                })
              }
              className="min-h-[38px] px-3.5 rounded-xl bg-black border border-white/15 hover:bg-white/10 text-xs font-semibold text-zinc-200 inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              {isSurahCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{isSurahCopied ? 'কপি হয়েছে' : 'কপি'}</span>
            </button>

            <button
              type="button"
              disabled={loading || ayahs.length === 0}
              onClick={() => handleToggleSaveSurah(selectedSurah)}
              className={`min-h-[38px] px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 ${
                isSurahSaved
                  ? 'bg-emerald-700 border-emerald-600 text-white'
                  : 'bg-black border-white/15 text-zinc-200 hover:bg-white/10'
              }`}
            >
              {isSurahSaved ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
              <span>{isSurahSaved ? 'সেভ করা' : 'সেভ'}</span>
            </button>
          </div>
        </div>

        {loading && (
          <div className="rounded-2xl bg-[#111115] border border-white/10 p-8 flex items-center justify-center gap-3 text-sm text-zinc-300">
            <Loader2 className="w-5 h-5 animate-spin text-emerald-400" />
            <span>সূরা {selectedSurah.nameBn} লোড হচ্ছে...</span>
          </div>
        )}

        {error && !loading && (
          <div className="rounded-2xl bg-rose-950/40 border border-rose-500/30 p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-rose-200">{error}</p>
            <button
              type="button"
              onClick={() => void openSurah(selectedSurah)}
              className="min-h-[38px] px-3.5 rounded-xl bg-rose-700 hover:bg-rose-600 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>আবার চেষ্টা</span>
            </button>
          </div>
        )}

        {!loading && ayahs.length > 0 && (
          <div className="rounded-2xl bg-[#111115] border border-white/10 divide-y divide-white/10">
            <section className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-semibold text-emerald-400">১. আরবি সূরা</h2>
                {renderVoiceControlsBar(selectedSurah, 'arabic')}
              </div>
              <p
                dir="rtl"
                lang="ar"
                className="font-quran text-2xl sm:text-3xl leading-[2.4] font-normal text-white text-right"
              >
                {arabicFull}
              </p>
            </section>

            <section className="p-5 space-y-3">
              <h2 className="text-sm font-semibold text-emerald-400">২. বাংলা উচ্চারণ</h2>
              <p className="text-base text-zinc-100 leading-relaxed">{pronunciationFull}</p>
            </section>

            <section className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-semibold text-emerald-400">৩. বাংলা অর্থ</h2>
                {renderVoiceControlsBar(selectedSurah, 'meaning')}
              </div>
              <p className="text-base text-zinc-200 leading-relaxed">{meaningFull}</p>
            </section>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div>
        <h1 className="text-xl font-bold text-white">কুরআন শরীফ</h1>
        <p className="text-xs text-zinc-400 mt-0.5">১১৪টি সূরা · আরবি, বাংলা উচ্চারণ, অর্থ ও অডিও</p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setViewTab('surahs')}
          className={`min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-semibold border transition-colors ${
            viewTab === 'surahs'
              ? 'bg-emerald-700 text-white border-emerald-600'
              : 'bg-[#111115] border-white/10 text-zinc-300 hover:border-white/25'
          }`}
        >
          ১১৪টি সূরা
        </button>

        <button
          type="button"
          onClick={() => setViewTab('saved')}
          className={`min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-semibold border transition-colors ${
            viewTab === 'saved'
              ? 'bg-emerald-700 text-white border-emerald-600'
              : 'bg-[#111115] border-white/10 text-zinc-300 hover:border-white/25'
          }`}
        >
          সেভ করা ({toBnDigits(savedSurahs.length)})
        </button>
      </div>

      {viewTab === 'surahs' && (
        <>
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="সূরার নাম বা নম্বর দিয়ে খুঁজুন..."
              className="w-full min-h-[42px] pl-10 pr-4 rounded-xl bg-[#111115] border border-white/10 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-white/25"
            />
          </div>

          <div className="rounded-2xl bg-[#111115] border border-white/10 divide-y divide-white/10 overflow-hidden">
            {filteredSurahs.length === 0 ? (
              <p className="p-6 text-center text-sm text-zinc-400">কোনো সূরা খুঁজে পাওয়া যায়নি।</p>
            ) : (
              filteredSurahs.map((surah) => (
                <button
                  key={surah.number}
                  type="button"
                  onClick={() => void openSurah(surah)}
                  className="w-full text-left px-4 py-3.5 hover:bg-white/5 transition-colors flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-emerald-950/70 border border-emerald-500/20 text-emerald-300 font-semibold text-xs flex items-center justify-center shrink-0">
                      {toBnDigits(surah.number)}
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-sm font-semibold text-white truncate">সূরা {surah.nameBn}</h2>
                      <p className="text-xs text-zinc-400 truncate mt-0.5">
                        {surah.meaningBn} · {surah.revelationBn} · {toBnDigits(surah.ayahCount)} আয়াত
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span dir="rtl" lang="ar" className="font-quran text-xl font-bold text-emerald-300">
                      {surah.nameAr}
                    </span>
                    <ArrowRight className="w-4 h-4 text-zinc-500" />
                  </div>
                </button>
              ))
            )}
          </div>
        </>
      )}

      {viewTab === 'saved' && (
        <div className="rounded-2xl bg-[#111115] border border-white/10 divide-y divide-white/10 overflow-hidden">
          {savedSurahs.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <Bookmark className="w-7 h-7 text-emerald-400 mx-auto" />
              <p className="text-sm font-semibold text-white">এখনো কোনো সূরা সেভ করা হয়নি</p>
              <p className="text-xs text-zinc-400">সূরা খুলে “সেভ” বাটনে চাপ দিলে এখানে থাকবে।</p>
            </div>
          ) : (
            savedSurahs.map((item) => {
              const isCopied = copiedId === `saved:${item.surahNumber}`;
              const matchedMeta = QURAN_SURAHS.find((s) => s.number === item.surahNumber);

              return (
                <div key={item.surahNumber} className="p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-white">
                        {toBnDigits(item.surahNumber)}. সূরা {item.nameBn} ({item.nameAr})
                      </h3>
                      <p className="text-xs text-zinc-400">
                        {item.revelationBn} · {toBnDigits(item.ayahCount)} আয়াত
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {matchedMeta && (
                        <button
                          type="button"
                          onClick={() => void openSurah(matchedMeta)}
                          className="min-h-[34px] px-3 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold"
                        >
                          খুলুন
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyFullSurah({
                            id: `saved:${item.surahNumber}`,
                            nameBn: item.nameBn,
                            nameAr: item.nameAr,
                            arabicText: item.arabicFull,
                            pronunciationText: item.pronunciationFull,
                            meaningText: item.meaningFull,
                          })
                        }
                        className="min-h-[34px] px-3 rounded-lg border border-white/15 bg-black text-zinc-200 text-xs font-semibold inline-flex items-center gap-1"
                      >
                        {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{isCopied ? 'কপি' : 'কপি'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRemoveSavedSurah(item.surahNumber)}
                        className="min-h-[34px] px-2.5 rounded-lg border border-rose-500/30 text-rose-300 hover:bg-rose-950/40 text-xs"
                        aria-label="মুছুন"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

