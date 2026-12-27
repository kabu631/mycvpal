import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import fs from 'fs';
import path from 'path';
import { isAdminUserId } from '@/lib/entitlements';

const CONTENT_DIR = path.join(process.cwd(), 'content');

async function checkAdmin(): Promise<{ ok: boolean; error?: NextResponse }> {
  const session = await auth();
  if (!session?.user) {
    return { ok: false, error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }

  if (!(await isAdminUserId(session.user.id))) {
    return { ok: false, error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }

  return { ok: true };
}

export async function GET() {
  try {
    const { ok, error: authError } = await checkAdmin();
    if (!ok) return authError!;

    const pages = ['privacy', 'terms', 'refund'];
    const data: Record<string, string> = {};

    for (const key of pages) {
      const filepath = path.join(CONTENT_DIR, `${key}.md`);
      data[key] = fs.existsSync(filepath) ? fs.readFileSync(filepath, 'utf8') : '';
    }

    return NextResponse.json({ pages: data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const { ok, error: authError } = await checkAdmin();
    if (!ok) return authError!;

    const { pageKey, content } = await req.json();
    if (!pageKey || content === undefined) {
      return NextResponse.json({ error: 'pageKey and content are required' }, { status: 400 });
    }

    if (!['privacy', 'terms', 'refund'].includes(pageKey)) {
      return NextResponse.json({ error: 'Invalid pageKey' }, { status: 400 });
    }

    if (!fs.existsSync(CONTENT_DIR)) {
      fs.mkdirSync(CONTENT_DIR, { recursive: true });
    }

    const filepath = path.join(CONTENT_DIR, `${pageKey}.md`);
    fs.writeFileSync(filepath, content, 'utf8');

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
