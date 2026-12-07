import React, { useState } from 'react';
import {
  CheckCircle2,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { ClassCurriculumData } from '../data/educationCatalog';

interface ClassStudyKitPanelProps {
  curriculum: ClassCurriculumData;
  onTriggerAiPrompt: (promptText: string, modeLabel: string) => void;
  disabled?: boolean;
}

type KitTab = 'books' | 'suggestions' | 'model_test' | 'notes';

export const ClassStudyKitPanel: React.FC<ClassStudyKitPanelProps> = ({
  curriculum,
  onTriggerAiPrompt,
  disabled = false,
}) => {
  const [activeTab, setActiveTab] = useState<KitTab>('books');
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [noteTopic, setNoteTopic] = useState('');

  const handleSelectOption = (qIndex: number, optIndex: number) => {
    setSelectedAnswers((prev) => ({ ...prev, [qIndex]: optIndex }));
  };

  return (
    <div className="rounded-2xl bg-[#111115] border border-white/10 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm sm:text-base font-bold text-white">
          {curriculum.nameBn} — বই, সাজেশন, মডেল টেস্ট ও নোট
        </h2>
      </div>

      {/* Simple 4 Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {(
          [
            { id: 'books', label: 'বই ও অধ্যায়' },
            { id: 'suggestions', label: 'সাজেশন' },
            { id: 'model_test', label: 'মডেল টেস্ট' },
            { id: 'notes', label: 'নোট' },
          ] as { id: KitTab; label: string }[]
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold border transition-colors ${
                active
                  ? 'bg-emerald-700 text-white border-emerald-600'
                  : 'bg-black text-zinc-300 border-white/10 hover:border-white/25'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Books */}
      {activeTab === 'books' && (
        <div className="divide-y divide-white/10 border border-white/10 rounded-xl overflow-hidden">
          {curriculum.books.map((book) => (
            <div key={book.title} className="p-4 bg-black/50 space-y-2">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold text-white">{book.title}</h3>
                  <p className="text-xs text-zinc-400 mt-0.5">{book.summary}</p>
                </div>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() =>
                    onTriggerAiPrompt(
                      `${curriculum.nameBn} শ্রেণির "${book.title}" বইটির মূল বিষয় ও গুরুত্বপূর্ণ অধ্যায়গুলো সহজ বাংলায় বুঝিয়ে দাও।`,
                      'বই ও অধ্যায়'
                    )
                  }
                  className="px-3 py-1.5 min-h-[34px] rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>সহজ বাংলায় বুঝুন</span>
                </button>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                অধ্যায়: {book.chapters.join(' · ')}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Tab 2: Suggestions */}
      {activeTab === 'suggestions' && (
        <div className="space-y-3">
          <div className="divide-y divide-white/10 border border-white/10 rounded-xl overflow-hidden">
            {curriculum.suggestions.map((sug, i) => (
              <div key={i} className="p-3.5 bg-black/50 text-xs sm:text-sm text-zinc-200 leading-relaxed">
                <span className="font-semibold text-emerald-400 mr-1.5">{i + 1}.</span>
                {sug}
              </div>
            ))}
          </div>

          <button
            type="button"
            disabled={disabled}
            onClick={() =>
              onTriggerAiPrompt(
                `${curriculum.nameBn} পরীক্ষার জন্য গুরুত্বপূর্ণ অধ্যায়, প্রশ্ন ও উত্তরসহ পূর্ণাঙ্গ সাজেশন সহজ বাংলায় তৈরি করে দাও।`,
                'সাজেশন'
              )
            }
            className="w-full min-h-[42px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            <span>AI দিয়ে সাজেশন তৈরি করুন</span>
          </button>
        </div>
      )}

      {/* Tab 3: Interactive Model Test */}
      {activeTab === 'model_test' && (
        <div className="space-y-3">
          {curriculum.modelTests.map((mcq, qIdx) => {
            const chosen = selectedAnswers[qIdx];
            const answered = chosen !== undefined;
            return (
              <div
                key={qIdx}
                className="p-4 rounded-xl bg-black/50 border border-white/10 space-y-3"
              >
                <p className="text-xs sm:text-sm font-semibold text-white">
                  প্রশ্ন {qIdx + 1}: {mcq.question}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {mcq.options.map((opt, oIdx) => {
                    const isPicked = chosen === oIdx;
                    const isRight = mcq.correctIndex === oIdx;
                    let cls =
                      'bg-[#111115] border-white/10 text-zinc-200 hover:border-white/25';
                    if (answered) {
                      if (isRight) {
                        cls = 'bg-emerald-950/60 border-emerald-500 text-emerald-200 font-semibold';
                      } else if (isPicked) {
                        cls = 'bg-rose-950/60 border-rose-500 text-rose-200';
                      }
                    }
                    return (
                      <button
                        key={oIdx}
                        type="button"
                        onClick={() => handleSelectOption(qIdx, oIdx)}
                        className={`min-h-[40px] px-3 py-2 rounded-xl border text-left text-xs transition-colors flex items-center justify-between gap-2 ${cls}`}
                      >
                        <span>{opt}</span>
                        {answered && isRight && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        )}
                        {answered && isPicked && !isRight && (
                          <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
                {answered && (
                  <p className="text-xs text-zinc-300 pt-1">
                    <span className="font-semibold text-emerald-400">ব্যাখ্যা: </span>
                    {mcq.explanation}
                  </p>
                )}
              </div>
            );
          })}

          <button
            type="button"
            disabled={disabled}
            onClick={() =>
              onTriggerAiPrompt(
                `${curriculum.nameBn} শ্রেণির জন্য ১০টি প্রশ্ন ও উত্তরসহ একটি মডেল টেস্ট সহজ বাংলায় তৈরি করো।`,
                'মডেল টেস্ট'
              )
            }
            className="w-full min-h-[42px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            <span>নতুন মডেল টেস্ট তৈরি করুন</span>
          </button>
        </div>
      )}

      {/* Tab 4: Simple Notes */}
      {activeTab === 'notes' && (
        <div className="space-y-3">
          <div className="divide-y divide-white/10 border border-white/10 rounded-xl overflow-hidden">
            {curriculum.quickNotes.map((note) => (
              <div key={note.title} className="p-4 bg-black/50 space-y-1">
                <h3 className="text-xs sm:text-sm font-semibold text-emerald-400">{note.title}</h3>
                <p className="text-xs text-zinc-300 leading-relaxed">{note.content}</p>
              </div>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={noteTopic}
              onChange={(e) => setNoteTopic(e.target.value)}
              placeholder="কোন কিতাব বা অধ্যায়ের নোট প্রয়োজন?"
              className="flex-1 min-h-[40px] px-3 rounded-xl bg-black border border-white/15 text-xs sm:text-sm text-white placeholder-zinc-500"
            />
            <button
              type="button"
              disabled={disabled || !noteTopic.trim()}
              onClick={() =>
                onTriggerAiPrompt(
                  `${curriculum.nameBn} — "${noteTopic.trim()}" বিষয়ের ওপর সহজ বাংলায় নোট তৈরি করে দাও।`,
                  'নোট'
                )
              }
              className="min-h-[40px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 text-white text-xs font-semibold shrink-0"
            >
              নোট বানান
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
