import path from 'path';
import React from 'react';
import { renderToBuffer } from '@react-pdf/renderer';
import { CvDocument, CvDocumentProps } from './CvDocument';
import { registerCvFonts } from './fonts';

/** Server-side PDF render (API routes and build scripts). */
export async function renderCvPdf(props: CvDocumentProps): Promise<Buffer> {
  registerCvFonts(path.join(process.cwd(), 'public', 'fonts', 'cv'));
  return renderToBuffer(<CvDocument {...props} />);
}
