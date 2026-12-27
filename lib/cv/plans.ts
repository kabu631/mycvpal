/** What each plan can do in the CV builder. Shared by the UI and the API. */
export const CV_PLAN = {
  free: {
    savedCvs: 1,
    ai: false,
    docx: false,
    latex: false,
    proTemplates: false,
    /** Small footer line on free PDF exports. Set to '' to disable. */
    pdfFooter: 'Created with myCVpal.com',
  },
  pro: {
    savedCvs: 50,
    ai: true,
    docx: true,
    latex: true,
    proTemplates: true,
    pdfFooter: '',
  },
} as const;

export function planFor(isPro: boolean) {
  return isPro ? CV_PLAN.pro : CV_PLAN.free;
}
