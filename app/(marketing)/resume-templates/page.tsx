import { FREE_LIBRARY } from '@/lib/cv/library';
import { CV_TEMPLATES } from '@/lib/cv/templates';
import ResumeTemplatesClient, { DesignCard } from './templates-client';

export default function ResumeTemplatesPage() {
  const designs: DesignCard[] = CV_TEMPLATES.map((t) => ({
    id: t.id,
    name: t.name,
    tier: t.tier,
    tagline: t.tagline,
    description: t.description,
    bestFor: t.bestFor,
  }));
  return <ResumeTemplatesClient library={FREE_LIBRARY} designs={designs} />;
}
