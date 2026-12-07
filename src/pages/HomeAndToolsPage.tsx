import React from 'react';
import {
  ArrowRight,
  BookOpen,
  BookOpenCheck,
  GraduationCap,
  MessageSquareText,
  MoonStar,
} from 'lucide-react';
import { useUiLanguage } from '../contexts/UiLanguageContext';
import { HomeInfoAndFooter } from './PublicInfoPages';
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
  icon: React.FC<{ className?: string }>;
  accentClass: string;
}

export const TOOL_DIRECTORY: ToolDirectoryItem[] = [
  {
    id: 'quran',
    page: 'quran',
    titleEn: 'Quran Sharif',
    titleBn: 'কুরআন শরীফ',
    subtitleEn: '114 Surahs — Arabic, Pronunciation, Meaning & Audio',
    subtitleBn: '১১৪টি সূরা — আরবি, বাংলা উচ্চারণ, অর্থ ও অডিও',
    icon: BookOpen,
    accentClass: 'text-emerald-400',
  },
  {
    id: 'islamic_choto_kaj',
    page: 'islamic_choto_kaj',
    titleEn: 'Islamic Choto Kaj',
    titleBn: 'ইসলামিক ছোট কাজ',
    subtitleEn: 'Daily Small Duas & Islamic General Knowledge',
    subtitleBn: 'দৈনন্দিন ছোট দোয়া ও ইসলামিক সাধারণ জ্ঞান',
    icon: MoonStar,
    accentClass: 'text-emerald-300',
  },
  {
    id: 'assistant',
    page: 'assistant',
    titleEn: 'AI Chat Assistant',
    titleBn: 'AI চ্যাট সহকারী',
    subtitleEn: 'Chat, Voice, Photo & File AI',
    subtitleBn: 'চ্যাট, ভয়েস, ছবি ও ফাইল AI',
    icon: MessageSquareText,
    accentClass: 'text-blue-400',
  },
  {
    id: 'education',
    page: 'education',
    titleEn: 'School (Class 6 to HSC)',
    titleBn: 'স্কুল (Class 6 to HSC)',
    subtitleEn: 'Class 6 to HSC Study Help',
    subtitleBn: 'ক্লাস ৬ থেকে HSC পর্যন্ত পড়াশোনা',
    icon: GraduationCap,
    accentClass: 'text-sky-400',
  },
  {
    id: 'study_tools',
    page: 'study_tools',
    titleEn: 'Study Tools',
    titleBn: 'পড়াশোনা টুলস',
    subtitleEn: 'Photo Math, Model Test, Notes & PDF',
    subtitleBn: 'ছবিতে অংক, মডেল টেস্ট ও নোট',
    icon: BookOpenCheck,
    accentClass: 'text-purple-400',
  },
  {
    id: 'qawmi',
    page: 'qawmi',
    titleEn: 'Qawmi Madrasah',
    titleBn: 'কওমি মাদ্রাসা',
    subtitleEn: 'Noorani to Dawra-e-Hadith',
    subtitleBn: 'নূরানী থেকে দাওরায়ে হাদিস',
    icon: BookOpen,
    accentClass: 'text-teal-400',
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

export const HomeView: React.FC<HomeViewProps> = ({ onNavigate }) => {
  const { uiLang, t } = useUiLanguage();

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-lg sm:text-xl font-bold text-white">
          {t('Sathi AI Features', 'Sathi AI ফিচারসমূহ')}
        </h1>
      </div>

      <section
        aria-label="Sathi AI Features"
        className="rounded-2xl bg-[#111115] border border-white/10 divide-y divide-white/10 overflow-hidden"
      >
        {TOOL_DIRECTORY.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.page)}
              className="w-full text-left px-4 py-3.5 hover:bg-white/5 transition-colors flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Icon className={`w-5 h-5 shrink-0 ${item.accentClass}`} />
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-white truncate">
                    {uiLang === 'bn' ? item.titleBn : item.titleEn}
                  </h2>
                  <p className="text-xs text-zinc-400 truncate mt-0.5">
                    {uiLang === 'bn' ? item.subtitleBn : item.subtitleEn}
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-zinc-500 shrink-0" />
            </button>
          );
        })}
      </section>

      <HomeInfoAndFooter onNavigatePage={(page) => onNavigate(page)} />
    </div>
  );
};

interface AllToolsViewProps {
  onNavigate: (page: AppPage) => void;
  aiFeatures?: AiFeatureFlags;
}

export const AllToolsView: React.FC<AllToolsViewProps> = ({ onNavigate }) => {
  const { uiLang, t } = useUiLanguage();

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <h1 className="text-lg sm:text-xl font-bold text-white">
        {t('Sathi AI Features', 'Sathi AI ফিচারসমূহ')}
      </h1>

      <div className="rounded-2xl bg-[#111115] border border-white/10 divide-y divide-white/10 overflow-hidden">
        {TOOL_DIRECTORY.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.page)}
              className="w-full text-left px-4 py-3.5 hover:bg-white/5 transition-colors flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Icon className={`w-5 h-5 shrink-0 ${item.accentClass}`} />
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-white truncate">
                    {uiLang === 'bn' ? item.titleBn : item.titleEn}
                  </h2>
                  <p className="text-xs text-zinc-400 truncate mt-0.5">
                    {uiLang === 'bn' ? item.subtitleBn : item.subtitleEn}
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-zinc-500 shrink-0" />
            </button>
          );
        })}
      </div>
    </div>
  );
};
