'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Users, 
  Megaphone, 
  FileAudio, 
  MessageSquare, 
  Settings, 
  LogOut,
  Plus,
  TrendingUp,
  Calendar,
  Activity,
  Database,
  CheckCircle,
  XCircle,
  Loader,
  BookOpen
} from 'lucide-react';
import { 
  getCurrentUser, 
  signOutUser, 
  onAuthChange,
  onUsersChange,
  onAnnouncementsChange,
  onSermonsChange,
  onDevotionalsChange
} from '../lib/firebase-utils';
import { getSeries } from '../lib/supabase-client';
import { User, Announcement, Sermon, Series } from '../lib/types';
import { supabase } from '../lib/supabase';

export default function AdminDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState({
    totalMembers: 0,
    activeUsers: 0,
    sermons: 0,
    announcements: 0,
    series: 0,
    devotionals: 0
  });
  const [recentActivity, setRecentActivity] = useState<Array<{
    type: 'announcement' | 'sermon' | 'user' | 'devotional';
    title: string;
    description: string;
    timestamp: Date;
    icon: any;
  }>>([]);
  const [supabaseStatus, setSupabaseStatus] = useState<{
    isConnected: boolean | null;
    isLoading: boolean;
    message: string;
    buckets: string[];
  }>({
    isConnected: null,
    isLoading: false,
    message: '',
    buckets: []
  });

  useEffect(() => {
    const unsubscribe = onAuthChange((firebaseUser) => {
      if (firebaseUser) {
        // Get user data from Firestore
        // For now, we'll use basic auth info
        setUser({
          uid: firebaseUser.uid,
          displayName: firebaseUser.displayName || 'Admin User',
          email: firebaseUser.email || '',
          role: 'admin',
          churchName: 'Your Church', // This will be updated when we fetch from Firestore
          createdAt: new Date(),
          lastLoginAt: new Date(),
          isActive: true
        });
      } else {
        setUser(null);
        router.push('/login');
      }
      setIsLoading(false);
    });

    return unsubscribe;
  }, [router]);

  // Real-time data listeners for stats
  useEffect(() => {
    if (!user) return;

    const unsubscribeUsers = onUsersChange((users) => {
      const totalMembers = users.length;
      const activeUsers = users.filter(user => user.isActive).length;
      
      setStats(prev => ({
        ...prev,
        totalMembers,
        activeUsers
      }));

      // Add recent user registrations to activity
      const recentUsers = users
        .filter(user => user.createdAt && new Date().getTime() - user.createdAt.getTime() < 7 * 24 * 60 * 60 * 1000) // Last 7 days
        .slice(0, 3)
        .map(user => ({
          type: 'user' as const,
          title: `New member joined`,
          description: user.displayName || user.email,
          timestamp: user.createdAt,
          icon: Users
        }));

      setRecentActivity(prev => {
        const filtered = prev.filter(activity => activity.type !== 'user');
        return [...filtered, ...recentUsers].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime()).slice(0, 10);
      });
    });

    const unsubscribeAnnouncements = onAnnouncementsChange((announcements) => {
      const totalAnnouncements = announcements.length;
      
      setStats(prev => ({
        ...prev,
        announcements: totalAnnouncements
      }));

      // Add recent announcements to activity
      const recentAnnouncements = announcements
        .filter(announcement => announcement.createdAt && new Date().getTime() - announcement.createdAt.getTime() < 7 * 24 * 60 * 60 * 1000) // Last 7 days
        .slice(0, 3)
        .map(announcement => ({
          type: 'announcement' as const,
          title: `New announcement`,
          description: announcement.title,
          timestamp: announcement.createdAt,
          icon: Megaphone
        }));

      setRecentActivity(prev => {
        const filtered = prev.filter(activity => activity.type !== 'announcement');
        return [...filtered, ...recentAnnouncements].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime()).slice(0, 10);
      });
    });

    const unsubscribeSermons = onSermonsChange((sermons) => {
      const totalSermons = sermons.length;
      
      setStats(prev => ({
        ...prev,
        sermons: totalSermons
      }));

      // Add recent sermons to activity
      const recentSermons = sermons
        .filter(sermon => sermon.createdAt && new Date().getTime() - sermon.createdAt.getTime() < 7 * 24 * 60 * 60 * 1000) // Last 7 days
        .slice(0, 3)
        .map(sermon => ({
          type: 'sermon' as const,
          title: `New sermon uploaded`,
          description: sermon.title,
          timestamp: sermon.createdAt,
          icon: FileAudio
        }));

      setRecentActivity(prev => {
        const filtered = prev.filter(activity => activity.type !== 'sermon');
        return [...filtered, ...recentSermons].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime()).slice(0, 10);
      });
    });

    const unsubscribeDevotionals = onDevotionalsChange((devotionals) => {
      const totalDevotionals = devotionals.length;
      
      setStats(prev => ({
        ...prev,
        devotionals: totalDevotionals
      }));

      // Add recent devotionals to activity
      const recentDevotionals = devotionals
        .filter(devotional => devotional.publishedAt && new Date().getTime() - devotional.publishedAt.getTime() < 7 * 24 * 60 * 60 * 1000) // Last 7 days
        .slice(0, 3)
        .map(devotional => ({
          type: 'devotional' as const,
          title: `New devotional published`,
          description: devotional.title,
          timestamp: devotional.publishedAt,
          icon: BookOpen
        }));

      setRecentActivity(prev => {
        const filtered = prev.filter(activity => activity.type !== 'devotional');
        return [...filtered, ...recentDevotionals].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime()).slice(0, 10);
      });
    });

    // Load series count
    const loadSeriesCount = async () => {
      try {
        const seriesList = await getSeries();
        setStats(prev => ({
          ...prev,
          series: seriesList.length
        }));
      } catch (error) {
        console.error('Error loading series:', error);
      }
    };
    loadSeriesCount();

    return () => {
      unsubscribeUsers();
      unsubscribeAnnouncements();
      unsubscribeSermons();
      unsubscribeDevotionals();
    };
  }, [user]);

  const handleSignOut = async () => {
    try {
      await signOutUser();
      router.push('/login');
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  const testSupabaseConnection = async () => {
    setSupabaseStatus(prev => ({ ...prev, isLoading: true, message: 'Testing connection...' }));
    
    try {
      if (!supabase) {
        throw new Error('Supabase client not initialized. Check environment variables.');
      }

      // Test listing buckets
      const { data: buckets, error: bucketsError } = await supabase.storage.listBuckets();
      
      if (bucketsError) {
        throw bucketsError;
      }

      const bucketNames = buckets.map(b => b.name);
      const sermonsBucket = buckets.find(b => b.name === 'sermons');
      const thumbnailsBucket = buckets.find(b => b.name === 'thumbnails');

      let message = `✅ Connected successfully! Found ${buckets.length} bucket(s).`;
      if (sermonsBucket) {
        message += ` Sermons bucket: ✅ (${sermonsBucket.public ? 'Public' : 'Private'})`;
      } else {
        message += ` Sermons bucket: ❌`;
      }
      if (thumbnailsBucket) {
        message += ` Thumbnails bucket: ✅ (${thumbnailsBucket.public ? 'Public' : 'Private'})`;
      } else {
        message += ` Thumbnails bucket: ❌`;
      }

      // Test bucket access
      if (sermonsBucket) {
        try {
          const { data: files, error: listError } = await supabase.storage
            .from('sermons')
            .list('', { limit: 1 });
          
          if (listError) {
            message += ` | Access test: ❌ (${listError.message})`;
          } else {
            message += ` | Access test: ✅`;
          }
        } catch (error: any) {
          message += ` | Access test: ❌ (${error.message})`;
        }
      }

      setSupabaseStatus({
        isConnected: true,
        isLoading: false,
        message,
        buckets: bucketNames
      });

    } catch (error: any) {
      setSupabaseStatus({
        isConnected: false,
        isLoading: false,
        message: `❌ Connection failed: ${error.message}`,
        buckets: []
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null; // Will redirect to login
  }

  const quickActions = [
    {
      title: 'Manage Series',
      description: 'Create and manage sermon series',
      icon: FileAudio,
      href: '/series',
      color: 'bg-blue-500 hover:bg-blue-600'
    },
    {
      title: 'Create Announcement',
      description: 'Post a new announcement for the church',
      icon: Megaphone,
      href: '/announcements/new',
      color: 'bg-green-500 hover:bg-green-600'
    },
    {
      title: 'Manage Announcements',
      description: 'View and manage announcements',
      icon: Megaphone,
      href: '/announcements',
      color: 'bg-indigo-500 hover:bg-indigo-600'
    },
    {
      title: 'Manage Devotionals',
      description: 'Create and manage daily devotionals',
      icon: BookOpen,
      href: '/devotionals',
      color: 'bg-purple-500 hover:bg-purple-600'
    },
    {
      title: 'Manage Users',
      description: 'View and manage church members',
      icon: Users,
      href: '/users',
      color: 'bg-pink-500 hover:bg-pink-600'
    },
    {
      title: 'View Analytics',
      description: 'Check app usage and engagement',
      icon: TrendingUp,
      href: '/analytics',
      color: 'bg-orange-500 hover:bg-orange-600'
    },
    {
      title: 'Test Supabase',
      description: 'Test connection to Supabase storage',
      icon: Database,
      href: '#',
      color: 'bg-teal-500 hover:bg-teal-600',
      onClick: testSupabaseConnection
    }
  ];

  const dashboardStats = [
    { 
      label: 'Total Members', 
      value: stats.totalMembers.toString(), 
      icon: Users, 
      change: '+0%', 
      changeType: 'positive' 
    },
    { 
      label: 'Active Users', 
      value: stats.activeUsers.toString(), 
      icon: Activity, 
      change: '+0%', 
      changeType: 'positive' 
    },
    { 
      label: 'Series', 
      value: stats.series.toString(), 
      icon: FileAudio, 
      change: '+0%', 
      changeType: 'positive' 
    },
    { 
      label: 'Announcements', 
      value: stats.announcements.toString(), 
      icon: Megaphone, 
      change: '+0%', 
      changeType: 'positive' 
    },
    { 
      label: 'Devotionals', 
      value: stats.devotionals.toString(), 
      icon: BookOpen, 
      change: '+0%', 
      changeType: 'positive' 
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-gray-900">Solution Pastures Admin Dashboard</h1>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">{user.displayName}</p>
                <p className="text-xs text-gray-500">{user.email}</p>
              </div>
              <button
                onClick={handleSignOut}
                className="flex items-center space-x-2 px-3 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-md transition-colors"
              >
                <LogOut size={16} />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">
            Welcome back, {user.displayName}! 👋
          </h2>
          <p className="text-gray-600 mb-2">
            Manage your church app, create content, and monitor engagement.
          </p>
          {user.churchName && (
            <p className="text-sm text-gray-500">
              Managing: <span className="font-medium text-gray-700">{user.churchName}</span>
            </p>
          )}
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
          {dashboardStats.map((stat) => (
            <div key={stat.label} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                    <stat.icon className="w-5 h-5 text-blue-600" />
                  </div>
                </div>
                <div className="ml-4 flex-1">
                  <p className="text-sm font-medium text-gray-600">{stat.label}</p>
                  <p className="text-2xl font-semibold text-gray-900">{stat.value}</p>
                </div>
              </div>
              <div className="mt-4">
                <span className={`text-sm font-medium ${
                  stat.changeType === 'positive' ? 'text-green-600' : 'text-red-600'
                }`}>
                  {stat.change}
                </span>
                <span className="text-sm text-gray-500 ml-1">from last month</span>
              </div>
            </div>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
            {quickActions.map((action) => {
              const isTestButton = action.title === 'Test Supabase';
              const Component = isTestButton ? 'button' : 'a';
              const props = isTestButton 
                ? { onClick: action.onClick }
                : { href: action.href };
              
              return (
                <Component
                  key={action.title}
                  {...props}
                  className="group bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className={`w-12 h-12 ${action.color} rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform`}>
                      {isTestButton && supabaseStatus.isLoading ? (
                        <Loader className="w-6 h-6 text-white animate-spin" />
                      ) : isTestButton && supabaseStatus.isConnected === true ? (
                        <CheckCircle className="w-6 h-6 text-white" />
                      ) : isTestButton && supabaseStatus.isConnected === false ? (
                        <XCircle className="w-6 h-6 text-white" />
                      ) : (
                        <action.icon className="w-6 h-6 text-white" />
                      )}
                    </div>
                    {!isTestButton && <Plus className="w-5 h-5 text-gray-400 group-hover:text-gray-600 transition-colors" />}
                  </div>
                  <h4 className="text-lg font-semibold text-gray-900 mb-2">{action.title}</h4>
                  <p className="text-sm text-gray-600">{action.description}</p>
                </Component>
              );
            })}
          </div>
        </div>

        {/* Supabase Connection Status */}
        {supabaseStatus.message && (
          <div className="mb-8">
            <div className={`bg-white rounded-lg shadow-sm border p-6 ${
              supabaseStatus.isConnected === true ? 'border-green-200 bg-green-50' :
              supabaseStatus.isConnected === false ? 'border-red-200 bg-red-50' :
              'border-gray-200'
            }`}>
              <div className="flex items-center space-x-3">
                {supabaseStatus.isLoading ? (
                  <Loader className="w-6 h-6 text-blue-600 animate-spin" />
                ) : supabaseStatus.isConnected === true ? (
                  <CheckCircle className="w-6 h-6 text-green-600" />
                ) : supabaseStatus.isConnected === false ? (
                  <XCircle className="w-6 h-6 text-red-600" />
                ) : (
                  <Database className="w-6 h-6 text-gray-600" />
                )}
                <div>
                  <h4 className="text-lg font-semibold text-gray-900">Supabase Connection Status</h4>
                  <p className="text-sm text-gray-600 mt-1">{supabaseStatus.message}</p>
                  {supabaseStatus.buckets.length > 0 && (
                    <p className="text-xs text-gray-500 mt-2">
                      Available buckets: {supabaseStatus.buckets.join(', ')}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Recent Activity */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activity</h3>
          {recentActivity.length > 0 ? (
            <div className="space-y-4">
              {recentActivity.map((activity, index) => (
                <div key={index} className="flex items-center space-x-4 p-3 bg-gray-50 rounded-lg">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                      <activity.icon className="w-4 h-4 text-blue-600" />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900">{activity.title}</p>
                    <p className="text-sm text-gray-600 truncate">{activity.description}</p>
                  </div>
                  <div className="flex-shrink-0">
                    <p className="text-xs text-gray-500">
                      {activity.timestamp.toLocaleDateString()} {activity.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">No recent activity to display</p>
              <p className="text-sm text-gray-400">Start creating content to see activity here</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
