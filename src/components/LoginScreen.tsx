import React, { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, Globe, Loader2, LogIn, ShieldCheck, UserPlus } from 'lucide-react';
import { useUiLanguage } from '../contexts/UiLanguageContext';
import {
  GoogleAuthSetupError,
  loginWithEmail,
  registerWithEmail,
  signInWithGoogleOneClick,
} from '../utils/googleAuth';
import { HomeInfoAndFooter, type PublicPageType } from '../pages/PublicInfoPages';
import type { AppStateResponse, GoogleAuthUser } from '../types';

interface LoginScreenProps {
  onSuccess: (authUser: GoogleAuthUser, nextState?: AppStateResponse) => void;
  onNavigatePublic?: (page: PublicPageType) => void;
}

const GoogleLogoSvg: React.FC = () => (
  <svg
    viewBox="0 0 48 48"
    className="w-6 h-6 shrink-0"
    aria-hidden="true"
  >
    <path
      fill="#EA4335"
      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
    />
    <path
      fill="#4285F4"
      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
    />
    <path
      fill="#FBBC05"
      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
    />
    <path
      fill="#34A853"
      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
    />
    <path fill="none" d="M0 0h48v48H0z" />
  </svg>
);

export const LoginScreen: React.FC<LoginScreenProps> = ({ onSuccess, onNavigatePublic }) => {
  const { uiLang, setUiLang, t } = useUiLanguage();
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleEmailAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || googleLoading) return;
    setErrorMsg(null);
    setLoading(true);
    try {
      if (authMode === 'register') {
        const result = await registerWithEmail({
          name: name.trim(),
          email: email.trim(),
          password,
          phone: phone.trim() || undefined,
        });
        onSuccess(result.authUser, result.state);
      } else {
        const result = await loginWithEmail({
          email: email.trim(),
          password,
        });
        onSuccess(result.authUser, result.state);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : t('Authentication failed. Please try again.', 'লগইন বা নিবন্ধন ব্যর্থ হয়েছে।')
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (loading || googleLoading) return;
    setErrorMsg(null);
    setGoogleLoading(true);
    try {
      const result = await signInWithGoogleOneClick();
      onSuccess(result.authUser, result.state);
    } catch (err) {
      if (err instanceof GoogleAuthSetupError && err.code === 'POPUP_CANCELLED') {
        // User closed popup — allow immediate retry cleanly
      } else if (err instanceof Error) {
        setErrorMsg(err.message);
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-black text-white px-4 py-6 sm:px-6">
      {/* Top Language Toggle */}
      <div className="max-w-md w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <img
            src="/sathi-logo.png"
            alt="Sathi AI BD"
            className="w-9 h-9 rounded-xl object-cover border border-white/15"
          />
          <span className="text-lg font-bold tracking-tight text-white">
            Sathi AI BD
          </span>
        </div>

        <button
          type="button"
          onClick={() => setUiLang(uiLang === 'en' ? 'bn' : 'en')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl bg-[#141417] border border-white/15 text-xs font-semibold text-zinc-200 hover:bg-white/10 transition-colors"
        >
          <Globe className="w-3.5 h-3.5 text-blue-400" />
          <span>{uiLang === 'en' ? 'বাংলা' : 'English'}</span>
        </button>
      </div>

      {/* Main Centered Login Card */}
      <div className="max-w-md w-full mx-auto my-auto py-6">
        <div className="rounded-3xl bg-[#0d0d10] border border-white/10 shadow-2xl p-6 sm:p-8 space-y-5">
          <div className="text-center space-y-2.5">
            <img
              src="/sathi-logo.png"
              alt="Sathi AI BD"
              className="w-20 h-20 mx-auto rounded-3xl object-cover shadow-xl border border-white/15"
            />
            <h1 className="text-2xl font-bold tracking-tight text-white">
              {t('Welcome to Sathi AI BD', 'Sathi AI BD-তে স্বাগতম')}
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              {t(
                'AI Chat, School (Class 6–HSC), Madrasah, Quran Sharif & Study Tools.',
                'AI চ্যাট, কুরআন শরীফ, স্কুল, মাদ্রাসা ও পড়াশোনা টুলস।'
              )}
            </p>
          </div>

          {/* Login / Register Mode Switch */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#16161a] border border-white/10 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setErrorMsg(null);
              }}
              className={`min-h-[38px] rounded-xl transition-colors ${
                authMode === 'login'
                  ? 'bg-blue-600 text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {t('Login', 'লগইন')}
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('register');
                setErrorMsg(null);
              }}
              className={`min-h-[38px] rounded-xl transition-colors ${
                authMode === 'register'
                  ? 'bg-blue-600 text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {t('Create Account', 'নিবন্ধন করুন')}
            </button>
          </div>

          <form onSubmit={handleEmailAuthSubmit} className="space-y-3">
            {authMode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  {t('Full Name', 'পূর্ণ নাম')} *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('Your name', 'আপনার নাম লিখুন')}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#16161a] border border-white/15 text-sm text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                {t('Email Address', 'ইমেইল ঠিকানা')} *
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#16161a] border border-white/15 text-sm text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {authMode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">
                  {t('Mobile Number (Optional)', 'মোবাইল নম্বর (ঐচ্ছিক)')}
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#16161a] border border-white/15 text-sm text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                {authMode === 'register'
                  ? t('Password (min 6 chars)', 'পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)')
                  : t('Password', 'পাসওয়ার্ড')}{' '}
                *
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={authMode === 'register' ? 6 : 1}
                  autoComplete={authMode === 'register' ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••"
                  className="w-full min-h-[44px] pl-3.5 pr-11 rounded-xl bg-[#16161a] border border-white/15 text-sm text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/10"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs font-medium text-rose-200"
              >
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || googleLoading}
              className="w-full min-h-[48px] px-5 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : authMode === 'register' ? (
                <UserPlus className="w-4 h-4" />
              ) : (
                <LogIn className="w-4 h-4" />
              )}
              <span>
                {loading
                  ? t('Please wait...', 'অপেক্ষা করুন...')
                  : authMode === 'register'
                    ? t('Create Account', 'অ্যাকাউন্ট তৈরি করুন')
                    : t('Sign In', 'লগইন করুন')}
              </span>
            </button>
          </form>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-white/10" />
            <span className="shrink mx-3 text-[11px] uppercase tracking-wider text-zinc-500">
              {t('OR', 'অথবা')}
            </span>
            <div className="flex-grow border-t border-white/10" />
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading || googleLoading}
              className="w-full min-h-[50px] px-5 py-2.5 rounded-2xl bg-white hover:bg-zinc-100 active:bg-zinc-200 text-zinc-900 shadow-sm transition-all flex items-center justify-center gap-3 font-semibold text-sm disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              {googleLoading ? (
                <Loader2 className="w-5 h-5 animate-spin text-blue-700 shrink-0" />
              ) : (
                <GoogleLogoSvg />
              )}
              <span className="truncate">
                {googleLoading
                  ? t('Signing in with Google...', 'Google দিয়ে লগইন হচ্ছে...')
                  : 'Continue with Google / Gmail দিয়ে লগইন করুন'}
              </span>
            </button>

            <div className="flex items-center justify-center gap-2 text-[11px] text-zinc-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>
                {t(
                  'One-tap Gmail sign in or secure Email & Password login',
                  'এক ক্লিকে Gmail লগইন অথবা নিরাপদ ইমেইল ও পাসওয়ার্ড লগইন'
                )}
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-white/10 space-y-2 text-xs text-zinc-400">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
              <span>{t('Instant auto-login next time you open Sathi AI BD', 'পরের বার অ্যাপ খুললেই স্বয়ংক্রিয়ভাবে লগইন থাকবে')}</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" />
              <span>{t('Automatic account sync across your Sathi AI BD session', 'আপনার প্রোফাইল ও কথোপকথন স্বয়ংক্রিয়ভাবে সংরক্ষিত থাকবে')}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-md w-full mx-auto pb-4">
        <HomeInfoAndFooter
          onNavigatePage={(page) => {
            if (onNavigatePublic) {
              onNavigatePublic(page);
            } else {
              window.location.href = `/${page}`;
            }
          }}
        />
      </div>
    </div>
  );
};
