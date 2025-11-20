'use client';

import { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { clientsService } from '@/lib/api-services';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const clientSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  logo: z.string().url('Must be a valid URL'),
  website: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  description: z.string().optional(),
  isActive: z.boolean().optional(),
  order: z.number().min(0).optional(),
});

type ClientForm = z.infer<typeof clientSchema>;

export default function ClientFormPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const isEdit = id !== 'new';

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm<ClientForm>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      isActive: true,
      order: 0,
    },
  });

  const fetchClient = async () => {
    try {
      const client = await clientsService.getById(id);
      Object.keys(client).forEach((key) => {
        setValue(key as keyof ClientForm, client[key]);
      });
    } catch (error) {
      console.error('Error fetching client:', error);
      router.push('/dashboard/clients');
    }
  };

  useEffect(() => {
    if (isEdit) {
      fetchClient();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const onSubmit = async (data: ClientForm) => {
    try {
      if (isEdit) {
        await clientsService.update(id, data);
      } else {
        await clientsService.create(data);
      }
      router.push('/dashboard/clients');
    } catch (error) {
      console.error('Error saving client:', error);
      alert('Failed to save client');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-900">{isEdit ? 'Edit Client' : 'New Client'}</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="bg-white shadow rounded-lg p-6 space-y-6">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-gray-700">Name *</label>
            <input {...register('name')} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
            {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Logo URL *</label>
            <input {...register('logo')} type="url" className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
            {errors.logo && <p className="mt-1 text-sm text-red-600">{errors.logo.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Website</label>
            <input {...register('website')} type="url" className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Order</label>
            <input {...register('order', { valueAsNumber: true })} type="number" className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700">Description</label>
            <textarea {...register('description')} rows={3} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
          </div>
          <div className="flex items-center">
            <input {...register('isActive')} type="checkbox" className="h-4 w-4 text-indigo-600" />
            <label className="ml-2 block text-sm text-gray-700">Active</label>
          </div>
        </div>
        <div className="flex justify-end space-x-3">
          <button type="button" onClick={() => router.push('/dashboard/clients')} className="px-4 py-2 border rounded-md">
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

