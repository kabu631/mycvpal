import React from 'react';
import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import { DashboardClient } from '@/components';
import prisma from '@/lib/prisma';
import { effectivePlan, isAdminUser } from '@/lib/entitlements';
import type { JobApplication } from '@/types';

export default async function DashboardPage() {
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  const userId = session.user.id!;

  const userDoc = await prisma.user.findUnique({ where: { id: userId } });
  if (!userDoc) {
    redirect('/login');
  }

  const profile = {
    id: userDoc.id,
    email: userDoc.email,
    full_name: userDoc.name || '',
    plan: await effectivePlan(userDoc),
    scans_used: userDoc.scans_used || 0,
    scans_limit: userDoc.scans_limit || 10,
  };

  const resumeDocs = await prisma.resume.findMany({
    where: { userId },
    orderBy: { created_at: 'desc' },
  });

  const resumes = resumeDocs.map((r) => ({
    id: r.id,
    title: r.title,
    content_text: r.content_text,
    created_at: r.created_at.toISOString(),
  }));

  const jobDocs = await prisma.jobApplication.findMany({
    where: { userId },
    orderBy: { created_at: 'desc' },
  });

  const jobs = jobDocs.map((j) => ({
    id: j.id,
    company: j.company,
    job_title: j.job_title,
    job_url: j.job_url ?? undefined,
    job_description: j.job_description ?? undefined,
    status: j.status as JobApplication['status'],
    match_score: j.match_score ?? undefined,
    notes: j.notes ?? undefined,
    interview_date: j.interview_date?.toISOString() ?? undefined,
    meeting_link: j.meeting_link ?? undefined,
    contact_name: j.contact_name ?? undefined,
    contact_email: j.contact_email ?? undefined,
    created_at: j.created_at.toISOString(),
  }));

  const isAdmin = isAdminUser(userDoc);

  return (
    <DashboardClient
      initialResumes={resumes}
      initialJobs={jobs}
      profile={profile}
      userId={userId}
      isAdmin={isAdmin}
    />
  );
}
