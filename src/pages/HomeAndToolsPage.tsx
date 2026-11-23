import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  BookOpenCheck,
  GraduationCap,
  MessageSquareText,
  MoonStar,
  Search,
} from 'lucide-react';
import { useUiLanguage } from '../contexts/UiLanguageContext';
import type {
  AiFeatureFlags,
  AppPage,
  HistoryItem,
  QuotaState,
  SubscriptionState,
  UserProfile,
} from '../types';

export interface ToolDirectoryItem {
  id: string;
  page: AppPage;
  titleEn: string;
  titleBn: string;
  subtitleEn: string;
  subtitleBn: string;
  categoryKey: 'edu_career' | 'islamic';
  categoryEn: string;
  categoryBn: string;
  icon: React.FC<{ className?: string }>;
  accentClass: string;
  gradient: string;
  arrowClass: string;
  featureKey?: keyof AiFeatureFlags;
}

// ONLY the 7 preserved features requested
export const TOOL_DIRECTORY: ToolDirectoryItem[] = [
  {
    id: 'quran',
    page: 'quran',
    titleEn: '1. Quran Sharif (114 Surahs)',
    titleBn: '১. কুরআন শরীফ',
    subtitleEn: '114 Surahs, Arabic Ayat, Bengali Pronunciation, Bengali Meaning · Copy & Save',
    subtitleBn: '১১৪টি সূরা, আরবি আয়াত, বাংলা উচ্চারণ, বাংলা অর্থ · কপি ও সেভ',
    categoryKey: 'islamic',
    categoryEn: 'Quran & Islam',
    categoryBn: 'কুরআন ও ইসলাম',
    icon: BookOpen,
    accentClass: 'bg-emerald-950/70 text-emerald-300',
    gradient: 'bg-gradient-to-r from-green-600 to-emerald-700 text-white',
    arrowClass: 'text-green-100',
  },
  {
    id: 'assistant',
    page: 'assistant',
    featureKey: 'generalChatEnabled',
    titleEn: '2. AI Chat Assistant',
    titleBn: '২. AI চ্যাট সহকারী',
    subtitleEn: 'Stories, poems, CVs, job Q&A, voice, file reading & image creation/editing',
    subtitleBn: 'গল্প, কবিতা, CV, চাকরির প্রশ্নোত্তর, ভয়েস ও ছবি দিয়ে যেকোনো কথা বলুন',
    categoryKey: 'edu_career',
    categoryEn: 'AI Chat',
    categoryBn: 'AI চ্যাট',
    icon: MessageSquareText,
    accentClass: 'bg-blue-950/70 text-blue-300',
    gradient: 'bg-gradient-to-r from-blue-700 to-blue-800 text-white',
    arrowClass: 'text-blue-200',
  },
  {
    id: 'education',
    page: 'education',
    featureKey: 'educationEnabled',
    titleEn: '3. School (Class 6 to HSC)',
    titleBn: '৩. স্কুল',
    subtitleEn: 'Only Class 6 to HSC',
    subtitleBn: 'শুধু ক্লাস ৬ থেকে HSC',
    categoryKey: 'edu_career',
    categoryEn: 'Education',
    categoryBn: 'শিক্ষা',
    icon: GraduationCap,
    accentClass: 'bg-sky-950/70 text-sky-300',
    gradient: 'bg-gradient-to-r from-sky-500 to-blue-500 text-white',
    arrowClass: 'text-sky-100',
  },
  {
    id: 'study_tools',
    page: 'study_tools',
    featureKey: 'educationEnabled',
    titleEn: '4. Study Tools',
    titleBn: '৪. পড়াশোনা টুলস',
    subtitleEn: 'Photo math, SSC/HSC suggestions, model tests, note maker + PDF, voice, simple Bangla',
    subtitleBn: 'ছবি তুলে অংক, SSC/HSC সাজেশন, মডেল টেস্ট, নোট মেকার + PDF, ভয়েস প্রশ্ন, সহজ বাংলা',
    categoryKey: 'edu_career',
    categoryEn: 'Education',
    categoryBn: 'শিক্ষা',
    icon: BookOpenCheck,
    accentClass: 'bg-purple-950/70 text-purple-300',
    gradient: 'bg-gradient-to-r from-purple-600 to-violet-700 text-white',
    arrowClass: 'text-purple-200',
  },
  {
    id: 'qawmi',
    page: 'qawmi',
    featureKey: 'educationEnabled',
    titleEn: '5. Qawmi Madrasah',
    titleBn: '৫. কওমি মাদ্রাসা',
    subtitleEn: 'Nurani to Dawra-e-Hadith',
    subtitleBn: 'নূরানী থেকে দাওরায়ে হাদিস',
    categoryKey: 'islamic',
    categoryEn: 'Madrasah',
    categoryBn: 'মাদ্রাসা',
    icon: BookOpen,
    accentClass: 'bg-emerald-950/70 text-emerald-300',
    gradient: 'bg-gradient-to-r from-emerald-600 to-green-700 text-white',
    arrowClass: 'text-emerald-200',
  },
  {
    id: 'alia',
    page: 'alia',
    featureKey: 'educationEnabled',
    titleEn: '6. Alia Madrasah',
    titleBn: '৬. আলিয়া মাদ্রাসা',
    subtitleEn: 'Ebtedayi to Kamil',
    subtitleBn: 'ইবতেদায়ী থেকে কামিল',
    categoryKey: 'islamic',
    categoryEn: 'Madrasah',
    categoryBn: 'মাদ্রাসা',
    icon: BookOpen,
    accentClass: 'bg-teal-950/70 text-teal-300',
    gradient: 'bg-gradient-to-r from-teal-500 to-cyan-600 text-white',
    arrowClass: 'text-teal-100',
  },
  {
    id: 'islamic',
    page: 'islamic',
    featureKey: 'educationEnabled',
    titleEn: '7. Islam & Hafez',
    titleBn: '৭. ইসলাম ও হাফেজ',
    subtitleEn: 'Hafez tracker, Quran, Hadith, Dua & Prayer Times',
    subtitleBn: 'হাফেজ ট্র্যাকার, কোরআন, হাদিস, দোয়া, নামাজের সময়',
    categoryKey: 'islamic',
    categoryEn: 'Quran & Islam',
    categoryBn: 'কুরআন ও ইসলাম',
    icon: MoonStar,
    accentClass: 'bg-indigo-950/70 text-indigo-300',
    gradient: 'bg-gradient-to-r from-indigo-900 to-purple-950 text-white',
    arrowClass: 'text-indigo-200',
  },
];

interface HomeViewProps {
  user: UserProfile;
  subscription: SubscriptionState;
  quota: QuotaState;
  history: HistoryItem[];
  aiFeatures?: AiFeatureFlags;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onNavigate: (page: AppPage) => void;
  onQuickEducationAsk?: (question: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  onNavigate,
}) => {
  const { uiLang, t } = useUiLanguage();

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-lg sm:text-xl font-bold text-white">
          {t('Core Features', 'মূল সেবাসমূহ')}
        </h1>
        <button
          type="button"
          onClick={() => onNavigate('assistant')}
          className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors"
        >
          {t('Open AI Chat', 'AI চ্যাটে যান')}
        </button>
      </div>

      {/* ONLY the 7 Main Stacked Color-Coded Buttons */}
      <section aria-label="প্রধান সেবাসমূহ" className="flex flex-col gap-3">
        {TOOL_DIRECTORY.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onNavigate(card.page)}
              className={`w-full text-left p-4 sm:p-5 rounded-2xl shadow-md hover:opacity-95 transition-all flex items-center justify-between gap-4 ${card.gradient}`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <Icon className="w-6 h-6 text-white" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base sm:text-lg font-bold leading-snug">
                    {uiLang === 'bn' ? card.titleBn : card.titleEn}
                  </h2>
                  <p className="text-xs sm:text-sm text-white/90 mt-0.5 leading-relaxed">
                    {uiLang === 'bn' ? card.subtitleBn : card.subtitleEn}
                  </p>
                </div>
              </div>
              <ArrowRight className={`w-5 h-5 shrink-0 ${card.arrowClass}`} />
            </button>
          );
        })}
      </section>
    </div>
  );
};

interface AllToolsViewProps {
  onNavigate: (page: AppPage) => void;
  aiFeatures?: AiFeatureFlags;
}

export const AllToolsView: React.FC<AllToolsViewProps> = ({ onNavigate }) => {
  const { uiLang, t } = useUiLanguage();
  const [search, setSearch] = useState('');

  const filtered = TOOL_DIRECTORY.filter((tool) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      tool.titleEn.toLowerCase().includes(q) ||
      tool.titleBn.toLowerCase().includes(q) ||
      tool.subtitleEn.toLowerCase().includes(q) ||
      tool.subtitleBn.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold text-white">
        {t('Core Features', 'মূল সেবাসমূহ')}
      </h1>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('Search features...', 'সেবা খুঁজুন...')}
          className="w-full min-h-[42px] pl-10 pr-4 rounded-xl bg-[#121215] border border-white/10 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-blue-500"
        />
      </div>

      <div className="flex flex-col gap-3">
        {filtered.map((tool) => {
          const Icon = tool.icon;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => onNavigate(tool.page)}
              className={`w-full text-left p-4 rounded-2xl flex items-center justify-between gap-4 ${tool.gradient}`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5 text-white" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-bold">{uiLang === 'bn' ? tool.titleBn : tool.titleEn}</h2>
                  <p className="text-xs text-white/90 mt-0.5">
                    {uiLang === 'bn' ? tool.subtitleBn : tool.subtitleEn}
                  </p>
                </div>
              </div>
              <ArrowRight className={`w-4 h-4 shrink-0 ${tool.arrowClass}`} />
            </button>
          );
        })}
      </div>
    </div>
  );
};
