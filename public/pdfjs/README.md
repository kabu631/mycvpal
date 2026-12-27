pdf.js 4.10.38 (legacy build), Apache-2.0, https://github.com/mozilla/pdf.js

Used by the CV builder's live preview (components/cv-builder/PdfPreview.tsx).
Served as static files so webpack never bundles it. To update:

    npm pack pdfjs-dist@<version> && tar -xzf pdfjs-dist-*.tgz
    cp package/legacy/build/pdf.min.mjs package/legacy/build/pdf.worker.min.mjs public/pdfjs/
