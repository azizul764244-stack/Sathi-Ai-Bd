import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Crop,
  Download,
  Eraser,
  Maximize2,
  RotateCcw,
  Sliders,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useUiLanguage } from '../contexts/UiLanguageContext';

interface FreeImageEditorModalProps {
  open: boolean;
  initialImageUrl?: string;
  onClose: () => void;
  onApplyToChat: (dataUrl: string) => void;
}

type AspectPreset = 'original' | '1:1' | '4:3' | '16:9' | '3:4' | '9:16';
type FilterPreset =
  | 'original'
  | 'bw'
  | 'sepia'
  | 'vintage'
  | 'vibrant'
  | 'cool'
  | 'blur'
  | 'high-contrast';
type BgBackdrop = 'transparent' | '#ffffff' | '#1d4ed8' | '#000000';

const ASPECT_OPTIONS: { id: AspectPreset; label: string; ratio: number | null }[] = [
  { id: 'original', label: 'Original', ratio: null },
  { id: '1:1', label: '1:1', ratio: 1 },
  { id: '4:3', label: '4:3', ratio: 4 / 3 },
  { id: '16:9', label: '16:9', ratio: 16 / 9 },
  { id: '3:4', label: '3:4', ratio: 3 / 4 },
  { id: '9:16', label: '9:16', ratio: 9 / 16 },
];

const FILTER_OPTIONS: { id: FilterPreset; labelEn: string; labelBn: string }[] = [
  { id: 'original', labelEn: 'Original', labelBn: 'আসল' },
  { id: 'bw', labelEn: 'B&W', labelBn: 'সাদাকালো' },
  { id: 'sepia', labelEn: 'Sepia', labelBn: 'সেপিয়া' },
  { id: 'vintage', labelEn: 'Vintage', labelBn: 'ভিন্টেজ' },
  { id: 'vibrant', labelEn: 'Vibrant', labelBn: 'উজ্জ্বল' },
  { id: 'cool', labelEn: 'Cool', labelBn: 'কুল টোন' },
  { id: 'blur', labelEn: 'Soft Blur', labelBn: 'হালকা ব্লার' },
  { id: 'high-contrast', labelEn: 'High Contrast', labelBn: 'হাই কনট্রাস্ট' },
];

const WIDTH_PRESETS: (number | 'original')[] = ['original', 1920, 1280, 1024, 800, 512];

function getFilterCss(
  filter: FilterPreset,
  brightness: number,
  contrast: number,
  saturation: number
): string {
  let b = brightness;
  let c = contrast;
  let s = saturation;
  let extra = '';

  switch (filter) {
    case 'bw':
      extra = 'grayscale(100%)';
      break;
    case 'sepia':
      extra = 'sepia(85%)';
      break;
    case 'vintage':
      extra = 'sepia(45%) hue-rotate(-10deg)';
      c = Math.round(c * 1.05);
      s = Math.round(s * 0.85);
      break;
    case 'vibrant':
      s = Math.min(200, Math.round(s * 1.35));
      c = Math.min(180, Math.round(c * 1.1));
      break;
    case 'cool':
      extra = 'hue-rotate(14deg)';
      s = Math.round(s * 1.08);
      break;
    case 'blur':
      extra = 'blur(2px)';
      break;
    case 'high-contrast':
      c = Math.min(180, Math.round(c * 1.32));
      break;
    default:
      break;
  }

  return `brightness(${b}%) contrast(${c}%) saturate(${s}%)${extra ? ` ${extra}` : ''}`;
}

export const FreeImageEditorModal: React.FC<FreeImageEditorModalProps> = ({
  open,
  initialImageUrl,
  onClose,
  onApplyToChat,
}) => {
  const { t } = useUiLanguage();

  const [sourceUrl, setSourceUrl] = useState<string>('');
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [activeTab, setActiveTab] = useState<'crop' | 'resize' | 'adjust' | 'bg'>('adjust');

  // Crop state (% inset from each side)
  const [aspectPreset, setAspectPreset] = useState<AspectPreset>('original');
  const [cropTop, setCropTop] = useState(0);
  const [cropBottom, setCropBottom] = useState(0);
  const [cropLeft, setCropLeft] = useState(0);
  const [cropRight, setCropRight] = useState(0);

  // Resize state
  const [targetW, setTargetW] = useState(0);
  const [targetH, setTargetH] = useState(0);
  const [lockAspect, setLockAspect] = useState(true);

  // Adjustments & Filter state
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [filterPreset, setFilterPreset] = useState<FilterPreset>('original');

  // Optional Basic Solid-BG Remover (Canvas pixel threshold)
  const [bgRemoveEnabled, setBgRemoveEnabled] = useState(false);
  const [bgTolerance, setBgTolerance] = useState(38);
  const [bgBackdrop, setBgBackdrop] = useState<BgBackdrop>('transparent');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImgRef = useRef<HTMLImageElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const resetAllEdits = useCallback((imgW: number, imgH: number) => {
    setAspectPreset('original');
    setCropTop(0);
    setCropBottom(0);
    setCropLeft(0);
    setCropRight(0);
    setTargetW(imgW);
    setTargetH(imgH);
    setLockAspect(true);
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
    setFilterPreset('original');
    setBgRemoveEnabled(false);
    setBgTolerance(38);
    setBgBackdrop('transparent');
  }, []);

  useEffect(() => {
    if (!open) return;
    if (initialImageUrl) {
      setSourceUrl(initialImageUrl);
    }
  }, [open, initialImageUrl]);

  const computeCropRect = useCallback(
    (imgW: number, imgH: number) => {
      const leftPx = Math.round((imgW * cropLeft) / 100);
      const rightPx = Math.round((imgW * cropRight) / 100);
      const topPx = Math.round((imgH * cropTop) / 100);
      const bottomPx = Math.round((imgH * cropBottom) / 100);

      let sx = Math.max(0, leftPx);
      let sy = Math.max(0, topPx);
      let sw = Math.max(16, imgW - leftPx - rightPx);
      let sh = Math.max(16, imgH - topPx - bottomPx);

      if (sx + sw > imgW) sw = Math.max(16, imgW - sx);
      if (sy + sh > imgH) sh = Math.max(16, imgH - sy);

      const preset = ASPECT_OPTIONS.find((a) => a.id === aspectPreset);
      if (preset?.ratio) {
        const currentRatio = sw / sh;
        if (currentRatio > preset.ratio) {
          const nextW = Math.max(16, Math.round(sh * preset.ratio));
          sx += Math.round((sw - nextW) / 2);
          sw = nextW;
        } else {
          const nextH = Math.max(16, Math.round(sw / preset.ratio));
          sy += Math.round((sh - nextH) / 2);
          sh = nextH;
        }
      }

      return { sx, sy, sw, sh };
    },
    [aspectPreset, cropTop, cropBottom, cropLeft, cropRight]
  );

  const renderToCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const img = loadedImgRef.current;
    if (!canvas || !img || !img.naturalWidth || !img.naturalHeight) return;

    const { sx, sy, sw, sh } = computeCropRect(img.naturalWidth, img.naturalHeight);
    const outW = Math.max(16, Math.min(4096, targetW || sw));
    const outH = Math.max(16, Math.min(4096, targetH || sh));

    canvas.width = outW;
    canvas.height = outH;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const filterStr = getFilterCss(filterPreset, brightness, contrast, saturation);

    if (!bgRemoveEnabled) {
      ctx.clearRect(0, 0, outW, outH);
      ctx.save();
      ctx.filter = filterStr;
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
      ctx.restore();
      return;
    }

    // Basic corner-sampled solid background removal on offscreen canvas
    const offscreen = document.createElement('canvas');
    offscreen.width = outW;
    offscreen.height = outH;
    const offCtx = offscreen.getContext('2d');
    if (!offCtx) return;

    offCtx.save();
    offCtx.filter = filterStr;
    offCtx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
    offCtx.restore();

    const imgData = offCtx.getImageData(0, 0, outW, outH);
    const data = imgData.data;

    const corners = [
      0,
      Math.max(0, (outW - 2) * 4),
      Math.max(0, (outH - 2) * outW * 4),
      Math.max(0, ((outH - 2) * outW + (outW - 2)) * 4),
    ];
    let bgR = 0;
    let bgG = 0;
    let bgB = 0;
    for (const idx of corners) {
      bgR += data[idx];
      bgG += data[idx + 1];
      bgB += data[idx + 2];
    }
    bgR /= corners.length;
    bgG /= corners.length;
    bgB /= corners.length;

    const thresh = bgTolerance * 2.2;
    for (let i = 0; i < data.length; i += 4) {
      const dr = data[i] - bgR;
      const dg = data[i + 1] - bgG;
      const db = data[i + 2] - bgB;
      const dist = Math.sqrt(dr * dr + dg * dg + db * db);
      if (dist < thresh) {
        data[i + 3] = 0;
      } else if (dist < thresh + 22) {
        data[i + 3] = Math.round(data[i + 3] * ((dist - thresh) / 22));
      }
    }
    offCtx.putImageData(imgData, 0, 0);

    ctx.clearRect(0, 0, outW, outH);
    if (bgBackdrop !== 'transparent') {
      ctx.fillStyle = bgBackdrop;
      ctx.fillRect(0, 0, outW, outH);
    }
    ctx.drawImage(offscreen, 0, 0);
  }, [
    computeCropRect,
    targetW,
    targetH,
    filterPreset,
    brightness,
    contrast,
    saturation,
    bgRemoveEnabled,
    bgTolerance,
    bgBackdrop,
  ]);

  useEffect(() => {
    if (!open || !sourceUrl) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      loadedImgRef.current = img;
      setNaturalSize({ w: img.naturalWidth, h: img.naturalHeight });
      resetAllEdits(img.naturalWidth, img.naturalHeight);
    };
    img.src = sourceUrl;
  }, [open, sourceUrl, resetAllEdits]);

  useEffect(() => {
    if (open) {
      renderToCanvas();
    }
  }, [open, naturalSize, renderToCanvas]);

  if (!open) return null;

  const handleUploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setSourceUrl(String(reader.result || ''));
    };
    reader.readAsDataURL(file);
  };

  const applyAspectPreset = (preset: AspectPreset) => {
    setAspectPreset(preset);
    if (!naturalSize.w || !naturalSize.h) return;
    const img = loadedImgRef.current;
    if (!img) return;
    const leftPx = Math.round((naturalSize.w * cropLeft) / 100);
    const rightPx = Math.round((naturalSize.w * cropRight) / 100);
    const topPx = Math.round((naturalSize.h * cropTop) / 100);
    const bottomPx = Math.round((naturalSize.h * cropBottom) / 100);
    let sw = Math.max(16, naturalSize.w - leftPx - rightPx);
    let sh = Math.max(16, naturalSize.h - topPx - bottomPx);
    const found = ASPECT_OPTIONS.find((a) => a.id === preset);
    if (found?.ratio) {
      if (sw / sh > found.ratio) {
        sw = Math.max(16, Math.round(sh * found.ratio));
      } else {
        sh = Math.max(16, Math.round(sw / found.ratio));
      }
    }
    setTargetW(sw);
    setTargetH(sh);
  };

  const applyWidthPreset = (preset: number | 'original') => {
    const img = loadedImgRef.current;
    if (!img) return;
    const { sw, sh } = computeCropRect(img.naturalWidth, img.naturalHeight);
    if (preset === 'original') {
      setTargetW(sw);
      setTargetH(sh);
      return;
    }
    const nextW = Math.min(4096, Math.max(16, preset));
    const nextH = Math.max(16, Math.round((nextW * sh) / Math.max(1, sw)));
    setTargetW(nextW);
    setTargetH(nextH);
  };

  const handleWidthChange = (nextW: number) => {
    const clamped = Math.max(16, Math.min(4096, Number.isFinite(nextW) ? nextW : 16));
    setTargetW(clamped);
    if (lockAspect && loadedImgRef.current) {
      const { sw, sh } = computeCropRect(
        loadedImgRef.current.naturalWidth,
        loadedImgRef.current.naturalHeight
      );
      setTargetH(Math.max(16, Math.round((clamped * sh) / Math.max(1, sw))));
    }
  };

  const handleHeightChange = (nextH: number) => {
    const clamped = Math.max(16, Math.min(4096, Number.isFinite(nextH) ? nextH : 16));
    setTargetH(clamped);
    if (lockAspect && loadedImgRef.current) {
      const { sw, sh } = computeCropRect(
        loadedImgRef.current.naturalWidth,
        loadedImgRef.current.naturalHeight
      );
      setTargetW(Math.max(16, Math.round((clamped * sw) / Math.max(1, sh))));
    }
  };

  const exportDataUrl = (format: 'png' | 'jpeg'): string | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    if (format === 'png') {
      return canvas.toDataURL('image/png');
    }
    // Flatten alpha onto white/black background before exporting JPEG
    const flat = document.createElement('canvas');
    flat.width = canvas.width;
    flat.height = canvas.height;
    const fctx = flat.getContext('2d');
    if (!fctx) return canvas.toDataURL('image/jpeg', 0.92);
    fctx.fillStyle = bgBackdrop !== 'transparent' ? bgBackdrop : '#ffffff';
    fctx.fillRect(0, 0, flat.width, flat.height);
    fctx.drawImage(canvas, 0, 0);
    return flat.toDataURL('image/jpeg', 0.92);
  };

  const handleDownload = (format: 'png' | 'jpeg') => {
    const url = exportDataUrl(format);
    if (!url) return;
    const link = document.createElement('a');
    link.download = `sathi-free-edit-${Date.now()}.${format === 'png' ? 'png' : 'jpg'}`;
    link.href = url;
    link.click();
  };

  const handleAttachToChat = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const usePng = bgRemoveEnabled && bgBackdrop === 'transparent';
    const dataUrl = usePng
      ? canvas.toDataURL('image/png')
      : canvas.toDataURL('image/jpeg', 0.9);
    onApplyToChat(dataUrl);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('Free Canvas Photo Editor', 'ফ্রি ক্যানভাস ফটো এডিটর')}
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
    >
      <div className="w-full max-w-5xl max-h-[94vh] rounded-2xl bg-[#0d0d10] border border-white/15 text-white flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="shrink-0 px-4 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-400" />
              <span>{t('100% Free Canvas Photo Editor', '১০০% ফ্রি ক্যানভাস ফটো এডিটর')}</span>
            </h2>
            <p className="text-[11px] text-zinc-400">
              {t(
                'Runs locally in your browser ($0 cost · Crop, Resize, Filters, Adjust, Download)',
                'সম্পূর্ণ ব্রাউজারে চলে ($0 খরচ · ক্রপ, রিসাইজ, ফিল্টার, উজ্জ্বলতা, ডাউনলোড)'
              )}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleUploadFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[36px] px-3 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5 text-blue-400" />
              <span>{t('Upload Photo', 'ছবি আপলোড')}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t('Close editor', 'এডিটর বন্ধ করুন')}
              className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/15 flex items-center justify-center text-zinc-300"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Canvas Preview */}
          <div className="lg:col-span-7 flex flex-col gap-2">
            <div
              className="w-full min-h-[240px] sm:min-h-[340px] rounded-xl border border-white/10 bg-[#050507] flex items-center justify-center overflow-hidden p-2"
              style={{
                backgroundImage:
                  bgRemoveEnabled && bgBackdrop === 'transparent'
                    ? 'linear-gradient(45deg, #27272a 25%, transparent 25%), linear-gradient(-45deg, #27272a 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #27272a 75%), linear-gradient(-45deg, transparent 75%, #27272a 75%)'
                    : undefined,
                backgroundSize: '20px 20px',
                backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
              }}
            >
              {sourceUrl ? (
                <canvas
                  ref={canvasRef}
                  className="max-w-full max-h-[380px] object-contain rounded-lg"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold inline-flex items-center gap-2 text-zinc-200"
                >
                  <Upload className="w-4 h-4 text-blue-400" />
                  <span>{t('Choose an image to edit', 'এডিট করার জন্য ছবি নির্বাচন করুন')}</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400 px-1">
              <span>
                {naturalSize.w > 0
                  ? `${t('Output Size', 'আউটপুট সাইজ')}: ${targetW} × ${targetH} px`
                  : t('No image loaded', 'কোনো ছবি লোড হয়নি')}
              </span>
              {naturalSize.w > 0 && (
                <button
                  type="button"
                  onClick={() => resetAllEdits(naturalSize.w, naturalSize.h)}
                  className="inline-flex items-center gap-1 text-blue-400 hover:underline font-medium"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{t('Reset All', 'সব রিসেট')}</span>
                </button>
              )}
            </div>
          </div>

          {/* Controls */}
          <div className="lg:col-span-5 rounded-xl bg-[#141418] border border-white/10 p-3.5 space-y-4">
            {/* Tool Tabs */}
            <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-black/60 text-[11px] font-semibold">
              {(
                [
                  { id: 'adjust', label: t('Filters', 'ফিল্টার'), icon: Sliders },
                  { id: 'crop', label: t('Crop', 'ক্রপ'), icon: Crop },
                  { id: 'resize', label: t('Resize', 'রিসাইজ'), icon: Maximize2 },
                  { id: 'bg', label: t('Solid BG', 'সলিড BG'), icon: Eraser },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`py-2 px-1.5 rounded-lg flex items-center justify-center gap-1 transition-colors ${
                      activeTab === item.id
                        ? 'bg-[#2563EB] text-white'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            {activeTab === 'adjust' && (
              <div className="space-y-4 text-xs">
                <div className="space-y-2.5">
                  <div>
                    <div className="flex justify-between mb-1 text-zinc-300">
                      <span>{t('Brightness', 'উজ্জ্বলতা')}</span>
                      <span className="font-mono">{brightness}%</span>
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={180}
                      value={brightness}
                      onChange={(e) => setBrightness(Number(e.target.value))}
                      className="w-full accent-blue-500"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between mb-1 text-zinc-300">
                      <span>{t('Contrast', 'কনট্রাস্ট')}</span>
                      <span className="font-mono">{contrast}%</span>
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={180}
                      value={contrast}
                      onChange={(e) => setContrast(Number(e.target.value))}
                      className="w-full accent-blue-500"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between mb-1 text-zinc-300">
                      <span>{t('Saturation', 'রঙের গভীরতা')}</span>
                      <span className="font-mono">{saturation}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={200}
                      value={saturation}
                      onChange={(e) => setSaturation(Number(e.target.value))}
                      className="w-full accent-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-zinc-300 mb-2">
                    {t('Color Filters', 'কালার ফিল্টার')}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {FILTER_OPTIONS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setFilterPreset(f.id)}
                        className={`min-h-[34px] px-2 rounded-lg border text-[11px] font-medium ${
                          filterPreset === f.id
                            ? 'border-blue-500 bg-blue-600/20 text-blue-300'
                            : 'border-white/10 text-zinc-300 hover:bg-white/5'
                        }`}
                      >
                        {t(f.labelEn, f.labelBn)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'crop' && (
              <div className="space-y-3 text-xs">
                <div>
                  <p className="font-semibold text-zinc-300 mb-2">
                    {t('Aspect Ratio Preset', 'অ্যাসপেক্ট রেশিও')}
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {ASPECT_OPTIONS.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => applyAspectPreset(a.id)}
                        className={`min-h-[34px] rounded-lg border text-[11px] font-medium ${
                          aspectPreset === a.id
                            ? 'border-blue-500 bg-blue-600/20 text-blue-300'
                            : 'border-white/10 text-zinc-300 hover:bg-white/5'
                        }`}
                      >
                        {a.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <div className="flex justify-between mb-1 text-zinc-400">
                      <span>{t('Top Trim', 'উপরে কাট')}</span>
                      <span className="font-mono">{cropTop}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={40}
                      value={cropTop}
                      onChange={(e) => setCropTop(Number(e.target.value))}
                      className="w-full accent-blue-500"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between mb-1 text-zinc-400">
                      <span>{t('Bottom Trim', 'নিচে কাট')}</span>
                      <span className="font-mono">{cropBottom}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={40}
                      value={cropBottom}
                      onChange={(e) => setCropBottom(Number(e.target.value))}
                      className="w-full accent-blue-500"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between mb-1 text-zinc-400">
                      <span>{t('Left Trim', 'বামে কাট')}</span>
                      <span className="font-mono">{cropLeft}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={40}
                      value={cropLeft}
                      onChange={(e) => setCropLeft(Number(e.target.value))}
                      className="w-full accent-blue-500"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between mb-1 text-zinc-400">
                      <span>{t('Right Trim', 'ডানে কাট')}</span>
                      <span className="font-mono">{cropRight}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={40}
                      value={cropRight}
                      onChange={(e) => setCropRight(Number(e.target.value))}
                      className="w-full accent-blue-500"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setAspectPreset('original');
                    setCropTop(0);
                    setCropBottom(0);
                    setCropLeft(0);
                    setCropRight(0);
                  }}
                  className="text-[11px] text-blue-400 hover:underline inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{t('Reset Crop', 'ক্রপ রিসেট')}</span>
                </button>
              </div>
            )}

            {activeTab === 'resize' && (
              <div className="space-y-3 text-xs">
                <div>
                  <p className="font-semibold text-zinc-300 mb-2">
                    {t('Width Presets', 'প্রস্থ প্রিসেট')}
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {WIDTH_PRESETS.map((w) => (
                      <button
                        key={String(w)}
                        type="button"
                        onClick={() => applyWidthPreset(w)}
                        className="min-h-[34px] rounded-lg border border-white/10 hover:bg-white/10 text-[11px] font-medium text-zinc-200"
                      >
                        {w === 'original' ? t('Original', 'আসল') : `${w}px`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-zinc-400 mb-1">{t('Width (px)', 'প্রস্থ (px)')}</label>
                    <input
                      type="number"
                      min={16}
                      max={4096}
                      value={targetW || ''}
                      onChange={(e) => handleWidthChange(Number(e.target.value))}
                      className="w-full min-h-[36px] px-2.5 rounded-lg bg-black border border-white/15 font-mono text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-zinc-400 mb-1">{t('Height (px)', 'উচ্চতা (px)')}</label>
                    <input
                      type="number"
                      min={16}
                      max={4096}
                      value={targetH || ''}
                      onChange={(e) => handleHeightChange(Number(e.target.value))}
                      className="w-full min-h-[36px] px-2.5 rounded-lg bg-black border border-white/15 font-mono text-white"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-zinc-300 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={lockAspect}
                    onChange={(e) => setLockAspect(e.target.checked)}
                    className="w-4 h-4 accent-blue-500"
                  />
                  <span>{t('Lock aspect ratio', 'অ্যাসপেক্ট রেশিও লক রাখুন')}</span>
                </label>
              </div>
            )}

            {activeTab === 'bg' && (
              <div className="space-y-3 text-xs">
                <div className="p-2.5 rounded-xl bg-amber-950/30 border border-amber-500/30 text-[11px] text-amber-200 leading-relaxed">
                  {t(
                    'Basic local Canvas pixel-threshold tool: works best on photos with a clean, solid-colored studio background. Complex outdoor scenes cannot be AI-segmented in 100% Free Mode.',
                    'এটি একটি সাধারণ লোকাল ক্যানভাস টুল: একরঙা স্টুডিও ব্যাকগ্রাউন্ড সরাতে ভালো কাজ করে। জটিল বা প্রাকৃতিক দৃশ্যের AI ব্যাকগ্রাউন্ড রিমুভ ১০০% ফ্রি মোডে উপলব্ধ নয়।'
                  )}
                </div>

                <label className="flex items-center justify-between p-2.5 rounded-xl bg-black/50 border border-white/10 cursor-pointer">
                  <span className="font-semibold text-white">
                    {t('Enable Solid-BG Cutout', 'সলিড-BG কাটআউট চালু করুন')}
                  </span>
                  <input
                    type="checkbox"
                    checked={bgRemoveEnabled}
                    onChange={(e) => setBgRemoveEnabled(e.target.checked)}
                    className="w-4 h-4 accent-blue-500"
                  />
                </label>

                {bgRemoveEnabled && (
                  <>
                    <div>
                      <div className="flex justify-between mb-1 text-zinc-300">
                        <span>{t('Color Tolerance', 'রঙের সংবেদনশীলতা')}</span>
                        <span className="font-mono">{bgTolerance}</span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={95}
                        value={bgTolerance}
                        onChange={(e) => setBgTolerance(Number(e.target.value))}
                        className="w-full accent-blue-500"
                      />
                    </div>

                    <div>
                      <p className="font-semibold text-zinc-300 mb-1.5">
                        {t('Fill Backdrop', 'ব্যাকগ্রাউন্ড রঙ')}
                      </p>
                      <div className="grid grid-cols-2 gap-1.5">
                        {(
                          [
                            { id: 'transparent', label: t('Transparent PNG', 'স্বচ্ছ PNG') },
                            { id: '#ffffff', label: t('Clean White', 'সাদা') },
                            { id: '#1d4ed8', label: t('Studio Blue', 'স্টুডিও নীল') },
                            { id: '#000000', label: t('Pure Black', 'কালো') },
                          ] as { id: BgBackdrop; label: string }[]
                        ).map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => setBgBackdrop(b.id)}
                            className={`min-h-[34px] px-2 rounded-lg border text-[11px] font-medium ${
                              bgBackdrop === b.id
                                ? 'border-blue-500 bg-blue-600/20 text-blue-300'
                                : 'border-white/10 text-zinc-300'
                            }`}
                          >
                            {b.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="shrink-0 px-4 py-3 border-t border-white/10 bg-[#09090c] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!sourceUrl}
              onClick={() => handleDownload('png')}
              className="min-h-[38px] px-3.5 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-40 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('Download PNG', 'PNG ডাউনলোড')}</span>
            </button>
            <button
              type="button"
              disabled={!sourceUrl}
              onClick={() => handleDownload('jpeg')}
              className="min-h-[38px] px-3.5 rounded-xl bg-white/10 hover:bg-white/15 disabled:opacity-40 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('Download JPG', 'JPG ডাউনলোড')}</span>
            </button>
          </div>

          <button
            type="button"
            disabled={!sourceUrl}
            onClick={handleAttachToChat}
            className="min-h-[40px] px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            <span>{t('Attach Edited Image to Chat', 'এডিট করা ছবি চ্যাটে যুক্ত করুন')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
