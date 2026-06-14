import { NextResponse } from 'next/server';
import { getPrayerRequests } from '@/lib/supabase-admin';

export async function GET() {
  try {
    const data = await getPrayerRequests();
    return NextResponse.json(data);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
