import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

// GET /api/episodes?seriesId=xxx - Get episodes (optionally filtered by series)
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const seriesId = searchParams.get('seriesId');
    
    let query = supabaseAdmin
      .from('episodes')
      .select('*')
      .order('published_at', { ascending: false });
    
    if (seriesId) {
      query = query.eq('series_id', seriesId);
    }
    
    const { data, error } = await query;
    
    if (error) throw error;
    
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST /api/episodes - Create new episode
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { data, error } = await supabaseAdmin
      .from('episodes')
      .insert({
        series_id: body.series_id,
        title: body.title,
        description: body.description,
        speaker: body.speaker,
        published_at: body.published_at,
        image_url: body.image_url,
        scripture: body.scripture,
        transcript_url: body.transcript_url,
        parts: body.parts,
        chapters: body.chapters || [],
      })
      .select()
      .single();
    
    if (error) throw error;
    
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

