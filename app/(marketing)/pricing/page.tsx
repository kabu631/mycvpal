import React from 'react';
import { Metadata } from 'next';
import PricingClient from './pricing-client';
import { getEntitlements } from '@/lib/entitlements';
import { publicBilling } from '@/lib/billing';
import { publicLocalPayments } from '@/lib/nepal-payments';

export const metadata: Metadata = {
  title: 'Pricing - myCVpal',
  description:
    'Build an ATS-friendly CV for free. Upgrade to Pro for the AI CV writer, one-click job tailoring, premium templates and Word export.',
  alternates: {
    canonical: '/pricing',
  },
};

export default async function PricingPage() {
  const [ent, billing] = await Promise.all([getEntitlements(), publicBilling()]);
  const user = ent.signedIn ? { id: ent.userId || undefined, email: ent.email } : null;

  return (
    <PricingClient
      user={user}
      billing={billing}
      local={publicLocalPayments()}
      isPro={ent.isPro}
      isAdmin={ent.isAdmin}
      hasSubscription={ent.hasSubscription}
      passUntil={ent.passUntil}
    />
  );
}
