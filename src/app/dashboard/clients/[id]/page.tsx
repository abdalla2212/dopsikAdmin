'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { clientsService } from '@/lib/api-services';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Link from 'next/link';
import Image from 'next/image';

const clientSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  logo: z.string().url('Must be a valid URL'),
  description: z.string().optional(),
  registrationDate: z.string().optional(),
  country: z.string().optional(),
});

type ClientForm = z.infer<typeof clientSchema>;

interface Project {
  _id: string;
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

export default function ClientFormPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const isEdit = id !== 'new';
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [clientProjects, setClientProjects] = useState<Project[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm<ClientForm>({
    resolver: zodResolver(clientSchema),
  });

  const fetchClient = async () => {
    try {
      setLoading(true);
      const client = await clientsService.getById(id);
      Object.keys(client).forEach((key) => {
        if (key !== 'projects' && key !== 'services' && key !== 'isActive' && key !== 'order' && key !== 'website' && key !== '_id' && key !== 'createdAt' && key !== 'updatedAt') {
          setValue(key as keyof ClientForm, client[key]);
        }
      });
    } catch (error) {
      console.error('Error fetching client:', error);
      router.push('/dashboard/clients');
    } finally {
      setLoading(false);
    }
  };

  const fetchClientProjects = async () => {
    if (!isEdit || !id) return;
    
    try {
      setLoadingProjects(true);
      const projects = await clientsService.getProjects(id);
      setClientProjects(Array.isArray(projects) ? projects : []);
    } catch (error) {
      console.error('Error fetching client projects:', error);
      setClientProjects([]);
    } finally {
      setLoadingProjects(false);
    }
  };

  useEffect(() => {
    if (isEdit) {
      fetchClient();
      fetchClientProjects();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    if (isEdit) {
      fetchClientProjects();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isEdit]);

  const onSubmit = async (data: ClientForm) => {
    try {
      setSaving(true);
      if (isEdit) {
        await clientsService.update(id, data);
      } else {
        await clientsService.create(data);
      }
      router.push('/dashboard/clients');
    } catch (error) {
      console.error('Error saving client:', error);
      alert('Failed to save client');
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
      <h1 className="text-3xl font-bold text-gray-900">{isEdit ? 'Edit Client' : 'New Client'}</h1>
      
      <form onSubmit={handleSubmit(onSubmit)} className="bg-white shadow rounded-lg p-6 space-y-6">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-gray-700">Name *</label>
            <input 
              {...register('name')} 
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 text-gray-900" 
            />
            {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">Logo URL *</label>
            <input 
              {...register('logo')} 
              type="url" 
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 text-gray-900" 
            />
            {errors.logo && <p className="mt-1 text-sm text-red-600">{errors.logo.message}</p>}
          </div>
          
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700">Description</label>
            <textarea 
              {...register('description')} 
              rows={4} 
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 text-gray-900" 
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Registration Date</label>
            <input 
              {...register('registrationDate')} 
              type="date"
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 text-gray-900" 
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Country</label>
            <input 
              {...register('country')} 
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 text-gray-900" 
            />
          </div>
        </div>
        
        <div className="flex justify-end space-x-3">
          <button 
            type="button" 
            onClick={() => router.push('/dashboard/clients')} 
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

      {/* Client Projects Section */}
      {isEdit && (
        <div className="bg-white shadow rounded-lg p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Projects</h2>
            <Link
              href={`/dashboard/projects/new?client=${id}`}
              className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 text-sm"
            >
              Add New Project
            </Link>
          </div>
          
          {loadingProjects ? (
            <div className="flex items-center justify-center py-8">
              <div className="inline-block h-6 w-6 animate-spin rounded-full border-4 border-solid border-indigo-600 border-r-transparent"></div>
            </div>
          ) : clientProjects.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-8">
              No projects found for this client. Click &quot;Add New Project&quot; to create one.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {clientProjects.map((project) => (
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
