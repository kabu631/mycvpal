import { Suspense } from 'react';
import type { Metadata } from 'next';
import CvBuilder from '@/components/cv-builder/CvBuilder';

export const metadata: Metadata = {
  title: 'CV Builder | myCVpal',
  description: 'Build an ATS-friendly CV with live preview, expert templates and AI writing help.',
};

export default function BuilderPage() {
  return (
    <Suspense fallback={null}>
      <CvBuilder />
    </Suspense>
  );
}
