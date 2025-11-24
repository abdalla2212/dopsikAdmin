'use client';

import { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { blogService } from '@/lib/api-services';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const blogSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  excerpt: z.string().min(1, 'Excerpt is required'),
  content: z.string().min(1, 'Content is required'),
  author: z.string().min(1, 'Author is required'),
  date: z.string().min(1, 'Date is required'),
  category: z.string().min(1, 'Category is required'),
  image: z.string().url('Must be a valid URL'),
  image2: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  image3: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  readTime: z.string().min(1, 'Read time is required'),
  isPublished: z.boolean().optional(),
});

type BlogForm = z.infer<typeof blogSchema>;

export default function BlogFormPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const isEdit = id !== 'new';

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm<BlogForm>({
    resolver: zodResolver(blogSchema),
    defaultValues: {
      isPublished: false,
    },
  });

  const fetchPost = async () => {
    try {
      const post = await blogService.getById(id);
      Object.keys(post).forEach((key) => {
        setValue(key as keyof BlogForm, post[key]);
      });
    } catch (error) {
      console.error('Error fetching blog post:', error);
      router.push('/dashboard/blog');
    }
  };

  useEffect(() => {
    if (isEdit) {
      fetchPost();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const onSubmit = async (data: BlogForm) => {
    try {
      if (isEdit) {
        await blogService.update(id, data);
      } else {
        await blogService.create(data);
      }
      router.push('/dashboard/blog');
    } catch (error) {
      console.error('Error saving blog post:', error);
      alert('Failed to save blog post');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-900">{isEdit ? 'Edit Blog Post' : 'New Blog Post'}</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="bg-white shadow rounded-lg p-6 space-y-6">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700">Title *</label>
            <input {...register('title')} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" />
            {errors.title && <p className="mt-1 text-sm text-red-600">{errors.title.message}</p>}
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700">Excerpt *</label>
            <textarea {...register('excerpt')} rows={2} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" />
            {errors.excerpt && <p className="mt-1 text-sm text-red-600">{errors.excerpt.message}</p>}
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700">Content *</label>
            <textarea {...register('content')} rows={10} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" />
            {errors.content && <p className="mt-1 text-sm text-red-600">{errors.content.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Author *</label>
            <input {...register('author')} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" />
            {errors.author && <p className="mt-1 text-sm text-red-600">{errors.author.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Date *</label>
            <input {...register('date')} type="date" className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" />
            {errors.date && <p className="mt-1 text-sm text-red-600">{errors.date.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Category *</label>
            <input {...register('category')} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" />
            {errors.category && <p className="mt-1 text-sm text-red-600">{errors.category.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Read Time *</label>
            <input {...register('readTime')} placeholder="e.g., 5 min" className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" />
            {errors.readTime && <p className="mt-1 text-sm text-red-600">{errors.readTime.message}</p>}
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700">Image URL *</label>
            <input {...register('image')} type="url" className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" />
            {errors.image && <p className="mt-1 text-sm text-red-600">{errors.image.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Image 2 URL</label>
            <input {...register('image2')} type="url" className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Image 3 URL</label>
            <input {...register('image3')} type="url" className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" />
          </div>
          <div className="flex items-center">
            <input {...register('isPublished')} type="checkbox" className="h-4 w-4 text-indigo-600" />
            <label className="ml-2 block text-sm text-gray-700">Published</label>
          </div>
        </div>
        <div className="flex justify-end space-x-3">
          <button type="button" onClick={() => router.push('/dashboard/blog')} className="px-4 py-2 border rounded-md">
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

