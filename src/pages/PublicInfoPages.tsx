import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Loader2, Mail, Send, ShieldCheck, Sparkles, HelpCircle } from 'lucide-react';
import { isValidEmailAddress } from '../utils/emailCheck';

export type PublicPageType = 'privacy' | 'about' | 'contact';

export const USER_CONTACT_EMAIL = 'md3501704@gmail.com';

interface PublicNavProps {
  onNavigateHome: () => void;
  onNavigatePage: (page: PublicPageType) => void;
}

export const HomeInfoAndFooter: React.FC<{
  onNavigatePage: (page: PublicPageType) => void;
}> = ({ onNavigatePage }) => {
  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, page: PublicPageType) => {
    e.preventDefault();
    onNavigatePage(page);
  };

  return (
    <div className="space-y-4 pt-2">
      {/* Section 1: সাথী এ আই কি? */}
      <section className="rounded-2xl bg-[#111115] border border-white/10 p-4 sm:p-5 space-y-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-blue-400 shrink-0" />
          <h2 className="text-sm sm:text-base font-semibold text-white">সাথী এ আই কি?</h2>
        </div>
        <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
          সাথী এ আই হলো বাংলাদেশের ছেলেমেয়েদের জন্য বাংলা বন্ধু এআই, যে বাংলা ভাষায় গল্প, পড়াশোনা,
          কুরআন ও ইসলামিক জ্ঞান, আর মনের কথা শুনে সহজ ভাষায় সাহায্য করে।
        </p>
      </section>

      {/* Section 2: কিভাবে ব্যবহার করবেন? */}
      <section className="rounded-2xl bg-[#111115] border border-white/10 p-4 sm:p-5 space-y-2">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-emerald-400 shrink-0" />
          <h2 className="text-sm sm:text-base font-semibold text-white">কিভাবে ব্যবহার করবেন?</h2>
        </div>
        <ol className="text-xs sm:text-sm text-zinc-300 leading-relaxed space-y-1.5 list-decimal list-inside">
          <li>গুগল বা ইমেইল দিয়ে ফ্রি লগইন করুন।</li>
          <li>বাংলা বা ইংরেজিতে প্রশ্ন লিখুন, ভয়েস দিন অথবা ছবি আপলোড করুন।</li>
          <li>উপরের মেনু থেকে কুরআন শরীফ, ইসলামিক ছোট কাজ, স্কুল বা স্টাডি টুলস বেছে নিন।</li>
        </ol>
      </section>

      {/* Footer with Privacy Policy, About Us, Contact Us */}
      <footer className="pt-3 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-zinc-400">
        <span>© {new Date().getFullYear()} Sathi AI BD</span>
        <nav aria-label="Footer Navigation" className="flex items-center gap-4">
          <a
            href="/privacy"
            onClick={(e) => handleLinkClick(e, 'privacy')}
            className="hover:text-white transition-colors"
          >
            Privacy Policy
          </a>
          <a
            href="/about"
            onClick={(e) => handleLinkClick(e, 'about')}
            className="hover:text-white transition-colors"
          >
            About Us
          </a>
          <a
            href="/contact"
            onClick={(e) => handleLinkClick(e, 'contact')}
            className="hover:text-white transition-colors"
          >
            Contact Us
          </a>
        </nav>
      </footer>
    </div>
  );
};

export const PrivacyPolicyPage: React.FC<{
  onNavigatePage: (page: PublicPageType) => void;
}> = ({ onNavigatePage }) => {
  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="space-y-1">
        <p className="text-xs text-blue-400 font-medium">Sathi AI BD</p>
        <h1 className="text-xl sm:text-2xl font-bold text-white">Privacy Policy</h1>
      </div>

      <section className="rounded-2xl bg-[#111115] border border-white/10 p-5 sm:p-6 space-y-4 text-sm text-zinc-300 leading-relaxed">
        <div className="flex items-start gap-3 p-4 rounded-xl bg-black/50 border border-white/10">
          <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <p className="text-white font-medium">
            সাথী এ আই ইউজারের কোনো ব্যক্তিগত চ্যাট ডাটা সেভ করে না, শুধু Google AdSense এর জন্য কুকি ব্যবহার হতে পারে।
          </p>
        </div>

        <div className="space-y-2">
          <h2 className="text-base font-semibold text-white">তথ্য ও গোপনীয়তা নীতি</h2>
          <p className="text-xs sm:text-sm text-zinc-300">
            আমরা ব্যবহারকারীর গোপনীয়তাকে সর্বোচ্চ গুরুত্ব দিই। আপনার ব্যক্তিগত চ্যাট, পাসওয়ার্ড বা
            সংবেদনশীল কোনো তথ্য তৃতীয় পক্ষের কাছে বিক্রি বা শেয়ার করা হয় না।
          </p>
        </div>

        <div className="space-y-2">
          <h2 className="text-base font-semibold text-white">Google AdSense ও Cookies</h2>
          <p className="text-xs sm:text-sm text-zinc-300">
            এই ওয়েবসাইট সম্পূর্ণ ফ্রিতে চালানোর জন্য Google AdSense বিজ্ঞাপন প্রদর্শন করতে পারে। Google
            AdSense প্রাসঙ্গিক বিজ্ঞাপন দেখাতে আপনার ব্রাউজারে কুকি (Cookies) ব্যবহার করতে পারে। আপনি
            চাইলে আপনার ব্রাউজারের সেটিংস থেকে যেকোনো সময় কুকি বন্ধ করতে পারেন।
          </p>
        </div>

        <div className="space-y-2">
          <h2 className="text-base font-semibold text-white">যোগাযোগ</h2>
          <p className="text-xs sm:text-sm text-zinc-300">
            প্রাইভেসি পলিসি সম্পর্কে কোনো প্রশ্ন থাকলে আমাদের ইমেইল করুন:{' '}
            <a href={`mailto:${USER_CONTACT_EMAIL}`} className="text-blue-400 hover:underline">
              {USER_CONTACT_EMAIL}
            </a>
          </p>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400 pt-1">
        <button
          type="button"
          onClick={() => onNavigatePage('about')}
          className="hover:text-white transition-colors"
        >
          About Us
        </button>
        <button
          type="button"
          onClick={() => onNavigatePage('contact')}
          className="hover:text-white transition-colors"
        >
          Contact Us
        </button>
      </div>
    </div>
  );
};

export const AboutUsPage: React.FC<{
  onNavigatePage: (page: PublicPageType) => void;
}> = ({ onNavigatePage }) => {
  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="space-y-1">
        <p className="text-xs text-blue-400 font-medium">Sathi AI BD</p>
        <h1 className="text-xl sm:text-2xl font-bold text-white">About Us</h1>
      </div>

      <section className="rounded-2xl bg-[#111115] border border-white/10 p-5 sm:p-6 space-y-4 text-sm text-zinc-300 leading-relaxed">
        <p className="text-base sm:text-lg font-medium text-white">
          সাথী এ আই হলো বাংলাদেশের ছেলেমেয়েদের জন্য বাংলা বন্ধু এআই, যে বাংলা ভাষায় গল্প, পড়াশোনা আর মনের কথা শুনে।
        </p>

        <p className="text-xs sm:text-sm text-zinc-300">
          আমাদের লক্ষ্য হলো বাংলাদেশের স্কুল, কলেজ ও মাদ্রাসার শিক্ষার্থীদের পাশাপাশি সাধারণ মানুষ যেন
          নিজের মাতৃভাষা বাংলায় সহজে যেকোনো কিছু শিখতে, জানতে এবং মন খুলে কথা বলতে পারেন।
        </p>

        <div className="space-y-2 pt-1">
          <h2 className="text-base font-semibold text-white">সাথী এ আই-তে যা যা পাবেন</h2>
          <ul className="text-xs sm:text-sm text-zinc-300 space-y-1.5 list-disc list-inside">
            <li>বাংলা ও ইংরেজিতে বন্ধুসুলভ AI চ্যাট এবং গল্প বা কবিতা লেখা</li>
            <li>স্কুল (Class 6 থেকে HSC) এবং কওমি মাদ্রাসার পড়াশোনায় সহায়তা</li>
            <li>১১৪টি সূরাসহ কুরআন শরীফ ও দৈনন্দিন ইসলামিক ছোট দোয়া</li>
            <li>ছবি দেখে অংক সমাধান, মডেল টেস্ট ও স্টাডি নোট</li>
          </ul>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400 pt-1">
        <button
          type="button"
          onClick={() => onNavigatePage('privacy')}
          className="hover:text-white transition-colors"
        >
          Privacy Policy
        </button>
        <button
          type="button"
          onClick={() => onNavigatePage('contact')}
          className="hover:text-white transition-colors"
        >
          Contact Us
        </button>
      </div>
    </div>
  );
};

export const ContactUsPage: React.FC<{
  onNavigatePage: (page: PublicPageType) => void;
}> = ({ onNavigatePage }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setStatusMsg(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (trimmedName.length < 2) {
      setStatusMsg({ type: 'error', text: 'অনুগ্রহ করে আপনার নাম লিখুন।' });
      return;
    }
    if (!isValidEmailAddress(trimmedEmail)) {
      setStatusMsg({ type: 'error', text: 'অনুগ্রহ করে সঠিক ইমেইল ঠিকানা দিন।' });
      return;
    }
    if (trimmedMessage.length < 5) {
      setStatusMsg({ type: 'error', text: 'অনুগ্রহ করে আপনার মেসেজ লিখুন।' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          message: trimmedMessage,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
      if (!res.ok) {
        throw new Error(data.error || 'মেসেজ পাঠাতে সমস্যা হয়েছে।');
      }
      setName('');
      setEmail('');
      setMessage('');
      setStatusMsg({
        type: 'success',
        text: data.message || 'আপনার মেসেজ সফলভাবে পাঠানো হয়েছে। ধন্যবাদ!',
      });
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'মেসেজ পাঠানো যায়নি। আবার চেষ্টা করুন।',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="space-y-1">
        <p className="text-xs text-blue-400 font-medium">Sathi AI BD</p>
        <h1 className="text-xl sm:text-2xl font-bold text-white">Contact Us</h1>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-[#111115] border border-white/10 p-5 sm:p-6 space-y-4"
      >
        <div>
          <label htmlFor="contact-name" className="block text-xs text-zinc-300 mb-1.5">
            নাম *
          </label>
          <input
            id="contact-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="আপনার নাম লিখুন"
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-black border border-white/15 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-white/30"
          />
        </div>

        <div>
          <label htmlFor="contact-email" className="block text-xs text-zinc-300 mb-1.5">
            ইমেইল *
          </label>
          <input
            id="contact-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="example@gmail.com"
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-black border border-white/15 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-white/30"
          />
        </div>

        <div>
          <label htmlFor="contact-message" className="block text-xs text-zinc-300 mb-1.5">
            মেসেজ *
          </label>
          <textarea
            id="contact-message"
            rows={4}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="আপনার প্রশ্ন বা মতামত লিখুন..."
            className="w-full p-3.5 rounded-xl bg-black border border-white/15 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-white/30 resize-y"
          />
        </div>

        {statusMsg && (
          <div
            role="status"
            className={`p-3 rounded-xl border text-xs font-medium flex items-center gap-2 ${
              statusMsg.type === 'success'
                ? 'bg-emerald-950/50 border-emerald-500/30 text-emerald-300'
                : 'bg-rose-950/50 border-rose-500/30 text-rose-300'
            }`}
          >
            {statusMsg.type === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
            <span>{statusMsg.text}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="min-h-[44px] px-5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors"
        >
          {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          <span>{submitting ? 'পাঠানো হচ্ছে...' : 'মেসেজ পাঠান'}</span>
        </button>

        <div className="pt-4 border-t border-white/10 flex items-center gap-2 text-xs sm:text-sm text-zinc-300">
          <Mail className="w-4 h-4 text-blue-400 shrink-0" />
          <span>ইমেইল:</span>
          <a
            href={`mailto:${USER_CONTACT_EMAIL}`}
            className="text-blue-400 hover:underline font-medium"
          >
            {USER_CONTACT_EMAIL}
          </a>
        </div>
      </form>

      <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400 pt-1">
        <button
          type="button"
          onClick={() => onNavigatePage('privacy')}
          className="hover:text-white transition-colors"
        >
          Privacy Policy
        </button>
        <button
          type="button"
          onClick={() => onNavigatePage('about')}
          className="hover:text-white transition-colors"
        >
          About Us
        </button>
      </div>
    </div>
  );
};

export const PublicStandaloneShell: React.FC<
  PublicNavProps & {
    page: PublicPageType;
  }
> = ({ page, onNavigateHome, onNavigatePage }) => {
  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <header className="h-14 border-b border-white/10 bg-black/95 px-4 flex items-center justify-between">
        <button
          type="button"
          onClick={onNavigateHome}
          className="inline-flex items-center gap-2 text-white font-semibold"
        >
          <img
            src="/sathi-logo.png"
            alt="Sathi AI BD"
            className="w-7 h-7 rounded-lg object-cover border border-white/10"
          />
          <span className="text-sm sm:text-base">Sathi AI BD</span>
        </button>

        <button
          type="button"
          onClick={onNavigateHome}
          className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl bg-[#141418] hover:bg-white/10 border border-white/10 text-xs font-medium text-zinc-200 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>হোমে ফিরুন</span>
        </button>
      </header>

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 py-6 sm:py-8">
        {page === 'privacy' && <PrivacyPolicyPage onNavigatePage={onNavigatePage} />}
        {page === 'about' && <AboutUsPage onNavigatePage={onNavigatePage} />}
        {page === 'contact' && <ContactUsPage onNavigatePage={onNavigatePage} />}
      </main>

      <footer className="border-t border-white/10 py-4 px-4">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-zinc-400">
          <span>© {new Date().getFullYear()} Sathi AI BD</span>
          <nav className="flex items-center gap-4">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigateHome();
              }}
              className="hover:text-white transition-colors"
            >
              Home
            </a>
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                onNavigatePage('privacy');
              }}
              className="hover:text-white transition-colors"
            >
              Privacy Policy
            </a>
            <a
              href="/about"
              onClick={(e) => {
                e.preventDefault();
                onNavigatePage('about');
              }}
              className="hover:text-white transition-colors"
            >
              About Us
            </a>
            <a
              href="/contact"
              onClick={(e) => {
                e.preventDefault();
                onNavigatePage('contact');
              }}
              className="hover:text-white transition-colors"
            >
              Contact Us
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
};
