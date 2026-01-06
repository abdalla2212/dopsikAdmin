"use client";

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { blogService } from '@/lib/api-services';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import TinyMCEEditor from '@/components/TinyMCEEditor';
import { useAuthStore } from '@/lib/auth-store';
import { toastError, toastSuccess } from '@/lib/toast';

const multilingualTextSchema = z.object({
  en: z.string().min(1, 'English text is required'),
  ar: z.string().min(1, 'Arabic text is required'),
});

const blogSchema = z.object({
  title: multilingualTextSchema,
  excerpt: multilingualTextSchema,
  content: multilingualTextSchema,
  category: z.string().min(1, 'Category is required'),
  date: z.string().min(1, 'Date is required'),
  readTime: z.string().min(1, 'Read time is required'),
  isPublished: z.boolean().optional(),
  images: z.array(
    z.object({
      url: z.string().url('Must be a valid URL'),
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
      readTime: '5 minutes',
      images: [],
    },
  });

  const content = watch('content');
  const images = watch('images') || [];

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
      
      // Handle multilingual fields
      if (typeof blog.title === 'object' && blog.title !== null && ('en' in blog.title || 'ar' in blog.title)) {
        setValue('title', blog.title as { en: string; ar: string });
      } else if (typeof blog.title === 'string') {
        setValue('title', { en: blog.title, ar: blog.title });
      }
      
      if (typeof blog.excerpt === 'object' && blog.excerpt !== null && ('en' in blog.excerpt || 'ar' in blog.excerpt)) {
        setValue('excerpt', blog.excerpt as { en: string; ar: string });
      } else if (typeof blog.excerpt === 'string') {
        setValue('excerpt', { en: blog.excerpt, ar: blog.excerpt });
      }
      
      // Handle images first
      let imagesArray: Array<{ url: string; description?: string }> = [];
      if (blog.images && Array.isArray(blog.images) && blog.images.length > 0) {
        imagesArray = blog.images;
      } else {
        // Fallback to old image fields if images array is not available
        if (blog.image) imagesArray.push({ url: blog.image, description: '' });
        if (blog.image2) imagesArray.push({ url: blog.image2, description: '' });
        if (blog.image3) imagesArray.push({ url: blog.image3, description: '' });
      }
      setValue('images', imagesArray);

      // Handle content and inject images if they exist
      let contentEn = '';
      let contentAr = '';
      
      if (typeof blog.content === 'object' && blog.content !== null) {
        contentEn = blog.content.en || '';
        contentAr = blog.content.ar || '';
      } else if (typeof blog.content === 'string') {
        contentEn = blog.content;
        contentAr = blog.content;
      }

      // Inject images into content if they exist and are not already in content
      if (imagesArray.length > 0) {
        const imagesHTML = imagesArray.map(img => 
          `<img src="${img.url}" alt="${img.description || ''}" style="max-width: 100%; height: auto; margin: 10px 0;" />`
        ).join('');
        
        // Only add images if they're not already in the content
        if (contentEn && !contentEn.includes('<img')) {
          contentEn = imagesHTML + contentEn;
        } else if (!contentEn) {
          contentEn = imagesHTML;
        }
        
        if (contentAr && !contentAr.includes('<img')) {
          contentAr = imagesHTML + contentAr;
        } else if (!contentAr) {
          contentAr = imagesHTML;
        }
      }

      setValue('content', { en: contentEn, ar: contentAr });
      setValue('category', blog.category || '');
      setValue('date', blog.date ? new Date(blog.date).toISOString().split('T')[0] : '');
      setValue('readTime', blog.readTime || '5 minutes');
      setValue('isPublished', blog.isPublished || false);
    } catch (error) {
      console.error('Error fetching blog:', error);
      toastError('فشل تحميل المقال');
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
        toastSuccess('تم تحديث المقال بنجاح');
      } else {
        await blogService.create(blogData);
        toastSuccess('تم إنشاء المقال بنجاح');
      }
      router.push('/dashboard/blog');
    } catch (error: unknown) {
      console.error('Error saving blog:', error);
      const axiosError = error as { response?: { data?: { message?: string } } };
      const standardError = error as { message?: string };
      const errorMessage = axiosError.response?.data?.message || standardError.message || 'فشل حفظ المقال';
      toastError(errorMessage);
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
        <h1 className="text-3xl font-bold text-gray-900">
          {isEdit ? 'Edit Blog' : 'New Article'}
        </h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="bg-white shadow rounded-lg p-6 space-y-6">
          <h2 className="text-xl font-semibold text-gray-900 border-b pb-2">
            Article Information
          </h2>

          <div className="grid grid-cols-1 gap-6">
            <div className="space-y-4">
              <label className="block text-sm font-medium text-gray-700">
                Title *
              </label>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">English *</label>
                  <input
                    {...register('title.en')}
                    className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                    placeholder="Article Title (English)"
                  />
                  {errors.title?.en && (
                    <p className="mt-1 text-sm text-red-600">{errors.title.en.message}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">العربية *</label>
                  <input
                    {...register('title.ar')}
                    dir="rtl"
                    className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                    placeholder="عنوان المقال (عربي)"
                  />
                  {errors.title?.ar && (
                    <p className="mt-1 text-sm text-red-600">{errors.title.ar.message}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <label className="block text-sm font-medium text-gray-700">
                Excerpt *
              </label>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">English *</label>
                  <textarea
                    {...register('excerpt.en')}
                    rows={3}
                    className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                    placeholder="Article Excerpt (English)"
                  />
                  {errors.excerpt?.en && (
                    <p className="mt-1 text-sm text-red-600">{errors.excerpt.en.message}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">العربية *</label>
                  <textarea
                    {...register('excerpt.ar')}
                    dir="rtl"
                    rows={3}
                    className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                    placeholder="ملخص المقال (عربي)"
                  />
                  {errors.excerpt?.ar && (
                    <p className="mt-1 text-sm text-red-600">{errors.excerpt.ar.message}</p>
                  )}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">
                Category *
              </label>
              <select
                {...register('category')}
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
              >
                <option value="">Select Category</option>
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
              {errors.category && (
                <p className="mt-1 text-sm text-red-600">{errors.category.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">
                Date *
              </label>
              <input
                {...register('date')}
                type="date"
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
              />
              {errors.date && (
                <p className="mt-1 text-sm text-red-600">{errors.date.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">
                Read Time *
              </label>
              <input
                {...register('readTime')}
                placeholder="Example: 5 minutes"
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
              />
              {errors.readTime && (
                <p className="mt-1 text-sm text-red-600">{errors.readTime.message}</p>
              )}
            </div>

            <div className="flex items-center">
              <input
                {...register('isPublished')}
                type="checkbox"
                className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
              />
              <label className="ml-2 block text-sm text-gray-700">
                Published
              </label>
            </div>
          </div>
        </div>

        <div className="bg-white shadow rounded-lg p-6 space-y-4">
          <h2 className="text-xl font-semibold text-gray-900 border-b pb-2">
            Content
          </h2>
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">English Content *</label>
              <TinyMCEEditor
                value={typeof content === 'object' && content !== null ? (content as { en?: string; ar?: string }).en || '' : (typeof content === 'string' ? content : '')}
                onChange={(value) => {
                  const currentContent = watch('content');
                  if (typeof currentContent === 'object' && currentContent !== null) {
                    setValue('content', { ...currentContent as { en: string; ar: string }, en: value });
                  } else {
                    setValue('content', { en: value, ar: '' });
                  }
                }}
                height={400}
                apiKey={apiKey}
              />
              {errors.content?.en && (
                <p className="mt-2 text-sm text-red-600">{errors.content.en.message}</p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">المحتوى العربي *</label>
              <TinyMCEEditor
                value={typeof content === 'object' && content !== null ? (content as { en?: string; ar?: string }).ar || '' : ''}
                onChange={(value) => {
                  const currentContent = watch('content');
                  if (typeof currentContent === 'object' && currentContent !== null) {
                    setValue('content', { ...currentContent as { en: string; ar: string }, ar: value });
                  } else {
                    setValue('content', { en: '', ar: value });
                  }
                }}
                height={400}
                apiKey={apiKey}
              />
              {errors.content?.ar && (
                <p className="mt-2 text-sm text-red-600">{errors.content.ar.message}</p>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end space-x-3">
          <button
            type="button"
            onClick={() => router.push('/dashboard/blog')}
            className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-50"
          >
            {saving ? 'Saving...' : isEdit ? 'Update' : 'Create'}
          </button>
        </div>
      </form>
    </div>
  );
}

