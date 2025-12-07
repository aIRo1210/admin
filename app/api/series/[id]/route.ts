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

// GET /api/series/[id] - Get series by ID
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { data, error } = await supabaseAdmin
      .from('series')
      .select('*')
      .eq('id', params.id)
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

// PUT /api/series/[id] - Update series
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const { data, error } = await supabaseAdmin
      .from('series')
      .update({
        title: body.title,
        description: body.description,
        image_url: body.imageUrl,
        scripture: body.scripture,
        tags: body.tags,
      })
      .eq('id', params.id)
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

// DELETE /api/series/[id] - Delete series
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { error } = await supabaseAdmin
      .from('series')
      .delete()
      .eq('id', params.id);
    
    if (error) throw error;
    
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

