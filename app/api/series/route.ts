import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!supabaseUrl || !supabaseServiceRoleKey) {
  console.error('Missing Supabase environment variables');
}

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

// GET /api/series - Get all series
export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from('series')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    
    // Transform to match Series type
    const transformed = data.map((s: any) => ({
      id: s.id,
      title: s.title,
      description: s.description || '',
      imageUrl: s.image_url,
      scripture: s.scripture,
      tags: s.tags || [],
      createdAt: new Date(s.created_at),
    }));
    
    return NextResponse.json(transformed);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST /api/series - Create new series
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { data, error } = await supabaseAdmin
      .from('series')
      .insert({
        title: body.title,
        description: body.description,
        image_url: body.imageUrl,
        scripture: body.scripture,
        tags: body.tags || [],
      })
      .select()
      .single();
    
    if (error) throw error;
    
    return NextResponse.json({
      id: data.id,
      title: data.title,
      description: data.description || '',
      imageUrl: data.image_url,
      scripture: data.scripture,
      tags: data.tags || [],
      createdAt: new Date(data.created_at),
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

