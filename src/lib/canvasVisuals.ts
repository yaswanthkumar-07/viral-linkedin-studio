import { jsPDF } from 'jspdf';
import { LINKEDIN_LIMITS } from '../shared/constants';
import type { CarouselSlide } from '../shared/schema';

export type CarouselThemeId = 'obsidian' | 'emerald' | 'slate' | 'paper';
export type CarouselAspect = 'portrait' | 'square';

export const CAROUSEL_THEMES: Record<
  CarouselThemeId,
  {
    name: string;
    bg1: string;
    bg2: string;
    accent: string;
    text: string;
    muted: string;
    border: string;
  }
> = {
  obsidian: {
    name: 'Obsidian Indigo',
    bg1: '#0b1020',
    bg2: '#161f38',
    accent: '#818cf8',
    text: '#f8fafc',
    muted: '#94a3b8',
    border: 'rgba(129, 140, 248, 0.35)',
  },
  emerald: {
    name: 'Midnight Emerald',
    bg1: '#061918',
    bg2: '#0f2d2a',
    accent: '#34d399',
    text: '#f0fdfa',
    muted: '#99f6e4',
    border: 'rgba(52, 211, 153, 0.3)',
  },
  slate: {
    name: 'Graphite Mono',
    bg1: '#0f172a',
    bg2: '#1e293b',
    accent: '#38bdf8',
    text: '#f8fafc',
    muted: '#cbd5e1',
    border: 'rgba(56, 189, 248, 0.28)',
  },
  paper: {
    name: 'Warm Editorial',
    bg1: '#faf8f5',
    bg2: '#f0ece4',
    accent: '#3730a3',
    text: '#111827',
    muted: '#4b5563',
    border: 'rgba(55, 48, 163, 0.25)',
  },
};

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ');
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function renderCarouselSlideToCanvas(params: {
  slide: CarouselSlide;
  totalSlides: number;
  theme: CarouselThemeId;
  aspect: CarouselAspect;
  authorLabel?: string;
  categoryLabel?: string;
}): HTMLCanvasElement {
  const dims =
    params.aspect === 'square'
      ? LINKEDIN_LIMITS.CAROUSEL_SQUARE
      : LINKEDIN_LIMITS.CAROUSEL_PORTRAIT;
  const palette = CAROUSEL_THEMES[params.theme];

  const canvas = document.createElement('canvas');
  canvas.width = dims.width;
  canvas.height = dims.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // Gradient background
  const grad = ctx.createLinearGradient(0, 0, dims.width, dims.height);
  grad.addColorStop(0, palette.bg1);
  grad.addColorStop(1, palette.bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, dims.width, dims.height);

  // Subtle decorative glow
  const glow = ctx.createRadialGradient(dims.width * 0.82, dims.height * 0.16, 20, dims.width * 0.82, dims.height * 0.16, dims.width * 0.52);
  glow.addColorStop(0, `${palette.accent}24`);
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, dims.width, dims.height);

  // Outer editorial frame
  const pad = 72;
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2;
  ctx.strokeRect(pad, pad, dims.width - pad * 2, dims.height - pad * 2);

  // Top meta bar
  ctx.fillStyle = palette.accent;
  ctx.font = '600 26px "JetBrains Mono", monospace';
  ctx.fillText(
    `${String(params.slide.slide).padStart(2, '0')} / ${String(params.totalSlides).padStart(2, '0')}`,
    pad + 44,
    pad + 68
  );

  if (params.categoryLabel) {
    ctx.fillStyle = palette.muted;
    ctx.font = '600 22px "Inter", sans-serif';
    const label = params.categoryLabel.toUpperCase();
    const w = ctx.measureText(label).width;
    ctx.fillText(label, dims.width - pad - 44 - w, pad + 66);
  }

  // Accent bar
  ctx.fillStyle = palette.accent;
  ctx.fillRect(pad + 44, pad + 115, 88, 6);

  // Slide title
  const contentW = dims.width - (pad + 44) * 2;
  const titleText = params.slide.title?.trim() || `Takeaway ${params.slide.slide}`;
  const isCover = params.slide.slide === 1;

  ctx.fillStyle = palette.text;
  ctx.font = isCover
    ? '800 66px "Plus Jakarta Sans", "Inter", sans-serif'
    : '700 54px "Plus Jakarta Sans", "Inter", sans-serif';
  const titleLines = wrapText(ctx, titleText, contentW).slice(0, 4);
  let y = isCover ? dims.height * 0.36 : dims.height * 0.31;
  const titleLineH = isCover ? 80 : 66;
  for (const line of titleLines) {
    ctx.fillText(line, pad + 44, y);
    y += titleLineH;
  }

  // Slide body
  y += 38;
  ctx.fillStyle = palette.muted;
  ctx.font = '400 36px "Inter", sans-serif';
  const bodyLines = wrapText(ctx, params.slide.text, contentW).slice(0, 9);
  for (const line of bodyLines) {
    ctx.fillText(line, pad + 44, y);
    y += 52;
  }

  // Footer
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad + 44, dims.height - pad - 96);
  ctx.lineTo(dims.width - pad - 44, dims.height - pad - 96);
  ctx.stroke();

  ctx.fillStyle = palette.muted;
  ctx.font = '500 24px "Inter", sans-serif';
  ctx.fillText(
    params.authorLabel?.trim() || 'Viral LinkedIn Studio',
    pad + 44,
    dims.height - pad - 46
  );

  const swipe = params.slide.slide < params.totalSlides ? 'Swipe →' : 'Share a note';
  ctx.fillStyle = palette.accent;
  ctx.font = '600 24px "Inter", sans-serif';
  ctx.fillText(swipe, dims.width - pad - 44 - ctx.measureText(swipe).width, dims.height - pad - 46);

  return canvas;
}

export function downloadCanvasPng(canvas: HTMLCanvasElement, filename: string): void {
  const link = document.createElement('a');
  link.download = filename;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export function exportCarouselToPdf(params: {
  slides: CarouselSlide[];
  theme: CarouselThemeId;
  aspect: CarouselAspect;
  authorLabel?: string;
  categoryLabel?: string;
  filename?: string;
}): void {
  const dims =
    params.aspect === 'square'
      ? LINKEDIN_LIMITS.CAROUSEL_SQUARE
      : LINKEDIN_LIMITS.CAROUSEL_PORTRAIT;

  const pdf = new jsPDF({
    orientation: params.aspect === 'square' ? 'landscape' : 'portrait',
    unit: 'px',
    format: [dims.width, dims.height],
    compress: true,
  });

  params.slides.forEach((slide, index) => {
    if (index > 0) pdf.addPage([dims.width, dims.height]);
    const canvas = renderCarouselSlideToCanvas({
      slide,
      totalSlides: params.slides.length,
      theme: params.theme,
      aspect: params.aspect,
      authorLabel: params.authorLabel,
      categoryLabel: params.categoryLabel,
    });
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    pdf.addImage(dataUrl, 'JPEG', 0, 0, dims.width, dims.height);
  });

  pdf.save(params.filename ?? 'linkedin-carousel.pdf');
}

export function renderCoverGraphicDataUrl(params: {
  style: string;
  title: string;
  category: string;
  author?: string;
}): string {
  const { width, height } = LINKEDIN_LIMITS.COVER_GRAPHIC;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const lower = params.style.toLowerCase();
  const isBold = lower.includes('bold');
  const isCinematic = lower.includes('cinematic');

  // Backdrop
  const g = ctx.createLinearGradient(0, 0, width, height);
  if (isBold) {
    g.addColorStop(0, '#1e1b4b');
    g.addColorStop(0.6, '#312e81');
    g.addColorStop(1, '#0f172a');
  } else if (isCinematic) {
    g.addColorStop(0, '#04070d');
    g.addColorStop(0.55, '#0b1628');
    g.addColorStop(1, '#0a252a');
  } else {
    g.addColorStop(0, '#0b1120');
    g.addColorStop(1, '#152036');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative geometry
  if (isBold) {
    ctx.fillStyle = 'rgba(34, 211, 238, 0.16)';
    ctx.beginPath();
    ctx.moveTo(width * 0.65, 0);
    ctx.lineTo(width, 0);
    ctx.lineTo(width, height);
    ctx.lineTo(width * 0.45, height);
    ctx.closePath();
    ctx.fill();
  } else if (isCinematic) {
    const rad = ctx.createRadialGradient(width * 0.72, height * 0.35, 30, width * 0.72, height * 0.35, 480);
    rad.addColorStop(0, 'rgba(34, 211, 238, 0.25)');
    rad.addColorStop(0.5, 'rgba(99, 102, 241, 0.12)');
    rad.addColorStop(1, 'transparent');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, width, height);
  } else {
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  }

  // Accent bar
  ctx.fillStyle = isCinematic ? '#22d3ee' : isBold ? '#a5b4fc' : '#6366f1';
  ctx.fillRect(76, 86, 72, 6);

  // Category tag
  ctx.fillStyle = isCinematic ? '#67e8f9' : '#a5b4fc';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText(params.category.toUpperCase(), 76, 146);

  // Headline
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 54px "Plus Jakarta Sans", "Inter", sans-serif';
  const cleanTitle = params.title.replace(/\s+/g, ' ').trim().slice(0, 110);
  const lines = wrapText(ctx, cleanTitle, width - 160).slice(0, 3);
  let ty = 248;
  for (const line of lines) {
    ctx.fillText(line, 76, ty);
    ty += 68;
  }

  // Subtle footer label
  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 22px "Inter", sans-serif';
  ctx.fillText(
    params.author?.trim() || 'Generated Cover Graphic · Viral LinkedIn Studio',
    76,
    height - 62
  );

  ctx.fillStyle = 'rgba(148, 163, 184, 0.7)';
  ctx.font = '500 18px "JetBrains Mono", monospace';
  const tag = params.style.toUpperCase();
  ctx.fillText(tag, width - 76 - ctx.measureText(tag).width, height - 62);

  return canvas.toDataURL('image/png');
}
