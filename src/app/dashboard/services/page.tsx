'use client';

import { useEffect, useState, useCallback } from 'react';
import { servicesService } from '@/lib/api-services';
import { Plus, Edit, Search, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { toastError, toastSuccess } from '@/lib/toast';
import { dialog } from '@/lib/dialog';

interface Service {
  _id?: string;
  id: string;
  category: string | { _id?: string; category?: string; name?: string; en?: string; ar?: string };
  longDescription?: string | { en?: string; ar?: string };
  videoUrl?: string;
  isActive: boolean;
  order: number;
}

// Helper function to extract category name
const getCategoryName = (category: string | { _id?: string; category?: string; name?: string; en?: string; ar?: string } | undefined): string => {
  if (!category) return '-';
  if (typeof category === 'string') return category;
  // Handle multilingual category structure { en: string, ar: string }
  if ('en' in category || 'ar' in category) {
    const parts: string[] = [];
    if (category.en) parts.push(category.en);
    if (category.ar) parts.push(category.ar);
    return parts.length > 0 ? parts.join(' / ') : '-';
  }
  // Handle legacy structure
  return category.category || category.name || '-';
};

export default function ServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 10;

  const fetchServices = useCallback(async () => {
    try {
      setLoading(true);
      const response = await servicesService.getAll({
        page,
        limit,
        search: searchTerm || undefined,
      });
      // Handle both array response and paginated response
      if (Array.isArray(response)) {
        setServices(response);
        setTotal(response.length);
      } else {
        setServices(response.data || []);
        setTotal(response.total || 0);
      }
      console.log('Services response:', response);
    } catch (error) {
      console.error('Error fetching services:', error);
    } finally {
      setLoading(false);
    }
  }, [page, searchTerm, limit]);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  // Refresh when page becomes visible (after navigation)
  useEffect(() => {
    const handleFocus = () => {
      fetchServices();
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totalPages = Math.ceil(total / limit);

  const handleDelete = async (id: string) => {
    const confirmed = await dialog.confirm({
      title: 'حذف الخدمة',
      message: 'هل أنت متأكد من حذف هذه الخدمة؟',
      variant: 'danger',
    });
    if (!confirmed) return;
    try {
      await servicesService.delete(id);
      toastSuccess('تم حذف الخدمة بنجاح');
      fetchServices();
    } catch (error) {
      console.error('Error deleting service:', error);
      toastError('فشل حذف الخدمة');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Services</h1>
          <p className="mt-2 text-gray-600">Manage your services</p>
        </div>
        <Link
          href="/dashboard/services/new"
          className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
        >
          <Plus className="h-5 w-5 mr-2" />
          Add Service
        </Link>
      </div>

      <div className="bg-white shadow rounded-lg">
        <div className="p-4 border-b border-gray-200">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search services..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md"
            />
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-indigo-600 border-r-transparent"></div>
          </div>
        ) : services.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">No services found</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Category</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Video URL</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Order</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {services.map((service) => (
                    <tr key={service._id || service.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{getCategoryName(service.category)}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-500 max-w-xs truncate">
                          {typeof service.longDescription === 'object' && service.longDescription !== null
                            ? (service.longDescription.en || service.longDescription.ar || '-')
                            : (service.longDescription || '-')}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {service.videoUrl ? (
                          <a href={service.videoUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-indigo-600 hover:text-indigo-900">
                            View Video
                          </a>
                        ) : (
                          <span className="text-sm text-gray-400">-</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                            service.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                          }`}
                        >
                          {service.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{service.order || 0}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <div className="flex items-center justify-end gap-4">
                          <Link href={`/dashboard/services/${service._id || service.id}`} className="text-indigo-600 hover:text-indigo-900">
                            <Edit className="h-5 w-5 inline" />
                          </Link>
                          <button
                            onClick={() => handleDelete(service._id || service.id)}
                            className="text-red-600 hover:text-red-900"
                          >
                            <Trash2 className="h-5 w-5 inline" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {totalPages > 1 && (
              <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between">
                <div className="text-sm text-gray-700">
                  Showing {(page - 1) * limit + 1} to {Math.min(page * limit, total)} of {total} results
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="px-3 py-1 border rounded-md text-sm disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="px-3 py-1 border rounded-md text-sm disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

