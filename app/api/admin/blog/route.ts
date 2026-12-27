import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import fs from 'fs';
import path from 'path';
import { isAdminUserId } from '@/lib/entitlements';

const BLOG_DIR = path.join(process.cwd(), 'content', 'blog');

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

    if (!fs.existsSync(BLOG_DIR)) {
      fs.mkdirSync(BLOG_DIR, { recursive: true });
    }

    const files = fs.readdirSync(BLOG_DIR).filter(f => f.endsWith('.mdx'));
    const posts = files.map(file => {
      const content = fs.readFileSync(path.join(BLOG_DIR, file), 'utf8');
      return { filename: file, content };
    });

    return NextResponse.json({ posts });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { ok, error: authError } = await checkAdmin();
    if (!ok) return authError!;

    const { slug, title, description, author, readTime, publishedDate, content } = await req.json();
    if (!slug || !title || !content) {
      return NextResponse.json({ error: 'slug, title and content are required' }, { status: 400 });
    }

    if (!fs.existsSync(BLOG_DIR)) {
      fs.mkdirSync(BLOG_DIR, { recursive: true });
    }

    const filename = `${slug}.mdx`;
    const filepath = path.join(BLOG_DIR, filename);

    if (fs.existsSync(filepath)) {
      return NextResponse.json({ error: 'A post with this slug already exists' }, { status: 409 });
    }

    const frontmatter = `---
title: '${title.replace(/'/g, "\\'")}'
description: '${(description || '').replace(/'/g, "\\'")}'
publishedDate: '${publishedDate || new Date().toISOString().split('T')[0]}'
author: '${author || 'myCVpal Team'}'
readTime: '${readTime || '5 min read'}'
slug: '${slug}'
---

${content}`;

    fs.writeFileSync(filepath, frontmatter, 'utf8');
    return NextResponse.json({ success: true, filename });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const { ok, error: authError } = await checkAdmin();
    if (!ok) return authError!;

    const { slug, title, description, author, readTime, publishedDate, content } = await req.json();
    if (!slug) {
      return NextResponse.json({ error: 'slug is required' }, { status: 400 });
    }

    const filepath = path.join(BLOG_DIR, `${slug}.mdx`);
    if (!fs.existsSync(filepath)) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    const frontmatter = `---
title: '${title.replace(/'/g, "\\'")}'
description: '${(description || '').replace(/'/g, "\\'")}'
publishedDate: '${publishedDate || new Date().toISOString().split('T')[0]}'
author: '${author || 'myCVpal Team'}'
readTime: '${readTime || '5 min read'}'
slug: '${slug}'
---

${content}`;

    fs.writeFileSync(filepath, frontmatter, 'utf8');
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { ok, error: authError } = await checkAdmin();
    if (!ok) return authError!;

    const { slug } = await req.json();
    if (!slug) {
      return NextResponse.json({ error: 'slug is required' }, { status: 400 });
    }

    const filepath = path.join(BLOG_DIR, `${slug}.mdx`);
    if (!fs.existsSync(filepath)) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    fs.unlinkSync(filepath);
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
