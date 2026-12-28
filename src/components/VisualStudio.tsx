import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileDown,
  Image as ImageIcon,
  Layers,
  Info,
} from 'lucide-react';
import {
  CAROUSEL_THEMES,
  downloadCanvasPng,
  exportCarouselToPdf,
  renderCarouselSlideToCanvas,
  renderCoverGraphicDataUrl,
  type CarouselAspect,
  type CarouselThemeId,
} from '../lib/canvasVisuals';
import type { CarouselSlide, CoverImage } from '../shared/schema';

interface VisualStudioProps {
  slides: CarouselSlide[];
  onChangeSlides: (next: CarouselSlide[]) => void;
  images: CoverImage[];
  topic: string;
  category: string;
  authorLabel: string;
  visualRecommendation?: string;
  onNotify: (msg: string) => void;
}

export function VisualStudio({
  slides,
  onChangeSlides,
  images,
  topic,
  category,
  authorLabel,
  visualRecommendation,
  onNotify,
}: VisualStudioProps) {
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [theme, setTheme] = useState<CarouselThemeId>('obsidian');
  const [aspect, setAspect] = useState<CarouselAspect>('portrait');
  const [tab, setTab] = useState<'carousel' | 'covers'>(
    slides.length > 0 ? 'carousel' : 'covers'
  );
  const previewContainerRef = useRef<HTMLDivElement>(null);

  const safeIdx = Math.min(activeSlideIdx, Math.max(0, slides.length - 1));
  const currentSlide = slides[safeIdx];

  useEffect(() => {
    if (slides.length > 0 && activeSlideIdx >= slides.length) {
      setActiveSlideIdx(0);
    }
  }, [slides.length, activeSlideIdx]);

  useEffect(() => {
    if (tab !== 'carousel' || !currentSlide || !previewContainerRef.current) return;
    const canvas = renderCarouselSlideToCanvas({
      slide: currentSlide,
      totalSlides: slides.length,
      theme,
      aspect,
      authorLabel,
      categoryLabel: category,
    });
    canvas.className = 'w-full h-auto rounded-lg shadow-lg border border-slate-700/60';
    previewContainerRef.current.innerHTML = '';
    previewContainerRef.current.appendChild(canvas);
  }, [tab, currentSlide, slides.length, theme, aspect, authorLabel, category]);

  const renderedCovers = useMemo(() => {
    if (tab !== 'covers') return [];
    return images.map((img) => ({
      ...img,
      dataUrl:
        img.url ||
        renderCoverGraphicDataUrl({
          style: img.style,
          title: topic || 'Your Achievement',
          category,
          author: authorLabel,
        }),
    }));
  }, [tab, images, topic, category, authorLabel]);

  const updateSlide = (idx: number, patch: Partial<CarouselSlide>) => {
    const next = slides.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    onChangeSlides(next);
  };

  const handleDownloadSlidePng = () => {
    if (!currentSlide) return;
    const canvas = renderCarouselSlideToCanvas({
      slide: currentSlide,
      totalSlides: slides.length,
      theme,
      aspect,
      authorLabel,
      categoryLabel: category,
    });
    downloadCanvasPng(canvas, `linkedin-slide-${currentSlide.slide}.png`);
    onNotify(`Downloaded slide ${currentSlide.slide} PNG.`);
  };

  const handleExportPdf = () => {
    if (slides.length === 0) return;
    exportCarouselToPdf({
      slides,
      theme,
      aspect,
      authorLabel,
      categoryLabel: category,
      filename: 'linkedin-carousel.pdf',
    });
    onNotify(`Exported ${slides.length}-page LinkedIn Document PDF.`);
  };

  const handleDownloadCover = (style: string, dataUrl: string) => {
    const link = document.createElement('a');
    link.download = `linkedin-cover-${style.toLowerCase()}.png`;
    link.href = dataUrl;
    link.click();
    onNotify(`Downloaded ${style} cover graphic PNG.`);
  };

  if (slides.length === 0 && images.length === 0) {
    return (
      <div className="glass-card rounded-xl p-5 text-sm text-slate-400">
        Visual generation was disabled for this run. Enable Carousel or Cover Graphics in the Studio controls to generate assets.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {visualRecommendation && (
        <div className="flex items-start gap-2.5 rounded-lg border border-cyan-500/25 bg-cyan-950/25 px-3.5 py-2.5 text-xs text-cyan-100">
          <Info className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
          <p>
            <strong className="font-semibold">Visual Recommendation:</strong> {visualRecommendation}
          </p>
        </div>
      )}

      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="inline-flex rounded-lg bg-slate-900/90 p-1 border border-slate-700/60">
          {slides.length > 0 && (
            <button
              type="button"
              onClick={() => setTab('carousel')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition cursor-pointer ${
                tab === 'carousel'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Carousel ({slides.length})
            </button>
          )}
          {images.length > 0 && (
            <button
              type="button"
              onClick={() => setTab('covers')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition cursor-pointer ${
                tab === 'covers'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5" />
              Cover Graphics ({images.length})
            </button>
          )}
        </div>

        {tab === 'carousel' && slides.length > 0 && (
          <div className="flex items-center gap-2">
            <select
              aria-label="Carousel theme"
              value={theme}
              onChange={(e) => setTheme(e.target.value as CarouselThemeId)}
              className="rounded-lg bg-slate-900 border border-slate-700/80 px-2.5 py-1.5 text-xs text-slate-200"
            >
              {Object.entries(CAROUSEL_THEMES).map(([id, t]) => (
                <option key={id} value={id}>
                  {t.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Carousel aspect ratio"
              value={aspect}
              onChange={(e) => setAspect(e.target.value as CarouselAspect)}
              className="rounded-lg bg-slate-900 border border-slate-700/80 px-2.5 py-1.5 text-xs text-slate-200"
            >
              <option value="portrait">4:5 (1080×1350)</option>
              <option value="square">1:1 (1080×1080)</option>
            </select>
          </div>
        )}
      </div>

      {tab === 'carousel' && currentSlide && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-5 space-y-2.5">
            <div ref={previewContainerRef} className="w-full max-w-[300px] mx-auto" />
            <div className="flex items-center justify-between max-w-[300px] mx-auto">
              <button
                type="button"
                aria-label="Previous slide"
                disabled={safeIdx === 0}
                onClick={() => setActiveSlideIdx((i) => Math.max(0, i - 1))}
                className="p-2 rounded-lg border border-slate-700/70 bg-slate-900/80 text-slate-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-xs font-mono text-slate-400">
                Slide {currentSlide.slide} / {slides.length}
              </span>
              <button
                type="button"
                aria-label="Next slide"
                disabled={safeIdx >= slides.length - 1}
                onClick={() => setActiveSlideIdx((i) => Math.min(slides.length - 1, i + 1))}
                className="p-2 rounded-lg border border-slate-700/70 bg-slate-900/80 text-slate-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="md:col-span-7 space-y-3">
            <div>
              <label
                htmlFor="slide-title"
                className="block text-xs font-medium text-slate-400 mb-1"
              >
                Slide {currentSlide.slide} Title
              </label>
              <input
                id="slide-title"
                type="text"
                value={currentSlide.title ?? ''}
                onChange={(e) => updateSlide(safeIdx, { title: e.target.value })}
                className="w-full rounded-lg bg-slate-900/90 border border-slate-700/80 px-3 py-2 text-sm text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="slide-body"
                className="block text-xs font-medium text-slate-400 mb-1"
              >
                Slide Copy
              </label>
              <textarea
                id="slide-body"
                rows={4}
                value={currentSlide.text}
                onChange={(e) => updateSlide(safeIdx, { text: e.target.value })}
                className="w-full rounded-lg bg-slate-900/90 border border-slate-700/80 px-3 py-2 text-sm text-slate-100 resize-y"
              />
            </div>

            <div>
              <label
                htmlFor="slide-prompt"
                className="block text-xs font-medium text-slate-400 mb-1"
              >
                Visual Prompt (for Canva / design reference)
              </label>
              <textarea
                id="slide-prompt"
                rows={2}
                value={currentSlide.visualPrompt}
                onChange={(e) => updateSlide(safeIdx, { visualPrompt: e.target.value })}
                className="w-full rounded-lg bg-slate-900/90 border border-slate-700/80 px-3 py-2 text-xs text-slate-300 resize-y"
              />
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={handleExportPdf}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3.5 py-2 text-xs font-semibold text-white transition cursor-pointer"
              >
                <FileDown className="h-3.5 w-3.5" />
                Export LinkedIn PDF ({slides.length} pages)
              </button>
              <button
                type="button"
                onClick={handleDownloadSlidePng}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 transition cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Download Slide PNG
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              Rendered locally on HTML5 Canvas ($0 API cost). Exported PDFs meet LinkedIn Document Carousel specs (uniform slide sizes, under 100 MB).
            </p>
          </div>
        </div>
      )}

      {tab === 'covers' && (
        <div className="space-y-3">
          <p className="text-[11px] text-amber-300/90">
            Generated cover graphics are editorial illustrations — never use them as proof of certificates, awards, or event attendance.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {renderedCovers.map((cover) => (
              <div
                key={cover.style}
                className="rounded-xl border border-slate-700/70 bg-slate-900/70 overflow-hidden flex flex-col"
              >
                {cover.dataUrl && (
                  <img
                    src={cover.dataUrl}
                    alt={`${cover.style} cover graphic for ${topic}`}
                    className="w-full h-auto border-b border-slate-800"
                  />
                )}
                <div className="p-3 flex-1 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-100">{cover.style}</span>
                    <span className="text-[10px] font-mono text-slate-400">1200×627</span>
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-3 flex-1">{cover.prompt}</p>
                  <button
                    type="button"
                    onClick={() => handleDownloadCover(cover.style, cover.dataUrl)}
                    className="mt-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 hover:bg-slate-700 px-3 py-1.5 text-xs font-medium text-slate-100 transition cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download PNG
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
