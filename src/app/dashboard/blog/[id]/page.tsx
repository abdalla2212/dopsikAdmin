'use client';

import { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { blogService } from '@/lib/api-services';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Trash2 } from 'lucide-react';

const imageSchema = z.object({
  url: z.string().refine((val) => val === '' || z.string().url().safeParse(val).success, {
    message: 'Must be a valid URL or empty',
  }),
  description: z.string().optional(),
});

const blogSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  excerpt: z.string().min(1, 'Excerpt is required'),
  content: z.string().min(1, 'Content is required'),
  author: z.string().min(1, 'Author is required'),
  date: z.string().min(1, 'Date is required'),
  category: z.string().min(1, 'Category is required'),
  images: z
    .array(imageSchema)
    .min(1, 'At least one image is required')
    .refine(
      (images) => images.some((img) => img.url && img.url.trim() !== ''),
      {
        message: 'At least one image URL is required',
      },
    ),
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
    control,
  } = useForm<BlogForm>({
    resolver: zodResolver(blogSchema),
    defaultValues: {
      isPublished: false,
      images: [{ url: '', description: '' }],
    },
  });

  const { fields: imageFields, append: appendImage, remove: removeImage } = useFieldArray({
    control,
    name: 'images',
  });

  const fetchPost = async () => {
    try {
      const post = await blogService.getById(id);
      
      // Convert old format (image, image2, image3) to new format (images array)
      const images: Array<{ url: string; description?: string }> = [];
      
      if (post.image) {
        images.push({ url: post.image, description: '' });
      }
      if (post.image2) {
        images.push({ url: post.image2, description: '' });
      }
      if (post.image3) {
        images.push({ url: post.image3, description: '' });
      }
      
      // If images array already exists, use it
      if (post.images && Array.isArray(post.images) && post.images.length > 0) {
        setValue('images', post.images);
      } else if (images.length > 0) {
        setValue('images', images);
      } else {
        setValue('images', [{ url: '', description: '' }]);
      }
      
      // Set other fields
      Object.keys(post).forEach((key) => {
        if (key !== 'image' && key !== 'image2' && key !== 'image3' && key !== 'images') {
          setValue(key as keyof BlogForm, post[key]);
        }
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
      // Filter out images with empty URLs
      const cleanedData = {
        ...data,
        images: data.images.filter((img) => img.url && img.url.trim() !== ''),
      };

      // Ensure at least one image remains
      if (cleanedData.images.length === 0) {
        alert('At least one image URL is required');
        return;
      }

      if (isEdit) {
        await blogService.update(id, cleanedData);
      } else {
        await blogService.create(cleanedData);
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
          {/* Images Section */}
          <div className="sm:col-span-2 border-t pt-6 space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold text-gray-900">Images *</h2>
              <button
                type="button"
                onClick={() => appendImage({ url: '', description: '' })}
                className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 text-sm"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Image
              </button>
            </div>

            {imageFields.length > 0 && (
              <div className="space-y-4">
                {imageFields.map((field, index) => (
                  <div key={field.id} className="bg-gray-50 border border-gray-200 rounded-lg p-4 space-y-3">
                    <div className="flex justify-between items-center">
                      <h3 className="text-sm font-medium text-gray-700">Image {index + 1}</h3>
                      {imageFields.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeImage(index)}
                          className="text-red-600 hover:text-red-800"
                          title="Remove Image"
                        >
                          <Trash2 className="h-5 w-5" />
                        </button>
                      )}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Image URL *
                      </label>
                      <input
                        {...register(`images.${index}.url`)}
                        type="url"
                        placeholder="https://example.com/image.jpg"
                        className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900"
                      />
                      {errors.images?.[index]?.url && (
                        <p className="mt-1 text-sm text-red-600">
                          {errors.images[index]?.url?.message}
                        </p>
                      )}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Description
                      </label>
                      <textarea
                        {...register(`images.${index}.description`)}
                        rows={2}
                        placeholder="Image description (optional)"
                        className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {errors.images && typeof errors.images === 'object' && 'message' in errors.images && (
              <p className="mt-1 text-sm text-red-600">{errors.images.message as string}</p>
            )}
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

