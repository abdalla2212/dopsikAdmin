'use client';

import { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { teamService } from '@/lib/api-services';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const teamSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  position: z.string().min(1, 'Position is required'),
  image: z.string().url('Must be a valid URL'),
  bio: z.string().optional(),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  linkedin: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  twitter: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  isActive: z.boolean().optional(),
  order: z.number().min(0).optional(),
});

type TeamForm = z.infer<typeof teamSchema>;

export default function TeamFormPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const isEdit = id !== 'new';

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm<TeamForm>({
    resolver: zodResolver(teamSchema),
    defaultValues: {
      isActive: true,
      order: 0,
    },
  });

  useEffect(() => {
    if (isEdit) {
      fetchMember();
    }
  }, [id]);

  const fetchMember = async () => {
    try {
      const member = await teamService.getById(id);
      Object.keys(member).forEach((key) => {
        setValue(key as keyof TeamForm, member[key]);
      });
    } catch (error) {
      console.error('Error fetching team member:', error);
      router.push('/dashboard/team');
    }
  };

  const onSubmit = async (data: TeamForm) => {
    try {
      if (isEdit) {
        await teamService.update(id, data);
      } else {
        await teamService.create(data);
      }
      router.push('/dashboard/team');
    } catch (error) {
      console.error('Error saving team member:', error);
      alert('Failed to save team member');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-900">{isEdit ? 'Edit Team Member' : 'New Team Member'}</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="bg-white shadow rounded-lg p-6 space-y-6">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-gray-700">Name *</label>
            <input {...register('name')} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" />
            {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Position *</label>
            <input {...register('position')} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" />
            {errors.position && <p className="mt-1 text-sm text-red-600">{errors.position.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Image URL *</label>
            <input {...register('image')} type="url" className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" />
            {errors.image && <p className="mt-1 text-sm text-red-600">{errors.image.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <input {...register('email')} type="email" className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">LinkedIn</label>
            <input {...register('linkedin')} type="url" className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Twitter</label>
            <input {...register('twitter')} type="url" className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Order</label>
            <input {...register('order', { valueAsNumber: true })} type="number" className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" />
          </div>
          <div className="flex items-center">
            <input {...register('isActive')} type="checkbox" className="h-4 w-4 text-indigo-600" />
            <label className="ml-2 block text-sm text-gray-700">Active</label>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700">Bio</label>
            <textarea {...register('bio')} rows={3} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" />
          </div>
        </div>
        <div className="flex justify-end space-x-3">
          <button type="button" onClick={() => router.push('/dashboard/team')} className="px-4 py-2 border rounded-md">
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

