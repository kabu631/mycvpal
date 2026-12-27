'use client';

/**
 * Live CV preview. The CV is rendered to a real PDF in the browser with the
 * same react-pdf document the server uses for downloads (so the preview is
 * exactly what the user gets), then painted onto <canvas> with pdf.js so it
 * also works on phones, where browsers can't show PDFs inline.
 */
import React, { useEffect, useRef, useState } from 'react';
import { pdf } from '@react-pdf/renderer';
import { Loader2 } from 'lucide-react';
import { CvDocument } from '@/lib/cv/pdf/CvDocument';
import { registerCvFonts } from '@/lib/cv/pdf/fonts';
import type { ResumeData } from '@/lib/cv/schema';

registerCvFonts('/fonts/cv');

type PdfJs = any;
let pdfjsPromise: Promise<PdfJs> | null = null;
function loadPdfJs(): Promise<PdfJs> {
  if (!pdfjsPromise) {
    // Served from /public so webpack never touches it.
    const url = '/pdfjs/pdf.min.mjs';
    pdfjsPromise = import(/* webpackIgnore: true */ url).then((mod: any) => {
      mod.GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.min.mjs';
      return mod;
    });
    pdfjsPromise.catch(() => {
      pdfjsPromise = null;
    });
  }
  return pdfjsPromise;
}

export interface PdfPreviewProps {
  data: ResumeData;
  watermark?: string;
  footerNote?: string;
  onPageCount?: (n: number) => void;
  onError?: (message: string | null) => void;
}

export default function PdfPreview({ data, watermark, footerNote, onPageCount, onError }: PdfPreviewProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const pagesRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(true);
  const [painted, setPainted] = useState(false);
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);
  const [width, setWidth] = useState(0);
  const blobRef = useRef<Blob | null>(null);
  const genRef = useRef(0);

  // Track the available width so pages are painted crisp at any size.
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const w = Math.floor(entries[0].contentRect.width);
      setWidth((prev) => (Math.abs(prev - w) > 8 ? w : prev));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Re-render the PDF when the CV changes (debounced while typing).
  useEffect(() => {
    if (!width) return;
    const gen = ++genRef.current;
    const timer = setTimeout(async () => {
      setBusy(true);
      try {
        const blob = await pdf(<CvDocument data={data} watermark={watermark} footerNote={footerNote} placeholders />).toBlob();
        if (gen !== genRef.current) return;
        blobRef.current = blob;
        await paint(blob, gen);
        onError?.(null);
      } catch (err) {
        console.error('Preview failed', err);
        if (gen === genRef.current) onError?.('The preview could not be rendered. Your data is safe; try changing the last edit.');
      } finally {
        if (gen === genRef.current) setBusy(false);
      }
    }, 450);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, watermark, footerNote, width]);

  async function paint(blob: Blob, gen: number) {
    const host = pagesRef.current;
    if (!host) return;
    let pdfjs: PdfJs;
    try {
      pdfjs = await loadPdfJs();
    } catch {
      // pdf.js unavailable: fall back to the browser's own PDF viewer.
      setFallbackUrl((old) => {
        if (old) URL.revokeObjectURL(old);
        return URL.createObjectURL(blob);
      });
      return;
    }
    const doc = await pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), isEvalSupported: false }).promise;
    try {
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      const cssWidth = Math.max(260, width);
      const canvases: HTMLCanvasElement[] = [];
      for (let i = 1; i <= doc.numPages; i++) {
        if (gen !== genRef.current) return;
        const page = await doc.getPage(i);
        const base = page.getViewport({ scale: 1 });
        const scale = (cssWidth / base.width) * dpr;
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.style.width = `${cssWidth}px`;
        canvas.style.height = `${Math.floor(viewport.height / dpr)}px`;
        canvas.className = 'block bg-white shadow-lg shadow-slate-900/10 ring-1 ring-slate-900/5 rounded-sm';
        canvas.setAttribute('role', 'img');
        canvas.setAttribute('aria-label', `CV page ${i} of ${doc.numPages}`);
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;
        await page.render({ canvasContext: ctx, viewport }).promise;
        canvases.push(canvas);
      }
      if (gen !== genRef.current) return;
      // Swap all pages at once so the preview never flickers.
      host.replaceChildren(
        ...canvases.map((c, idx) => {
          const wrap = document.createElement('div');
          wrap.className = 'relative';
          wrap.appendChild(c);
          if (canvases.length > 1) {
            const tag = document.createElement('div');
            tag.className = 'absolute -top-0 right-1 translate-y-[-120%] text-[10px] font-semibold text-slate-400';
            tag.textContent = `Page ${idx + 1} of ${canvases.length}`;
            wrap.appendChild(tag);
          }
          return wrap;
        }),
      );
      setPainted(true);
      onPageCount?.(doc.numPages);
    } finally {
      doc.destroy();
    }
  }

  useEffect(() => () => {
    if (fallbackUrl) URL.revokeObjectURL(fallbackUrl);
  }, [fallbackUrl]);

  return (
    <div ref={hostRef} className="relative w-full">
      {busy && (
        <div className="absolute right-2 top-2 z-10 inline-flex items-center gap-1.5 rounded-full bg-white/90 dark:bg-slate-900/90 px-2.5 py-1 text-[11px] font-semibold text-slate-500 shadow ring-1 ring-slate-900/5">
          <Loader2 className="w-3 h-3 animate-spin" /> Updating
        </div>
      )}
      {fallbackUrl ? (
        <iframe title="CV preview" src={`${fallbackUrl}#toolbar=0&view=FitH`} className="w-full bg-white rounded-sm shadow-lg" style={{ height: Math.max(500, width * 1.414) }} />
      ) : (
        <>
          {!painted && <div className="mt-4 w-full animate-pulse rounded-sm bg-white dark:bg-slate-200/90 shadow-lg" style={{ height: Math.max(360, width * 1.414) }} />}
          {/* Filled imperatively with canvases; React never renders children here. */}
          <div ref={pagesRef} className="flex flex-col items-center gap-8 pt-4" />
        </>
      )}
    </div>
  );
}
