import { APP_LIMITS } from '../shared/constants';
import { scanAndSanitizeUntrustedText } from '../shared/security';

export interface PdfExtractionResult {
  text: string;
  pageCount: number;
  warnings: string[];
}

/**
 * Extract text client-side from an uploaded PDF (e.g., certificate) using pdfjs-dist.
 * Never sends raw file bytes to an external server.
 */
export async function extractTextFromPdfFile(file: File): Promise<PdfExtractionResult> {
  if (file.size > APP_LIMITS.MAX_UPLOAD_BYTES) {
    throw new Error('File exceeds the 5 MB safety limit.');
  }
  if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
    throw new Error('Please upload a valid .pdf document.');
  }

  const pdfjs = await import('pdfjs-dist');
  // Point worker to CDN matching installed version for Vite compatibility
  if (!pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
  }

  const buf = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data: buf }).promise;
  const maxPages = Math.min(doc.numPages, 5);
  const chunks: string[] = [];

  for (let i = 1; i <= maxPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (pageText) chunks.push(pageText);
  }

  const rawText = chunks.join('\n').trim().slice(0, 3500);
  if (!rawText) {
    return {
      text: '',
      pageCount: doc.numPages,
      warnings: [
        'This PDF appears to be an image/scanned certificate with no selectable text layer. Please type the certificate title and issuer manually so we stay 100% accurate.',
      ],
    };
  }

  const scan = scanAndSanitizeUntrustedText(rawText);
  const warnings = [...scan.warnings];
  if (doc.numPages > 5) {
    warnings.push(`Extracted first 5 of ${doc.numPages} pages to keep processing fast and private.`);
  }

  return {
    text: scan.sanitized,
    pageCount: doc.numPages,
    warnings,
  };
}
