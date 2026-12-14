'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';

interface Course {
  id: string;
  title: string;
  slug: string;
  short_description: string;
  level: string;
  duration: number;
  price: number;
  discount_price: number | null;
  author_name: string;
  section_count: number;
  chapter_count: number;
  lesson_count: number;
  is_featured: boolean;
  published: boolean;
  featured_image_url?: string | null;
  created_at: string;
  updated_at: string;
}

function CourseCoverThumb({
  title,
  imageUrl,
}: {
  title: string;
  imageUrl?: string | null;
}) {
  const initials = title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  if (imageUrl) {
    return (
      <div className="relative h-20 w-32 shrink-0 overflow-hidden rounded-lg bg-gray-100 ring-1 ring-black/5 sm:h-24 sm:w-40">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imageUrl} alt="" className="h-full w-full object-cover" />
      </div>
    );
  }

  return (
    <div className="relative flex h-20 w-32 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-slate-800 via-red-700 to-rose-600 ring-1 ring-black/5 sm:h-24 sm:w-40">
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23ffffff' fill-opacity='0.35'%3E%3Cpath d='M0 40L40 0H20L0 20M40 40V20L20 40'/%3E%3C/g%3E%3C/svg%3E\")",
        }}
      />
      <div className="relative text-center">
        <div className="text-lg font-black tracking-wide text-white/95 sm:text-xl">{initials || 'HT'}</div>
        <div className="mt-0.5 text-[10px] font-medium uppercase tracking-wider text-white/70">No cover</div>
      </div>
    </div>
  );
}

// Separate component that uses useSearchParams
function CoursesContent() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const tab = searchParams.get('tab') || 'all';
  
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  
  // Pagination and bulk actions state
  const [selectedCourses, setSelectedCourses] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [sortBy, setSortBy] = useState<'title' | 'created_at' | 'level' | 'published'>('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterLevel, setFilterLevel] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin');
    } else if (status === 'authenticated') {
      if (session?.user?.role !== 'admin') {
        router.push('/dashboard');
      } else {
        fetchCourses();
      }
    }
  }, [status, session, router]);

  const fetchCourses = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/admin/courses');
      
      if (!response.ok) {
        throw new Error('Failed to fetch courses');
      }
      
      const data = await response.json();
      setCourses(data.courses || []);
    } catch (err) {
      console.error('Error fetching courses:', err);
      setError('Failed to load courses. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  const handlePublishToggle = async (id: string, currentStatus: boolean) => {
    try {
      setActionLoading(true);
      const response = await fetch(`/api/admin/courses/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ published: !currentStatus }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to update course status');
      }
      
      // Update the local state
      setCourses(prevCourses => 
        prevCourses.map(course => 
          course.id === id 
            ? { ...course, published: !currentStatus } 
            : course
        )
      );
    } catch (err) {
      console.error('Error updating course status:', err);
      setError('Failed to update course status. Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleFeaturedToggle = async (id: string, currentStatus: boolean) => {
    try {
      setActionLoading(true);
      const response = await fetch(`/api/admin/courses/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ is_featured: !currentStatus }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to update featured status');
      }
      
      // Update the local state
      setCourses(prevCourses => 
        prevCourses.map(course => 
          course.id === id 
            ? { ...course, is_featured: !currentStatus } 
            : course
        )
      );
    } catch (err) {
      console.error('Error updating featured status:', err);
      setError('Failed to update featured status. Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      setActionLoading(true);
      const response = await fetch(`/api/admin/courses/${id}`, {
        method: 'DELETE',
      });
      
      if (!response.ok) {
        throw new Error('Failed to delete course');
      }
      
      // Remove from local state
      setCourses(prevCourses => prevCourses.filter(course => course.id !== id));
      setDeleteConfirm(null);
    } catch (err) {
      console.error('Error deleting course:', err);
      setError('Failed to delete course. Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  // Bulk action functions
  const handleSelectAll = () => {
    if (selectedCourses.length === filteredCourses.length) {
      setSelectedCourses([]);
    } else {
      setSelectedCourses(filteredCourses.map(course => course.id));
    }
  };

  const handleSelectCourse = (courseId: string) => {
    setSelectedCourses(prev => 
      prev.includes(courseId) 
        ? prev.filter(id => id !== courseId)
        : [...prev, courseId]
    );
  };

  const handleBulkAction = async (action: string) => {
    if (selectedCourses.length === 0) return;

    try {
      setActionLoading(true);
      const response = await fetch('/api/admin/courses/bulk', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action,
          courseIds: selectedCourses,
        }),
      });

      if (!response.ok) {
        throw new Error(`Failed to ${action} courses`);
      }

      // Refresh courses list
      await fetchCourses();
      setSelectedCourses([]);
    } catch (err) {
      console.error(`Error ${action}ing courses:`, err);
      setError(`Failed to ${action} courses. Please try again.`);
    } finally {
      setActionLoading(false);
    }
  };

  // Filter and sort courses
  const filteredCourses = courses
    .filter(course => {
      const matchesSearch = course.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           course.short_description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           course.author_name?.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesLevel = filterLevel === 'all' || course.level === filterLevel;
      const matchesStatus = filterStatus === 'all' || 
                           (filterStatus === 'published' && course.published) ||
                           (filterStatus === 'draft' && !course.published);
      
      return matchesSearch && matchesLevel && matchesStatus;
    })
    .sort((a, b) => {
      let aValue, bValue;
      
      switch (sortBy) {
        case 'title':
          aValue = a.title.toLowerCase();
          bValue = b.title.toLowerCase();
          break;
        case 'level':
          aValue = a.level;
          bValue = b.level;
          break;
        case 'published':
          aValue = a.published ? 1 : 0;
          bValue = b.published ? 1 : 0;
          break;
        case 'created_at':
        default:
          aValue = new Date(a.created_at).getTime();
          bValue = new Date(b.created_at).getTime();
          break;
      }
      
      if (sortOrder === 'asc') {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
      }
    });

  // Pagination
  const totalPages = Math.ceil(filteredCourses.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedCourses = filteredCourses.slice(startIndex, endIndex);

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, filterLevel, filterStatus, sortBy, sortOrder]);

  const formatDuration = (minutes: number): string => {
    if (!minutes) return 'Not set';
    
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    
    if (hours === 0) {
      return `${mins} min`;
    } else if (mins === 0) {
      return `${hours} hr`;
    } else {
      return `${hours} hr ${mins} min`;
    }
  };

  // Get page title based on the current tab
  const getPageTitle = () => {
    switch (tab) {
      case 'lessons':
        return 'Course Lessons';
      case 'assignments':
        return 'Course Assignments';
      case 'quizzes':
        return 'Course Quizzes';
      default:
        return 'Course Management';
    }
  };

  // Get page description based on the current tab
  const getPageDescription = () => {
    switch (tab) {
      case 'lessons':
        return 'Manage all lessons across courses';
      case 'assignments':
        return 'Manage all assignments across courses';
      case 'quizzes':
        return 'Manage all quizzes across courses';
      default:
        return 'Create and manage your courses';
    }
  };

  if (loading && status !== 'loading') {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-500"></div>
      </div>
    );
  }

  // Return component UI
  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 py-8">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{getPageTitle()}</h1>
          <p className="text-gray-600">{getPageDescription()}</p>
        </div>
        {tab === 'all' && (
          <Link
            href="/admin/content/courses/new"
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
          >
            <svg className="-ml-1 mr-2 h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            New Course
          </Link>
        )}
      </div>

      {/* Tab navigation */}
      <div className="mb-6">
        <nav className="flex space-x-4 bg-white p-2 rounded-lg shadow-sm">
          <Link
            href="/admin/content/courses"
            className={`px-3 py-2 text-sm font-medium rounded-md ${
              tab === 'all' ? 'bg-red-600 text-white' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            All Courses
          </Link>
          <Link
            href="/admin/content/courses?tab=lessons"
            className={`px-3 py-2 text-sm font-medium rounded-md ${
              tab === 'lessons' ? 'bg-red-600 text-white' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Lessons
          </Link>
          <Link
            href="/admin/content/courses?tab=assignments"
            className={`px-3 py-2 text-sm font-medium rounded-md ${
              tab === 'assignments' ? 'bg-red-600 text-white' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Assignments
          </Link>
          <Link
            href="/admin/content/courses?tab=quizzes"
            className={`px-3 py-2 text-sm font-medium rounded-md ${
              tab === 'quizzes' ? 'bg-red-600 text-white' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Quizzes
          </Link>
        </nav>
      </div>

      {/* Search and Filters */}
      {tab === 'all' && (
        <div className="mb-6 bg-white p-4 rounded-lg shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="search" className="block text-sm font-medium text-gray-700 mb-1">
                Search
              </label>
              <input
                type="text"
                id="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search courses..."
                className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-red-500 focus:border-red-500"
              />
            </div>
            <div>
              <label htmlFor="level-filter" className="block text-sm font-medium text-gray-700 mb-1">
                Level
              </label>
              <select
                id="level-filter"
                value={filterLevel}
                onChange={(e) => setFilterLevel(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-red-500 focus:border-red-500"
              >
                <option value="all">All Levels</option>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <div>
              <label htmlFor="status-filter" className="block text-sm font-medium text-gray-700 mb-1">
                Status
              </label>
              <select
                id="status-filter"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-red-500 focus:border-red-500"
              >
                <option value="all">All Status</option>
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>
            <div>
              <label htmlFor="sort" className="block text-sm font-medium text-gray-700 mb-1">
                Sort By
              </label>
              <div className="flex">
                <select
                  id="sort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="flex-1 p-2 border border-gray-300 rounded-l focus:ring-2 focus:ring-red-500 focus:border-red-500"
                >
                  <option value="created_at">Created Date</option>
                  <option value="title">Title</option>
                  <option value="level">Level</option>
                  <option value="published">Status</option>
                </select>
                <button
                  onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                  className="px-3 py-2 border border-l-0 border-gray-300 rounded-r bg-gray-50 hover:bg-gray-100 focus:ring-2 focus:ring-red-500"
                >
                  {sortOrder === 'asc' ? '↑' : '↓'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Actions Bar */}
      {tab === 'all' && selectedCourses.length > 0 && (
        <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <span className="text-sm font-medium text-red-700">
                {selectedCourses.length} course{selectedCourses.length === 1 ? '' : 's'} selected
              </span>
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => handleBulkAction('publish')}
                disabled={actionLoading}
                className="px-3 py-1 text-sm bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50"
              >
                Publish Selected
              </button>
              <button
                onClick={() => handleBulkAction('unpublish')}
                disabled={actionLoading}
                className="px-3 py-1 text-sm bg-yellow-600 text-white rounded hover:bg-yellow-700 disabled:opacity-50"
              >
                Unpublish Selected
              </button>
              <button
                onClick={() => handleBulkAction('delete')}
                disabled={actionLoading}
                className="px-3 py-1 text-sm bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50"
              >
                Delete Selected
              </button>
              <button
                onClick={() => setSelectedCourses([])}
                className="px-3 py-1 text-sm bg-gray-600 text-white rounded hover:bg-gray-700"
              >
                Clear Selection
              </button>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="mb-4 bg-red-50 border-l-4 border-red-400 p-4 rounded-md">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Render different content based on the tab */}
      {tab === 'all' && (
        // Courses table with pagination
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          {paginatedCourses.length > 0 ? (
            <>
              {/* Table Header */}
              <div className="border-b border-gray-200 bg-gray-50/80 px-4 py-3">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={selectedCourses.length === paginatedCourses.length && paginatedCourses.length > 0}
                    onChange={handleSelectAll}
                    className="h-4 w-4 rounded border-gray-300 text-red-600 focus:ring-red-500"
                  />
                  <span className="ml-2 text-sm font-medium text-gray-700">Select All</span>
                </div>
              </div>

              {/* Courses List */}
              <ul className="divide-y divide-gray-100">
                {paginatedCourses.map((course) => {
                  const lessonCount = course.lesson_count ?? course.chapter_count ?? 0;
                  return (
                    <li
                      key={course.id}
                      className={`transition-colors ${
                        selectedCourses.includes(course.id) ? 'bg-red-50/70' : 'hover:bg-gray-50/80'
                      }`}
                    >
                      <div className="px-4 py-4 sm:px-5">
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                          <div className="flex min-w-0 flex-1 items-start gap-3 sm:gap-4">
                            <input
                              type="checkbox"
                              checked={selectedCourses.includes(course.id)}
                              onChange={() => handleSelectCourse(course.id)}
                              className="mt-8 h-4 w-4 shrink-0 rounded border-gray-300 text-red-600 focus:ring-red-500"
                            />

                            <Link
                              href={`/admin/content/courses/${course.id}`}
                              className="shrink-0 transition hover:opacity-90"
                            >
                              <CourseCoverThumb
                                title={course.title}
                                imageUrl={course.featured_image_url}
                              />
                            </Link>

                            <div className="min-w-0 flex-1">
                              <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                                    course.published
                                      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20'
                                      : 'bg-amber-50 text-amber-700 ring-1 ring-amber-600/20'
                                  }`}
                                >
                                  {course.published ? 'Published' : 'Draft'}
                                </span>

                                {course.is_featured ? (
                                  <span className="inline-flex items-center rounded-md bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700 ring-1 ring-violet-600/20">
                                    Featured
                                  </span>
                                ) : null}

                                <span
                                  className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ${
                                    course.level === 'Beginner'
                                      ? 'bg-sky-50 text-sky-700 ring-sky-600/20'
                                      : course.level === 'Intermediate'
                                        ? 'bg-orange-50 text-orange-700 ring-orange-600/20'
                                        : 'bg-rose-50 text-rose-700 ring-rose-600/20'
                                  }`}
                                >
                                  {course.level}
                                </span>

                                {!course.featured_image_url ? (
                                  <span className="inline-flex items-center rounded-md bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600 ring-1 ring-gray-500/10">
                                    Missing cover
                                  </span>
                                ) : null}
                              </div>

                              <Link href={`/admin/content/courses/${course.id}`}>
                                <h3 className="truncate text-base font-semibold text-gray-900 hover:text-red-600 sm:text-lg">
                                  {course.title}
                                </h3>
                              </Link>

                              <p className="mt-1 line-clamp-2 text-sm text-gray-500">
                                {course.short_description || 'No description provided'}
                              </p>

                              <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-gray-500 sm:text-sm">
                                <span className="font-medium text-gray-700">
                                  {course.author_name || 'Unknown author'}
                                </span>
                                <span className="text-gray-300">·</span>
                                <span>{formatDuration(course.duration)}</span>
                                <span className="text-gray-300">·</span>
                                <span>
                                  {course.section_count || 0}{' '}
                                  {(course.section_count || 0) === 1 ? 'section' : 'sections'}
                                </span>
                                <span className="text-gray-300">·</span>
                                <span>
                                  {lessonCount} {lessonCount === 1 ? 'lesson' : 'lessons'}
                                </span>
                                <span className="text-gray-300">·</span>
                                <span className="font-medium text-gray-700">
                                  {course.price > 0 ? (
                                    course.discount_price ? (
                                      <>
                                        <span className="mr-1 text-gray-400 line-through">
                                          ${Number(course.price).toFixed(2)}
                                        </span>
                                        <span className="text-emerald-600">
                                          ${Number(course.discount_price).toFixed(2)}
                                        </span>
                                      </>
                                    ) : (
                                      `$${Number(course.price).toFixed(2)}`
                                    )
                                  ) : (
                                    'Free'
                                  )}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 lg:justify-end lg:pl-2">
                            <button
                              onClick={() => handlePublishToggle(course.id, course.published)}
                              disabled={actionLoading}
                              className={`inline-flex items-center rounded-lg px-3 py-1.5 text-xs font-semibold shadow-sm disabled:opacity-50 ${
                                course.published
                                  ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-600/20 hover:bg-amber-100'
                                  : 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-600/20 hover:bg-emerald-100'
                              }`}
                            >
                              {course.published ? 'Unpublish' : 'Publish'}
                            </button>

                            <button
                              onClick={() => handleFeaturedToggle(course.id, course.is_featured)}
                              disabled={actionLoading}
                              className={`inline-flex items-center rounded-lg px-3 py-1.5 text-xs font-semibold shadow-sm disabled:opacity-50 ${
                                course.is_featured
                                  ? 'bg-violet-50 text-violet-800 ring-1 ring-violet-600/20 hover:bg-violet-100'
                                  : 'bg-gray-50 text-gray-700 ring-1 ring-gray-500/15 hover:bg-gray-100'
                              }`}
                            >
                              {course.is_featured ? 'Unfeature' : 'Feature'}
                            </button>

                            <Link
                              href={`/admin/content/courses/${course.id}/edit`}
                              className="inline-flex items-center rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-red-700"
                            >
                              Edit
                            </Link>

                            {deleteConfirm === course.id ? (
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => handleDelete(course.id)}
                                  disabled={actionLoading}
                                  className="inline-flex items-center rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-red-700 disabled:opacity-50"
                                >
                                  Confirm
                                </button>
                                <button
                                  onClick={() => setDeleteConfirm(null)}
                                  className="inline-flex items-center rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 ring-1 ring-gray-300 hover:bg-gray-50"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => setDeleteConfirm(course.id)}
                                className="inline-flex items-center rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-600/20 hover:bg-rose-100"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
              
              {/* Pagination Controls */}
              <div className="bg-white px-4 py-3 border-t border-gray-200 sm:px-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <span className="text-sm text-gray-700">
                      Showing {startIndex + 1} to {Math.min(endIndex, filteredCourses.length)} of {filteredCourses.length} results
                    </span>
                    <div className="ml-4 flex items-center">
                      <label htmlFor="items-per-page" className="text-sm text-gray-700 mr-2">
                        Rows per page:
                      </label>
                      <select
                        id="items-per-page"
                        value={itemsPerPage}
                        onChange={(e) => setItemsPerPage(Number(e.target.value))}
                        className="p-1 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-red-500 focus:border-red-500"
                      >
                        <option value={10}>10</option>
                        <option value={20}>20</option>
                        <option value={50}>50</option>
                        <option value={100}>100</option>
                      </select>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                      disabled={currentPage === 1}
                      className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Previous
                    </button>
                    
                    <div className="flex space-x-1">
                      {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                        const pageNum = i + 1;
                        return (
                          <button
                            key={pageNum}
                            onClick={() => setCurrentPage(pageNum)}
                            className={`px-3 py-1 text-sm border rounded ${
                              currentPage === pageNum
                                ? 'bg-red-600 text-white border-red-600'
                                : 'border-gray-300 hover:bg-gray-50'
                            }`}
                          >
                            {pageNum}
                          </button>
                        );
                      })}
                    </div>
                    
                    <button
                      onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                      disabled={currentPage === totalPages}
                      className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-12">
              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
              <h3 className="mt-2 text-sm font-medium text-gray-900">No courses</h3>
              <p className="mt-1 text-sm text-gray-500">Get started by creating a new course.</p>
              <div className="mt-6">
                <Link
                  href="/admin/content/courses/new"
                  className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                >
                  <svg className="-ml-1 mr-2 h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  New Course
                </Link>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'lessons' && (
        <div className="bg-white shadow overflow-hidden sm:rounded-md">
          <div className="p-6 text-center">
            <h3 className="text-lg font-medium text-gray-900">Course Lessons Overview</h3>
            <p className="mt-2 text-sm text-gray-500">
              Select a course to manage its lessons:
            </p>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {courses.map(course => (
                <Link
                  key={course.id}
                  href={`/admin/content/courses/${course.id}?tab=curriculum`}
                  className="block p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
                >
                  <h4 className="font-medium text-red-600">{course.title}</h4>
                  <p className="mt-1 text-sm text-gray-500">
                    {course.lesson_count || 0} {course.lesson_count === 1 ? 'lesson' : 'lessons'} · {course.section_count || 0} {course.section_count === 1 ? 'section' : 'sections'}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'assignments' && (
        <div className="bg-white shadow overflow-hidden sm:rounded-md">
          <div className="p-6 text-center">
            <h3 className="text-lg font-medium text-gray-900">Course Assignments Overview</h3>
            <p className="mt-2 text-sm text-gray-500">
              Select a course to manage its assignments:
            </p>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {courses.map(course => (
                <Link
                  key={course.id}
                  href={`/admin/content/courses/${course.id}?tab=assignments`}
                  className="block p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
                >
                  <h4 className="font-medium text-red-600">{course.title}</h4>
                  <p className="mt-1 text-sm text-gray-500">
                    {course.section_count || 0} {course.section_count === 1 ? 'section' : 'sections'}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'quizzes' && (
        <div className="bg-white shadow overflow-hidden sm:rounded-md">
          <div className="p-6 text-center">
            <h3 className="text-lg font-medium text-gray-900">Course Quizzes Overview</h3>
            <p className="mt-2 text-sm text-gray-500">
              Select a course to manage its quizzes:
            </p>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {courses.map(course => (
                <Link
                  key={course.id}
                  href={`/admin/content/courses/${course.id}?tab=quizzes`}
                  className="block p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
                >
                  <h4 className="font-medium text-red-600">{course.title}</h4>
                  <p className="mt-1 text-sm text-gray-500">
                    {course.section_count || 0} {course.section_count === 1 ? 'section' : 'sections'}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
      
      {/* Delete confirmation modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 overflow-y-auto z-50 flex items-center justify-center">
          {/* ... existing modal code ... */}
        </div>
      )}
    </div>
  );
}

// Main component with Suspense boundary
export default function CoursesManagement() {
  return (
    <Suspense fallback={
      <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 py-8">
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-500"></div>
          <p className="ml-3 text-lg text-gray-700">Loading courses...</p>
        </div>
      </div>
    }>
      <CoursesContent />
    </Suspense>
  );
}
