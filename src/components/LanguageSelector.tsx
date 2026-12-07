import React from 'react';
import { Languages } from 'lucide-react';
import { getLanguageOption, SUPPORTED_LANGUAGES } from '../constants/languages';
import { useUiLanguage } from '../contexts/UiLanguageContext';
import type { ResponseLanguageCode } from '../types';

interface LanguageSelectorProps {
  value: ResponseLanguageCode;
  onChange: (lang: ResponseLanguageCode) => void;
  compact?: boolean;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  value,
  onChange,
  compact = false,
}) => {
  const { uiLang, t } = useUiLanguage();
  const current = getLanguageOption(value);

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2.5 ${
        compact
          ? 'py-2 px-3 rounded-xl bg-[#18181d] border border-white/10'
          : 'p-3.5 rounded-2xl bg-[#18181d] border border-white/10'
      }`}
    >
      <div className="flex items-center gap-2 min-w-0">
        <Languages className="w-4 h-4 text-blue-400 shrink-0" />
        <div className="min-w-0">
          <p className="text-xs font-semibold text-white truncate">
            {t('AI Response Language', 'এআই উত্তরের ভাষা')}
          </p>
          {!compact && (
            <p className="text-[11px] text-zinc-400 truncate">
              {current.nativeName} ({uiLang === 'bn' ? current.bengaliName : current.englishName})
            </p>
          )}
        </div>
      </div>

      <select
        aria-label={t('Select AI response language', 'উত্তরের ভাষা নির্বাচন করুন')}
        value={value}
        onChange={(e) => onChange(e.target.value as ResponseLanguageCode)}
        className="min-h-[38px] max-w-full px-3 rounded-xl bg-black border border-white/15 text-xs font-medium text-white focus:outline-none focus:border-white/30"
      >
        {SUPPORTED_LANGUAGES.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.nativeName} — {uiLang === 'bn' ? lang.bengaliName : lang.englishName}
          </option>
        ))}
      </select>
    </div>
  );
};
