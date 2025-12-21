'use client';

import { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { faqService } from '@/lib/api-services';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toastError, toastSuccess } from '@/lib/toast';

const multilingualTextSchema = z.object({
  en: z.string().min(1, 'English text is required'),
  ar: z.string().min(1, 'Arabic text is required'),
});

const faqSchema = z.object({
  question: multilingualTextSchema,
  answer: multilingualTextSchema,
  category: z.string().optional(),
  order: z.number().min(0).optional(),
  isActive: z.boolean().optional(),
});

type FAQForm = z.infer<typeof faqSchema>;

export default function FAQFormPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const isEdit = id !== 'new';

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm<FAQForm>({
    resolver: zodResolver(faqSchema),
    defaultValues: {
      isActive: true,
      order: 0,
    },
  });

  const fetchFAQ = async () => {
    try {
      const faq = await faqService.getById(id);
      Object.keys(faq).forEach((key) => {
        if (key === 'question' || key === 'answer') {
          // Handle multilingual fields
          const value = faq[key];
          if (typeof value === 'object' && value !== null && ('en' in value || 'ar' in value)) {
            setValue(key as keyof FAQForm, value as { en: string; ar: string });
          } else if (typeof value === 'string') {
            setValue(key as keyof FAQForm, { en: value, ar: value } as any);
          }
        } else {
          setValue(key as keyof FAQForm, faq[key]);
        }
      });
    } catch (error) {
      console.error('Error fetching FAQ:', error);
      router.push('/dashboard/faq');
    }
  };

  useEffect(() => {
    if (isEdit) {
      fetchFAQ();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const onSubmit = async (data: FAQForm) => {
    try {
      if (isEdit) {
        await faqService.update(id, data);
        toastSuccess('تم تحديث السؤال بنجاح');
      } else {
        await faqService.create(data);
        toastSuccess('تم إنشاء السؤال بنجاح');
      }
      router.push('/dashboard/faq');
    } catch (error) {
      console.error('Error saving FAQ:', error);
      toastError('فشل حفظ السؤال');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-900">{isEdit ? 'Edit FAQ' : 'New FAQ'}</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="bg-white shadow rounded-lg p-6 space-y-6">
        <div className="grid grid-cols-1 gap-6">
          <div className="space-y-4">
            <label className="block text-sm font-medium text-gray-700">Question *</label>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-gray-500 mb-1">English *</label>
                <input {...register('question.en')} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" placeholder="Question (English)" />
                {errors.question?.en && <p className="mt-1 text-sm text-red-600">{errors.question.en.message}</p>}
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">العربية *</label>
                <input {...register('question.ar')} dir="rtl" className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" placeholder="السؤال (عربي)" />
                {errors.question?.ar && <p className="mt-1 text-sm text-red-600">{errors.question.ar.message}</p>}
              </div>
            </div>
          </div>
          <div className="space-y-4">
            <label className="block text-sm font-medium text-gray-700">Answer *</label>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-gray-500 mb-1">English *</label>
                <textarea {...register('answer.en')} rows={6} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" placeholder="Answer (English)" />
                {errors.answer?.en && <p className="mt-1 text-sm text-red-600">{errors.answer.en.message}</p>}
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">العربية *</label>
                <textarea {...register('answer.ar')} dir="rtl" rows={6} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" placeholder="الإجابة (عربي)" />
                {errors.answer?.ar && <p className="mt-1 text-sm text-red-600">{errors.answer.ar.message}</p>}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700">Category</label>
              <input {...register('category')} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Order</label>
              <input {...register('order', { valueAsNumber: true })} type="number" className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" />
            </div>
          </div>
          <div className="flex items-center">
            <input {...register('isActive')} type="checkbox" className="h-4 w-4 text-indigo-600" />
            <label className="ml-2 block text-sm text-gray-700">Active</label>
          </div>
        </div>
        <div className="flex justify-end space-x-3">
          <button type="button" onClick={() => router.push('/dashboard/faq')} className="px-4 py-2 border rounded-md">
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

