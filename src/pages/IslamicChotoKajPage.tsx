import React, { useMemo, useRef, useState } from 'react';
import { Check, Copy, Loader2, Search, Send } from 'lucide-react';
import { AiErrorBanner } from '../components/AiErrorBanner';
import { RichAnswer } from '../components/RichAnswer';
import { AiClientError, streamAiSse } from '../utils/api';
import type {
  AiErrorCode,
  GeminiModelId,
  GeminiModelOption,
  HistoryItem,
  QuotaState,
  ResponseLanguageCode,
} from '../types';

interface IslamicChotoKajPageProps {
  isOnline: boolean;
  responseLanguage: ResponseLanguageCode;
  activeModel: GeminiModelId;
  availableModels: GeminiModelOption[];
  onSwitchModel: (modelId: GeminiModelId) => Promise<void> | void;
  onBusyChange: (busy: boolean) => void;
  onResultSuccess: (item: HistoryItem, quota: QuotaState) => void;
}

interface DailyDuaItem {
  id: string;
  category: 'sleep' | 'food' | 'prayer' | 'daily';
  titleBn: string;
  arabic: string;
  pronunciationBn: string;
  meaningBn: string;
}

interface IslamicGkItem {
  id: string;
  categoryBn: string;
  questionBn: string;
  answerBn: string;
}

const DAILY_DUAS: DailyDuaItem[] = [
  {
    id: 'sleep_before',
    category: 'sleep',
    titleBn: 'ঘুমানোর আগের দোয়া (ঘুমের দোয়া)',
    arabic: 'اللَّهُمَّ بِاسْمِكَ أَمُوتُ وَأَحْيَا',
    pronunciationBn: 'আল্লাহুম্মা বিসমিকা আমূতু ওয়া আহইয়া।',
    meaningBn: 'হে আল্লাহ! আপনার নামেই আমি ঘুমাচ্ছি (মৃত্যুবরণ করি) এবং আপনার নামেই জেগে উঠব। (সহীহ বুখারী)',
  },
  {
    id: 'sleep_wake',
    category: 'sleep',
    titleBn: 'ঘুম থেকে ওঠার দোয়া',
    arabic: 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ',
    pronunciationBn: 'আলহামদুলিল্লাহিল্লাযী আহইয়ানা বা’দা মা আমাতানা ওয়া ইলাইহিন-নুশূর।',
    meaningBn: 'সমস্ত প্রশংসা সেই আল্লাহর জন্য, যিনি আমাদের মৃত্যুর পর আবার জীবিত করেছেন এবং তাঁরই কাছে আমাদের ফিরে যেতে হবে। (সহীহ বুখারী)',
  },
  {
    id: 'food_start',
    category: 'food',
    titleBn: 'খাবার শুরুর দোয়া (খাবারের দোয়া)',
    arabic: 'بِسْمِ اللَّهِ وَعَلَى بَرَكَةِ اللَّهِ',
    pronunciationBn: 'বিসমিল্লাহি ওয়া আলা বারাকাতিল্লাহ।',
    meaningBn: 'আল্লাহর নামে ও আল্লাহর বরকতে খাওয়া শুরু করছি।',
  },
  {
    id: 'food_forgot',
    category: 'food',
    titleBn: 'খাওয়ার শুরুতে বিসমিল্লাহ ভুলে গেলে দোয়া',
    arabic: 'بِسْمِ اللَّهِ أَوَّلَهُ وَآخِرَهُ',
    pronunciationBn: 'বিসমিল্লাহি আওয়ালাহু ওয়া আখিরাহু।',
    meaningBn: 'খাবারের শুরুতে এবং শেষে আল্লাহর নামে। (আবু দাউদ, তিরমিযী)',
  },
  {
    id: 'food_end',
    category: 'food',
    titleBn: 'খাবার শেষের দোয়া',
    arabic: 'الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنَا وَسَقَانَا وَجَعَلَنَا مُسْلِمِينَ',
    pronunciationBn: 'আলহামদুলিল্লাহিল্লাযী আতআমানা ওয়া সাকানা ওয়া জাআলানা মুসলিমীন।',
    meaningBn: 'সমস্ত প্রশংসা সেই আল্লাহর জন্য, যিনি আমাদের খাইয়েছেন, পান করিয়েছেন এবং আমাদের মুসলমান বানিয়েছেন। (তিরমিযী)',
  },
  {
    id: 'wudu_end',
    category: 'prayer',
    titleBn: 'ওজুর পরের দোয়া (কালিমা শাহাদাত)',
    arabic: 'أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ',
    pronunciationBn: 'আশহাদু আল্লা ইলাহা ইল্লাল্লাহু ওয়াহদাহু লা শারীকা লাহু ওয়া আশহাদু আন্না মুহাম্মাদান আবদুহু ওয়া রাসূলুহু।',
    meaningBn: 'আমি সাক্ষ্য দিচ্ছি যে আল্লাহ ছাড়া কোনো মাবুদ নেই, তিনি এক ও তাঁর কোনো শরীক নেই; এবং মুহাম্মদ (সা.) তাঁর বান্দা ও রাসূল। (সহীহ মুসলিম)',
  },
  {
    id: 'namaz_sana',
    category: 'prayer',
    titleBn: 'নামাজের শুরুতে ছানা',
    arabic: 'سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ وَتَبَارَكَ اسْمُكَ وَتَعَالَى جَدُّكَ وَلَا إِلَهَ غَيْرُكَ',
    pronunciationBn: 'সুবহানাকা আল্লাহুম্মা ওয়া বিহামদিকা ওয়া তাবারাকাসমুকা ওয়া তাআলা জাদ্দুকা ওয়া লা ইলাহা গাইরুক।',
    meaningBn: 'হে আল্লাহ! আপনি পবিত্র ও প্রশংসাময়, আপনার নাম বরকতময়, আপনার মর্যাদা সুউচ্চ এবং আপনি ছাড়া কোনো উপাস্য নেই।',
  },
  {
    id: 'namaz_ruku_sujood',
    category: 'prayer',
    titleBn: 'রুকু ও সিজদার দোয়া (তাসবীহ)',
    arabic: 'سُبْحَانَ رَبِّيَ الْعَظِيمِ · سُبْحَانَ رَبِّيَ الْأَعْلَى',
    pronunciationBn: 'রুকুতে (৩ বার): সুবহানা রাব্বিয়াল আযীম। সিজদায় (৩ বার): সুবহানা রাব্বিয়াল আ’লা।',
    meaningBn: 'আমার মহান প্রতিপালক পবিত্র; আমার সুউচ্চ প্রতিপালক পবিত্র।',
  },
  {
    id: 'namaz_masura',
    category: 'prayer',
    titleBn: 'নামাজে সালাম ফেরানোর আগে দোয়া মাসূরা',
    arabic: 'اللَّهُمَّ إِنِّي ظَلَمْتُ نَفْسِي ظُلْمًا كَثِيرًا وَلَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ فَاغْفِرْ لِي مَغْفِرَةً مِنْ عِنْدِكَ وَارْحَمْنِي إِنَّكَ أَنْتَ الْغَفُورُ الرَّحِيمُ',
    pronunciationBn: 'আল্লাহুম্মা ইন্নী যলামতু নাফসী যুলমান কাছীরা, ওয়ালা ইয়াগফিরুয যুনূবা ইল্লা আনতা ফাগফিরলী মাগফিরাতাম মিন ইনদিকা ওয়ারহামনী, ইন্নাকা আনতাল গাফূরুর রাহীম।',
    meaningBn: 'হে আল্লাহ! আমি নিজের ওপর অনেক জুলুম করেছি, আপনি ছাড়া গুনাহ মাফ করার কেউ নেই। আপনার পক্ষ থেকে আমাকে ক্ষমা করুন ও দয়া করুন। (সহীহ বুখারী)',
  },
  {
    id: 'mosque_enter',
    category: 'prayer',
    titleBn: 'মসজিদে প্রবেশ ও বের হওয়ার দোয়া',
    arabic: 'اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ · اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ',
    pronunciationBn: 'প্রবেশ: আল্লাহুম্মাফ তাহলী আবওয়াবা রাহমাতিকা। বের হওয়া: আল্লাহুম্মা ইন্নী আসআলুকা মিন ফাদলিকা।',
    meaningBn: 'হে আল্লাহ! আমার জন্য আপনার রহমতের দরজা খুলে দিন। (বের হওয়ার সময়) হে আল্লাহ! আমি আপনার অনুগ্রহ প্রার্থনা করছি। (সহীহ মুসলিম)',
  },
  {
    id: 'home_exit',
    category: 'daily',
    titleBn: 'বাড়ি থেকে বের হওয়ার দোয়া',
    arabic: 'بِسْمِ اللَّهِ تَوَكَّلْتُ عَلَى اللَّهِ وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    pronunciationBn: 'বিসমিল্লাহি তাওয়াক্কালতু আলাল্লাহি ওয়ালা হাওলা ওয়ালা কুওয়াতা ইল্লা বিল্লাহ।',
    meaningBn: 'আল্লাহর নামে বের হচ্ছি, আল্লাহর ওপর ভরসা করলাম। আল্লাহর সাহায্য ছাড়া কোনো শক্তি বা সামর্থ্য নেই। (আবু দাউদ, তিরমিযী)',
  },
  {
    id: 'toilet_enter_exit',
    category: 'daily',
    titleBn: 'বাথরুমে প্রবেশ ও বের হওয়ার দোয়া',
    arabic: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْخُبُثِ وَالْخَبَائِثِ · غُفْرَانَكَ',
    pronunciationBn: 'প্রবেশের আগে: আল্লাহুম্মা ইন্নী আউযুবিকা মিনাল খুবুছি ওয়াল খাবা-ইছ। বের হয়ে: গুফরানাকা।',
    meaningBn: 'হে আল্লাহ! আমি পুরুষ ও নারী দুষ্ট জিনের অনিষ্ট থেকে আপনার আশ্রয় চাই। (বের হয়ে) হে আল্লাহ, আপনার ক্ষমা চাই।',
  },
  {
    id: 'travel_dua',
    category: 'daily',
    titleBn: 'যানবাহন বা ভ্রমণের দোয়া',
    arabic: 'سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَى رَبِّنَا لَمُنْقَلِبُونَ',
    pronunciationBn: 'সুবহানাল্লাযী সাখখারা লানা হাযা ওয়ামা কুন্না লাহু মুকরিনীন ওয়া ইন্না ইলা রাব্বিনা লামুনকালিবূন।',
    meaningBn: 'পবিত্র সেই সত্তা, যিনি আমাদের জন্য একে বশীভূত করে দিয়েছেন; অথচ আমরা একে বশ করতে সক্ষম ছিলাম না। নিশ্চয়ই আমরা আমাদের রবের কাছে ফিরে যাব।',
  },
  {
    id: 'parents_knowledge',
    category: 'daily',
    titleBn: 'মা-বাবার জন্য ও জ্ঞান বৃদ্ধির দোয়া',
    arabic: 'رَبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا · رَبِّ زِدْنِي عِلْمًا',
    pronunciationBn: 'মা-বাবা: রাব্বির হামহুমা কামা রাব্বায়ানী সগীরা। জ্ঞান বৃদ্ধি: রাব্বি যিদনী ইলমা।',
    meaningBn: 'হে রব! তাঁদের প্রতি দয়া করুন যেমন তাঁরা শৈশবে আমাকে লালন-পালন করেছেন। হে রব! আমার জ্ঞান বৃদ্ধি করুন।',
  },
];

const ISLAMIC_GK: IslamicGkItem[] = [
  {
    id: 'pillars',
    categoryBn: 'মৌলিক আকীদা',
    questionBn: 'ইসলামের মূল ভিত্তি (রুকন) কয়টি ও কী কী?',
    answerBn:
      'ইসলামের ভিত্তি ৫টি: ১) কালিমা (ঈমান), ২) সালাত (নামাজ), ৩) সাওম (রোজা), ৪) হজ, এবং ৫) যাকাত।',
  },
  {
    id: 'iman',
    categoryBn: 'মৌলিক আকীদা',
    questionBn: 'ঈমানের মূল বিষয় (ঈমানে মুফাসসাল) কয়টি?',
    answerBn:
      '৭টি বিষয়ের ওপর দৃঢ় বিশ্বাস: আল্লাহ, ফেরেশতাগণ, আসমানী কিতাবসমূহ, নবী-রাসূলগণ, আখিরাত (কিয়ামত), তাকদীর (ভালো-মন্দ আল্লাহর পক্ষ থেকে), এবং মৃত্যুর পর পুনরুত্থান।',
  },
  {
    id: 'rakat',
    categoryBn: 'নামাজ ও ইবাদত',
    questionBn: 'পাঁচ ওয়াক্ত নামাজের রাকাত সংখ্যা কত?',
    answerBn:
      'ফজর: ২ সুন্নত + ২ ফরজ (৪ রাকাত)। যোহর: ৪ সুন্নত + ৪ ফরজ + ২ সুন্নত + ২ নফল (১২ রাকাত)। আসর: ৪ সুন্নত (গায়রে মুআক্কাদাহ) + ৪ ফরজ। মাগরিব: ৩ ফরজ + ২ সুন্নত + ২ নফল। ইশা: ৪ সুন্নত + ৪ ফরজ + ২ সুন্নত + ২ নফল + ৩ বিতর।',
  },
  {
    id: 'wudu_ghusl',
    categoryBn: 'পবিত্রতা',
    questionBn: 'ওজুর ফরজ কয়টি এবং গোসলের ফরজ কয়টি?',
    answerBn:
      'ওজুর ফরজ ৪টি: ১) সমস্ত মুখমণ্ডল ধোয়া, ২) কনুইসহ উভয় হাত ধোয়া, ৩) মাথার চার ভাগের এক ভাগ মাসেহ করা, ৪) টাখনুসহ উভয় পা ধোয়া। গোসলের ফরজ ৩টি: ১) গড়গড়াসহ কুলি করা, ২) নাকে পানি দেওয়া, ৩) সমস্ত শরীর ভালোভাবে ধোয়া।',
  },
  {
    id: 'quran_facts',
    categoryBn: 'আল-কোরআন',
    questionBn: 'পবিত্র কোরআনের মৌলিক সাধারণ জ্ঞান (সূরা, পারা, আয়াত)?',
    answerBn:
      'মোট সূরা: ১১৪টি (৮৬টি মাক্কী, ২৮টি মাদানী)। মোট পারা: ৩০টি। প্রথম সূরা: আল-ফাতিহা, শেষ সূরা: আন-নাস। সবচেয়ে বড় সূরা: আল-বাকারা, সবচেয়ে ছোট সূরা: আল-কাওসার। সর্বপ্রথম নাজিল হয় সূরা আলাকের প্রথম ৫ আয়াত। নাজিল হতে সময় লেগেছে প্রায় ২৩ বছর।',
  },
  {
    id: 'prophet',
    categoryBn: 'সীরাত ও ইতিহাস',
    questionBn: 'হযরত মুহাম্মদ (সা.)-এর সংক্ষিপ্ত জীবনী ও ৪ খলিফার নাম?',
    answerBn:
      'জন্ম: ৫৭০ খ্রিষ্টাব্দে (১২ রবিউল আউয়াল, মক্কা)। পিতা: আব্দুল্লাহ, মাতা: আমিনা। ৪০ বছর বয়সে হেরা গুহায় নবুওয়াত লাভ করেন। ৬২২ খ্রিষ্টাব্দে মদীনায় হিজরত এবং ৬৩২ খ্রিষ্টাব্দে (৬৩ বছর বয়সে) ইন্তেকাল করেন। ইসলামের ৪ খলিফা: ১) হযরত আবু বকর (রা.), ২) হযরত উমর (রা.), ৩) হযরত উসমান (রা.), ৪) হযরত আলী (রা.)।',
  },
  {
    id: 'kitab_angels',
    categoryBn: 'মৌলিক আকীদা',
    questionBn: 'প্রধান ৪টি আসমানী কিতাব ও ৪ জন প্রসিদ্ধ ফেরেশতা কারা?',
    answerBn:
      '৪টি প্রধান আসমানী কিতাব: তাওরাত (মূসা আ.), যাবূর (দাউদ আ.), ইঞ্জীল (ঈসা আ.), আল-কোরআন (মুহাম্মদ সা.)। ৪ জন প্রসিদ্ধ ফেরেশতা: জিবরাঈল (আ.) — ওহী বহনকারী, মীকাঈল (আ.) — বৃষ্টি ও রিযিক, ইসরাফীল (আ.) — শিঙ্গা ফুঁকবেন, আযরাঈল (আ.) — জান কবযকারী।',
  },
  {
    id: 'ashara',
    categoryBn: 'ইসলামের ইতিহাস',
    questionBn: 'আশারায়ে মুবাশশারা বলতে কী বোঝায়?',
    answerBn:
      'দুনিয়াতে জীবিত অবস্থায় জান্নাতের সুসংবাদপ্রাপ্ত ১০ জন সাহাবীকে আশারায়ে মুবাশশারা বলা হয় (আবু বকর, উমর, উসমান, আলী, তালহা, যুবায়ের, আব্দুর রহমান ইবনে আউফ, সা’দ ইবনে আবী ওয়াক্কাস, সাঈদ ইবনে যায়িদ, আবু উবায়দা ইবনুল জাররাহ রা.)।',
  },
];

export const IslamicChotoKajPage: React.FC<IslamicChotoKajPageProps> = ({
  isOnline,
  activeModel,
  availableModels,
  onSwitchModel,
  onBusyChange,
  onResultSuccess,
}) => {
  const [tab, setTab] = useState<'duas' | 'gk'>('duas');
  const [category, setCategory] = useState<'all' | 'sleep' | 'food' | 'prayer' | 'daily'>('all');
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<AiErrorCode | undefined>(undefined);
  const [retryAfterSec, setRetryAfterSec] = useState<number | undefined>(undefined);
  const [answer, setAnswer] = useState<string | null>(null);
  const inFlightRef = useRef(false);

  const filteredDuas = useMemo(() => {
    const q = search.trim().toLowerCase();
    return DAILY_DUAS.filter((d) => {
      const catOk = category === 'all' || d.category === category;
      if (!catOk) return false;
      if (!q) return true;
      return (
        d.titleBn.toLowerCase().includes(q) ||
        d.pronunciationBn.toLowerCase().includes(q) ||
        d.meaningBn.toLowerCase().includes(q)
      );
    });
  }, [category, search]);

  const filteredGk = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return ISLAMIC_GK;
    return ISLAMIC_GK.filter(
      (item) =>
        item.questionBn.toLowerCase().includes(q) ||
        item.answerBn.toLowerCase().includes(q) ||
        item.categoryBn.toLowerCase().includes(q)
    );
  }, [search]);

  const handleCopy = async (id: string, text: string) => {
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
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  const askQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inFlightRef.current) return;
    if (!isOnline) {
      setError('ইন্টারনেট নেই। তবে উপরের সব দোয়া ও ইসলামিক সাধারণ জ্ঞান অফলাইনেই পড়া যাবে।');
      return;
    }
    if (!question.trim()) return;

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
          subject: 'ইসলামিক ছোট কাজ — দোয়া ও সাধারণ জ্ঞান',
          level: 'সহজ বাংলা',
          question,
          responseLanguage: 'bn',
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
        setError(err instanceof Error ? err.message : 'উত্তর তৈরি করা যায়নি।');
      }
      setAnswer(null);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
      onBusyChange(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold text-white">ইসলামিক ছোট কাজ</h1>
        <p className="text-xs text-zinc-400 mt-0.5">
          দৈনন্দিন ছোট দোয়া ও ইসলামিক সাধারণ জ্ঞান (অফলাইনেও পড়া যাবে)
        </p>
      </div>

      {/* Simple 2-Tab Switch */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setTab('duas')}
          className={`min-h-[42px] px-3 rounded-xl border text-xs sm:text-sm font-semibold transition-colors ${
            tab === 'duas'
              ? 'bg-emerald-700 text-white border-emerald-600'
              : 'bg-[#111115] border-white/10 text-zinc-300 hover:border-white/25'
          }`}
        >
          দৈনন্দিন ছোট দোয়া
        </button>
        <button
          type="button"
          onClick={() => setTab('gk')}
          className={`min-h-[42px] px-3 rounded-xl border text-xs sm:text-sm font-semibold transition-colors ${
            tab === 'gk'
              ? 'bg-emerald-700 text-white border-emerald-600'
              : 'bg-[#111115] border-white/10 text-zinc-300 hover:border-white/25'
          }`}
        >
          ইসলামিক সাধারণ জ্ঞান
        </button>
      </div>

      {/* Search + Category Filter */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tab === 'duas' ? 'দোয়া খুঁজুন (ঘুম, খাবার, নামাজ)...' : 'প্রশ্ন খুঁজুন...'}
            className="w-full min-h-[42px] pl-10 pr-3.5 rounded-xl bg-[#111115] border border-white/10 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-white/25"
          />
        </div>

        {tab === 'duas' && (
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as typeof category)}
            className="min-h-[42px] px-3 rounded-xl bg-[#111115] border border-white/10 text-xs sm:text-sm text-white focus:outline-none focus:border-white/25"
          >
            <option value="all">সব দোয়া</option>
            <option value="sleep">ঘুমের দোয়া</option>
            <option value="food">খাবারের দোয়া</option>
            <option value="prayer">নামাজ ও ওজু</option>
            <option value="daily">দৈনন্দিন চলাফেরা</option>
          </select>
        )}
      </div>

      {/* Tab 1: Daily Small Duas */}
      {tab === 'duas' && (
        <div className="rounded-2xl bg-[#111115] border border-white/10 divide-y divide-white/10">
          {filteredDuas.length === 0 ? (
            <p className="p-6 text-center text-sm text-zinc-400">কোনো দোয়া পাওয়া যায়নি।</p>
          ) : (
            filteredDuas.map((dua) => {
              const isCopied = copiedId === dua.id;
              return (
                <div key={dua.id} className="p-4 sm:p-5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-semibold text-emerald-400">{dua.titleBn}</h2>
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopy(
                          dua.id,
                          `${dua.titleBn}\n${dua.arabic}\nউচ্চারণ: ${dua.pronunciationBn}\nঅর্থ: ${dua.meaningBn}`
                        )
                      }
                      className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] text-zinc-300 inline-flex items-center gap-1 shrink-0"
                    >
                      {isCopied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                      <span>{isCopied ? 'কপি হয়েছে' : 'কপি'}</span>
                    </button>
                  </div>
                  <p dir="rtl" lang="ar" className="font-quran text-xl sm:text-2xl text-right text-white leading-loose">
                    {dua.arabic}
                  </p>
                  <p className="text-xs sm:text-sm text-zinc-200">
                    <span className="text-zinc-400">উচ্চারণ: </span>
                    {dua.pronunciationBn}
                  </p>
                  <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                    <span>অর্থ: </span>
                    {dua.meaningBn}
                  </p>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Tab 2: Islamic General Knowledge */}
      {tab === 'gk' && (
        <div className="rounded-2xl bg-[#111115] border border-white/10 divide-y divide-white/10">
          {filteredGk.length === 0 ? (
            <p className="p-6 text-center text-sm text-zinc-400">কোনো তথ্য পাওয়া যায়নি।</p>
          ) : (
            filteredGk.map((item) => (
              <div key={item.id} className="p-4 sm:p-5 space-y-1.5">
                <p className="text-[11px] font-medium text-emerald-400">{item.categoryBn}</p>
                <h2 className="text-sm sm:text-base font-semibold text-white">{item.questionBn}</h2>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">{item.answerBn}</p>
              </div>
            ))
          )}
        </div>
      )}

      {/* Minimal Ask Any Dua / Islamic Question */}
      <form
        onSubmit={askQuestion}
        className="rounded-2xl bg-[#111115] border border-white/10 p-4 space-y-3"
      >
        <label className="block text-xs font-semibold text-zinc-300">
          আরও কোনো দোয়া বা ইসলামিক প্রশ্ন জানতে লিখুন
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="যেমন: আয়াতুল কুরসীর বাংলা অর্থ বা জানাজার নামাজের দোয়া..."
            className="flex-1 min-h-[42px] px-3.5 rounded-xl bg-black border border-white/10 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-white/25"
          />
          <button
            type="submit"
            disabled={loading || !isOnline || !question.trim()}
            className="min-h-[42px] px-4 rounded-xl bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shrink-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            <span>জানুন</span>
          </button>
        </div>
      </form>

      <AiErrorBanner
        error={error}
        errorCode={errorCode}
        retryAfterSec={retryAfterSec}
        retrying={loading}
        activeModel={activeModel}
        availableModels={availableModels}
        onSwitchModel={onSwitchModel}
      />

      {Boolean(answer) && answer && (
        <div className="rounded-2xl bg-[#111115] border border-white/10 p-5">
          <RichAnswer content={answer} isStreaming={loading} language="bn" />
        </div>
      )}
    </div>
  );
};
