import React from 'react';
import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { Metadata } from 'next';
import AdminPanelClient from '@/components/admin-panel-client';
import prisma from '@/lib/prisma';
import { isAdminUser, PAID_PLANS } from '@/lib/entitlements';
import { publicBilling } from '@/lib/billing';
import { activePassesFor, publicLocalPayments } from '@/lib/nepal-payments';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Administrator Command Center — myCVpal',
  description: 'myCVpal secure admin dashboard: user management, analytics, feature flags, and revenue.',
};


export default async function AdminDashboardPage() {
  const session = await auth();

  if (!session?.user) {
    redirect('/admin/login');
  }

  const userDoc = await prisma.user.findUnique({ where: { id: session.user.id } });

  if (!isAdminUser(userDoc)) {
    return (
      <div className="min-h-screen bg-[#07080a] text-slate-100 font-sans flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-gradient-to-b from-[#110d12] to-[#0a080c] border border-rose-500/20 rounded-3xl p-8 text-center space-y-6 shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/25 flex items-center justify-center text-rose-400 mx-auto">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold text-white">Access Denied</h1>
            <p className="text-xs text-slate-400 leading-relaxed">
              Your account ({session.user.email}) does not have administrator privileges.
            </p>
          </div>
          <Link
            href="/dashboard"
            className="inline-flex w-full items-center justify-center gap-2 px-5 py-3 bg-[#161a22] border border-slate-800 hover:bg-[#1e232e] text-slate-200 rounded-xl text-xs font-bold transition-all"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const startOfToday = new Date(); startOfToday.setHours(0, 0, 0, 0);
  const startOfWeek = new Date(); startOfWeek.setDate(startOfWeek.getDate() - 7);
  const startOf30Days = new Date(); startOf30Days.setDate(startOf30Days.getDate() - 30);

  const [
    totalUsers,
    totalUploaded,
    scansToday,
    scansThisWeek,
    scansThisMonth,
    allUsers,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.resume.count(),
    prisma.scanResult.count({ where: { created_at: { gte: startOfToday } } }),
    prisma.scanResult.count({ where: { created_at: { gte: startOfWeek } } }),
    prisma.scanResult.count({ where: { created_at: { gte: startOf30Days } } }),
    prisma.user.findMany({
      orderBy: { created_at: 'desc' },
      take: 200,
      select: {
        id: true, email: true, name: true, plan: true,
        scans_used: true, scans_limit: true, created_at: true, role: true,
      },
    }),
  ]);

  const now = new Date();
  const [subscriberCount, passHolders, nprRevenue30, billing, savedCvs] = await Promise.all([
    prisma.user.count({ where: { plan: { in: PAID_PLANS } } }),
    // Users whose Pro comes only from a Khalti/eSewa/manual pass (not a card subscription).
    prisma.payment
      .findMany({
        where: {
          status: 'paid',
          expiresAt: { gt: now },
          user: { plan: { notIn: PAID_PLANS } },
        },
        distinct: ['userId'],
        select: { userId: true },
      })
      .then((rows) => rows.length)
      .catch(() => 0),
    prisma.payment
      .aggregate({ where: { status: 'paid', created_at: { gte: startOf30Days } }, _sum: { amount: true } })
      .then((r) => r._sum.amount || 0)
      .catch(() => 0),
    publicBilling().catch(() => null),
    prisma.cvDocument.count().catch(() => 0),
  ]);
  const passCount = passHolders;
  const freeCount = Math.max(0, totalUsers - subscriberCount - passCount);
  const cardPrice = billing?.enabled ? billing.monthly.perMonth : null;

  const stats = {
    totalUsers,
    savedCvs,
    totalUploaded,
    scansToday,
    scansThisWeek,
    scansThisMonth,
    freeCount,
    subscriberCount,
    passCount,
    cardPricePerMonth: cardPrice,
    cardCurrency: billing?.monthly.currency || 'usd',
    estimatedCardMRR: cardPrice != null ? Math.round(subscriberCount * cardPrice * 100) / 100 : null,
    nprRevenue30,
    nprEnabled: publicLocalPayments().enabled,
  };

  const passUntil = await activePassesFor(allUsers.map((u) => u.id));

  const profilesList = allUsers.map((u) => ({
    id: u.id,
    user_id: u.id,
    email: u.email,
    full_name: u.name || '',
    plan: u.plan || 'free',
    scans_used: u.scans_used || 0,
    scans_limit: u.scans_limit || 10,
    created_at: u.created_at.toISOString(),
    is_admin: isAdminUser(u),
    pass_until: passUntil[u.id] || null,
  }));

  return (
    <AdminPanelClient
      initialProfiles={profilesList}
      stats={stats}
      adminEmail={session.user.email!}
    />
  );
}
