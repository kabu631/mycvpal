import { NextRequest, NextResponse } from 'next/server';
import { timingSafeEqual } from 'crypto';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';

/**
 * Creates or resets the admin account from ADMIN_EMAIL / ADMIN_PASSWORD.
 * Needs the header `x-setup-token: <ADMIN_SETUP_TOKEN>` so it can't be
 * triggered by anyone who finds the URL.
 */
export async function POST(request: NextRequest) {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  const setupToken = process.env.ADMIN_SETUP_TOKEN;

  if (!adminEmail || !adminPassword || !setupToken) {
    return NextResponse.json({ error: 'Admin setup is not configured' }, { status: 503 });
  }

  const given = request.headers.get('x-setup-token') || '';
  const a = Buffer.from(given);
  const b = Buffer.from(setupToken);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const hashedPassword = await bcrypt.hash(adminPassword, 12);
  const existingUser = await prisma.user.findUnique({ where: { email: adminEmail.toLowerCase() } });

  if (existingUser) {
    await prisma.user.update({
      where: { id: existingUser.id },
      data: { password: hashedPassword, plan: 'pro', role: 'admin', scans_limit: 999999 },
    });
    return NextResponse.json({ message: 'Admin account updated successfully' }, { status: 200 });
  }

  await prisma.user.create({
    data: {
      name: 'Admin',
      email: adminEmail.toLowerCase(),
      password: hashedPassword,
      plan: 'pro',
      role: 'admin',
      scans_used: 0,
      scans_limit: 999999,
    },
  });

  return NextResponse.json({ message: 'Admin account created successfully' }, { status: 201 });
}
