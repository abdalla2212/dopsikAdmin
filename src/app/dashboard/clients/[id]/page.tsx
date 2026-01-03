'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { clientsService } from '@/lib/api-services';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import SmartImage from '@/components/SmartImage';
import { ChevronDown, ChevronUp, X, Plus } from 'lucide-react';
import { toastError, toastSuccess } from '@/lib/toast';
import ImageUploadButton from '@/components/ImageUploadButton';

const multilingualTextSchema = z.object({
  en: z.string().min(1, 'English text is required'),
  ar: z.string().min(1, 'Arabic text is required'),
});

const clientSchema = z.object({
  name: multilingualTextSchema,
  logo: z.string().url('Must be a valid URL'),
  description: multilingualTextSchema.optional(),
  registrationDate: z.string().optional(),
  country: z.string().optional(),
  selectedFeatures: z.array(z.object({
    projectId: z.string(),
    featureIndex: z.number(),
    category: z.string(),
    media: z.array(z.object({
      url: z.string(),
      type: z.string(),
    })),
    order: z.number().optional(),
  })).optional(),
});

type ClientForm = z.infer<typeof clientSchema>;

type ProjectFeature = {
  category: string;
  type: string;
  media: Array<{
    url: string;
    type: string;
  }>;
};

interface Project {
  _id: string;
  id: string;
  name: string;
  image: string;
  country: string;
  features?: ProjectFeature[];
}

interface SelectedFeature {
  projectId: string;
  featureIndex: number;
  category: string;
  media: Array<{
    url: string;
    type: string;
  }>;
  order?: number;
}

export default function ClientFormPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const isEdit = id !== 'new';
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [allClientProjects, setAllClientProjects] = useState<Project[]>([]);
  const [selectedProjects, setSelectedProjects] = useState<Map<string, Project>>(new Map());
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [selectedFeatures, setSelectedFeatures] = useState<Map<string, SelectedFeature>>(new Map());
  const [showProjectSelector, setShowProjectSelector] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
  } = useForm<ClientForm>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      selectedFeatures: [],
    },
  });

  const fetchClient = async () => {
    try {
      setLoading(true);
      const client = await clientsService.getById(id);
      const featuresMap = new Map<string, SelectedFeature>();
      
      Object.keys(client).forEach((key) => {
        if (key === 'selectedFeatures' && client[key]) {
          (client[key] as SelectedFeature[]).forEach((feature) => {
            const featureKey = `${feature.projectId}-${feature.featureIndex}`;
            featuresMap.set(featureKey, feature);
          });
          setSelectedFeatures(featuresMap);
          setValue('selectedFeatures', client[key]);
        } else if (key === 'name' || key === 'description') {
          // Handle multilingual fields
          const value = client[key];
          if (typeof value === 'object' && value !== null && ('en' in value || 'ar' in value)) {
            setValue(key as keyof ClientForm, value as { en: string; ar: string });
          } else if (typeof value === 'string') {
            setValue(key as keyof ClientForm, { en: value, ar: value } as any);
          }
        } else if (key !== 'projects' && key !== 'services' && key !== 'isActive' && key !== 'order' && key !== 'website' && key !== '_id' && key !== 'createdAt' && key !== 'updatedAt') {
          setValue(key as keyof ClientForm, client[key]);
        }
      });
      
      return featuresMap;
    } catch (error) {
      console.error('Error fetching client:', error);
      router.push('/dashboard/clients');
      return new Map<string, SelectedFeature>();
    } finally {
      setLoading(false);
    }
  };

  const fetchClientProjects = async (savedFeatures?: Map<string, SelectedFeature>) => {
    if (!isEdit || !id) return;
    
    try {
      setLoadingProjects(true);
      const projects = await clientsService.getProjects(id);
      
      if (process.env.NODE_ENV === 'development') {
        console.log('[ClientForm] Fetched projects:', projects);
      }
      
      const projectsArray = Array.isArray(projects) ? projects : [];
      setAllClientProjects(projectsArray);
      
      // استخدام savedFeatures إذا كانت متوفرة، وإلا استخدام selectedFeatures من state
      const currentSelectedFeatures = savedFeatures && savedFeatures.size > 0
        ? savedFeatures
        : selectedFeatures.size > 0 
          ? selectedFeatures 
          : new Map<string, SelectedFeature>();
      
      if (currentSelectedFeatures.size > 0) {
        const projectIds = new Set(Array.from(currentSelectedFeatures.values()).map(f => f.projectId));
        const selectedProjectsMap = new Map<string, Project>();
        projectsArray.forEach(project => {
          const projectId = project._id || project.id;
          if (projectIds.has(projectId)) {
            selectedProjectsMap.set(projectId, project);
          }
        });
        setSelectedProjects(selectedProjectsMap);
      }
    } catch (error) {
      console.error('Error fetching client projects:', error);
      setAllClientProjects([]);
      if (process.env.NODE_ENV === 'development') {
        console.error('[ClientForm] Full error:', error);
      }
    } finally {
      setLoadingProjects(false);
    }
  };

  useEffect(() => {
    if (isEdit) {
      fetchClient().then((featuresMap) => {
        fetchClientProjects(featuresMap);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const addProject = (project: Project) => {
    const projectId = project._id || project.id;
    const newSelected = new Map(selectedProjects);
    newSelected.set(projectId, project);
    setSelectedProjects(newSelected);
    setShowProjectSelector(false);
  };

  const removeProject = (projectId: string) => {
    const newSelected = new Map(selectedProjects);
    newSelected.delete(projectId);
    setSelectedProjects(newSelected);
    
    // إزالة الميزات المختارة لهذا المشروع
    const newFeatures = new Map(selectedFeatures);
    Array.from(newFeatures.entries()).forEach(([key, feature]) => {
      if (feature.projectId === projectId) {
        newFeatures.delete(key);
      }
    });
    setSelectedFeatures(newFeatures);
    setValue('selectedFeatures', Array.from(newFeatures.values()));
  };

  const toggleProject = (projectId: string) => {
    const newExpanded = new Set(expandedProjects);
    if (newExpanded.has(projectId)) {
      newExpanded.delete(projectId);
    } else {
      newExpanded.add(projectId);
    }
    setExpandedProjects(newExpanded);
  };

  const toggleFeature = (projectId: string, featureIndex: number, feature: ProjectFeature) => {
    if (!feature) return;
    
    const key = `${projectId}-${featureIndex}`;
    const newSelected = new Map(selectedFeatures);
    
    if (newSelected.has(key)) {
      newSelected.delete(key);
    } else {
      newSelected.set(key, {
        projectId,
        featureIndex,
        category: feature.category,
        media: feature.media || [],
        order: 0,
      });
    }
    
    setSelectedFeatures(newSelected);
    setValue('selectedFeatures', Array.from(newSelected.values()));
  };

  const isFeatureSelected = (projectId: string, featureIndex: number): boolean => {
    const key = `${projectId}-${featureIndex}`;
    return selectedFeatures.has(key);
  };

  const onSubmit = async (data: ClientForm) => {
    try {
      setSaving(true);
      const featuresArray = Array.from(selectedFeatures.values());
      
      if (process.env.NODE_ENV === 'development') {
        console.log('[ClientForm] Submitting selectedFeatures:', featuresArray);
        console.log('[ClientForm] selectedFeatures count:', featuresArray.length);
      }
      
      const submitData = {
        ...data,
        selectedFeatures: featuresArray,
      };
      
      if (process.env.NODE_ENV === 'development') {
        console.log('[ClientForm] Full submitData:', JSON.stringify(submitData, null, 2));
      }
      
      if (isEdit) {
        await clientsService.update(id, submitData);
        toastSuccess('تم تحديث العميل بنجاح');
      } else {
        await clientsService.create(submitData);
        toastSuccess('تم إنشاء العميل بنجاح');
      }
      router.push('/dashboard/clients');
    } catch (error) {
      console.error('Error saving client:', error);
      toastError('فشل حفظ العميل');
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
      
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Client Details Section */}
        <div className="bg-white shadow rounded-lg p-6 space-y-6">
          <h2 className="text-xl font-semibold text-gray-900 border-b pb-2">Client Details</h2>
          <div className="grid grid-cols-1 gap-6">
            <div className="space-y-4">
              <label className="block text-sm font-medium text-gray-700">Name *</label>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">English *</label>
                  <input 
                    {...register('name.en')} 
                    className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 text-gray-900" 
                    placeholder="Client Name (English)"
                  />
                  {errors.name?.en && <p className="mt-1 text-sm text-red-600">{errors.name.en.message}</p>}
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">العربية *</label>
                  <input 
                    {...register('name.ar')} 
                    dir="rtl"
                    className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 text-gray-900" 
                    placeholder="اسم العميل (عربي)"
                  />
                  {errors.name?.ar && <p className="mt-1 text-sm text-red-600">{errors.name.ar.message}</p>}
                </div>
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700">Logo URL *</label>
              <div className="flex gap-2">
                <input 
                  {...register('logo')} 
                  type="url" 
                  className="flex-1 mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 text-gray-900" 
                />
                <div className="mt-1">
                  <ImageUploadButton
                    onUploadComplete={(url) => setValue('logo', url)}
                  />
                </div>
              </div>
              {errors.logo && <p className="mt-1 text-sm text-red-600">{errors.logo.message}</p>}
            </div>
            
            <div className="space-y-4">
              <label className="block text-sm font-medium text-gray-700">Description</label>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">English</label>
                  <textarea 
                    {...register('description.en')} 
                    rows={4} 
                    className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 text-gray-900" 
                    placeholder="Client Description (English)"
                  />
                  {errors.description?.en && <p className="mt-1 text-sm text-red-600">{errors.description.en.message}</p>}
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">العربية</label>
                  <textarea 
                    {...register('description.ar')} 
                    dir="rtl"
                    rows={4} 
                    className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500 text-gray-900" 
                    placeholder="وصف العميل (عربي)"
                  />
                  {errors.description?.ar && <p className="mt-1 text-sm text-red-600">{errors.description.ar.message}</p>}
                </div>
              </div>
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
        </div>

        {/* Services We Provide Section */}
        {isEdit && (
          <div className="bg-white shadow rounded-lg p-6 space-y-6">
            <div className="flex justify-between items-center border-b pb-2">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">Services We Provide</h2>
                <p className="text-sm text-gray-500 mt-1">اختر المشاريع والميزات التي تظهر في صفحة العميل</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!showProjectSelector && allClientProjects.length === 0 && !loadingProjects) {
                    fetchClientProjects();
                  }
                  setShowProjectSelector(!showProjectSelector);
                }}
                className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 text-sm"
              >
                <Plus className="h-4 w-4 mr-2" />
                Select Projects
              </button>
            </div>

            {/* Project Selector Dropdown */}
            {showProjectSelector && (
              <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                <div className="flex justify-between items-center mb-3">
                  <h3 className="font-medium text-gray-900">Select a Project</h3>
                  <button
                    type="button"
                    onClick={() => setShowProjectSelector(false)}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                {loadingProjects ? (
                  <div className="flex items-center justify-center py-4">
                    <div className="inline-block h-5 w-5 animate-spin rounded-full border-4 border-solid border-indigo-600 border-r-transparent"></div>
                  </div>
                ) : allClientProjects.length === 0 ? (
                  <div className="text-sm text-gray-500 text-center py-4">
                    <p>No projects found for this client.</p>
                    <p className="text-xs mt-2 text-gray-400">
                      Make sure projects are published and assigned to this client.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {allClientProjects
                      .filter(project => {
                        const projectId = project._id || project.id;
                        return !selectedProjects.has(projectId);
                      })
                      .map((project) => {
                        const projectId = project._id || project.id;
                        const projectFeatures = project.features || [];
                        return (
                          <button
                            key={projectId}
                            type="button"
                            onClick={() => addProject(project)}
                            className="w-full flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-white hover:border-indigo-300 transition-colors text-left"
                          >
                            <div className="relative h-12 w-12 shrink-0">
                              <SmartImage
                                src={project.image}
                                alt={project.name}
                                fill
                                className="object-cover rounded"
                                unoptimized
                              />
                            </div>
                            <div className="flex-1">
                              <h4 className="font-medium text-gray-900">{project.name}</h4>
                              <p className="text-xs text-gray-500">
                                {projectFeatures.length} feature{projectFeatures.length !== 1 ? 's' : ''}
                              </p>
                            </div>
                            <Plus className="h-5 w-5 text-indigo-600" />
                          </button>
                        );
                      })}
                    {allClientProjects.filter(project => {
                      const projectId = project._id || project.id;
                      return !selectedProjects.has(projectId);
                    }).length === 0 && (
                      <p className="text-sm text-gray-500 text-center py-2">
                        All projects have been selected.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Selected Projects */}
            {selectedProjects.size > 0 ? (
              <div className="space-y-4">
                {Array.from(selectedProjects.values()).map((project) => {
                  const projectId = project._id || project.id;
                  const isExpanded = expandedProjects.has(projectId);
                  const projectFeatures = project.features || [];
                  
                  return (
                    <div key={projectId} className="border border-gray-200 rounded-lg overflow-hidden">
                      <div className="w-full flex items-center justify-between p-4 bg-gray-50">
                        <button
                          type="button"
                          onClick={() => toggleProject(projectId)}
                          className="flex-1 flex items-center justify-between"
                        >
                          <div className="flex items-center gap-4">
                            <div className="relative h-16 w-16 shrink-0">
                              <SmartImage
                                src={project.image}
                                alt={project.name}
                                fill
                                className="object-cover rounded"
                                unoptimized
                              />
                            </div>
                            <div className="text-left">
                              <h3 className="font-medium text-gray-900">{project.name}</h3>
                              <p className="text-sm text-gray-500">
                                {projectFeatures.length} feature{projectFeatures.length !== 1 ? 's' : ''}
                              </p>
                            </div>
                          </div>
                          {isExpanded ? (
                            <ChevronUp className="h-5 w-5 text-gray-500" />
                          ) : (
                            <ChevronDown className="h-5 w-5 text-gray-500" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => removeProject(projectId)}
                          className="ml-4 p-2 text-red-600 hover:bg-red-50 rounded transition-colors"
                          title="Remove project"
                        >
                          <X className="h-5 w-5" />
                        </button>
                      </div>

                      {isExpanded && projectFeatures.length > 0 && (
                        <div className="p-4 space-y-3 border-t border-gray-200">
                          {projectFeatures.map((feature, featureIndex) => {
                            const isSelected = isFeatureSelected(projectId, featureIndex);
                            const mediaCount = feature.media?.length || 0;
                            
                            return (
                              <div
                                key={featureIndex}
                                className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                                  isSelected
                                    ? 'border-indigo-500 bg-indigo-50'
                                    : 'border-gray-200 hover:border-gray-300'
                                }`}
                                onClick={() => toggleFeature(projectId, featureIndex, feature)}
                              >
                                <div className="flex items-start justify-between">
                                  <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-2">
                                      <input
                                        type="checkbox"
                                        checked={isSelected}
                                        onChange={() => toggleFeature(projectId, featureIndex, feature)}
                                        className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                                      />
                                      <span className="font-medium text-gray-900">{feature.category}</span>
                                      <span className="text-xs text-gray-500">
                                        ({feature.type === 'gallery' ? 'Images' : feature.type === 'video' ? 'Videos' : feature.type})
                                      </span>
                                    </div>
                                    {mediaCount > 0 && (
                                      <div className="grid grid-cols-4 gap-2 mt-3">
                                        {feature.media?.slice(0, 4).map((media, mediaIndex) => (
                                          <div key={mediaIndex} className="relative h-16 w-full">
                                            {media.type === 'image' || media.type === 'gallery' ? (
                                              <SmartImage
                                                src={media.url}
                                                alt={`${feature.category} ${mediaIndex + 1}`}
                                                fill
                                                className="object-cover rounded"
                                                unoptimized
                                              />
                                            ) : (
                                              <div className="w-full h-full bg-gray-200 rounded flex items-center justify-center">
                                                <span className="text-xs text-gray-500">Video</span>
                                              </div>
                                            )}
                                          </div>
                                        ))}
                                        {mediaCount > 4 && (
                                          <div className="relative h-16 w-full bg-gray-100 rounded flex items-center justify-center">
                                            <span className="text-xs text-gray-500">+{mediaCount - 4}</span>
                                          </div>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-gray-500 text-center py-8">
                Click &quot;Select Projects&quot; to choose projects and their features.
              </p>
            )}

            {selectedFeatures.size > 0 && (
              <div className="mt-4 p-4 bg-indigo-50 rounded-lg">
                <p className="text-sm font-medium text-indigo-900">
                  {selectedFeatures.size} feature{selectedFeatures.size !== 1 ? 's' : ''} selected
                </p>
              </div>
            )}
          </div>
        )}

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
    </div>
  );
}
