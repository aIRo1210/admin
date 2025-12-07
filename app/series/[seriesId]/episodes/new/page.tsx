'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { 
  ArrowLeft, 
  Save, 
  Plus,
  Trash2,
  Calendar,
  User,
  Clock,
  Link as LinkIcon,
  BookOpen,
  Image as ImageIcon
} from 'lucide-react';
import { createEpisode, getSeriesById } from '@/lib/supabase-client';
import { uploadToSupabase } from '@/lib/supabase';
import { extractDriveFileId, isValidDriveUrl } from '@/lib/drive-utils';
import { EpisodePart, Chapter } from '@/lib/types';

export default function NewEpisodePage() {
  const router = useRouter();
  const params = useParams();
  const seriesId = params.seriesId as string;
  
  const [isLoading, setIsLoading] = useState(false);
  const [seriesTitle, setSeriesTitle] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    speaker: '',
    publishedAt: '',
    scriptures: [] as string[],
    transcriptUrl: '',
    imageFile: null as File | null,
  });
  const [newScripture, setNewScripture] = useState('');
  const [parts, setParts] = useState<EpisodePart[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [newPart, setNewPart] = useState({ title: '', driveUrl: '', duration: '' });
  const [newChapter, setNewChapter] = useState({ title: '', start: '' });

  useEffect(() => {
    loadSeries();
  }, [seriesId]);

  const loadSeries = async () => {
    try {
      const series = await getSeriesById(seriesId);
      if (series) {
        setSeriesTitle(series.title);
      }
    } catch (error) {
      console.error('Error loading series:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (parts.length === 0) {
        alert('Please add at least one part with a Google Drive link');
        setIsLoading(false);
        return;
      }

      // Upload image if provided
      let imageUrl = '';
      if (formData.imageFile) {
        const path = `episodes/${Date.now()}_${formData.imageFile.name}`;
        imageUrl = await uploadToSupabase(formData.imageFile, 'series', path);
      }

      await createEpisode({
        series_id: seriesId,
        title: formData.title,
        description: formData.description || undefined,
        speaker: formData.speaker,
        published_at: formData.publishedAt ? new Date(formData.publishedAt).toISOString() : new Date().toISOString(),
        parts,
        chapters: chapters.length > 0 ? chapters : undefined,
        image_url: imageUrl || undefined,
        scripture: formData.scriptures.length > 0 ? formData.scriptures : undefined,
        transcript_url: formData.transcriptUrl || undefined,
      });
      
      router.push(`/series/${seriesId}/episodes`);
    } catch (error) {
      console.error('Error creating episode:', error);
      alert('Failed to create episode');
    } finally {
      setIsLoading(false);
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFormData(prev => ({ ...prev, imageFile: file }));
    }
  };

  const handleAddScripture = () => {
    if (newScripture.trim()) {
      setFormData(prev => ({
        ...prev,
        scriptures: [...prev.scriptures, newScripture.trim()]
      }));
      setNewScripture('');
    }
  };

  const handleRemoveScripture = (index: number) => {
    setFormData(prev => ({
      ...prev,
      scriptures: prev.scriptures.filter((_, i) => i !== index)
    }));
  };

  const handleAddPart = () => {
    if (!newPart.driveUrl || !isValidDriveUrl(newPart.driveUrl)) {
      alert('Please enter a valid Google Drive URL');
      return;
    }

    const fileId = extractDriveFileId(newPart.driveUrl);
    if (!fileId) {
      alert('Could not extract file ID from Google Drive URL');
      return;
    }

    const duration = parseInt(newPart.duration) || 0;
    if (duration <= 0) {
      alert('Please enter a valid duration in seconds');
      return;
    }

    setParts([...parts, {
      title: newPart.title || `Part ${parts.length + 1}`,
      fileId,
      duration,
    }]);

    setNewPart({ title: '', driveUrl: '', duration: '' });
  };

  const handleRemovePart = (index: number) => {
    setParts(parts.filter((_, i) => i !== index));
  };

  const handleAddChapter = () => {
    const start = parseInt(newChapter.start) || 0;
    if (start < 0) {
      alert('Please enter a valid start time in seconds');
      return;
    }

    setChapters([...chapters, {
      title: newChapter.title,
      start,
    }].sort((a, b) => a.start - b.start));

    setNewChapter({ title: '', start: '' });
  };

  const handleRemoveChapter = (index: number) => {
    setChapters(chapters.filter((_, i) => i !== index));
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <Link
                href={`/series/${seriesId}/episodes`}
                className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
              >
                <ArrowLeft size={20} />
                <span>Back to Episodes</span>
              </Link>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">New Episode</h1>
                {seriesTitle && (
                  <p className="text-sm text-gray-500">Series: {seriesTitle}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Basic Information */}
          <div className="bg-white shadow-sm border border-gray-200 rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-6">Episode Information</h2>
            
            <div className="space-y-6">
              <div>
                <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-2">
                  Episode Title *
                </label>
                <input
                  type="text"
                  id="title"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                  placeholder="Enter episode title"
                />
              </div>

              <div>
                <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
                  Description *
                </label>
                <textarea
                  id="description"
                  required
                  rows={4}
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                  placeholder="Enter episode description..."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="speaker" className="block text-sm font-medium text-gray-700 mb-2">
                    Speaker *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <User className="h-5 w-5 text-gray-400" />
                    </div>
                    <input
                      type="text"
                      id="speaker"
                      required
                      value={formData.speaker}
                      onChange={(e) => setFormData(prev => ({ ...prev, speaker: e.target.value }))}
                      className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                      placeholder="Enter speaker name"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="publishedAt" className="block text-sm font-medium text-gray-700 mb-2">
                    Publish Date *
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <Calendar className="h-5 w-5 text-gray-400" />
                    </div>
                    <input
                      type="datetime-local"
                      id="publishedAt"
                      required
                      value={formData.publishedAt}
                      onChange={(e) => setFormData(prev => ({ ...prev, publishedAt: e.target.value }))}
                      className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Scripture References
                </label>
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <BookOpen className="h-5 w-5 text-gray-400" />
                      </div>
                      <input
                        type="text"
                        value={newScripture}
                        onChange={(e) => setNewScripture(e.target.value)}
                        onKeyPress={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddScripture();
                          }
                        }}
                        className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                        placeholder="e.g., John 3:16"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleAddScripture}
                      className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                  
                  {formData.scriptures.length > 0 && (
                    <div className="space-y-2">
                      {formData.scriptures.map((scripture, index) => (
                        <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                          <div className="flex items-center space-x-2">
                            <BookOpen className="h-4 w-4 text-gray-400" />
                            <span className="text-sm text-gray-900">{scripture}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveScripture(index)}
                            className="text-red-600 hover:text-red-800 p-1"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <p className="mt-1 text-sm text-gray-500">Add multiple scripture references for this episode (shown as thumbnail text)</p>
              </div>

              <div>
                <label htmlFor="transcriptUrl" className="block text-sm font-medium text-gray-700 mb-2">
                  Transcript URL (Optional)
                </label>
                <input
                  type="url"
                  id="transcriptUrl"
                  value={formData.transcriptUrl}
                  onChange={(e) => setFormData(prev => ({ ...prev, transcriptUrl: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                  placeholder="https://..."
                />
              </div>
            </div>
          </div>

          {/* Episode Image */}
          <div className="bg-white shadow-sm border border-gray-200 rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-6">Episode Image (Optional)</h2>
            
            <div className="space-y-4">
              <div className="flex items-center justify-center w-full">
                <label htmlFor="image" className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100">
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <ImageIcon className="w-8 h-8 mb-4 text-gray-500" />
                    <p className="mb-2 text-sm text-gray-500">
                      <span className="font-semibold">Click to upload</span> or drag and drop
                    </p>
                    <p className="text-xs text-gray-500">PNG, JPG, GIF up to 10MB</p>
                  </div>
                  <input
                    id="image"
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>
              </div>
              
              {formData.imageFile && (
                <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                  <img
                    src={URL.createObjectURL(formData.imageFile)}
                    alt="Preview"
                    className="w-16 h-16 object-cover rounded-lg"
                  />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">{formData.imageFile.name}</p>
                    <p className="text-sm text-gray-500">
                      {(formData.imageFile.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, imageFile: null }))}
                    className="text-red-600 hover:text-red-800 text-sm font-medium"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Parts */}
          <div className="bg-white shadow-sm border border-gray-200 rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-6">Audio Parts *</h2>
            
            <div className="space-y-4">
              {/* Add Part Form */}
              <div className="bg-gray-50 rounded-lg p-4 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Part Title
                    </label>
                    <input
                      type="text"
                      value={newPart.title}
                      onChange={(e) => setNewPart(prev => ({ ...prev, title: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                      placeholder="Part 1"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Google Drive URL *
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <LinkIcon className="h-5 w-5 text-gray-400" />
                      </div>
                      <input
                        type="url"
                        value={newPart.driveUrl}
                        onChange={(e) => setNewPart(prev => ({ ...prev, driveUrl: e.target.value }))}
                        className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                        placeholder="https://drive.google.com/..."
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Duration (seconds) *
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Clock className="h-5 w-5 text-gray-400" />
                      </div>
                      <input
                        type="number"
                        min="1"
                        value={newPart.duration}
                        onChange={(e) => setNewPart(prev => ({ ...prev, duration: e.target.value }))}
                        className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                        placeholder="3600"
                      />
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleAddPart}
                  className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  <Plus size={16} />
                  <span>Add Part</span>
                </button>
              </div>

              {/* Parts List */}
              {parts.length > 0 && (
                <div className="space-y-2">
                  {parts.map((part, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex-1">
                        <p className="font-medium text-gray-900">{part.title}</p>
                        <p className="text-sm text-gray-500">File ID: {part.fileId}</p>
                        <p className="text-sm text-gray-500">{Math.floor(part.duration / 60)}:{(part.duration % 60).toString().padStart(2, '0')}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemovePart(index)}
                        className="text-red-600 hover:text-red-800 p-1"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Chapters */}
          <div className="bg-white shadow-sm border border-gray-200 rounded-lg p-6">
            <h2 className="text-lg font-medium text-gray-900 mb-6">Chapters (Optional)</h2>
            
            <div className="space-y-4">
              {/* Add Chapter Form */}
              <div className="bg-gray-50 rounded-lg p-4 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Chapter Title *
                    </label>
                    <input
                      type="text"
                      value={newChapter.title}
                      onChange={(e) => setNewChapter(prev => ({ ...prev, title: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                      placeholder="Introduction"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Start Time (seconds) *
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={newChapter.start}
                      onChange={(e) => setNewChapter(prev => ({ ...prev, start: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-900"
                      placeholder="0"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleAddChapter}
                  className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                >
                  <Plus size={16} />
                  <span>Add Chapter</span>
                </button>
              </div>

              {/* Chapters List */}
              {chapters.length > 0 && (
                <div className="space-y-2">
                  {chapters.map((chapter, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex-1">
                        <p className="font-medium text-gray-900">{chapter.title}</p>
                        <p className="text-sm text-gray-500">
                          {Math.floor(chapter.start / 60)}:{(chapter.start % 60).toString().padStart(2, '0')}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveChapter(index)}
                        className="text-red-600 hover:text-red-800 p-1"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex justify-end space-x-4">
            <Link
              href={`/series/${seriesId}/episodes`}
              className="px-6 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isLoading || parts.length === 0}
              className="flex items-center space-x-2 px-6 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  <span>Creating...</span>
                </>
              ) : (
                <>
                  <Save size={16} />
                  <span>Create Episode</span>
                </>
              )}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}

