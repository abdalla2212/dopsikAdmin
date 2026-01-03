'use client';

import { useEffect, useState } from 'react';
import SmartImage from '@/components/SmartImage';
import { storiesService, servicesService } from '@/lib/api-services';
import { Plus, Edit, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { toastError, toastSuccess } from '@/lib/toast';
import { dialog } from '@/lib/dialog';

interface Story {
  _id: string;
  type: string;
  mediaUrl: string;
  thumbnail?: string;
  serviceId: string | { _id?: string; category?: string } | unknown;
  title?: string;
  description?: string;
  isActive: boolean;
  order: number;
}

interface Service {
  _id?: string;
  id?: string;
  category: string | { _id?: string; category?: string; name?: string };
  [key: string]: unknown;
}

export default function StoriesPage() {
  const [stories, setStories] = useState<Story[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [storiesData, servicesData] = await Promise.all([
        storiesService.getAll(),
        servicesService.getAll({ page: 1, limit: 100 }),
      ]);
      // storiesService.getAll() returns array directly after unwrap
      setStories(Array.isArray(storiesData) ? storiesData : []);
      // servicesService.getAll() returns object with { data: [...], total: ... } after unwrap
      setServices(Array.isArray(servicesData) ? servicesData : (servicesData?.data || []));
    } catch (error) {
      console.error('Error fetching stories:', error);
    } finally {
      setLoading(false);
    }
  };

  const getServiceName = (serviceId: string | { _id?: string; category?: string } | unknown) => {
    // Handle case where serviceId might be an object
    const id = typeof serviceId === 'string' ? serviceId : (typeof serviceId === 'object' && serviceId !== null && '_id' in serviceId ? String(serviceId._id || '') : String(serviceId || ''));
    const service = services.find((s) => (s._id || s.id) === id);
    if (!service) return id;
    
    // Extract category name - handle both string and object
    if (typeof service.category === 'string') {
      return service.category;
    } else if (typeof service.category === 'object' && service.category !== null) {
      return service.category.category || service.category.name || id;
    }
    return id;
  };

  const handleDelete = async (id: string) => {
    const confirmed = await dialog.confirm({
      title: 'حذف القصة',
      message: 'هل أنت متأكد من حذف هذه القصة؟',
      variant: 'danger',
    });
    if (!confirmed) return;
    try {
      await storiesService.delete(id);
      toastSuccess('تم حذف القصة بنجاح');
      fetchData();
    } catch (error) {
      console.error('Error deleting story:', error);
      toastError('فشل حذف القصة');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Stories</h1>
          <p className="mt-2 text-gray-600">Manage your success stories</p>
        </div>
        <Link
          href="/dashboard/stories/new"
          className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
        >
          <Plus className="h-5 w-5 mr-2" />
          Add Story
        </Link>
      </div>

      <div className="bg-white shadow rounded-lg overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-indigo-600 border-r-transparent"></div>
          </div>
        ) : stories.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">No stories found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Media</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Title</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Service</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {stories.map((story) => (
                  <tr key={story._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      {story.thumbnail ? (
                        <div className="relative h-12 w-12">
                          <SmartImage
                            src={story.thumbnail}
                            alt={typeof story.title === 'string' ? story.title : 'Story thumbnail'}
                            fill
                            className="object-cover rounded"
                            unoptimized
                          />
                        </div>
                      ) : (
                        <div className="h-12 w-12 bg-gray-200 rounded flex items-center justify-center text-xs text-gray-500">
                          {typeof story.type === 'string' ? story.type : String(story.type || '')}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">{typeof story.title === 'string' ? story.title : 'Untitled'}</div>
                      {story.description && (
                        <div className="text-sm text-gray-500 max-w-md truncate">{typeof story.description === 'string' ? story.description : String(story.description || '')}</div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {getServiceName(story.serviceId)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{typeof story.type === 'string' ? story.type : String(story.type || '')}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          story.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {story.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <Link href={`/dashboard/stories/${story._id}`} className="text-indigo-600 hover:text-indigo-900 mr-4">
                        <Edit className="h-5 w-5 inline" />
                      </Link>
                      <button onClick={() => handleDelete(story._id)} className="text-red-600 hover:text-red-900">
                        <Trash2 className="h-5 w-5 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

