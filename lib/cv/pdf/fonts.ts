import { Font } from '@react-pdf/renderer';
import type { FontKey } from '../templates';

/**
 * Open-licence fonts (SIL OFL 1.1) bundled in /public/fonts/cv.
 * Each family ships Regular, Bold, Italic and BoldItalic as static WOFF files.
 */
export const FONT_FILES: Record<FontKey, string> = {
  Lato: 'Lato',
  Carlito: 'Carlito',
  Merriweather: 'Merriweather',
  EBGaramond: 'EBGaramond',
  Inter: 'Inter',
  SourceSerif4: 'SourceSerif4',
};

let registeredBase: string | null = null;

/**
 * Registers the CV fonts with react-pdf.
 * @param base URL prefix in the browser ('/fonts/cv') or an absolute directory on the server.
 */
export function registerCvFonts(base: string) {
  if (registeredBase === base) return;
  registeredBase = base;
  const join = (file: string) => `${base.replace(/\/$/, '')}/${file}`;

  for (const [family, file] of Object.entries(FONT_FILES)) {
    Font.register({
      family,
      fonts: [
        { src: join(`${file}-Regular.woff`), fontWeight: 400, fontStyle: 'normal' },
        { src: join(`${file}-Bold.woff`), fontWeight: 700, fontStyle: 'normal' },
        { src: join(`${file}-Italic.woff`), fontWeight: 400, fontStyle: 'italic' },
        { src: join(`${file}-BoldItalic.woff`), fontWeight: 700, fontStyle: 'italic' },
      ],
    });
  }

  // Never hyphenate: "manage-\nment" breaks ATS keyword matching.
  Font.registerHyphenationCallback((word) => [word]);
}
