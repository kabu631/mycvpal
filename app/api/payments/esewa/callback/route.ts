import { NextRequest, NextResponse } from 'next/server';
import { appUrl } from '@/lib/billing';
import { decodeEsewaData, findPayment, verifyPayment } from '@/lib/nepal-payments';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * eSewa sends the customer back here with ?data=<base64 JSON>.
 * The payment is confirmed with eSewa's transaction status API before Pro is given.
 */
export async function GET(request: NextRequest) {
  const billing = `${appUrl(request)}/dashboard/settings/billing`;
  const data = request.nextUrl.searchParams.get('data') || '';
  const { transactionUuid, signatureValid } = decodeEsewaData(data);
  if (!transactionUuid || !/^[A-Za-z0-9-]{6,64}$/.test(transactionUuid)) {
    return NextResponse.redirect(`${billing}?payment=failed`, 303);
  }
  if (!signatureValid) console.warn(`eSewa callback for ${transactionUuid} has an invalid signature; relying on the status API.`);

  try {
    const payment = await findPayment(transactionUuid, 'esewa');
    if (!payment) return NextResponse.redirect(`${billing}?payment=failed`, 303);
    const outcome = await verifyPayment(payment);
    return NextResponse.redirect(`${billing}?payment=${outcome}`, 303);
  } catch (err) {
    console.error('eSewa callback failed:', err);
    return NextResponse.redirect(`${billing}?payment=pending`, 303);
  }
}
