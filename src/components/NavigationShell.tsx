import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  BookOpenCheck,
  Briefcase,
  Check,
  ChevronDown,
  ChevronRight,
  Cpu,
  Crown,
  Film,
  GraduationCap,
  HeartPulse,
  HelpCircle,
  History,
  Home,
  Image as ImageIcon,
  Languages,
  LayoutGrid,
  LogOut,
  Mail,
  Megaphone,
  Menu,
  MessageSquare,
  MessageSquareText,
  MoonStar,
  MoreVertical,
  Pencil,
  Pin,
  Search,
  Settings,
  ShieldCheck,
  SquarePen,
  Trash2,
  User,
  Volume2,
  WifiOff,
  Wrench,
  X,
} from 'lucide-react';
import { useUiLanguage, type UiLang } from '../contexts/UiLanguageContext';
import { LanguageSelector } from './LanguageSelector';
import { PWAInstallButton } from './PWAInstallButton';
import type {
  AppPage,
  AppSettingsConfig,
  ChatConversation,
  GeminiModelId,
  GeminiModelOption,
  QuotaState,
  ResponseLanguageCode,
  SubscriptionState,
  UserAccountStatus,
  UserProfile,
} from '../types';

interface NavigationShellProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  user: UserProfile;
  accountStatus?: UserAccountStatus;
  subscription: SubscriptionState;
  quota: QuotaState;
  appSettings?: AppSettingsConfig;
  isAdminAuthenticated?: boolean;
  onSecretAdminTrigger?: () => void;
  uiLang: UiLang;
  onToggleUiLang: (lang: UiLang) => void;
  responseLanguage: ResponseLanguageCode;
  onChangeLanguage: (lang: ResponseLanguageCode) => void;
  activeModel: GeminiModelId;
  availableModels: GeminiModelOption[];
  onSwitchModel: (modelId: GeminiModelId) => Promise<void> | void;
  isOnline?: boolean;
  conversations?: ChatConversation[];
  activeConversationId?: string | null;
  onSelectConversation?: (id: string | null) => void;
  onConversationsChange?: (conversations: ChatConversation[]) => void;
  onNewChat?: () => Promise<void> | void;
  autoSpeak?: boolean;
  onToggleAutoSpeak?: () => void;
  onLogout?: () => Promise<void> | void;
  children: React.ReactNode;
}

export const SIDEBAR_NAV_ITEMS: {
  id: AppPage;
  labelEn: string;
  labelBn: string;
  icon: React.FC<{ className?: string }>;
  group: 'core' | 'tools' | 'account';
}[] = [
  { id: 'home', labelEn: 'Home', labelBn: 'হোম', icon: Home, group: 'core' },
  {
    id: 'assistant',
    labelEn: 'AI General Chat',
    labelBn: 'এআই চ্যাট সহকারী',
    icon: MessageSquareText,
    group: 'core',
  },
  { id: 'tools', labelEn: 'All AI Tools', labelBn: 'সকল এআই টুলস', icon: LayoutGrid, group: 'core' },
  {
    id: 'education',
    labelEn: 'School (SSC/HSC)',
    labelBn: 'স্কুল (SSC / HSC)',
    icon: GraduationCap,
    group: 'tools',
  },
  {
    id: 'study_tools',
    labelEn: 'Study Tools',
    labelBn: 'পড়াশোনা টুলস',
    icon: BookOpenCheck,
    group: 'tools',
  },
  {
    id: 'qawmi',
    labelEn: 'Qawmi Madrasah',
    labelBn: 'কওমি মাদ্রাসা',
    icon: BookOpen,
    group: 'tools',
  },
  {
    id: 'alia',
    labelEn: 'Alia Madrasah',
    labelBn: 'আলিয়া মাদ্রাসা',
    icon: BookOpen,
    group: 'tools',
  },
  {
    id: 'islamic',
    labelEn: 'Islam & Hafez',
    labelBn: 'ইসলাম ও হাফেজ',
    icon: MoonStar,
    group: 'tools',
  },
  {
    id: 'quran',
    labelEn: 'Quran Sharif',
    labelBn: 'কুরআন শরীফ',
    icon: BookOpen,
    group: 'tools',
  },
  { id: 'jobs', labelEn: 'Global Jobs', labelBn: 'বিদেশে চাকরি', icon: Briefcase, group: 'tools' },
  {
    id: 'health',
    labelEn: 'Health Assistant',
    labelBn: 'স্বাস্থ্য সহকারী',
    icon: HeartPulse,
    group: 'tools',
  },
  {
    id: 'social',
    labelEn: 'Social Media AI',
    labelBn: 'সোশ্যাল মিডিয়া AI',
    icon: Megaphone,
    group: 'tools',
  },
  { id: 'video', labelEn: 'Flow AI Video', labelBn: 'ভিডিও স্টুডিও', icon: Film, group: 'tools' },
  {
    id: 'photo',
    labelEn: 'AI Image & Photo',
    labelBn: 'ফটো ও ইমেজ স্টুডিও',
    icon: ImageIcon,
    group: 'tools',
  },
  {
    id: 'subscription',
    labelEn: 'Subscription',
    labelBn: 'সাবস্ক্রিপশন',
    icon: Crown,
    group: 'account',
  },
  { id: 'history', labelEn: 'History', labelBn: 'ইতিহাস', icon: History, group: 'account' },
  { id: 'profile', labelEn: 'Profile', labelBn: 'প্রোফাইল', icon: User, group: 'account' },
];

export const CORE_SEVEN_FEATURES: {
  id: AppPage;
  labelEn: string;
  labelBn: string;
  subtitleEn: string;
  subtitleBn: string;
  icon: React.FC<{ className?: string }>;
  accentClass: string;
}[] = [
  {
    id: 'quran',
    labelEn: 'Quran Sharif',
    labelBn: 'কুরআন শরীফ',
    subtitleEn: '114 Surahs · Audio & Meaning',
    subtitleBn: '১১৪টি সূরা · তিলাওয়াত ও অর্থ',
    icon: BookOpen,
    accentClass: 'text-emerald-400',
  },
  {
    id: 'assistant',
    labelEn: 'AI Chat Assistant',
    labelBn: 'AI চ্যাট সহকারী',
    subtitleEn: 'Chat, Voice, Photo & File AI',
    subtitleBn: 'বাংলা ও ইংরেজি AI চ্যাট',
    icon: MessageSquareText,
    accentClass: 'text-blue-400',
  },
  {
    id: 'education',
    labelEn: 'School (Class 6 to HSC)',
    labelBn: 'স্কুল (Class 6 to HSC)',
    subtitleEn: 'SSC, HSC & Class 6–8 Study',
    subtitleBn: 'ক্লাস ৬ থেকে HSC পর্যন্ত',
    icon: GraduationCap,
    accentClass: 'text-sky-400',
  },
  {
    id: 'study_tools',
    labelEn: 'Study Tools',
    labelBn: 'পড়াশোনা টুলস',
    subtitleEn: 'Photo Math, Model Test & PDF Notes',
    subtitleBn: 'ছবিতে অংক, মডেল টেস্ট ও নোট',
    icon: BookOpenCheck,
    accentClass: 'text-purple-400',
  },
  {
    id: 'qawmi',
    labelEn: 'Qawmi Madrasah',
    labelBn: 'কওমি মাদ্রাসা',
    subtitleEn: 'Noorani to Dawra-e-Hadith',
    subtitleBn: 'নূরানী থেকে দাওরায়ে হাদিস',
    icon: BookOpen,
    accentClass: 'text-emerald-300',
  },
  {
    id: 'alia',
    labelEn: 'Alia Madrasah',
    labelBn: 'আলিয়া মাদ্রাসা',
    subtitleEn: 'Ebtedayi to Kamil',
    subtitleBn: 'ইবতেদায়ী থেকে কামিল',
    icon: BookOpen,
    accentClass: 'text-teal-400',
  },
  {
    id: 'islamic',
    labelEn: 'Islam & Hafez',
    labelBn: 'ইসলাম ও হাফেজ',
    subtitleEn: 'Hifz Tracker, Hadith, Dua & Prayer',
    subtitleBn: 'হাফেজ ট্র্যাকার, হাদিস, দোয়া ও নামাজ',
    icon: MoonStar,
    accentClass: 'text-indigo-400',
  },
];

export const NavigationShell: React.FC<NavigationShellProps> = ({
  currentPage,
  onNavigate,
  user,
  accountStatus = 'active',
  subscription,
  quota,
  appSettings,
  isAdminAuthenticated = false,
  onSecretAdminTrigger,
  uiLang,
  onToggleUiLang,
  responseLanguage,
  onChangeLanguage,
  activeModel,
  availableModels,
  onSwitchModel,
  isOnline = true,
  conversations = [],
  activeConversationId = null,
  onSelectConversation,
  onConversationsChange,
  onNewChat,
  autoSpeak = false,
  onToggleAutoSpeak,
  onLogout,
  children,
}) => {
  const { t } = useUiLanguage();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'general' | 'help'>('general');
  const [toolsExpanded, setToolsExpanded] = useState(false);
  const [chatSearch, setChatSearch] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [busyConvId, setBusyConvId] = useState<string | null>(null);
  const [switchingModel, setSwitchingModel] = useState(false);
  const [modelError, setModelError] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const menuRef = useRef<HTMLDivElement | null>(null);
  const tapTimestampsRef = useRef<number[]>([]);

  const remainingToday = Math.max(0, quota.dailyLimit - quota.usedToday);
  const remainingMonthly = Math.max(0, quota.monthlyLimit - quota.monthlyUsed);

  const canSwitchModel =
    isAdminAuthenticated || (appSettings?.aiSettings?.allowUserModelSwitch ?? true);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointer = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handlePointer);
    return () => window.removeEventListener('mousedown', handlePointer);
  }, [menuOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setDrawerOpen(false);
        setSettingsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleBrandClick = () => {
    const now = Date.now();
    const recent = [...tapTimestampsRef.current.filter((ts) => now - ts < 3500), now];
    tapTimestampsRef.current = recent;
    if (recent.length >= 5 && onSecretAdminTrigger) {
      tapTimestampsRef.current = [];
      onSecretAdminTrigger();
      return;
    }
    if (recent.length === 1 && currentPage !== 'assistant') {
      onNavigate('assistant');
    }
  };

  const handleCreateNewChat = async () => {
    setDrawerOpen(false);
    setMenuOpen(false);
    if (onNewChat) {
      await onNewChat();
    } else {
      onSelectConversation?.(null);
      onNavigate('assistant');
    }
  };

  const handleOpenConversation = (convId: string) => {
    onSelectConversation?.(convId);
    if (currentPage !== 'assistant') {
      onNavigate('assistant');
    }
    setDrawerOpen(false);
  };

  const handleTogglePin = async (conv: ChatConversation) => {
    if (busyConvId) return;
    setBusyConvId(conv.id);
    try {
      const res = await fetch(`/api/conversations/${conv.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pinned: !conv.pinned }),
      });
      const data = (await res.json()) as { conversations?: ChatConversation[] };
      if (res.ok && data.conversations) {
        onConversationsChange?.(data.conversations);
      }
    } catch {
      // ignore network error
    } finally {
      setBusyConvId(null);
    }
  };

  const handleSaveRename = async (convId: string) => {
    const title = renameDraft.trim();
    if (!title) {
      setRenamingId(null);
      return;
    }
    setBusyConvId(convId);
    try {
      const res = await fetch(`/api/conversations/${convId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
      });
      const data = (await res.json()) as { conversations?: ChatConversation[] };
      if (res.ok && data.conversations) {
        onConversationsChange?.(data.conversations);
      }
    } catch {
      // ignore
    } finally {
      setBusyConvId(null);
      setRenamingId(null);
    }
  };

  const handleDeleteConversation = async (convId: string) => {
    if (busyConvId) return;
    setBusyConvId(convId);
    try {
      const res = await fetch(`/api/conversations/${convId}`, { method: 'DELETE' });
      const data = (await res.json()) as { conversations?: ChatConversation[] };
      if (res.ok && data.conversations) {
        onConversationsChange?.(data.conversations);
        if (activeConversationId === convId) {
          onSelectConversation?.(data.conversations[0]?.id ?? null);
        }
      }
    } catch {
      // ignore
    } finally {
      setBusyConvId(null);
    }
  };

  const handleModelSelect = async (modelId: GeminiModelId) => {
    if (switchingModel || modelId === activeModel) return;
    setSwitchingModel(true);
    setModelError(null);
    try {
      await onSwitchModel(modelId);
    } catch (err) {
      setModelError(err instanceof Error ? err.message : t('Failed to switch model.', 'মডেল পরিবর্তন ব্যর্থ।'));
    } finally {
      setSwitchingModel(false);
    }
  };

  const handleOpenSettings = (tab: 'general' | 'help' = 'general') => {
    setSettingsTab(tab);
    setMenuOpen(false);
    setDrawerOpen(false);
    setSettingsOpen(true);
  };

  const handleLogoutClick = async () => {
    if (!onLogout || loggingOut) return;
    setLoggingOut(true);
    setMenuOpen(false);
    setDrawerOpen(false);
    try {
      await onLogout();
    } finally {
      setLoggingOut(false);
    }
  };

  const filteredConversations = useMemo(() => {
    const q = chatSearch.trim().toLowerCase();
    const list = q
      ? conversations.filter(
          (c) =>
            c.title.toLowerCase().includes(q) ||
            c.messages.some((m) => m.text.toLowerCase().includes(q))
        )
      : conversations;

    return [...list].sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) {
        return a.pinned ? -1 : 1;
      }
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [conversations, chatSearch]);

  const extraToolItems = useMemo(
    () =>
      SIDEBAR_NAV_ITEMS.filter(
        (i) =>
          i.group === 'tools' &&
          !CORE_SEVEN_FEATURES.some((core) => core.id === i.id)
      ),
    []
  );

  const isChatScreen = currentPage === 'assistant';

  return (
    <div
      className={`${
        isChatScreen ? 'h-[100dvh] overflow-hidden' : 'min-h-screen'
      } flex flex-col bg-black text-white`}
    >
      {/* Minimal ChatGPT-Style Top Navigation Bar */}
      <header className="shrink-0 sticky top-0 z-30 h-14 bg-black/95 backdrop-blur-md border-b border-white/10">
        <div className="h-full px-2 sm:px-4 flex items-center justify-between gap-2">
          {/* Left: Hamburger Menu + Brand Title & Logo */}
          <div className="flex items-center gap-1 sm:gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={t('Open menu', 'মেনু খুলুন')}
              className="w-11 h-11 rounded-xl flex items-center justify-center text-zinc-200 hover:text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 transition-colors shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={handleBrandClick}
              className="inline-flex items-center gap-2 py-1.5 px-1.5 rounded-xl text-white font-semibold tracking-tight whitespace-nowrap shrink-0 select-none touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <img
                src="/sathi-logo.png"
                alt="Sathi AI BD"
                className="w-7 h-7 rounded-lg object-cover border border-white/10 shrink-0"
              />
              <span className="text-[15px] sm:text-base font-semibold">Sathi AI BD</span>
            </button>
          </div>

          {/* Right: Install App (when prompt ready) + New Chat + Three-Dot Menu */}
          <div className="flex items-center gap-0.5 shrink-0">
            <PWAInstallButton variant="compact" onlyWhenPromptAvailable />

            <button
              type="button"
              onClick={() => void handleCreateNewChat()}
              aria-label={t('New Chat', 'নতুন চ্যাট')}
              title={t('New Chat', 'নতুন চ্যাট')}
              className="w-11 h-11 rounded-xl flex items-center justify-center text-zinc-200 hover:text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 transition-colors"
            >
              <SquarePen className="w-5 h-5" />
            </button>

            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-label={t('More options', 'আরও অপশন')}
                aria-expanded={menuOpen}
                className="w-11 h-11 rounded-xl flex items-center justify-center text-zinc-200 hover:text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 transition-colors"
              >
                <MoreVertical className="w-5 h-5" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-12 w-60 rounded-2xl bg-[#141418] border border-white/15 shadow-2xl p-1.5 z-50 space-y-0.5"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => void handleCreateNewChat()}
                    className="w-full min-h-[42px] px-3 rounded-xl hover:bg-white/10 text-sm text-zinc-100 flex items-center gap-3 text-left transition-colors"
                  >
                    <SquarePen className="w-4 h-4 text-zinc-400 shrink-0" />
                    <span>{t('New Chat', 'নতুন চ্যাট')}</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onNavigate('history');
                    }}
                    className="w-full min-h-[42px] px-3 rounded-xl hover:bg-white/10 text-sm text-zinc-100 flex items-center gap-3 text-left transition-colors"
                  >
                    <History className="w-4 h-4 text-zinc-400 shrink-0" />
                    <span>{t('Chat History', 'চ্যাট ইতিহাস')}</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleOpenSettings('general')}
                    className="w-full min-h-[42px] px-3 rounded-xl hover:bg-white/10 text-sm text-zinc-100 flex items-center gap-3 text-left transition-colors"
                  >
                    <Settings className="w-4 h-4 text-zinc-400 shrink-0" />
                    <span>{t('Settings', 'সেটিংস')}</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onNavigate('profile');
                    }}
                    className="w-full min-h-[42px] px-3 rounded-xl hover:bg-white/10 text-sm text-zinc-100 flex items-center gap-3 text-left transition-colors"
                  >
                    <User className="w-4 h-4 text-zinc-400 shrink-0" />
                    <span>{t('Account / Profile', 'অ্যাকাউন্ট / প্রোফাইল')}</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleOpenSettings('help')}
                    className="w-full min-h-[42px] px-3 rounded-xl hover:bg-white/10 text-sm text-zinc-100 flex items-center gap-3 text-left transition-colors"
                  >
                    <HelpCircle className="w-4 h-4 text-zinc-400 shrink-0" />
                    <span>{t('Help & Support', 'সাহায্য ও সাপোর্ট')}</span>
                  </button>

                  <PWAInstallButton variant="menuitem" onAction={() => setMenuOpen(false)} />

                  {isAdminAuthenticated && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onNavigate('admin');
                      }}
                      className="w-full min-h-[42px] px-3 rounded-xl hover:bg-white/10 text-sm text-blue-400 flex items-center gap-3 text-left transition-colors"
                    >
                      <ShieldCheck className="w-4 h-4 shrink-0" />
                      <span>{t('Admin Panel', 'অ্যাডমিন প্যানেল')}</span>
                    </button>
                  )}

                  {onLogout && (
                    <>
                      <div className="my-1 border-t border-white/10" />
                      <button
                        type="button"
                        role="menuitem"
                        disabled={loggingOut}
                        onClick={() => void handleLogoutClick()}
                        className="w-full min-h-[42px] px-3 rounded-xl hover:bg-rose-500/15 text-sm text-rose-400 flex items-center gap-3 text-left transition-colors disabled:opacity-50"
                      >
                        <LogOut className="w-4 h-4 shrink-0" />
                        <span>{t('Log out', 'লগআউট')}</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      {isChatScreen ? (
        <main className="flex-1 flex flex-col min-h-0 bg-black">
          {accountStatus === 'suspended' && (
            <div className="mx-3 mt-2 p-3 rounded-xl bg-rose-950/50 border border-rose-500/40 flex items-center gap-2.5 text-xs text-rose-200">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>
                {t(
                  'Account suspended by administrator. New AI requests are disabled.',
                  'অ্যাডমিন কর্তৃক আপনার অ্যাকাউন্ট স্থগিত করা হয়েছে। নতুন এআই অনুরোধ পাঠানো যাবে না।'
                )}
              </span>
            </div>
          )}

          {appSettings?.maintenanceMode?.enabled ? (
            <div className="flex-1 flex items-center justify-center px-4">
              <div className="max-w-md w-full rounded-2xl bg-[#111115] border border-white/10 p-6 text-center space-y-3">
                <Wrench className="w-8 h-8 text-amber-400 mx-auto" />
                <h2 className="text-lg font-bold text-white">
                  {t('Platform Under Maintenance', 'সিস্টেম রক্ষণাবেক্ষণ চলছে')}
                </h2>
                <p className="text-xs sm:text-sm text-zinc-400">
                  {appSettings.maintenanceMode.messageBn ||
                    t(
                      'Sathi AI BD is undergoing scheduled maintenance. Please check back shortly.',
                      'Sathi AI BD রক্ষণাবেক্ষণের কাজ চলছে। কিছুক্ষণ পর আবার চেষ্টা করুন।'
                    )}
                </p>
              </div>
            </div>
          ) : (
            children
          )}
        </main>
      ) : (
        <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6 bg-black text-white">
          <div className="mb-4 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onNavigate('assistant')}
              className="inline-flex items-center gap-2 min-h-[40px] px-3 rounded-xl bg-[#141418] hover:bg-white/10 border border-white/10 text-xs font-medium text-zinc-200 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{t('Back to Chat', 'চ্যাটে ফিরুন')}</span>
            </button>

            {!isOnline && (
              <span className="inline-flex items-center gap-1.5 text-xs text-amber-300">
                <WifiOff className="w-3.5 h-3.5" />
                <span>{t('Offline', 'অফলাইন')}</span>
              </span>
            )}
          </div>

          {currentPage !== 'admin' && accountStatus === 'suspended' && (
            <div className="mb-5 p-3.5 rounded-2xl bg-rose-950/40 border border-rose-500/30 flex items-start gap-3 text-xs text-rose-200">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">{t('Account Suspended', 'অ্যাকাউন্ট সাময়িকভাবে স্থগিত')}</p>
                <p className="mt-0.5">
                  {t(
                    'Your account has been suspended by an administrator. AI requests cannot be sent right now.',
                    'অ্যাডমিন কর্তৃক আপনার অ্যাকাউন্ট স্থগিত করা হয়েছে। এই অবস্থায় নতুন এআই অনুরোধ পাঠানো যাবে না।'
                  )}
                </p>
              </div>
            </div>
          )}

          {appSettings?.maintenanceMode?.enabled && currentPage !== 'admin' ? (
            <div className="rounded-2xl bg-[#111115] border border-white/10 p-8 text-center space-y-3 my-8">
              <Wrench className="w-8 h-8 text-amber-400 mx-auto" />
              <h2 className="text-lg font-bold text-white">
                {t('Platform Under Maintenance', 'সিস্টেম রক্ষণাবেক্ষণ চলছে')}
              </h2>
              <p className="text-xs sm:text-sm text-zinc-400 max-w-md mx-auto">
                {appSettings.maintenanceMode.messageBn ||
                  t(
                    'Sathi AI BD is currently undergoing scheduled maintenance.',
                    'Sathi AI BD বর্তমানে রক্ষণাবেক্ষণের অধীনে রয়েছে।'
                  )}
              </p>
            </div>
          ) : (
            children
          )}

          <footer className="mt-10 pt-4 border-t border-white/10 text-center text-xs text-zinc-500">
            <div className="flex justify-center gap-4 mb-2">
              <a href="/about.html" className="hover:text-zinc-300 underline">
                {t('About Us', 'আমাদের সম্পর্কে')}
              </a>
              <a href="/privacy.html" className="hover:text-zinc-300 underline">
                {t('Privacy Policy', 'প্রাইভেসি পলিসি')}
              </a>
              <a href="/contact.html" className="hover:text-zinc-300 underline">
                {t('Contact Us', 'যোগাযোগ')}
              </a>
            </div>
            <p>Sathi AI BD © 2026</p>
          </footer>
        </main>
      )}

      {/* Slide-out ChatGPT-Style Hamburger Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            aria-hidden="true"
          />

          <aside
            aria-label={t('Navigation Drawer', 'নেভিগেশন ড্রয়ার')}
            className="relative z-10 w-[84vw] max-w-[320px] h-full bg-[#09090b] border-r border-white/10 flex flex-col text-white shadow-2xl"
          >
            {/* Drawer Header */}
            <div className="p-3 border-b border-white/10 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <img
                    src="/sathi-logo.png"
                    alt="Sathi AI BD"
                    className="w-7 h-7 rounded-lg object-cover border border-white/10 shrink-0"
                  />
                  <span className="text-sm font-semibold truncate">Sathi AI BD</span>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label={t('Close menu', 'মেনু বন্ধ করুন')}
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => void handleCreateNewChat()}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-sm font-medium text-white flex items-center gap-2.5 transition-colors"
              >
                <SquarePen className="w-4 h-4 text-blue-400 shrink-0" />
                <span>{t('New Chat', 'নতুন চ্যাট')}</span>
              </button>

              <div className="relative">
                <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={chatSearch}
                  onChange={(e) => setChatSearch(e.target.value)}
                  placeholder={t('Search chats...', 'চ্যাট খুঁজুন...')}
                  className="w-full min-h-[40px] pl-9 pr-3 rounded-xl bg-[#141418] border border-white/10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-white/25"
                />
              </div>
            </div>

            {/* Scrollable Restored 7 Features + Chat History + Extra Tools */}
            <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
              {/* All 7 Restored Original Features (Always Visible) */}
              <div className="space-y-1">
                <div className="px-2 pb-1 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  <span>{t('Sathi AI Features', 'সকল মূল ফিচার (৭টি)')}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      onNavigate('home');
                    }}
                    className="text-blue-400 hover:text-blue-300 normal-case font-medium"
                  >
                    {t('Dashboard', 'ড্যাশবোর্ড')}
                  </button>
                </div>

                <div className="space-y-0.5">
                  {CORE_SEVEN_FEATURES.map((item) => {
                    const Icon = item.icon;
                    const active = currentPage === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setDrawerOpen(false);
                          onNavigate(item.id);
                        }}
                        className={`w-full min-h-[44px] px-2.5 py-2 rounded-xl flex items-center gap-2.5 text-left transition-colors ${
                          active
                            ? 'bg-blue-600/20 text-white border border-blue-500/30'
                            : 'text-zinc-200 hover:bg-white/8 hover:text-white border border-transparent'
                        }`}
                      >
                        <Icon className={`w-4 h-4 shrink-0 ${item.accentClass}`} />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold truncate">
                            {uiLang === 'bn' ? item.labelBn : item.labelEn}
                          </p>
                          <p className="text-[11px] text-zinc-400 truncate">
                            {uiLang === 'bn' ? item.subtitleBn : item.subtitleEn}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Chat History */}
              <div className="pt-2 border-t border-white/10 space-y-1">
                <div className="px-2 pb-1 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  <span>{t('Chat History', 'চ্যাট ইতিহাস')}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      onNavigate('history');
                    }}
                    className="text-blue-400 hover:text-blue-300 normal-case font-medium"
                  >
                    {t('View All', 'সব দেখুন')}
                  </button>
                </div>

                {filteredConversations.length === 0 ? (
                  <p className="px-2.5 py-2 text-xs text-zinc-500">
                    {chatSearch.trim()
                      ? t('No matching chats.', 'কোনো চ্যাট পাওয়া যায়নি।')
                      : t('No conversations yet.', 'এখনো কোনো কথোপকথন নেই।')}
                  </p>
                ) : (
                  <div className="space-y-0.5">
                    {filteredConversations.slice(0, 30).map((conv) => {
                      const isActive = currentPage === 'assistant' && activeConversationId === conv.id;
                      const isRenaming = renamingId === conv.id;

                      return (
                        <div
                          key={conv.id}
                          className={`group rounded-xl transition-colors ${
                            isActive ? 'bg-white/12 text-white' : 'hover:bg-white/8 text-zinc-300'
                          }`}
                        >
                          {isRenaming ? (
                            <div className="p-1.5 flex items-center gap-1">
                              <input
                                type="text"
                                value={renameDraft}
                                onChange={(e) => setRenameDraft(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') void handleSaveRename(conv.id);
                                  if (e.key === 'Escape') setRenamingId(null);
                                }}
                                autoFocus
                                className="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-black border border-white/20 text-xs text-white focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => void handleSaveRename(conv.id)}
                                aria-label={t('Save name', 'নাম সংরক্ষণ')}
                                className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1 pr-1">
                              <button
                                type="button"
                                onClick={() => handleOpenConversation(conv.id)}
                                className="flex-1 min-w-0 min-h-[42px] px-2.5 py-2 flex items-center gap-2 text-left text-xs"
                              >
                                {conv.pinned ? (
                                  <Pin className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                                ) : (
                                  <MessageSquare className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                                )}
                                <span className="truncate font-medium">{conv.title}</span>
                              </button>

                              <div className="flex items-center shrink-0 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                                <button
                                  type="button"
                                  onClick={() => void handleTogglePin(conv)}
                                  aria-label={conv.pinned ? t('Unpin chat', 'পিন সরান') : t('Pin chat', 'পিন করুন')}
                                  className="w-7 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-white"
                                >
                                  <Pin className={`w-3 h-3 ${conv.pinned ? 'text-blue-400' : ''}`} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRenamingId(conv.id);
                                    setRenameDraft(conv.title);
                                  }}
                                  aria-label={t('Rename chat', 'নাম বদলান')}
                                  className="w-7 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-white"
                                >
                                  <Pencil className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteConversation(conv.id)}
                                  aria-label={t('Delete chat', 'চ্যাট মুছুন')}
                                  className="w-7 h-8 rounded-lg hover:bg-rose-500/20 flex items-center justify-center text-zinc-400 hover:text-rose-400"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Additional Tools (Jobs, Health, Social, Video, Photo) */}
              {extraToolItems.length > 0 && (
                <div className="pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => setToolsExpanded((v) => !v)}
                    className="w-full min-h-[40px] px-2.5 rounded-xl hover:bg-white/8 flex items-center justify-between text-xs font-semibold text-zinc-400 transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <LayoutGrid className="w-4 h-4 text-zinc-400" />
                      <span>{t('More Tools', 'আরও টুলস')}</span>
                    </span>
                    {toolsExpanded ? (
                      <ChevronDown className="w-4 h-4 text-zinc-500" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-zinc-500" />
                    )}
                  </button>

                  {toolsExpanded && (
                    <div className="mt-1 space-y-0.5 pl-1">
                      {extraToolItems.map((item) => {
                        const Icon = item.icon;
                        const active = currentPage === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setDrawerOpen(false);
                              onNavigate(item.id);
                            }}
                            className={`w-full min-h-[40px] px-2.5 rounded-xl flex items-center gap-2.5 text-xs text-left transition-colors ${
                              active
                                ? 'bg-blue-600/20 text-blue-300 font-semibold'
                                : 'text-zinc-300 hover:bg-white/8 hover:text-white'
                            }`}
                          >
                            <Icon className="w-4 h-4 shrink-0" />
                            <span className="truncate">
                              {uiLang === 'bn' ? item.labelBn : item.labelEn}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Drawer Footer: Account, Settings, Help & Legal */}
            <div className="p-2.5 border-t border-white/10 bg-[#09090b] space-y-1.5">
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  onNavigate('profile');
                }}
                className="w-full p-2 rounded-xl hover:bg-white/8 flex items-center gap-2.5 text-left transition-colors"
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="w-9 h-9 rounded-full object-cover border border-white/15 shrink-0"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-blue-600/25 border border-blue-500/30 flex items-center justify-center text-blue-300 text-xs font-bold shrink-0">
                    {user.name?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-white truncate">{user.name}</p>
                  <p className="text-[11px] text-zinc-400 truncate">
                    {subscription.isPaid ? t('Pro', 'প্রো') : t('Free', 'ফ্রি')} ·{' '}
                    {remainingToday}/{quota.dailyLimit} {t('left', 'বাকি')}
                  </p>
                </div>
              </button>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleOpenSettings('general')}
                  className="min-h-[40px] px-2.5 rounded-xl bg-[#141418] hover:bg-white/10 border border-white/10 text-xs text-zinc-200 flex items-center justify-center gap-1.5"
                >
                  <Settings className="w-3.5 h-3.5 text-zinc-400" />
                  <span className="whitespace-nowrap">{t('Settings', 'সেটিংস')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenSettings('help')}
                  className="min-h-[40px] px-2.5 rounded-xl bg-[#141418] hover:bg-white/10 border border-white/10 text-xs text-zinc-200 flex items-center justify-center gap-1.5"
                >
                  <HelpCircle className="w-3.5 h-3.5 text-zinc-400" />
                  <span className="whitespace-nowrap">{t('Support', 'সাপোর্ট')}</span>
                </button>
              </div>

              {isAdminAuthenticated && (
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    onNavigate('admin');
                  }}
                  className="w-full min-h-[38px] px-3 rounded-xl bg-blue-600/15 hover:bg-blue-600/25 text-xs font-medium text-blue-300 flex items-center gap-2"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{t('Admin Panel', 'অ্যাডমিন প্যানেল')}</span>
                </button>
              )}

              {onLogout && (
                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={() => void handleLogoutClick()}
                  className="w-full min-h-[38px] px-3 rounded-xl hover:bg-rose-500/15 text-xs font-medium text-rose-400 flex items-center gap-2 transition-colors disabled:opacity-50"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{loggingOut ? t('Logging out...', 'লগআউট হচ্ছে...') : t('Log out', 'লগআউট')}</span>
                </button>
              )}

              <div className="pt-1 flex items-center justify-center gap-3 text-[11px] text-zinc-500">
                <a href="/about.html" className="hover:text-zinc-300">
                  {t('About', 'পরিচিতি')}
                </a>
                <span aria-hidden="true">·</span>
                <a href="/privacy.html" className="hover:text-zinc-300">
                  {t('Privacy', 'প্রাইভেসি')}
                </a>
                <span aria-hidden="true">·</span>
                <a href="/contact.html" className="hover:text-zinc-300">
                  {t('Contact', 'যোগাযোগ')}
                </a>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* ChatGPT-Style Settings & Help Modal */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="sathi-settings-title"
            className="w-full max-w-lg max-h-[88vh] flex flex-col rounded-3xl bg-[#111115] border border-white/15 text-white shadow-2xl overflow-hidden"
          >
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSettingsTab('general')}
                  className={`px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-semibold transition-colors ${
                    settingsTab === 'general'
                      ? 'bg-white/15 text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {t('Settings', 'সেটিংস')}
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsTab('help')}
                  className={`px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-semibold transition-colors ${
                    settingsTab === 'help'
                      ? 'bg-white/15 text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {t('Help & Support', 'সাহায্য ও সাপোর্ট')}
                </button>
              </div>

              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                aria-label={t('Close settings', 'সেটিংস বন্ধ করুন')}
                className="w-9 h-9 rounded-xl flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {settingsTab === 'general' ? (
                <>
                  <h2 id="sathi-settings-title" className="sr-only">
                    {t('Settings', 'সেটিংস')}
                  </h2>

                  {/* App Interface Language */}
                  <div className="p-3.5 rounded-2xl bg-[#18181d] border border-white/10 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Languages className="w-4 h-4 text-blue-400 shrink-0" />
                      <div>
                        <p className="text-xs font-semibold text-white">
                          {t('Interface Language', 'অ্যাপের ভাষা')}
                        </p>
                        <p className="text-[11px] text-zinc-400">
                          {t('Switch menus between English & Bengali', 'মেনু ও বাটনের ভাষা পরিবর্তন')}
                        </p>
                      </div>
                    </div>

                    <div className="inline-flex rounded-xl bg-black p-1 border border-white/10 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleUiLang('en')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                          uiLang === 'en' ? 'bg-blue-600 text-white' : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        EN
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleUiLang('bn')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                          uiLang === 'bn' ? 'bg-blue-600 text-white' : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        BN
                      </button>
                    </div>
                  </div>

                  {/* AI Response Language */}
                  <LanguageSelector value={responseLanguage} onChange={onChangeLanguage} />

                  {/* Free Gemini Model Selector */}
                  <div className="p-3.5 rounded-2xl bg-[#18181d] border border-white/10 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Cpu className="w-4 h-4 text-blue-400 shrink-0" />
                        <p className="text-xs font-semibold text-white">
                          {t('Free AI Model', 'ফ্রি AI মডেল')}
                        </p>
                      </div>
                      <span className="text-[11px] text-emerald-400 font-medium">
                        {t('100% Free Tier', '১০০% ফ্রি')}
                      </span>
                    </div>

                    {availableModels.length > 0 && (
                      <div className="space-y-1.5">
                        {availableModels.map((model) => {
                          const selected = model.id === activeModel;
                          return (
                            <button
                              key={model.id}
                              type="button"
                              disabled={!canSwitchModel || switchingModel}
                              onClick={() => void handleModelSelect(model.id)}
                              className={`w-full p-2.5 rounded-xl border text-left transition-colors ${
                                selected
                                  ? 'bg-blue-600/15 border-blue-500/50 text-white'
                                  : 'bg-black/40 border-white/10 text-zinc-300 hover:bg-white/5'
                              } disabled:opacity-60`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold">{model.labelBn}</span>
                                {selected && <Check className="w-3.5 h-3.5 text-blue-400 shrink-0" />}
                              </div>
                              <p className="text-[11px] text-zinc-400 mt-0.5">{model.descriptionBn}</p>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {modelError && <p className="text-xs text-rose-400">{modelError}</p>}
                  </div>

                  {/* Optional Auto-Read Voice Toggle */}
                  {onToggleAutoSpeak && (
                    <div className="p-3.5 rounded-2xl bg-[#18181d] border border-white/10 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <Volume2 className="w-4 h-4 text-zinc-400 shrink-0" />
                        <div>
                          <p className="text-xs font-semibold text-white">
                            {t('Auto-read AI replies', 'স্বয়ংক্রিয় ভয়েস রিডিং')}
                          </p>
                          <p className="text-[11px] text-zinc-400">
                            {t('Read responses aloud automatically', 'উত্তর শেষ হলে স্বয়ংক্রিয়ভাবে পড়ে শোনাবে')}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={autoSpeak}
                        onClick={onToggleAutoSpeak}
                        className={`w-11 h-6 rounded-full p-0.5 transition-colors ${
                          autoSpeak ? 'bg-blue-600' : 'bg-zinc-700'
                        }`}
                      >
                        <span
                          className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                            autoSpeak ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  )}

                  {/* Account Quota & Quick Shortcuts */}
                  <div className="p-3.5 rounded-2xl bg-[#18181d] border border-white/10 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-zinc-400">{t('Daily Free Quota', 'আজকের ফ্রি কোটা')}</span>
                      <span className="font-mono tabular-nums font-semibold text-white">
                        {remainingToday} / {quota.dailyLimit}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-zinc-400">{t('Monthly Free Quota', 'মাসিক ফ্রি কোটা')}</span>
                      <span className="font-mono tabular-nums font-semibold text-white">
                        {remainingMonthly} / {quota.monthlyLimit}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-white/10 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSettingsOpen(false);
                          onNavigate('profile');
                        }}
                        className="flex-1 min-h-[40px] px-3 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-white"
                      >
                        {t('Manage Account', 'অ্যাকাউন্ট প্রোফাইল')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSettingsOpen(false);
                          onNavigate('history');
                        }}
                        className="flex-1 min-h-[40px] px-3 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-white"
                      >
                        {t('Full History', 'সম্পূর্ণ ইতিহাস')}
                      </button>
                    </div>
                  </div>

                  <PWAInstallButton variant="card" />
                </>
              ) : (
                <div className="space-y-4">
                  <h2 id="sathi-settings-title" className="text-base font-semibold text-white">
                    {t('Help & Support', 'সাহায্য ও সাপোর্ট')}
                  </h2>

                  <div className="p-4 rounded-2xl bg-[#18181d] border border-white/10 space-y-2 text-xs text-zinc-300 leading-relaxed">
                    <p className="font-semibold text-white">
                      {t('Sathi AI BD — Free Bengali & English Assistant', 'Sathi AI BD — ফ্রি বাংলা ও ইংরেজি সহকারী')}
                    </p>
                    <p>
                      {t(
                        'Ask questions, upload photos for AI analysis or edit them in the Free Canvas Editor, attach PDF/text documents, or open specialized Islamic, Quran, and Education services from the left menu.',
                        'যেকোনো প্রশ্ন করুন, ছবি আপলোড করে বিশ্লেষণ করুন বা ফ্রি ক্যানভাস এডিটরে এডিট করুন, PDF/ডকুমেন্ট যুক্ত করুন অথবা বাম দিকের মেনু থেকে কুরআন, মাদ্রাসা ও শিক্ষা সেবা ব্যবহার করুন।'
                      )}
                    </p>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#18181d] border border-white/10 space-y-2.5">
                    <p className="text-xs font-semibold text-white">
                      {t('Contact Support', 'সাপোর্ট যোগাযোগ')}
                    </p>
                    <a
                      href="mailto:sathiai.bd@gmail.com"
                      className="inline-flex items-center gap-2 text-xs text-blue-400 hover:text-blue-300"
                    >
                      <Mail className="w-4 h-4" />
                      <span>sathiai.bd@gmail.com</span>
                    </a>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <a
                      href="/about.html"
                      className="min-h-[42px] px-3 rounded-xl bg-[#18181d] hover:bg-white/10 border border-white/10 text-xs font-medium text-zinc-200 flex items-center justify-center"
                    >
                      {t('About Us', 'আমাদের সম্পর্কে')}
                    </a>
                    <a
                      href="/privacy.html"
                      className="min-h-[42px] px-3 rounded-xl bg-[#18181d] hover:bg-white/10 border border-white/10 text-xs font-medium text-zinc-200 flex items-center justify-center"
                    >
                      {t('Privacy Policy', 'প্রাইভেসি পলিসি')}
                    </a>
                    <a
                      href="/contact.html"
                      className="min-h-[42px] px-3 rounded-xl bg-[#18181d] hover:bg-white/10 border border-white/10 text-xs font-medium text-zinc-200 flex items-center justify-center"
                    >
                      {t('Contact Page', 'যোগাযোগ পাতা')}
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
