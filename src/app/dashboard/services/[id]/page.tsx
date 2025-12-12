'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { servicesService } from '@/lib/api-services';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Link from 'next/link';
import Image from 'next/image';

const serviceSchema = z.object({
  category: z.string().min(1, 'Category is required'),
  longDescription: z.string().optional(),
  videoUrl: z.union([
    z.string().url('Must be a valid URL'),
    z.literal(''),
    z.undefined(),
  ]).optional(),
  isActive: z.boolean().optional(),
  order: z.number().min(0).optional(),
});

type ServiceForm = z.infer<typeof serviceSchema>;

interface Project {
  _id?: string;
  id: string;
  name: string;
  image: string;
  category: string | { _id?: string; category?: string; name?: string };
  country: string;
}

// Helper function to extract category name
const getCategoryName = (category: string | { _id?: string; category?: string; name?: string } | undefined): string => {
  if (!category) return '-';
  if (typeof category === 'string') return category;
  return category.category || category.name || '-';
};

export default function ServiceFormPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const isEdit = id !== 'new';
  const [serviceProjects, setServiceProjects] = useState<Project[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);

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

  const fetchServiceProjects = async () => {
    if (!isEdit || !id) return;
    
    try {
      setLoadingProjects(true);
      const projects = await servicesService.getProjects(id);
      setServiceProjects(Array.isArray(projects) ? projects : []);
    } catch (error) {
      console.error('Error fetching service projects:', error);
      setServiceProjects([]);
    } finally {
      setLoadingProjects(false);
    }
  };

  useEffect(() => {
    if (isEdit) {
      fetchService();
      fetchServiceProjects();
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

      // Only include longDescription if it has a value
      if (data.longDescription && data.longDescription.trim()) {
        cleanedData.longDescription = data.longDescription.trim();
      }

      // Only include videoUrl if it's a valid non-empty URL
      if (data.videoUrl && data.videoUrl.trim() && data.videoUrl !== '') {
        cleanedData.videoUrl = data.videoUrl.trim();
      }

      if (isEdit) {
        await servicesService.update(id, cleanedData);
      } else {
        await servicesService.create(cleanedData);
      }
      router.push('/dashboard/services');
    } catch (error) {
      console.error('Error saving service:', error);
      const errorMessage = 
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message || 
        (error as { message?: string })?.message || 
        'Failed to save service';
      alert(`Failed to save service: ${errorMessage}`);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-900">{isEdit ? 'Edit Service' : 'New Service'}</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="bg-white shadow rounded-lg p-6 space-y-6">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-gray-700">Category *</label>
            <input {...register('category')} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
            {errors.category && <p className="mt-1 text-sm text-red-600">{errors.category.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Order</label>
            <input {...register('order', { valueAsNumber: true })} type="number" className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700">Long Description</label>
            <textarea {...register('longDescription')} rows={6} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
            {errors.longDescription && <p className="mt-1 text-sm text-red-600">{errors.longDescription.message}</p>}
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700">Video URL</label>
            <input {...register('videoUrl')} type="url" className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2" />
            {errors.videoUrl && <p className="mt-1 text-sm text-red-600">{errors.videoUrl.message}</p>}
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

      {/* Service Projects Section */}
      {isEdit && (
        <div className="bg-white shadow rounded-lg p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Projects</h2>
            <Link
              href={`/dashboard/projects/new?service=${id}`}
              className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 text-sm"
            >
              Add New Project
            </Link>
          </div>
          
          {loadingProjects ? (
            <div className="flex items-center justify-center py-8">
              <div className="inline-block h-6 w-6 animate-spin rounded-full border-4 border-solid border-indigo-600 border-r-transparent"></div>
            </div>
          ) : serviceProjects.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-8">
              No projects found for this service. Click &quot;Add New Project&quot; to create one.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {serviceProjects.map((project) => (
                <Link
                  key={project._id || project.id}
                  href={`/dashboard/projects/${project._id || project.id}`}
                  className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                >
                  <div className="relative h-48 w-full mb-3">
                    <Image
                      src={project.image}
                      alt={project.name}
                      fill
                      className="object-cover rounded"
                      unoptimized
                    />
                  </div>
                  <h3 className="font-medium text-gray-900 mb-1">{project.name}</h3>
                  <p className="text-sm text-gray-500">{getCategoryName(project.category)}</p>
                  {project.country && (
                    <p className="text-xs text-gray-400 mt-1">{project.country}</p>
                  )}
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

