'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { storiesService, servicesService } from '@/lib/api-services';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toastError, toastSuccess } from '@/lib/toast';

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
  _id: string;
  title: string;
  [key: string]: unknown;
}

export default function StoryFormPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const isEdit = id !== 'new';
  const [services, setServices] = useState<Service[]>([]);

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
      const response = await servicesService.getAll({ limit: 1000 });
      setServices(response.data || []);
    } catch (error) {
      console.error('Error fetching services:', error);
    }
  };

  const fetchStory = async () => {
    try {
      const story = await storiesService.getById(id);
      Object.keys(story).forEach((key) => {
        setValue(key as keyof StoryForm, story[key]);
      });
    } catch (error) {
      console.error('Error fetching story:', error);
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
            <select {...register('serviceId')} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900">
              <option value="">Select a service</option>
              {services.map((service) => (
                <option key={service._id} value={service._id}>
                  {service.title}
                </option>
              ))}
            </select>
            {errors.serviceId && <p className="mt-1 text-sm text-red-600">{errors.serviceId.message}</p>}
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700">Media URL *</label>
            <input {...register('mediaUrl')} type="url" className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" />
            {errors.mediaUrl && <p className="mt-1 text-sm text-red-600">{errors.mediaUrl.message}</p>}
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700">Thumbnail URL</label>
            <input {...register('thumbnail')} type="url" className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" />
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

