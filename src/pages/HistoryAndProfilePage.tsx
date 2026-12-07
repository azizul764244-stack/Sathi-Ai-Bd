import React, { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Crown,
  ExternalLink,
  LogOut,
  MessageSquareText,
  Pin,
  Save,
  Trash2,
} from 'lucide-react';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { LanguageSelector } from '../components/LanguageSelector';
import { RichAnswer } from '../components/RichAnswer';
import { useUiLanguage } from '../contexts/UiLanguageContext';
import { getStoredGoogleUser, saveStoredGoogleUser } from '../utils/googleAuth';
import type {
  AppPage,
  AppStateResponse,
  ChatConversation,
  HistoryItem,
  QuotaState,
  ResponseLanguageCode,
  SubscriptionState,
  UserProfile,
} from '../types';

interface HistoryViewProps {
  history: HistoryItem[];
  conversations?: ChatConversation[];
  responseLanguage?: ResponseLanguageCode;
  onDeleteItem: (id: string) => void;
  onClearAll: () => void;
  onOpenConversation?: (id: string) => void;
  onDeleteConversation?: (id: string) => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  history,
  conversations = [],
  responseLanguage = 'en',
  onDeleteItem,
  onClearAll,
  onOpenConversation,
  onDeleteConversation,
}) => {
  const { t, formatDate } = useUiLanguage();
  const [sectionTab, setSectionTab] = useState<'tools' | 'chats'>('chats');
  const [filterTool, setFilterTool] = useState<string>('all');
  const [expandedId, setExpandedId] = useState<string | null>(history[0]?.id ?? null);

  const filtered = history.filter((item) => filterTool === 'all' || item.tool === filterTool);

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">
            {t('History', 'ইতিহাস')}
          </h1>
          <p className="text-xs text-zinc-400">
            {t('Saved chats and tool responses', 'সংরক্ষিত চ্যাট এবং টুলের উত্তর')}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex p-1 bg-[#111115] border border-white/10 rounded-xl">
            <button
              type="button"
              onClick={() => setSectionTab('chats')}
              className={`px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-medium transition-colors ${
                sectionTab === 'chats'
                  ? 'bg-white/15 text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {t('Chats', 'চ্যাট')} ({conversations.length})
            </button>
            <button
              type="button"
              onClick={() => setSectionTab('tools')}
              className={`px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-medium transition-colors ${
                sectionTab === 'tools'
                  ? 'bg-white/15 text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {t('Tools', 'টুলস')} ({history.length})
            </button>
          </div>

          {sectionTab === 'tools' && history.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="min-h-[38px] px-3 rounded-xl border border-rose-500/30 text-rose-400 text-xs font-medium hover:bg-rose-500/10 inline-flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t('Clear All', 'সব মুছুন')}</span>
            </button>
          )}
        </div>
      </div>

      {sectionTab === 'chats' ? (
        conversations.length === 0 ? (
          <div className="rounded-xl bg-[#111115] border border-white/10 p-8 text-center text-sm text-zinc-400">
            {t('No saved chat conversations yet.', 'এখনো কোনো চ্যাট সংরক্ষিত হয়নি।')}
          </div>
        ) : (
          <div className="rounded-xl bg-[#111115] border border-white/10 divide-y divide-white/10 overflow-hidden">
            {conversations.map((conv) => {
              const lastMsg = conv.messages[conv.messages.length - 1];
              return (
                <div
                  key={conv.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 text-xs text-zinc-400">
                      <MessageSquareText className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                      {conv.pinned && <Pin className="w-3 h-3 text-blue-400 shrink-0" />}
                      <span>
                        {conv.messages.length} {t('messages', 'বার্তা')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatDate(conv.updatedAt, true)}</span>
                    </div>
                    <p className="text-sm font-semibold text-white truncate">{conv.title}</p>
                    {lastMsg && (
                      <p className="text-xs text-zinc-400 truncate">{lastMsg.text}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {onOpenConversation && (
                      <button
                        type="button"
                        onClick={() => onOpenConversation(conv.id)}
                        className="min-h-[38px] px-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                      >
                        <span>{t('Open', 'খুলুন')}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {onDeleteConversation && (
                      <button
                        type="button"
                        onClick={() => onDeleteConversation(conv.id)}
                        aria-label={t('Delete conversation', 'কথোপকথন মুছুন')}
                        className="w-9 h-9 flex items-center justify-center rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        <div className="space-y-3">
          <select
            value={filterTool}
            onChange={(e) => setFilterTool(e.target.value)}
            aria-label={t('Filter by tool', 'টুল ফিল্টার')}
            className="min-h-[40px] px-3 rounded-xl bg-[#111115] border border-white/10 text-xs text-white focus:outline-none focus:border-white/25"
          >
            <option value="all">{t('All Tools', 'সকল টুল')}</option>
            <option value="education">{t('Education', 'শিক্ষা ও মাদ্রাসা')}</option>
            <option value="jobs">{t('Jobs', 'চাকরি')}</option>
            <option value="health">{t('Health', 'স্বাস্থ্য')}</option>
            <option value="social">{t('Social', 'সোশ্যাল')}</option>
            <option value="video">{t('Video', 'ভিডিও')}</option>
            <option value="photo">{t('Photo/Image', 'ছবি')}</option>
          </select>

          {filtered.length === 0 ? (
            <div className="rounded-xl bg-[#111115] border border-white/10 p-8 text-center text-sm text-zinc-400">
              {t('No saved history found in this category.', 'এই বিভাগে কোনো সংরক্ষিত ইতিহাস পাওয়া যায়নি।')}
            </div>
          ) : (
            <div className="rounded-xl bg-[#111115] border border-white/10 divide-y divide-white/10 overflow-hidden">
              {filtered.map((item) => {
                const isOpen = expandedId === item.id;
                return (
                  <div key={item.id}>
                    <div className="p-4 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isOpen ? null : item.id)}
                        className="flex-1 text-left min-w-0"
                      >
                        <div className="text-xs text-zinc-400 mb-0.5">
                          <span>{item.toolLabelBn}</span>
                          <span aria-hidden="true"> · </span>
                          <span className="tabular-nums">{formatDate(item.createdAt, true)}</span>
                        </div>
                        <p className="text-sm font-semibold text-white truncate">{item.title}</p>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onDeleteItem(item.id)}
                          aria-label={t('Delete item', 'মুছে ফেলুন')}
                          className="w-9 h-9 flex items-center justify-center rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setExpandedId(isOpen ? null : item.id)}
                          aria-label={t('Toggle details', 'বিস্তারিত দেখুন')}
                          className="w-9 h-9 flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/10"
                        >
                          {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {isOpen && (
                      <div className="px-4 pb-5 pt-3 border-t border-white/10 space-y-3 bg-black/30">
                        <p className="text-xs text-zinc-300">
                          <span className="font-semibold text-zinc-200">{t('Prompt:', 'প্রশ্ন:')}</span>{' '}
                          {item.prompt}
                        </p>
                        <RichAnswer content={item.response} language={responseLanguage} />
                        {item.sources && item.sources.length > 0 && (
                          <div className="pt-2 border-t border-white/10 space-y-1">
                            <p className="text-xs font-semibold text-zinc-300">
                              {t('Sources:', 'সূত্র:')}
                            </p>
                            {item.sources.map((s, idx) => (
                              <a
                                key={idx}
                                href={s.uri}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1.5 text-xs text-blue-400 hover:underline"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span>{s.title}</span>
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface ProfileViewProps {
  user: UserProfile;
  subscription: SubscriptionState;
  quota: QuotaState;
  theme: 'light' | 'dark';
  responseLanguage: ResponseLanguageCode;
  onChangeLanguage: (lang: ResponseLanguageCode) => void;
  onToggleTheme: () => void;
  onStateSync: (state: AppStateResponse) => void;
  onNavigate: (page: AppPage) => void;
  onLogout?: () => Promise<void> | void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  subscription,
  quota,
  theme,
  responseLanguage,
  onChangeLanguage,
  onStateSync,
  onNavigate,
  onLogout,
}) => {
  const { uiLang, setUiLang, t } = useUiLanguage();
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone);
  const [email, setEmail] = useState(user.email);
  const [location, setLocation] = useState(user.location);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  React.useEffect(() => {
    setName(user.name);
    setPhone(user.phone);
    setEmail(user.email);
    setLocation(user.location);
  }, [user.name, user.phone, user.email, user.location]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        phone,
        email,
        location,
        theme,
        preferredLanguage: responseLanguage,
      }),
    });
    const data = await res.json();
    if (res.ok && data.state) {
      const storedGoogle = getStoredGoogleUser();
      if (storedGoogle && data.state.user?.name) {
        saveStoredGoogleUser({ ...storedGoogle, name: data.state.user.name });
      }
      onStateSync(data.state);
      setSavedMsg(t('Profile saved successfully.', 'প্রোফাইল তথ্য সংরক্ষিত হয়েছে।'));
      setTimeout(() => setSavedMsg(null), 2200);
    }
  };

  const displayName = !user.name || user.name === 'Sathi User' ? 'Sathi Bondhu' : user.name;
  const remainingDaily = Math.max(0, quota.dailyLimit - quota.usedToday);

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-white">
          {t('Profile & Settings', 'প্রোফাইল ও সেটিংস')}
        </h1>
        <p className="text-xs text-zinc-400">
          {t('Manage your account, language and daily free usage', 'অ্যাকাউন্ট, ভাষা এবং ফ্রি ব্যবহার পরিচালনা')}
        </p>
      </div>

      {/* Account Summary */}
      <div className="rounded-xl bg-[#111115] border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <ImageWithFallback
            src={user.avatarUrl}
            alt={displayName}
            className="w-12 h-12 rounded-full object-cover shrink-0 border border-white/10"
            fallbackTitle={displayName}
          />
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-white truncate">{displayName}</h2>
            {user.email && <p className="text-xs text-zinc-400 truncate">{user.email}</p>}
            <p className="text-xs text-zinc-400 mt-0.5">
              {subscription.isPaid ? subscription.planNameBn : 'Free'} • {remainingDaily}/{quota.dailyLimit} left
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('subscription')}
            className="min-h-[38px] px-3 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-white inline-flex items-center gap-1.5"
          >
            <Crown className="w-3.5 h-3.5 text-amber-400" />
            <span>{t('Plan', 'প্ল্যান')}</span>
          </button>
          {onLogout && (
            <button
              type="button"
              disabled={loggingOut}
              onClick={async () => {
                setLoggingOut(true);
                try {
                  await onLogout();
                } finally {
                  setLoggingOut(false);
                }
              }}
              className="min-h-[38px] px-3 rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-60"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{loggingOut ? t('Logging out...', 'লগআউট হচ্ছে...') : t('Log out', 'লগআউট')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Language & Profile Form */}
      <form
        onSubmit={handleSave}
        className="rounded-xl bg-[#111115] border border-white/10 p-4 sm:p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
          <span className="text-xs font-medium text-zinc-300">
            {t('App Interface Language', 'অ্যাপের ভাষা')}
          </span>
          <div className="inline-flex rounded-lg bg-black p-0.5 border border-white/10">
            <button
              type="button"
              onClick={() => setUiLang('en')}
              className={`px-3 py-1 rounded-md text-xs font-semibold ${
                uiLang === 'en' ? 'bg-blue-600 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setUiLang('bn')}
              className={`px-3 py-1 rounded-md text-xs font-semibold ${
                uiLang === 'bn' ? 'bg-blue-600 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              BN
            </button>
          </div>
        </div>

        <LanguageSelector value={responseLanguage} onChange={onChangeLanguage} />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">{t('Full Name', 'পূর্ণ নাম')}</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl bg-black border border-white/15 text-sm text-white focus:outline-none focus:border-white/30"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">{t('Mobile Number', 'মোবাইল নম্বর')}</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl bg-black border border-white/15 text-sm text-white focus:outline-none focus:border-white/30"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">{t('Email', 'ইমেইল')}</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl bg-black border border-white/15 text-sm text-white focus:outline-none focus:border-white/30"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">{t('Location', 'অবস্থান')}</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-xl bg-black border border-white/15 text-sm text-white focus:outline-none focus:border-white/30"
            />
          </div>
        </div>

        {savedMsg && <p className="text-xs font-medium text-emerald-400">{savedMsg}</p>}

        <div className="flex justify-end">
          <button
            type="submit"
            className="min-h-[42px] px-5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>{t('Save Changes', 'সংরক্ষণ করুন')}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
