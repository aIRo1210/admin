/**
 * Supabase Admin Client
 * Use this for admin operations (create, update, delete series/episodes)
 * Uses service role key - SERVER-SIDE ONLY!
 * 
 * ⚠️ NEVER expose the service role key to the client!
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!supabaseUrl || !supabaseServiceRoleKey) {
  console.warn('Supabase admin client: Missing environment variables');
}

// Admin client with service role key (bypasses RLS)
export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

// Helper functions for Series
export const createSeries = async (seriesData: {
  title: string;
  description?: string;
  image_url?: string;
  tags?: string[];
}) => {
  const { data, error } = await supabaseAdmin
    .from('series')
    .insert(seriesData)
    .select()
    .single();
  
  if (error) throw error;
  return data;
};

export const updateSeries = async (id: string, updates: Partial<{
  title: string;
  description: string;
  image_url: string;
  tags: string[];
}>) => {
  const { data, error } = await supabaseAdmin
    .from('series')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  
  if (error) throw error;
  return data;
};

export const deleteSeries = async (id: string) => {
  const { error } = await supabaseAdmin
    .from('series')
    .delete()
    .eq('id', id);
  
  if (error) throw error;
};

export const getSeries = async () => {
  const { data, error } = await supabaseAdmin
    .from('series')
    .select('*')
    .order('created_at', { ascending: false });
  
  if (error) throw error;
  // Transform to match Series type
  return data.map((s: any) => ({
    id: s.id,
    title: s.title,
    description: s.description || '',
    imageUrl: s.image_url,
    tags: s.tags || [],
    createdAt: new Date(s.created_at),
  }));
};

export const getSeriesById = async (id: string) => {
  const { data, error } = await supabaseAdmin
    .from('series')
    .select('*')
    .eq('id', id)
    .single();
  
  if (error) throw error;
  return data;
};

// Helper functions for Episodes
export const createEpisode = async (episodeData: {
  series_id: string;
  title: string;
  description?: string;
  speaker: string;
  published_at: string; // ISO timestamp
  image_url?: string;
  transcript_url?: string;
  parts: Array<{ title: string; fileId: string; duration: number }>;
  chapters?: Array<{ title: string; start: number }>;
}) => {
  const { data, error } = await supabaseAdmin
    .from('episodes')
    .insert(episodeData)
    .select()
    .single();
  
  if (error) throw error;
  return data;
};

export const updateEpisode = async (id: string, updates: Partial<{
  title: string;
  description: string;
  speaker: string;
  published_at: string;
  image_url: string;
  transcript_url: string;
  parts: Array<{ title: string; fileId: string; duration: number }>;
  chapters: Array<{ title: string; start: number }>;
}>) => {
  const { data, error } = await supabaseAdmin
    .from('episodes')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  
  if (error) throw error;
  return data;
};

export const deleteEpisode = async (id: string) => {
  const { error } = await supabaseAdmin
    .from('episodes')
    .delete()
    .eq('id', id);
  
  if (error) throw error;
};

export const getEpisodes = async (seriesId?: string) => {
  let query = supabaseAdmin
    .from('episodes')
    .select('*')
    .order('published_at', { ascending: false });
  
  if (seriesId) {
    query = query.eq('series_id', seriesId);
  }
  
  const { data, error } = await query;
  
  if (error) throw error;
  return data;
};

export const getEpisodeById = async (id: string) => {
  const { data, error } = await supabaseAdmin
    .from('episodes')
    .select('*')
    .eq('id', id)
    .single();
  
  if (error) throw error;
  return data;
};

