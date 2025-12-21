'use client';

import { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { usersService } from '@/lib/users.service';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toastError, toastSuccess } from '@/lib/toast';

const userSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email'),
  password: z.string().min(6, 'Password must be at least 6 characters').optional().or(z.literal('')),
  role: z.enum(['super-admin', 'admin', 'content-manager', 'project-manager', 'blog-writer', 'viewer']),
  isActive: z.boolean().optional(),
});

type UserForm = z.infer<typeof userSchema>;

export default function UserFormPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const isEdit = id !== 'new';

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm<UserForm>({
    resolver: zodResolver(userSchema),
    defaultValues: {
      isActive: true,
      role: 'viewer',
    },
  });

  useEffect(() => {
    if (isEdit) {
      fetchUser();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const fetchUser = async () => {
    try {
      const user = await usersService.getById(id);
      setValue('name', user.name);
      setValue('email', user.email);
      setValue('role', user.role);
      setValue('isActive', user.isActive ?? true);
      // Don't set password for edit mode
    } catch (error) {
      console.error('Error fetching user:', error);
      toastError('فشل جلب بيانات المستخدم');
      router.push('/dashboard/users');
    }
  };

  const onSubmit = async (data: UserForm) => {
    try {
      const submitData: Record<string, unknown> = {
        name: data.name,
        email: data.email,
        role: data.role,
        isActive: data.isActive,
      };

      // Only include password if it's provided (for new users or when updating)
      if (data.password && data.password.trim() !== '') {
        submitData.password = data.password;
      }

      if (isEdit) {
        await usersService.update(id, submitData);
        toastSuccess('تم تحديث المستخدم بنجاح');
      } else {
        // For new users, password is required
        if (!data.password || data.password.trim() === '') {
          toastError('كلمة المرور مطلوبة للمستخدمين الجدد');
          return;
        }
        submitData.password = data.password;
        await usersService.create(submitData);
        toastSuccess('تم إنشاء المستخدم بنجاح');
      }
      router.push('/dashboard/users');
    } catch (error: any) {
      console.error('Error saving user:', error);
      const errorMessage = error.response?.data?.message || error.message || 'فشل حفظ المستخدم';
      toastError(errorMessage);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-900">{isEdit ? 'Edit User' : 'New User'}</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="bg-white shadow rounded-lg p-6 space-y-6">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-gray-700">Name *</label>
            <input
              {...register('name')}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900"
            />
            {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Email *</label>
            <input
              {...register('email')}
              type="email"
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900"
            />
            {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Password {isEdit ? '(leave empty to keep current)' : '*'}
            </label>
            <input
              {...register('password')}
              type="password"
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900"
            />
            {errors.password && <p className="mt-1 text-sm text-red-600">{errors.password.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Role *</label>
            <select
              {...register('role')}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900"
            >
              <option value="viewer">Viewer</option>
              <option value="blog-writer">Blog Writer</option>
              <option value="project-manager">Project Manager</option>
              <option value="content-manager">Content Manager</option>
              <option value="admin">Admin</option>
              <option value="super-admin">Super Admin</option>
            </select>
            {errors.role && <p className="mt-1 text-sm text-red-600">{errors.role.message}</p>}
          </div>
          <div className="flex items-center">
            <input {...register('isActive')} type="checkbox" className="h-4 w-4 text-indigo-600" />
            <label className="ml-2 block text-sm text-gray-700">Active</label>
          </div>
        </div>
        <div className="flex justify-end space-x-3">
          <button
            type="button"
            onClick={() => router.push('/dashboard/users')}
            className="px-4 py-2 border rounded-md"
          >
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

