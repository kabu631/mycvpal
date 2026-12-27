/**
 * Single source of truth for "what is this user allowed to do?".
 *
 * Always reads the plan from the database (not the JWT), so an upgrade via
 * Stripe takes effect immediately without the user having to sign out.
 */
import { auth } from '@/auth';
import prisma from '@/lib/prisma';

/** Admin addresses, set with ADMIN_EMAIL and ADMIN_EMAILS (comma-separated). */
export function adminEmails(): string[] {
  const fromEnv = [process.env.ADMIN_EMAIL || '', ...(process.env.ADMIN_EMAILS || '').split(',')];
  return fromEnv.map((e) => e.trim().toLowerCase()).filter(Boolean);
}

/**
 * True when the address is on the admin list. On its own this is NOT proof of
 * admin rights: anyone can type an email into the sign-up form. Use
 * {@link isAdminUser}, which also requires the email to be verified.
 */
export function isAdminEmail(email: string | null | undefined): boolean {
  return !!email && adminEmails().includes(email.trim().toLowerCase());
}

/**
 * Admin check for a user row. An admin is either a user with role "admin"
 * (set by /api/admin/setup or the database) or a user whose admin-list email
 * has been verified, e.g. by signing in with Google.
 */
export function isAdminUser(user: { email?: string | null; role?: string | null; emailVerified?: Date | null } | null | undefined): boolean {
  if (!user) return false;
  if (user.role === 'admin') return true;
  return !!user.emailVerified && isAdminEmail(user.email);
}

/** Admin check for the signed-in session (reads the user from the database). */
export async function isAdminUserId(userId: string | null | undefined): Promise<boolean> {
  if (!userId) return false;
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true, role: true, emailVerified: true } });
  return isAdminUser(user);
}

export const PAID_PLANS = ['pro', 'team'];

/**
 * End date of the user's active NPR Pro pass (Khalti / eSewa), or null.
 * Returns null if the Payment table has not been created yet.
 */
export async function activePassUntil(userId: string): Promise<Date | null> {
  try {
    const pass = await prisma.payment.findFirst({
      where: { userId, status: 'paid', expiresAt: { gt: new Date() } },
      orderBy: { expiresAt: 'desc' },
      select: { expiresAt: true },
    });
    return pass?.expiresAt ?? null;
  } catch (err: any) {
    if (err?.code !== 'P2021') console.error('activePassUntil failed:', err?.message || err);
    return null;
  }
}

/**
 * The plan to enforce for a user: their stored plan (Stripe / admin), upgraded
 * to 'pro' while an NPR pass is active.
 */
export async function effectivePlan(user: { id: string; plan?: string | null }): Promise<string> {
  const plan = user.plan || 'free';
  if (PAID_PLANS.includes(plan)) return plan;
  return (await activePassUntil(user.id)) ? 'pro' : plan;
}

export interface Entitlements {
  signedIn: boolean;
  userId: string | null;
  email: string | null;
  name: string | null;
  plan: string;
  isAdmin: boolean;
  /** Paid plan, active NPR pass, or admin. */
  isPro: boolean;
  /** True when Pro comes from a Stripe subscription (or a plan set by an admin). */
  hasSubscription: boolean;
  /** End of the active NPR pass, if any (ISO string). */
  passUntil: string | null;
}

const ANON: Entitlements = {
  signedIn: false, userId: null, email: null, name: null, plan: 'free',
  isAdmin: false, isPro: false, hasSubscription: false, passUntil: null,
};

export async function getEntitlements(): Promise<Entitlements> {
  const session = await auth();
  if (!session?.user?.id) return ANON;
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, email: true, name: true, plan: true, role: true, emailVerified: true },
  });
  if (!user) return ANON;
  const isAdmin = isAdminUser(user);
  const storedPlan = user.plan || 'free';
  const hasSubscription = PAID_PLANS.includes(storedPlan);
  const passUntil = await activePassUntil(user.id);
  const plan = hasSubscription ? storedPlan : passUntil ? 'pro' : storedPlan;
  return {
    signedIn: true,
    userId: user.id,
    email: user.email,
    name: user.name,
    plan,
    isAdmin,
    isPro: isAdmin || hasSubscription || !!passUntil,
    hasSubscription,
    passUntil: passUntil ? passUntil.toISOString() : null,
  };
}
