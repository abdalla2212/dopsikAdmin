"use client";

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { blogService } from '@/lib/api-services';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import TinyMCEEditor from '@/components/TinyMCEEditor';
import { useAuthStore } from '@/lib/auth-store';

const blogSchema = z.object({
  title: z.string().min(1, 'العنوان مطلوب'),
  excerpt: z.string().min(1, 'الملخص مطلوب'),
  content: z.string().min(1, 'المحتوى مطلوب'),
  category: z.string().min(1, 'الفئة مطلوبة'),
  date: z.string().min(1, 'التاريخ مطلوب'),
  readTime: z.string().min(1, 'وقت القراءة مطلوب'),
  isPublished: z.boolean().optional(),
  images: z.array(
    z.object({
      url: z.string().url('يجب أن يكون رابط صحيح'),
      description: z.string().optional(),
    })
  ).optional(),
});

type BlogForm = z.infer<typeof blogSchema>;

export default function BlogFormPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const isEdit = id !== 'new';
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [categories, setCategories] = useState<string[]>([]);
  const { user } = useAuthStore();
  
  // TinyMCE API Key
  const apiKey = "wz59exhg5hy3q65c6klrirrk6ihj8bka7ihtl9e0z8yop73x";

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<BlogForm>({
    resolver: zodResolver(blogSchema),
    defaultValues: {
      isPublished: false,
      images: [],
      readTime: '5 دقائق',
    },
  });

  const content = watch('content');

  useEffect(() => {
    fetchCategories();
    if (isEdit) {
      fetchBlog();
    }
  }, [id, isEdit]);

  const fetchCategories = async () => {
    try {
      const response = await blogService.getCategories();
      setCategories(Array.isArray(response) ? response : []);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const fetchBlog = async () => {
    try {
      setLoading(true);
      const blog = await blogService.getById(id);
      
      setValue('title', blog.title || '');
      setValue('excerpt', blog.excerpt || '');
      setValue('content', blog.content || '');
      setValue('category', blog.category || '');
      setValue('date', blog.date ? new Date(blog.date).toISOString().split('T')[0] : '');
      setValue('readTime', blog.readTime || '5 دقائق');
      setValue('isPublished', blog.isPublished || false);
      setValue('images', blog.images || []);
    } catch (error) {
      console.error('Error fetching blog:', error);
      alert('فشل تحميل المدونة');
      router.push('/dashboard/blog');
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (data: BlogForm) => {
    try {
      setSaving(true);
      
      const blogData = {
        ...data,
        author: user?.name || 'Admin',
        date: new Date(data.date).toISOString(),
      };

      if (isEdit) {
        await blogService.update(id, blogData);
      } else {
        await blogService.create(blogData);
      }
      router.push('/dashboard/blog');
    } catch (error: unknown) {
      console.error('Error saving blog:', error);
      const axiosError = error as { response?: { data?: { message?: string } } };
      const standardError = error as { message?: string };
      const errorMessage = axiosError.response?.data?.message || standardError.message || 'فشل حفظ المدونة';
      alert(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-indigo-600 border-r-transparent"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900" dir="rtl">
          {isEdit ? 'تعديل المدونة' : 'مقال جديد'}
        </h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="bg-white shadow rounded-lg p-6 space-y-6">
          <h2 className="text-xl font-semibold text-gray-900 border-b pb-2" dir="rtl">
            معلومات المقال
          </h2>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700" dir="rtl">
                العنوان *
              </label>
              <input
                {...register('title')}
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                dir="rtl"
              />
              {errors.title && (
                <p className="mt-1 text-sm text-red-600" dir="rtl">{errors.title.message}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700" dir="rtl">
                الملخص *
              </label>
              <textarea
                {...register('excerpt')}
                rows={3}
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                dir="rtl"
              />
              {errors.excerpt && (
                <p className="mt-1 text-sm text-red-600" dir="rtl">{errors.excerpt.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700" dir="rtl">
                الفئة *
              </label>
              <select
                {...register('category')}
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                dir="rtl"
              >
                <option value="">اختر الفئة</option>
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
              {errors.category && (
                <p className="mt-1 text-sm text-red-600" dir="rtl">{errors.category.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700" dir="rtl">
                التاريخ *
              </label>
              <input
                {...register('date')}
                type="date"
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
              />
              {errors.date && (
                <p className="mt-1 text-sm text-red-600" dir="rtl">{errors.date.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700" dir="rtl">
                وقت القراءة *
              </label>
              <input
                {...register('readTime')}
                placeholder="مثال: 5 دقائق"
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                dir="rtl"
              />
              {errors.readTime && (
                <p className="mt-1 text-sm text-red-600" dir="rtl">{errors.readTime.message}</p>
              )}
            </div>

            <div className="flex items-center">
              <input
                {...register('isPublished')}
                type="checkbox"
                className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
              />
              <label className="mr-2 block text-sm text-gray-700" dir="rtl">
                منشور
              </label>
            </div>
          </div>
        </div>

        <div className="bg-white shadow rounded-lg p-6 space-y-4">
          <h2 className="text-xl font-semibold text-gray-900 border-b pb-2" dir="rtl">
            المحتوى
          </h2>
          <div dir="rtl">
            <TinyMCEEditor
              value={content || ''}
              onChange={(value) => setValue('content', value)}
              height={600}
              apiKey={apiKey}
            />
            {errors.content && (
              <p className="mt-2 text-sm text-red-600" dir="rtl">{errors.content.message}</p>
            )}
          </div>
        </div>

        <div className="flex justify-end space-x-3">
          <button
            type="button"
            onClick={() => router.push('/dashboard/blog')}
            className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
          >
            إلغاء
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50"
          >
            {saving ? 'جاري الحفظ...' : isEdit ? 'تحديث' : 'إنشاء'}
          </button>
        </div>
      </form>
    </div>
  );
}

