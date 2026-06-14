import { NextRequest, NextResponse } from 'next/server';
import { createGalleryAlbum, getGalleryAlbums } from '@/lib/supabase-admin';

export async function GET() {
  try {
    const data = await getGalleryAlbums();
    return NextResponse.json(data);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const data = await createGalleryAlbum(body);
    return NextResponse.json(data);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
