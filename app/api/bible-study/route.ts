import { NextRequest, NextResponse } from 'next/server';
import { createBibleStudyTopic, getBibleStudyTopics } from '@/lib/supabase-admin';

export async function GET() {
  try {
    const data = await getBibleStudyTopics();
    return NextResponse.json(data);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const data = await createBibleStudyTopic(body);
    return NextResponse.json(data);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
