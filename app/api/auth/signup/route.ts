import { NextRequest, NextResponse } from 'next/server';
import { createUserProfile } from '@/lib/supabase-admin';
import {
  isAdminSignupConfigured,
  verifyAdminSignupCode,
} from '@/lib/auth/admin-signup';

export async function POST(request: NextRequest) {
  try {
    if (!isAdminSignupConfigured()) {
      return NextResponse.json(
        { error: 'Admin signup is not configured. Set NEXT_PUBLIC_SIGN_UP_CODE in .env.local.' },
        { status: 503 }
      );
    }

    const body = await request.json();
    const signupCode = typeof body.signupCode === 'string' ? body.signupCode : '';
    const firebaseUid = typeof body.firebase_uid === 'string' ? body.firebase_uid : '';
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';

    if (!verifyAdminSignupCode(signupCode)) {
      return NextResponse.json({ error: 'Invalid signup code' }, { status: 403 });
    }

    if (!firebaseUid || !name || !email) {
      return NextResponse.json(
        { error: 'firebase_uid, name, and email are required' },
        { status: 400 }
      );
    }

    const data = await createUserProfile({
      firebase_uid: firebaseUid,
      name,
      email,
      role: 'admin',
    });

    return NextResponse.json(data);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Signup failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
