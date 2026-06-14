/**
 * Firebase Authentication Utilities
 * Only used for authentication - all data is in Supabase
 */

import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut,
  onAuthStateChanged,
  User as FirebaseUser,
  updateProfile,
} from 'firebase/auth';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { auth, storage } from './firebase';

// ============================================
// USER PROFILE (via API — keeps service role server-side)
// ============================================

const getUserProfileByFirebaseUid = async (firebaseUid: string) => {
  const response = await fetch(
    `/api/users?firebase_uid=${encodeURIComponent(firebaseUid)}`
  );
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error('Failed to fetch user profile');
  }
  return response.json();
};

const createUserProfile = async (userData: {
  firebase_uid: string;
  name: string;
  email: string;
  role?: 'user' | 'admin';
}) => {
  const response = await fetch('/api/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(userData),
  });
  if (!response.ok) {
    throw new Error('Failed to create user profile');
  }
  return response.json();
};

// ============================================
// AUTHENTICATION FUNCTIONS
// ============================================

export const signInUser = async (email: string, password: string) => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    
    // Ensure user profile exists in Supabase
    const existingProfile = await getUserProfileByFirebaseUid(userCredential.user.uid);
    if (!existingProfile) {
      // Create profile in Supabase if it doesn't exist
      await createUserProfile({
        firebase_uid: userCredential.user.uid,
        name: userCredential.user.displayName || email.split('@')[0],
        email: email,
        role: 'user',
      });
    }
    
    return userCredential.user;
  } catch (error) {
    throw error;
  }
};

export const signUpUser = async (email: string, password: string, name: string) => {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    
    // Update display name in Firebase Auth
    await updateProfile(userCredential.user, {
      displayName: name,
    });
    
    // Create user profile in Supabase
    await createUserProfile({
      firebase_uid: userCredential.user.uid,
      name: name,
      email: email,
      role: 'user',
    });
    
    return userCredential.user;
  } catch (error) {
    throw error;
  }
};

export const signOutUser = async () => {
  try {
    await signOut(auth);
  } catch (error) {
    throw error;
  }
};

export const getCurrentUser = () => {
  return auth.currentUser;
};

export const onAuthChange = (callback: (user: FirebaseUser | null) => void) => {
  return onAuthStateChanged(auth, callback);
};

// ============================================
// FILE UPLOAD (using Firebase Storage)
// ============================================

export const uploadFile = async (file: File, path: string): Promise<string> => {
  try {
    const storageRef = ref(storage, path);
    const snapshot = await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(snapshot.ref);
    return downloadURL;
  } catch (error) {
    throw error;
  }
};

// ============================================
// HELPER TO CHECK ADMIN STATUS
// ============================================

export const isUserAdmin = async (firebaseUid: string): Promise<boolean> => {
  try {
    const profile = await getUserProfileByFirebaseUid(firebaseUid);
    return profile?.role === 'admin';
  } catch {
    return false;
  }
};
