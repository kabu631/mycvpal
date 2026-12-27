import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Free ATS CV Templates (Word .docx) | myCVpal',
  description:
    'Download free ATS-friendly CV templates and example CVs in Word (.docx) format. No sign-up required. Nurse, accountant, teacher, software engineer, fresh graduate and more.',
  alternates: { canonical: '/resume-templates' },
};

export default function ResumeTemplatesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
