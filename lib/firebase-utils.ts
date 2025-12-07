import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  limit,
  onSnapshot,
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut,
  onAuthStateChanged,
  User as FirebaseUser
} from 'firebase/auth';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, auth, storage } from './firebase';
import { User, Sermon, Announcement, Message, Chat, Comment, Group, Series, Episode, Devotional } from './types';
import { extractDriveFileId } from './drive-utils';

// Authentication Utilities
export const signInUser = async (email: string, password: string) => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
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

// User Management
export const getUsers = async () => {
  try {
    const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return { 
        id: doc.id, 
        uid: data.uid || doc.id,
        displayName: data.displayName || '',
        email: data.email || '',
        role: data.role || 'member',
        churchName: data.churchName,
        createdAt: data.createdAt?.toDate() || new Date(),
        lastLoginAt: data.lastLoginAt?.toDate() || new Date(),
        isActive: data.isActive !== false
      } as User;
    });
  } catch (error) {
    throw error;
  }
};

export const getUserById = async (id: string) => {
  try {
    const docRef = doc(db, 'users', id);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const data = docSnap.data();
      return { 
        id: docSnap.id, 
        uid: data.uid || docSnap.id,
        displayName: data.displayName || '',
        email: data.email || '',
        role: data.role || 'member',
        churchName: data.churchName,
        createdAt: data.createdAt?.toDate() || new Date(),
        lastLoginAt: data.lastLoginAt?.toDate() || new Date(),
        isActive: data.isActive !== false
      } as User;
    }
    return null;
  } catch (error) {
    throw error;
  }
};

export const updateUserRole = async (userId: string, role: 'admin' | 'member') => {
  try {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, { role });
  } catch (error) {
    throw error;
  }
};

// Announcement Management (matching mobile app structure)
export const getAnnouncements = async () => {
  try {
    const q = query(collection(db, 'announcements'), orderBy('scheduledAt', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        title: data.title || '',
        body: data.body || data.content || '', // Support both 'body' and legacy 'content'
        scheduledAt: data.scheduledAt?.toDate() || data.publishAt?.toDate() || new Date(),
        pinned: data.pinned || false,
      } as Announcement;
    });
  } catch (error) {
    throw error;
  }
};

export const createAnnouncement = async (announcementData: Omit<Announcement, 'id'>) => {
  try {
    const docRef = await addDoc(collection(db, 'announcements'), {
      title: announcementData.title,
      body: announcementData.body,
      scheduledAt: Timestamp.fromDate(announcementData.scheduledAt),
      pinned: announcementData.pinned || false,
    });
    return docRef.id;
  } catch (error) {
    throw error;
  }
};

export const updateAnnouncement = async (id: string, updates: Partial<Announcement>) => {
  try {
    const announcementRef = doc(db, 'announcements', id);
    const updateData: any = { ...updates };
    
    // Convert scheduledAt Date to Timestamp if present
    if (updates.scheduledAt) {
      updateData.scheduledAt = Timestamp.fromDate(updates.scheduledAt);
    }
    
    await updateDoc(announcementRef, updateData);
  } catch (error) {
    throw error;
  }
};

export const deleteAnnouncement = async (id: string) => {
  try {
    await deleteDoc(doc(db, 'announcements', id));
  } catch (error) {
    throw error;
  }
};

// Sermon Management
export const getSermons = async () => {
  try {
    const q = query(collection(db, 'sermons'), orderBy('date', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ 
      id: doc.id, 
      ...doc.data(),
      date: doc.data().date?.toDate(),
      createdAt: doc.data().createdAt?.toDate(),
      updatedAt: doc.data().updatedAt?.toDate()
    } as Sermon));
  } catch (error) {
    throw error;
  }
};

export const createSermon = async (sermonData: Omit<Sermon, 'id' | 'createdAt' | 'updatedAt' | 'likes' | 'plays'>) => {
  try {
    const docRef = await addDoc(collection(db, 'sermons'), {
      ...sermonData,
      likes: 0,
      plays: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return docRef.id;
  } catch (error) {
    throw error;
  }
};

export const updateSermon = async (id: string, updates: Partial<Sermon>) => {
  try {
    const sermonRef = doc(db, 'sermons', id);
    await updateDoc(sermonRef, {
      ...updates,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    throw error;
  }
};

export const deleteSermon = async (id: string) => {
  try {
    await deleteDoc(doc(db, 'sermons', id));
  } catch (error) {
    throw error;
  }
};

// File Upload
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

// Real-time Listeners
export const onAnnouncementsChange = (callback: (announcements: Announcement[]) => void) => {
  const q = query(collection(db, 'announcements'), orderBy('scheduledAt', 'desc'));
  return onSnapshot(q, (querySnapshot) => {
    const announcements = querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        title: data.title || '',
        body: data.body || data.content || '', // Support both 'body' and legacy 'content'
        scheduledAt: data.scheduledAt?.toDate() || data.publishAt?.toDate() || new Date(),
        pinned: data.pinned || false,
      } as Announcement;
    });
    callback(announcements);
  });
};

export const onSermonsChange = (callback: (sermons: Sermon[]) => void) => {
  const q = query(collection(db, 'sermons'), orderBy('date', 'desc'));
  return onSnapshot(q, (querySnapshot) => {
    const sermons = querySnapshot.docs.map(doc => ({ 
      id: doc.id, 
      ...doc.data(),
      date: doc.data().date?.toDate(),
      createdAt: doc.data().createdAt?.toDate(),
      updatedAt: doc.data().updatedAt?.toDate()
    } as Sermon));
    callback(sermons);
  });
};

export const onUsersChange = (callback: (users: User[]) => void) => {
  const q = query(collection(db, 'users'), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (querySnapshot) => {
    const users = querySnapshot.docs.map(doc => {
      const data = doc.data();
      return { 
        id: doc.id, 
        uid: data.uid || doc.id,
        displayName: data.displayName || '',
        email: data.email || '',
        role: data.role || 'member',
        churchName: data.churchName,
        createdAt: data.createdAt?.toDate() || new Date(),
        lastLoginAt: data.lastLoginAt?.toDate() || new Date(),
        isActive: data.isActive !== false
      } as User;
    });
    callback(users);
  });
};

// Devotional Management (matching mobile app structure)
export const getDevotionals = async () => {
  try {
    const q = query(collection(db, 'devotionals'), orderBy('publishedAt', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        title: data.title || '',
        content: data.content || '',
        scripture: Array.isArray(data.scripture) ? data.scripture : (data.scripture ? [data.scripture] : []),
        author: data.author,
        publishedAt: data.publishedAt?.toDate() || new Date(),
        imageUrl: data.imageUrl,
        tags: data.tags || [],
      } as Devotional;
    });
  } catch (error) {
    throw error;
  }
};

export const getDevotionalById = async (id: string) => {
  try {
    const docRef = doc(db, 'devotionals', id);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        title: data.title || '',
        content: data.content || '',
        scripture: data.scripture || '',
        author: data.author,
        publishedAt: data.publishedAt?.toDate() || new Date(),
        imageUrl: data.imageUrl,
        tags: data.tags || [],
      } as Devotional;
    }
    return null;
  } catch (error) {
    throw error;
  }
};

export const createDevotional = async (devotionalData: Omit<Devotional, 'id'>) => {
  try {
    const docRef = await addDoc(collection(db, 'devotionals'), {
      title: devotionalData.title,
      content: devotionalData.content,
      scripture: devotionalData.scripture,
      author: devotionalData.author,
      publishedAt: Timestamp.fromDate(devotionalData.publishedAt),
      imageUrl: devotionalData.imageUrl,
      tags: devotionalData.tags || [],
    });
    return docRef.id;
  } catch (error) {
    throw error;
  }
};

export const updateDevotional = async (id: string, updates: Partial<Devotional>) => {
  try {
    const devotionalRef = doc(db, 'devotionals', id);
    const updateData: any = { ...updates };
    
    // Convert publishedAt Date to Timestamp if present
    if (updates.publishedAt) {
      updateData.publishedAt = Timestamp.fromDate(updates.publishedAt);
    }
    
    await updateDoc(devotionalRef, updateData);
  } catch (error) {
    throw error;
  }
};

export const deleteDevotional = async (id: string) => {
  try {
    await deleteDoc(doc(db, 'devotionals', id));
  } catch (error) {
    throw error;
  }
};

export const onDevotionalsChange = (callback: (devotionals: Devotional[]) => void) => {
  const q = query(collection(db, 'devotionals'), orderBy('publishedAt', 'desc'));
  return onSnapshot(q, (querySnapshot) => {
    const devotionals = querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        title: data.title || '',
        content: data.content || '',
        scripture: Array.isArray(data.scripture) ? data.scripture : (data.scripture ? [data.scripture] : []),
        author: data.author,
        publishedAt: data.publishedAt?.toDate() || new Date(),
        imageUrl: data.imageUrl,
        tags: data.tags || [],
      } as Devotional;
    });
    callback(devotionals);
  });
};

// Series Management (matching mobile app structure)
export const getSeries = async () => {
  try {
    const q = query(collection(db, 'series'), orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        title: data.title || '',
        description: data.description || '',
        imageUrl: data.imageUrl,
        tags: data.tags || [],
        createdAt: data.createdAt?.toDate() || new Date(),
      } as Series;
    });
  } catch (error) {
    throw error;
  }
};

export const getSeriesById = async (id: string) => {
  try {
    const docRef = doc(db, 'series', id);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        title: data.title || '',
        description: data.description || '',
        imageUrl: data.imageUrl,
        tags: data.tags || [],
        createdAt: data.createdAt?.toDate() || new Date(),
      } as Series;
    }
    return null;
  } catch (error) {
    throw error;
  }
};

export const createSeries = async (seriesData: Omit<Series, 'id' | 'createdAt'>) => {
  try {
    const docRef = await addDoc(collection(db, 'series'), {
      ...seriesData,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    throw error;
  }
};

export const updateSeries = async (id: string, updates: Partial<Series>) => {
  try {
    const seriesRef = doc(db, 'series', id);
    await updateDoc(seriesRef, updates);
  } catch (error) {
    throw error;
  }
};

export const deleteSeries = async (id: string) => {
  try {
    await deleteDoc(doc(db, 'series', id));
  } catch (error) {
    throw error;
  }
};

// Episode Management (matching mobile app structure)
export const getEpisodes = async (seriesId?: string) => {
  try {
    let q;
    if (seriesId) {
      q = query(
        collection(db, 'episodes'),
        where('seriesId', '==', seriesId),
        orderBy('publishedAt', 'desc')
      );
    } else {
      q = query(collection(db, 'episodes'), orderBy('publishedAt', 'desc'));
    }
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        seriesId: data.seriesId || '',
        title: data.title || '',
        description: data.description || '',
        speaker: data.speaker || '',
        publishedAt: data.publishedAt?.toDate() || new Date(),
        parts: data.parts || [],
        chapters: data.chapters || [],
        imageUrl: data.imageUrl,
        transcriptUrl: data.transcriptUrl,
      } as Episode;
    });
  } catch (error) {
    throw error;
  }
};

export const getEpisodeById = async (id: string) => {
  try {
    const docRef = doc(db, 'episodes', id);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        seriesId: data.seriesId || '',
        title: data.title || '',
        description: data.description || '',
        speaker: data.speaker || '',
        publishedAt: data.publishedAt?.toDate() || new Date(),
        parts: data.parts || [],
        chapters: data.chapters || [],
        imageUrl: data.imageUrl,
        transcriptUrl: data.transcriptUrl,
      } as Episode;
    }
    return null;
  } catch (error) {
    throw error;
  }
};

export const createEpisode = async (episodeData: Omit<Episode, 'id'>) => {
  try {
    // Convert Drive URLs to fileIds for parts
    const processedParts = episodeData.parts.map(part => {
      if (part.fileId && part.fileId.startsWith('http')) {
        // If it's a URL, extract the fileId
        const fileId = extractDriveFileId(part.fileId);
        if (fileId) {
          return { ...part, fileId };
        }
      }
      return part;
    });

    const docRef = await addDoc(collection(db, 'episodes'), {
      ...episodeData,
      parts: processedParts,
      publishedAt: episodeData.publishedAt ? Timestamp.fromDate(episodeData.publishedAt) : serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    throw error;
  }
};

export const updateEpisode = async (id: string, updates: Partial<Episode>) => {
  try {
    const episodeRef = doc(db, 'episodes', id);
    const updateData: any = { ...updates };
    
    // Convert publishedAt Date to Timestamp if present
    if (updates.publishedAt) {
      updateData.publishedAt = Timestamp.fromDate(updates.publishedAt);
    }

    // Process parts if updating
    if (updates.parts) {
      updateData.parts = updates.parts.map(part => {
        if (part.fileId && part.fileId.startsWith('http')) {
          const fileId = extractDriveFileId(part.fileId);
          if (fileId) {
            return { ...part, fileId };
          }
        }
        return part;
      });
    }

    await updateDoc(episodeRef, updateData);
  } catch (error) {
    throw error;
  }
};

export const deleteEpisode = async (id: string) => {
  try {
    await deleteDoc(doc(db, 'episodes', id));
  } catch (error) {
    throw error;
  }
};
