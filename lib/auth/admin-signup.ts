/**
 * Admin signup invite code (NEXT_PUBLIC_SIGN_UP_CODE env var).
 */

export function isAdminSignupConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SIGN_UP_CODE?.trim());
}

export function verifyAdminSignupCode(code: string): boolean {
  const expected = process.env.NEXT_PUBLIC_SIGN_UP_CODE?.trim();
  if (!expected) return false;
  if (!code?.trim()) return false;
  return timingSafeEqual(code.trim(), expected);
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}
