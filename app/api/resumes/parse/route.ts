import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { parseDocument } from '@/lib/parser';

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const mimeType = file.type;

    const parsedText = await parseDocument(buffer, mimeType);

    return NextResponse.json({
      text: parsedText,
      filename: file.name,
      size: file.size,
      mimeType,
    });
  } catch (error: unknown) {
    console.error('Document parsing error:', error);
    return NextResponse.json(
      { error: (error as Error).message || 'Failed to parse resume document.' },
      { status: 500 }
    );
  }
}
