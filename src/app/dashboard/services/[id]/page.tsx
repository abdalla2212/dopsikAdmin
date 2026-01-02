'use client';

import { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { servicesService } from '@/lib/api-services';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toastError, toastSuccess } from '@/lib/toast';
import ImageUploadButton from '@/components/ImageUploadButton';

const multilingualTextSchema = z.object({
  en: z.string().min(1, 'English text is required'),
  ar: z.string().min(1, 'Arabic text is required'),
});

const serviceSchema = z.object({
  category: multilingualTextSchema,
  description: multilingualTextSchema.optional(),
  longDescription: multilingualTextSchema.optional(),
  imageUrl: z.union([
    z.string().url('Must be a valid URL'),
    z.literal(''),
    z.undefined(),
  ]).optional(),
  videoUrl: z.union([
    z.string().url('Must be a valid URL'),
    z.literal(''),
    z.undefined(),
  ]).optional(),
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
      category: { en: '', ar: '' },
      isActive: true,
      order: 0,
    },
  });

  const fetchService = async () => {
    try {
      const service = await servicesService.getById(id);
      Object.keys(service).forEach((key) => {
        if (key === 'category' || key === 'description' || key === 'longDescription') {
          // Handle multilingual fields
          const value = service[key];
          if (typeof value === 'object' && value !== null && ('en' in value || 'ar' in value)) {
            setValue(key as keyof ServiceForm, value as { en: string; ar: string });
          } else if (typeof value === 'string') {
            const multilingualValue: { en: string; ar: string } = { en: value, ar: value };
            setValue(key as 'category' | 'description' | 'longDescription', multilingualValue);
          }
        } else {
          setValue(key as keyof ServiceForm, service[key]);
        }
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
      // Clean up data - remove empty strings and undefined values
      const cleanedData: Record<string, unknown> = {
        category: data.category,
        isActive: data.isActive ?? true,
        order: data.order ?? 0,
      };

      // Handle multilingual fields
      if (data.description) {
        cleanedData.description = data.description;
      }
      if (data.longDescription) {
        cleanedData.longDescription = data.longDescription;
      }

      // Only include imageUrl if it's a valid non-empty URL
      if (data.imageUrl && data.imageUrl.trim() && data.imageUrl !== '') {
        cleanedData.imageUrl = data.imageUrl.trim();
      }

      // Only include videoUrl if it's a valid non-empty URL
      if (data.videoUrl && data.videoUrl.trim() && data.videoUrl !== '') {
        cleanedData.videoUrl = data.videoUrl.trim();
      }

      if (isEdit) {
        await servicesService.update(id, cleanedData);
        toastSuccess('تم تحديث الخدمة بنجاح');
      } else {
        await servicesService.create(cleanedData);
        toastSuccess('تم إنشاء الخدمة بنجاح');
      }
      router.push('/dashboard/services');
    } catch (error) {
      console.error('Error saving service:', error);
      const errorMessage = 
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message || 
        (error as { message?: string })?.message || 
        'فشل حفظ الخدمة';
      toastError(`فشل حفظ الخدمة: ${errorMessage}`);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-900">{isEdit ? 'Edit Service' : 'New Service'}</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="bg-white shadow rounded-lg p-6 space-y-6">
        <div className="space-y-6">
          {/* Category - Full Width with Side by Side Languages */}
          <div className="space-y-4">
            <label className="block text-sm font-medium text-gray-700">Category *</label>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-gray-500 mb-1">English</label>
                <input {...register('category.en')} className="block w-full rounded-md border border-gray-300 px-3 py-2" placeholder="Category (English)" />
                {errors.category?.en && <p className="mt-1 text-sm text-red-600">{errors.category.en.message}</p>}
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">العربية</label>
                <input {...register('category.ar')} dir="rtl" className="block w-full rounded-md border border-gray-300 px-3 py-2" placeholder="الفئة (عربي)" />
                {errors.category?.ar && <p className="mt-1 text-sm text-red-600">{errors.category.ar.message}</p>}
              </div>
            </div>
            {errors.category && !errors.category.en && !errors.category.ar && <p className="mt-1 text-sm text-red-600">{errors.category.message}</p>}
          </div>

          {/* Order - Full Width */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Order</label>
            <input {...register('order', { valueAsNumber: true })} type="number" className="block w-full rounded-md border border-gray-300 px-3 py-2" />
          </div>

          {/* Description - Full Width with Side by Side Languages */}
          <div className="space-y-4">
            <label className="block text-sm font-medium text-gray-700">Description</label>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-gray-500 mb-1">English</label>
                <textarea {...register('description.en')} rows={4} className="block w-full rounded-md border border-gray-300 px-3 py-2" placeholder="Service Description (English)" />
                {errors.description?.en && <p className="mt-1 text-sm text-red-600">{errors.description.en.message}</p>}
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">العربية</label>
                <textarea {...register('description.ar')} dir="rtl" rows={4} className="block w-full rounded-md border border-gray-300 px-3 py-2" placeholder="وصف الخدمة (عربي)" />
                {errors.description?.ar && <p className="mt-1 text-sm text-red-600">{errors.description.ar.message}</p>}
              </div>
            </div>
          </div>

          {/* Long Description - Full Width with Side by Side Languages */}
          <div className="space-y-4">
            <label className="block text-sm font-medium text-gray-700">Long Description</label>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-gray-500 mb-1">English</label>
                <textarea {...register('longDescription.en')} rows={6} className="block w-full rounded-md border border-gray-300 px-3 py-2" placeholder="Long Description (English)" />
                {errors.longDescription?.en && <p className="mt-1 text-sm text-red-600">{errors.longDescription.en.message}</p>}
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">العربية</label>
                <textarea {...register('longDescription.ar')} dir="rtl" rows={6} className="block w-full rounded-md border border-gray-300 px-3 py-2" placeholder="الوصف الطويل (عربي)" />
                {errors.longDescription?.ar && <p className="mt-1 text-sm text-red-600">{errors.longDescription.ar.message}</p>}
              </div>
            </div>
          </div>

          {/* Image URL - Full Width */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Image URL (for listing page)</label>
            <div className="flex gap-2">
              <input {...register('imageUrl')} type="url" className="flex-1 block w-full rounded-md border border-gray-300 px-3 py-2" placeholder="Image URL for service listing" />
              <ImageUploadButton
                onUploadComplete={(url) => setValue('imageUrl', url)}
              />
            </div>
            {errors.imageUrl && <p className="mt-1 text-sm text-red-600">{errors.imageUrl.message}</p>}
          </div>

          {/* Video URL - Full Width */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Video URL (for detail page)</label>
            <div className="flex gap-2">
              <input {...register('videoUrl')} type="url" className="flex-1 block w-full rounded-md border border-gray-300 px-3 py-2" placeholder="Video URL for service detail page" />
              <ImageUploadButton
                onUploadComplete={(url) => setValue('videoUrl', url)}
              />
            </div>
            {errors.videoUrl && <p className="mt-1 text-sm text-red-600">{errors.videoUrl.message}</p>}
          </div>

          {/* Active Checkbox */}
          <div className="flex items-center">
            <input {...register('isActive')} type="checkbox" className="h-4 w-4 text-indigo-600" />
            <label className="ml-2 block text-sm text-gray-700">Active</label>
          </div>
        </div>

        {/* Form Actions */}
        <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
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

