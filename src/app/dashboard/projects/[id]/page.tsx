'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { projectsService, clientsService, servicesService, teamService } from '@/lib/api-services';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Trash2, X } from 'lucide-react';

const projectFeatureSchema = z.object({
  category: z.string().min(1, 'Category is required'),
  type: z.enum(['image', 'video']),
  count: z.number().min(1, 'Count must be at least 1'),
  mediaUrls: z.array(z.string().url('Must be a valid URL')),
});

const projectSchema = z.object({
  name: z.string().min(1, 'Title is required'),
  subtitle: z.string().optional(),
  category: z.string().min(1, 'Category is required'),
  image: z.string().url('Must be a valid URL'),
  description: z.string().min(1, 'Description is required'),
  client: z.string().min(1, 'Client is required'),
  date: z.string().min(1, 'Date is required'),
  country: z.string().min(1, 'Country is required'),
  team: z.array(z.string()).optional(),
  specializations: z.array(z.string()).optional(),
  features: z.array(projectFeatureSchema).optional(),
  isPublished: z.boolean().optional(),
  order: z.number().min(0).optional(),
});

type ProjectForm = z.infer<typeof projectSchema>;

interface Client {
  _id: string;
  name: string;
}

interface TeamMember {
  _id: string;
  name: string;
  position: string;
}

const PROJECT_FEATURE_CATEGORIES = [
  'Creative Design',
  'Motion Graphics',
  'Video Branding',
  'Social Management',
  'Interior - Luxury Living',
  'UI/UX design',
];

const SPECIALIZATION_OPTIONS: string[] = [];

export default function ProjectFormPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const isEdit = id !== 'new';
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [clients, setClients] = useState<Client[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [showNewCategoryInput, setShowNewCategoryInput] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [customSpecializations, setCustomSpecializations] = useState<string[]>([]);
  const [newSpecializationInput, setNewSpecializationInput] = useState('');
  const [showNewSpecializationInput, setShowNewSpecializationInput] = useState(false);
  const [showTeamPositions, setShowTeamPositions] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    control,
  } = useForm<ProjectForm>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      team: [],
      specializations: [],
      features: [],
      isPublished: true,
      order: 0,
    },
  });

  const { fields: featureFields, append: appendFeature, remove: removeFeature } = useFieldArray({
    control,
    name: 'features',
  });

  const watchedFeatures = watch('features');

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (isEdit) {
      fetchProject();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isEdit]);



  const fetchInitialData = async () => {
    try {
      setLoadingData(true);
      const [clientsData, categoriesData, teamData] = await Promise.all([
        clientsService.getAll(),
        servicesService.getCategories(),
        teamService.getAll().catch(() => []),
      ]);
      setClients(Array.isArray(clientsData) ? clientsData : []);
      setCategories(Array.isArray(categoriesData) ? categoriesData : []);
      setTeamMembers(Array.isArray(teamData) ? teamData : []);
    } catch (error) {
      console.error('Error fetching initial data:', error);
    } finally {
      setLoadingData(false);
    }
  };

  const fetchProject = async () => {
    try {
      setLoading(true);
      const project = await projectsService.getById(id);
      
      // Transform features if they exist
      const transformedFeatures = project.features?.map((feature: {
        category: string;
        type: string;
        media?: Array<{ url: string }>;
      }) => ({
        category: feature.category,
        type: feature.type === 'gallery' ? 'image' : feature.type,
        count: feature.media?.length || 0,
        mediaUrls: feature.media?.map((m) => m.url) || [],
      })) || [];

      Object.keys(project).forEach((key) => {
        if (key === 'features') {
          setValue('features', transformedFeatures);
        } else if (key === 'client' && typeof project[key] === 'object' && project[key]?._id) {
          setValue(key as keyof ProjectForm, project[key]._id);
        } else if (key !== 'service') {
          setValue(key as keyof ProjectForm, project[key]);
        }
      });

      // استخراج التخصصات المخصصة من البيانات المحملة
      // بما أن SPECIALIZATION_OPTIONS فارغة الآن، كل التخصصات تعتبر مخصصة
      // نحفظ جميع التخصصات في customSpecializations حتى تظهر في Category
      if (project.specializations && Array.isArray(project.specializations) && project.specializations.length > 0) {
        // استخدام setTimeout لضمان تحديث state بعد setValue
        const specs = project.specializations as string[];
        setTimeout(() => {
          setCustomSpecializations([...new Set(specs)]);
        }, 100);
      }
    } catch (error) {
      console.error('Error fetching project:', error);
      alert('Failed to load project');
      router.push('/dashboard/projects');
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (data: ProjectForm) => {
    try {
      setSaving(true);
      
      // Transform features for backend and remove service field (it will be created automatically from category)
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { service, ...projectData } = data as ProjectForm & { service?: string };
      const transformedData = {
        ...projectData,
        features: data.features?.map((feature) => ({
          category: feature.category,
          type: feature.type,
          media: feature.mediaUrls.map((url, index) => ({
            type: feature.type,
            url,
            order: index,
          })),
          order: 0,
        })),
      };

      if (isEdit) {
        await projectsService.update(id, transformedData);
      } else {
        await projectsService.create(transformedData);
      }
      router.push('/dashboard/projects');
    } catch (error) {
      console.error('Error saving project:', error);
      alert('Failed to save project');
    } finally {
      setSaving(false);
    }
  };

  const handleAddFeature = () => {
    appendFeature({
      category: '',
      type: 'image',
      count: 1,
      mediaUrls: [''],
    });
  };

  const handleFeatureCountChange = (index: number, count: number) => {
    const currentFeature = watchedFeatures?.[index];
    if (currentFeature) {
      const newMediaUrls = Array(count).fill('').map((_, i) => currentFeature.mediaUrls[i] || '');
      setValue(`features.${index}.count`, count);
      setValue(`features.${index}.mediaUrls`, newMediaUrls);
    }
  };

  const handleSpecializationToggle = (spec: string) => {
    const currentSpecs = watch('specializations') || [];
    const newSpecs = currentSpecs.includes(spec)
      ? currentSpecs.filter((s) => s !== spec)
      : [...currentSpecs, spec];
    setValue('specializations', newSpecs);
  };

  const handleAddCustomSpecialization = () => {
    const trimmed = newSpecializationInput.trim();
    if (trimmed && !allSpecializations.includes(trimmed)) {
      const updatedCustomSpecs = [...customSpecializations, trimmed];
      setCustomSpecializations(updatedCustomSpecs);
      // إضافة التخصص تلقائياً للقائمة المختارة
      const currentSpecs = watch('specializations') || [];
      setValue('specializations', [...currentSpecs, trimmed]);
      setNewSpecializationInput('');
      setShowNewSpecializationInput(false);
    }
  };

  const handleAddFromTeamPosition = (position: string) => {
    if (position && !allSpecializations.includes(position)) {
      const updatedCustomSpecs = [...customSpecializations, position];
      setCustomSpecializations(updatedCustomSpecs);
      // إضافة التخصص تلقائياً للقائمة المختارة
      const currentSpecs = watch('specializations') || [];
      setValue('specializations', [...currentSpecs, position]);
      setShowTeamPositions(false);
    }
  };

  const handleRemoveCustomSpecialization = (spec: string) => {
    const updatedCustomSpecs = customSpecializations.filter(s => s !== spec);
    setCustomSpecializations(updatedCustomSpecs);
    // إزالة من القائمة المختارة أيضاً
    const currentSpecs = watch('specializations') || [];
    setValue('specializations', currentSpecs.filter(s => s !== spec));
  };

  // دمج التخصصات الثابتة مع المضافة ديناميكياً
  const allSpecializations = useMemo(() => {
    return [...SPECIALIZATION_OPTIONS, ...customSpecializations];
  }, [customSpecializations]);
  
  // دمج Categories الثابتة مع التخصصات المضافة وإزالة التكرارات
  const allFeatureCategories = useMemo(() => {
    const combined = [...PROJECT_FEATURE_CATEGORIES, ...customSpecializations];
    return [...new Set(combined)];
  }, [customSpecializations]);

  // استخراج positions فريدة من Team members
  const uniqueTeamPositions = Array.from(
    new Set(teamMembers.map(member => member.position).filter(Boolean))
  ).filter(position => !allSpecializations.includes(position));

  if (loading || loadingData) {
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
          {isEdit ? 'Edit Project' : 'New Project'}
        </h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Project Details Section */}
        <div className="bg-white shadow rounded-lg p-6 space-y-6">
          <h2 className="text-xl font-semibold text-gray-900 border-b pb-2">Project Details</h2>
          
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-gray-700">Title *</label>
              <input
                {...register('name')}
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
              />
              {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Sub Title</label>
              <input
                {...register('subtitle')}
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
              />
              {errors.subtitle && <p className="mt-1 text-sm text-red-600">{errors.subtitle.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Category *</label>
              {!showNewCategoryInput ? (
                <div className="space-y-2">
                  <select
                    {...register('category')}
                    className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                  >
                    <option value="">Select a category</option>
                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setShowNewCategoryInput(true)}
                    className="text-sm text-indigo-600 hover:text-indigo-800"
                  >
                    + Add new category
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <input
                    {...register('category')}
                    className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                    placeholder="Enter new category"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setShowNewCategoryInput(false);
                      setValue('category', '');
                    }}
                    className="text-sm text-gray-600 hover:text-gray-800"
                  >
                    Cancel
                  </button>
                </div>
              )}
              {errors.category && (
                <p className="mt-1 text-sm text-red-600">{errors.category.message}</p>
              )}
              <p className="mt-1 text-xs text-gray-500">
                A Service will be automatically created for this category if it doesn&apos;t exist
              </p>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700">Image URL *</label>
              <input
                {...register('image')}
                type="url"
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
              />
              {errors.image && <p className="mt-1 text-sm text-red-600">{errors.image.message}</p>}
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700">Description *</label>
              <textarea
                {...register('description')}
                rows={4}
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
              />
              {errors.description && (
                <p className="mt-1 text-sm text-red-600">{errors.description.message}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Client *</label>
              <select
                {...register('client')}
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
              >
                <option value="">Select a client</option>
                {clients.map((client) => (
                  <option key={client._id} value={client._id}>
                    {client.name}
                  </option>
                ))}
              </select>
              {errors.client && <p className="mt-1 text-sm text-red-600">{errors.client.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Date *</label>
              <input
                {...register('date')}
                type="date"
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
              />
              {errors.date && <p className="mt-1 text-sm text-red-600">{errors.date.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Country *</label>
              <input
                {...register('country')}
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
              />
              {errors.country && <p className="mt-1 text-sm text-red-600">{errors.country.message}</p>}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Order</label>
              <input
                {...register('order', { valueAsNumber: true })}
                type="number"
                min="0"
                className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
              />
            </div>

            <div className="flex items-center">
              <input
                {...register('isPublished')}
                type="checkbox"
                className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
              />
              <label className="ml-2 block text-sm text-gray-700">Published</label>
            </div>
          </div>
        </div>

        {/* Specializations Section */}
        <div className="bg-white shadow rounded-lg p-6 space-y-4">
          <h2 className="text-xl font-semibold text-gray-900 border-b pb-2">Specializations</h2>
          <p className="text-sm text-gray-600">Select the specializations used in this project</p>
          
          {/* القائمة الثابتة + المضافة */}
          <div className="flex flex-wrap gap-2">
            {allSpecializations.map((spec) => {
              const isSelected = watch('specializations')?.includes(spec);
              const isCustom = customSpecializations.includes(spec);
              return (
                <div key={spec} className="relative inline-flex">
                  <button
                    type="button"
                    onClick={() => handleSpecializationToggle(spec)}
                    className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                      isSelected
                        ? 'bg-indigo-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {spec}
                  </button>
                  {isCustom && (
                    <button
                      type="button"
                      onClick={() => handleRemoveCustomSpecialization(spec)}
                      className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                      title="Remove"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* أزرار الإضافة */}
          <div className="flex gap-2 flex-wrap">
            {!showNewSpecializationInput && !showTeamPositions && (
              <>
                <button
                  type="button"
                  onClick={() => setShowNewSpecializationInput(true)}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Custom Specialization
                </button>
                {uniqueTeamPositions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowTeamPositions(true)}
                    className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add from Team Positions
                  </button>
                )}
              </>
            )}

            {/* إدخال تخصص جديد يدوياً */}
            {showNewSpecializationInput && (
              <div className="flex gap-2 w-full">
                <input
                  type="text"
                  value={newSpecializationInput}
                  onChange={(e) => setNewSpecializationInput(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomSpecialization();
                    }
                  }}
                  placeholder="Enter new specialization"
                  className="flex-1 rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                />
                <button
                  type="button"
                  onClick={handleAddCustomSpecialization}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                >
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowNewSpecializationInput(false);
                    setNewSpecializationInput('');
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            )}

            {/* اختيار من Team Positions */}
            {showTeamPositions && (
              <div className="w-full space-y-2">
                <div className="flex flex-wrap gap-2">
                  {uniqueTeamPositions.map((position) => (
                    <button
                      key={position}
                      type="button"
                      onClick={() => handleAddFromTeamPosition(position)}
                      className="px-4 py-2 bg-blue-100 text-blue-700 rounded-md text-sm font-medium hover:bg-blue-200"
                    >
                      {position}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setShowTeamPositions(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 text-sm"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Project Features Section */}
        <div className="bg-white shadow rounded-lg p-6 space-y-6">
          <div className="flex justify-between items-center border-b pb-2">
            <h2 className="text-xl font-semibold text-gray-900">Project Features</h2>
            <button
              type="button"
              onClick={handleAddFeature}
              className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
            >
              <Plus className="h-5 w-5 mr-2" />
              Add Feature
            </button>
          </div>

          {featureFields.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-8">No features added yet. Click &quot;Add Feature&quot; to add one.</p>
          ) : (
            <div className="space-y-6">
              {featureFields.map((field, index) => (
                <div key={field.id} className="border border-gray-200 rounded-lg p-4 space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-medium text-gray-900">Feature {index + 1}</h3>
                    <button
                      type="button"
                      onClick={() => removeFeature(index)}
                      className="text-red-600 hover:text-red-800"
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Category *</label>
                      <select
                        {...register(`features.${index}.category`)}
                        className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                      >
                        <option value="">Select category</option>
                        {allFeatureCategories.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                      {errors.features?.[index]?.category && (
                        <p className="mt-1 text-sm text-red-600">
                          {errors.features[index]?.category?.message}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700">Type *</label>
                      <select
                        {...register(`features.${index}.type`)}
                        className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                      >
                        <option value="image">Images</option>
                        <option value="video">Videos</option>
                      </select>
                      {errors.features?.[index]?.type && (
                        <p className="mt-1 text-sm text-red-600">
                          {errors.features[index]?.type?.message}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Count {watchedFeatures?.[index]?.type ? `(${watchedFeatures[index].type === 'video' ? 'Videos' : 'Images'})` : ''} *
                      </label>
                      <input
                        {...register(`features.${index}.count`, { valueAsNumber: true })}
                        type="number"
                        min="1"
                        onChange={(e) => {
                          const count = parseInt(e.target.value) || 1;
                          handleFeatureCountChange(index, count);
                        }}
                        className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                      />
                      {errors.features?.[index]?.count && (
                        <p className="mt-1 text-sm text-red-600">
                          {errors.features[index]?.count?.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">
                      {watchedFeatures?.[index]?.type === 'video' ? 'Video URLs' : 'Image URLs'} *
                    </label>
                    {Array.from({ length: watchedFeatures?.[index]?.count || 0 }).map((_, urlIndex) => (
                      <div key={urlIndex} className="flex gap-2">
                        <input
                          {...register(`features.${index}.mediaUrls.${urlIndex}`)}
                          type="url"
                          placeholder={`${watchedFeatures?.[index]?.type === 'video' ? 'Video' : 'Image'} URL ${urlIndex + 1}`}
                          className="flex-1 rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-indigo-500"
                        />
                      </div>
                    ))}
                    {errors.features?.[index]?.mediaUrls && (
                      <p className="mt-1 text-sm text-red-600">
                        {errors.features[index]?.mediaUrls?.message}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end space-x-3">
          <button
            type="button"
            onClick={() => router.push('/dashboard/projects')}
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
