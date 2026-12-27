import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';
import {
  adminPaymentList,
  adminRecheck,
  grantManualPass,
  PaymentError,
  refundPass,
  type AdminStatusFilter,
} from '@/lib/nepal-payments';

export const dynamic = 'force-dynamic';

const FILTERS: AdminStatusFilter[] = ['all', 'paid', 'pending', 'failed', 'refunded'];

/** List NPR payments with a revenue summary. ?q=email/id/transaction &status=paid|pending|failed|refunded */
export async function GET(request: NextRequest) {
  const admin = await requireAdmin();
  if ('error' in admin) return admin.error;
  const status = request.nextUrl.searchParams.get('status') as AdminStatusFilter | null;
  const result = await adminPaymentList({
    query: request.nextUrl.searchParams.get('q') || '',
    status: status && FILTERS.includes(status) ? status : 'all',
  });
  if (!result) {
    return NextResponse.json({ error: 'The Payment table does not exist yet. Run `npx prisma db push`.', setup: true }, { status: 503 });
  }
  return NextResponse.json(result);
}

/**
 * Actions:
 *   { action: 'recheck', id }                       ask the gateway again
 *   { action: 'refund', id }                        mark a paid pass refunded and remove its Pro time
 *   { action: 'grant', email, months, amount, note } give Pro without a gateway (bank transfer, cash, goodwill)
 */
export async function POST(request: NextRequest) {
  const admin = await requireAdmin();
  if ('error' in admin) return admin.error;
  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }
  try {
    if (body?.action === 'recheck' && typeof body.id === 'string') {
      return NextResponse.json(await adminRecheck(body.id));
    }
    if (body?.action === 'refund' && typeof body.id === 'string') {
      const result = await refundPass(body.id);
      console.log(`Admin ${admin.email} refunded payment ${body.id}`);
      return NextResponse.json(result);
    }
    if (body?.action === 'grant' && typeof body.email === 'string') {
      const result = await grantManualPass({
        email: body.email,
        months: Number(body.months),
        amount: Number(body.amount) || 0,
        note: typeof body.note === 'string' ? body.note : '',
        adminEmail: admin.email,
      });
      console.log(`Admin ${admin.email} granted a ${body.months}-month pass (${result.id})`);
      return NextResponse.json(result);
    }
    return NextResponse.json({ error: 'Unknown action.' }, { status: 400 });
  } catch (err: any) {
    if (err instanceof PaymentError) return NextResponse.json({ error: err.message }, { status: err.status });
    if (err?.code === 'P2021') {
      return NextResponse.json({ error: 'The Payment table does not exist yet. Run `npx prisma db push`.' }, { status: 503 });
    }
    console.error('Admin payments action failed:', err?.message || err);
    return NextResponse.json({ error: 'Something went wrong. Check the server logs.' }, { status: 500 });
  }
}
