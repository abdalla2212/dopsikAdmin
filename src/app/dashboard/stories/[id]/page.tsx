'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { storiesService, servicesService } from '@/lib/api-services';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toastError, toastSuccess } from '@/lib/toast';
import ImageUploadButton from '@/components/ImageUploadButton';

const storySchema = z.object({
  type: z.string().min(1, 'Type is required'),
  mediaUrl: z.string().url('Must be a valid URL'),
  thumbnail: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  serviceId: z.string().min(1, 'Service is required'),
  title: z.string().optional(),
  description: z.string().optional(),
  isActive: z.boolean().optional(),
  order: z.number().min(0).optional(),
});

type StoryForm = z.infer<typeof storySchema>;

interface Service {
  _id?: string;
  id?: string;
  category: string | { _id?: string; category?: string; name?: string };
  [key: string]: unknown;
}

export default function StoryFormPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const isEdit = id !== 'new';
  const [services, setServices] = useState<Service[]>([]);
  const [loadingServices, setLoadingServices] = useState(true);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm<StoryForm>({
    resolver: zodResolver(storySchema),
    defaultValues: {
      isActive: true,
      order: 0,
    },
  });

  const fetchServices = async () => {
    try {
      setLoadingServices(true);
      // Try with page and limit first (as used in services/page.tsx)
      const response = await servicesService.getAll({ page: 1, limit: 100 });
      // Handle both array response and object with data property
      const servicesData = Array.isArray(response) ? response : (response?.data || []);
      setServices(servicesData);
    } catch (error) {
      console.error('Error fetching services:', error);
      // Try without page/limit as fallback
      try {
        const fallbackResponse = await servicesService.getAll();
        const fallbackData = Array.isArray(fallbackResponse) ? fallbackResponse : (fallbackResponse?.data || []);
        setServices(fallbackData);
      } catch (fallbackError) {
        console.error('Error fetching services (fallback):', fallbackError);
        // Log more details about the error
        if (fallbackError && typeof fallbackError === 'object' && 'response' in fallbackError) {
          const axiosError = fallbackError as { response?: { data?: unknown; status?: number } };
          console.error('API Error details:', {
            status: axiosError.response?.status,
            data: axiosError.response?.data,
          });
        }
        toastError('فشل تحميل الخدمات. تأكد من أن الـ API يعمل بشكل صحيح.');
      }
    } finally {
      setLoadingServices(false);
    }
  };

  const fetchStory = async () => {
    try {
      const story = await storiesService.getById(id);
      Object.keys(story).forEach((key) => {
        if (key === 'serviceId') {
          // Handle case where serviceId might be an object
          const serviceIdValue = story[key];
          if (typeof serviceIdValue === 'string') {
            setValue('serviceId', serviceIdValue);
          } else if (typeof serviceIdValue === 'object' && serviceIdValue !== null && '_id' in serviceIdValue) {
            setValue('serviceId', String(serviceIdValue._id || ''));
          } else {
            setValue('serviceId', String(serviceIdValue || ''));
          }
        } else {
          setValue(key as keyof StoryForm, story[key]);
        }
      });
    } catch (error) {
      console.error('Error fetching story:', error);
      toastError('فشل تحميل القصة');
      router.push('/dashboard/stories');
    }
  };

  useEffect(() => {
    fetchServices();
    if (isEdit) {
      fetchStory();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const onSubmit = async (data: StoryForm) => {
    try {
      if (isEdit) {
        await storiesService.update(id, data);
        toastSuccess('تم تحديث القصة بنجاح');
      } else {
        await storiesService.create(data);
        toastSuccess('تم إنشاء القصة بنجاح');
      }
      router.push('/dashboard/stories');
    } catch (error) {
      console.error('Error saving story:', error);
      toastError('فشل حفظ القصة');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-900">{isEdit ? 'Edit Story' : 'New Story'}</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="bg-white shadow rounded-lg p-6 space-y-6">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-gray-700">Type *</label>
            <select {...register('type')} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900">
              <option value="image">Image</option>
              <option value="video">Video</option>
            </select>
            {errors.type && <p className="mt-1 text-sm text-red-600">{errors.type.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Service *</label>
            <select {...register('serviceId')} disabled={loadingServices} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 disabled:bg-gray-100 disabled:cursor-not-allowed">
              <option value="">{loadingServices ? 'Loading services...' : 'Select a service'}</option>
              {services.map((service) => {
                const serviceId = typeof service._id === 'string' ? service._id : (service.id ? String(service.id) : '');
                // Extract category name - handle both string and object
                let serviceName = 'Untitled';
                if (typeof service.category === 'string') {
                  serviceName = service.category;
                } else if (typeof service.category === 'object' && service.category !== null) {
                  serviceName = service.category.category || service.category.name || 'Untitled';
                }
                return (
                  <option key={serviceId} value={serviceId}>
                    {serviceName}
                  </option>
                );
              })}
            </select>
            {errors.serviceId && <p className="mt-1 text-sm text-red-600">{errors.serviceId.message}</p>}
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700">Media URL *</label>
            <div className="flex gap-2">
              <input {...register('mediaUrl')} type="url" className="flex-1 mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" />
              <div className="mt-1">
                <ImageUploadButton
                  onUploadComplete={(url) => setValue('mediaUrl', url)}
                />
              </div>
            </div>
            {errors.mediaUrl && <p className="mt-1 text-sm text-red-600">{errors.mediaUrl.message}</p>}
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700">Thumbnail URL</label>
            <div className="flex gap-2">
              <input {...register('thumbnail')} type="url" className="flex-1 mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" />
              <div className="mt-1">
                <ImageUploadButton
                  onUploadComplete={(url) => setValue('thumbnail', url)}
                />
              </div>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Title</label>
            <input {...register('title')} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Order</label>
            <input {...register('order', { valueAsNumber: true })} type="number" className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700">Description</label>
            <textarea {...register('description')} rows={3} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" />
          </div>
          <div className="flex items-center">
            <input {...register('isActive')} type="checkbox" className="h-4 w-4 text-indigo-600" />
            <label className="ml-2 block text-sm text-gray-700">Active</label>
          </div>
        </div>
        <div className="flex justify-end space-x-3">
          <button type="button" onClick={() => router.push('/dashboard/stories')} className="px-4 py-2 border rounded-md">
            Cancel
          </button>
          <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700">
            {isEdit ? 'Update' : 'Create'}
          </button>
        </div>
      </form>
    </div>
  );
}

