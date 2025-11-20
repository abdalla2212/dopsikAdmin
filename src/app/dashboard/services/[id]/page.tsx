'use client';

import { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { servicesService } from '@/lib/api-services';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const serviceSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  subtitle: z.string().optional(),
  description: z.string().min(1, 'Description is required'),
  image: z.string().url('Must be a valid URL'),
  category: z.string().min(1, 'Category is required'),
  price: z.string().optional(),
  logo: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  phone: z.string().optional(),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  isActive: z.boolean().optional(),
  order: z.number().min(0).optional(),
});

type ServiceForm = z.infer<typeof serviceSchema>;

export default function ServiceFormPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const isEdit = id !== 'new';

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm<ServiceForm>({
    resolver: zodResolver(serviceSchema),
    defaultValues: {
      isActive: true,
      order: 0,
    },
  });

  const fetchService = async () => {
    try {
      const service = await servicesService.getById(id);
      Object.keys(service).forEach((key) => {
        setValue(key as keyof ServiceForm, service[key]);
      });
    } catch (error) {
      console.error('Error fetching service:', error);
      router.push('/dashboard/services');
    }
  };

  useEffect(() => {
    if (isEdit) {
      fetchService();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const onSubmit = async (data: ServiceForm) => {
    try {
      if (isEdit) {
        await servicesService.update(id, data);
      } else {
        await servicesService.create(data);
      }
      router.push('/dashboard/services');
    } catch (error) {
      console.error('Error saving service:', error);
      alert('Failed to save service');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-900">{isEdit ? 'Edit Service' : 'New Service'}</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="bg-white shadow rounded-lg p-6 space-y-6">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-gray-700">Title *</label>
            <input {...register('title')} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
            {errors.title && <p className="mt-1 text-sm text-red-600">{errors.title.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Subtitle</label>
            <input {...register('subtitle')} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700">Description *</label>
            <textarea {...register('description')} rows={4} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
            {errors.description && <p className="mt-1 text-sm text-red-600">{errors.description.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Image URL *</label>
            <input {...register('image')} type="url" className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
            {errors.image && <p className="mt-1 text-sm text-red-600">{errors.image.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Category *</label>
            <input {...register('category')} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
            {errors.category && <p className="mt-1 text-sm text-red-600">{errors.category.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Price</label>
            <input {...register('price')} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Logo URL</label>
            <input {...register('logo')} type="url" className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Phone</label>
            <input {...register('phone')} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <input {...register('email')} type="email" className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Order</label>
            <input {...register('order', { valueAsNumber: true })} type="number" className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
          </div>
          <div className="flex items-center">
            <input {...register('isActive')} type="checkbox" className="h-4 w-4 text-indigo-600" />
            <label className="ml-2 block text-sm text-gray-700">Active</label>
          </div>
        </div>
        <div className="flex justify-end space-x-3">
          <button type="button" onClick={() => router.push('/dashboard/services')} className="px-4 py-2 border rounded-md">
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

