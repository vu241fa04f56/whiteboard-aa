import * as pdfjsLib from 'pdfjs-dist';
import { jsPDF } from 'jspdf';
import { PageData, Annotation, PaperTemplate } from '../types';
import { drawPaperBackground, drawStroke, drawShape, drawText } from './drawingUtils';

// Configure pdfjs worker to cdn matching installed version
if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;
}

export interface RenderedPdfPage {
  pageNumber: number;
  width: number;
  height: number;
  canvas: HTMLCanvasElement;
}

const pdfDocCache = new Map<string, pdfjsLib.PDFDocumentProxy>();

// LRU Cache for rendered PDF page canvases
interface CachedCanvas {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
}
const renderedPageCache = new Map<string, CachedCanvas>();
const MAX_CACHE_PAGES = 60;

export async function loadPdfDocument(
  pdfId: string,
  arrayBuffer: ArrayBuffer
): Promise<pdfjsLib.PDFDocumentProxy> {
  if (pdfDocCache.has(pdfId)) {
    return pdfDocCache.get(pdfId)!;
  }

  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer.slice(0)) });
  const pdfDoc = await loadingTask.promise;
  pdfDocCache.set(pdfId, pdfDoc);
  return pdfDoc;
}

/**
 * Render a single page of PDF to an HTML Canvas (with LRU Cache)
 */
export async function renderPdfPageToCanvas(
  pdfDoc: pdfjsLib.PDFDocumentProxy,
  pageNumber: number,
  desiredScale: number = 2.0
): Promise<{ canvas: HTMLCanvasElement; width: number; height: number }> {
  // Check LRU cache
  const cacheKey = `${(pdfDoc as any)._fingerprint || 'pdf'}_${pageNumber}_${desiredScale}`;
  if (renderedPageCache.has(cacheKey)) {
    const cached = renderedPageCache.get(cacheKey)!;
    // Refresh LRU order
    renderedPageCache.delete(cacheKey);
    renderedPageCache.set(cacheKey, cached);
    return cached;
  }

  const page = await pdfDoc.getPage(pageNumber);
  const viewport = page.getViewport({ scale: desiredScale });

  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d')!;

  canvas.width = viewport.width;
  canvas.height = viewport.height;

  const renderContext = {
    canvasContext: context,
    viewport: viewport,
    canvas: canvas,
  };

  await page.render(renderContext as any).promise;

  const result = {
    canvas,
    width: viewport.width / desiredScale,
    height: viewport.height / desiredScale,
  };

  // Save to LRU Cache
  if (renderedPageCache.size >= MAX_CACHE_PAGES) {
    const firstKey = renderedPageCache.keys().next().value;
    if (firstKey) renderedPageCache.delete(firstKey);
  }
  renderedPageCache.set(cacheKey, result);

  return result;
}

/**
 * Render a complete PageData (Paper template or PDF + Annotations) onto a clean export canvas
 */
export async function renderPageDataToCanvas(
  pageData: PageData,
  getPdfBufferFn?: (pdfId: string) => Promise<ArrayBuffer | null>,
  scale: number = 2.0
): Promise<HTMLCanvasElement> {
  const exportCanvas = document.createElement('canvas');
  const width = pageData.width || 850;
  const height = pageData.height || 1100;

  exportCanvas.width = width * scale;
  exportCanvas.height = height * scale;

  const ctx = exportCanvas.getContext('2d')!;
  ctx.scale(scale, scale);

  // 1. Render Background (PDF page or Paper template)
  if (pageData.pdfId && pageData.pdfPageNumber && getPdfBufferFn) {
    try {
      const buffer = await getPdfBufferFn(pageData.pdfId);
      if (buffer) {
        const pdfDoc = await loadPdfDocument(pageData.pdfId, buffer);
        const pdfPage = await pdfDoc.getPage(pageData.pdfPageNumber);
        
        // Calculate viewport to match page target dimensions
        const unscaledViewport = pdfPage.getViewport({ scale: 1.0 });
        const pdfScale = width / unscaledViewport.width;
        const viewport = pdfPage.getViewport({ scale: pdfScale });

        // Temporary canvas for pdf rendering
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = width * scale;
        tempCanvas.height = height * scale;
        const tempCtx = tempCanvas.getContext('2d')!;

        const renderContext = {
          canvasContext: tempCtx,
          viewport: pdfPage.getViewport({ scale: pdfScale * scale }),
          canvas: tempCanvas,
        };

        await pdfPage.render(renderContext as any).promise;
        ctx.drawImage(tempCanvas, 0, 0, width, height);
      } else {
        drawPaperBackground(ctx, width, height, pageData.paperTemplate || 'blank');
      }
    } catch (err) {
      console.error('Error rendering PDF background:', err);
      drawPaperBackground(ctx, width, height, pageData.paperTemplate || 'blank');
    }
  } else {
    drawPaperBackground(ctx, width, height, pageData.paperTemplate || 'blank');
  }

  // 2. Render Annotations (Strokes, Shapes, Text)
  for (const anno of pageData.annotations) {
    if (anno.type === 'stroke') {
      drawStroke(ctx, anno);
    } else if (anno.type === 'shape') {
      drawShape(ctx, anno);
    } else if (anno.type === 'text') {
      drawText(ctx, anno);
    }
  }

  return exportCanvas;
}

/**
 * Generate multi-page PDF document containing all annotated pages
 */
export async function generateAnnotatedPdf(
  pages: PageData[],
  title: string,
  getPdfBufferFn: (pdfId: string) => Promise<ArrayBuffer | null>,
  onProgress?: (progress: number, total: number) => void
): Promise<Blob> {
  let pdfDoc: jsPDF | null = null;

  for (let i = 0; i < pages.length; i++) {
    const pageData = pages[i];
    if (onProgress) onProgress(i + 1, pages.length);

    const canvas = await renderPageDataToCanvas(pageData, getPdfBufferFn, 2.0);
    const imgData = canvas.toDataURL('image/jpeg', 0.95);

    const widthPt = (pageData.width || 850) * 0.75; // Convert px to pt (~72 dpi vs 96 dpi)
    const heightPt = (pageData.height || 1100) * 0.75;

    if (i === 0) {
      pdfDoc = new jsPDF({
        orientation: widthPt > heightPt ? 'landscape' : 'portrait',
        unit: 'pt',
        format: [widthPt, heightPt],
      });
      pdfDoc.addImage(imgData, 'JPEG', 0, 0, widthPt, heightPt);
    } else if (pdfDoc) {
      pdfDoc.addPage([widthPt, heightPt], widthPt > heightPt ? 'landscape' : 'portrait');
      pdfDoc.addImage(imgData, 'JPEG', 0, 0, widthPt, heightPt);
    }
  }

  if (!pdfDoc) {
    pdfDoc = new jsPDF();
    pdfDoc.text('Empty Document', 20, 20);
  }

  return pdfDoc.output('blob');
}
