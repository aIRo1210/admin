import { NextRequest, NextResponse } from 'next/server';
import { apiErrorResponse } from '@/lib/api-error';
import {
  getUserProfiles,
  createUserProfile,
  getUserProfileByFirebaseUid,
} from '../../../lib/supabase-admin';

export async function GET(request: NextRequest) {
  const firebaseUid = request.nextUrl.searchParams.get('firebase_uid');

  try {
    if (firebaseUid) {
      const profile = await getUserProfileByFirebaseUid(firebaseUid);
      if (!profile) {
        return NextResponse.json({ error: 'Not found' }, { status: 404 });
      }
      return NextResponse.json(profile);
    }

    const data = await getUserProfiles();
    return NextResponse.json(data);
  } catch (error: unknown) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    if (body.role === 'admin') {
      return NextResponse.json(
        { error: 'Use POST /api/auth/signup with a valid signup code to create admin accounts' },
        { status: 403 }
      );
    }

    const data = await createUserProfile(body);
    return NextResponse.json(data);
  } catch (error: unknown) {
    return apiErrorResponse(error);
  }
}
