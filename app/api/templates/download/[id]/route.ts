import { NextRequest, NextResponse } from 'next/server';
import { FREE_LIBRARY } from '@/lib/cv/library';

/**
 * Legacy download URL. The free Word templates are now static files in
 * /public/templates/free; old template ids are redirected to the closest one.
 */
const LEGACY: Record<string, string> = {
  'classic-clean': 'blank-classic-ats-cv',
  'modern-professional': 'blank-simple-ats-cv',
  minimalist: 'blank-simple-ats-cv',
  'graduate-entry': 'fresh-graduate-cv',
  'executive-leader': 'project-manager-cv',
  'finance-banking': 'accountant-cv',
  'tech-specialist': 'software-engineer-cv',
  'healthcare-pro': 'nurse-cv',
  'creative-portfolio': 'sales-marketing-cv',
  'marketing-sales': 'sales-marketing-cv',
};

export function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const id = LEGACY[params.id] ?? params.id;
  if (!FREE_LIBRARY.some((t) => t.id === id)) {
    return NextResponse.redirect(new URL('/resume-templates', req.url));
  }
  return NextResponse.redirect(new URL(`/templates/free/${id}.docx`, req.url));
}
