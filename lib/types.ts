// Types matching the mobile app data model

export interface User {
  uid: string;
  name: string;
  email: string;
  avatar?: string;
  prefs: {
    notifications: boolean;
    downloadQuality: 'low' | 'medium' | 'high';
  };
}

export interface Series {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
  scripture?: string[]; // e.g., ["John 3:16", "Romans 8:28"] - displayed as thumbnail text
  tags: string[];
  createdAt: Date;
}

export interface EpisodePart {
  title: string;
  fileId: string; // Google Drive file ID
  duration: number; // in seconds
}

export interface Chapter {
  title: string;
  start: number; // start time in seconds
}

export interface Episode {
  id: string;
  seriesId: string;
  title: string;
  description: string;
  speaker: string;
  publishedAt: Date;
  parts: EpisodePart[];
  chapters: Chapter[];
  imageUrl?: string;
  scripture?: string[]; // e.g., ["Romans 8:28", "Philippians 4:13"] - displayed as thumbnail text
  transcriptUrl?: string;
}

export interface Comment {
  id: string;
  episodeId: string;
  userId: string;
  parentId?: string; // for threaded replies
  text: string;
  createdAt: Date;
  status: 'visible' | 'flagged' | 'removed';
  likes?: number;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  scheduledAt: Date;
  pinned: boolean;
}

export interface Devotional {
  id: string;
  title: string;
  content: string;
  scripture?: string[]; // e.g., ["John 3:16", "John 3:17"]
  author?: string;
  publishedAt: Date;
  imageUrl?: string;
  tags?: string[];
}

// Legacy types (for backward compatibility)
export interface Sermon {
  id: string;
  title: string;
  description: string;
  speaker: string;
  date: Date;
  duration: number;
  audioURL: string;
  audioStorageProvider: 'firebase' | 'supabase' | 'drive';
  thumbnailURL?: string;
  thumbnailStorageProvider?: 'firebase' | 'supabase';
  likes: number;
  plays: number;
  createdAt: Date;
  updatedAt: Date;
  category?: string;
  tags?: string[];
  authorId?: string;
  authorName?: string;
}
