'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { teamService } from '@/lib/api-services';
import { useForm, useFieldArray, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, X, Trash2, Check } from 'lucide-react';
import { toastError, toastSuccess } from '@/lib/toast';
import ImageUploadButton from '@/components/ImageUploadButton';

const socialMediaSchema = z.object({
  platform: z.string().min(1, 'Platform is required'),
  url: z.string().url('Must be a valid URL'),
});

const skillSchema = z.object({
  name: z.string().min(1, 'Skill name is required'),
  percentage: z.number().min(0).max(100, 'Percentage must be between 0 and 100'),
});

const multilingualTextSchema = z.object({
  en: z.string().min(1, 'English text is required'),
  ar: z.string().min(1, 'Arabic text is required'),
});

const teamSchema = z.object({
  name: multilingualTextSchema,
  position: multilingualTextSchema,
  image: z.string().url('Must be a valid URL'),
  bio: multilingualTextSchema.optional(),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  socialMedia: z.array(socialMediaSchema).optional(),
  skills: z.array(skillSchema).optional(),
  isActive: z.boolean().optional(),
  order: z.number().min(0).optional(),
});

type TeamForm = z.infer<typeof teamSchema>;

// قائمة بمنصات السوشيال ميديا الشائعة
const SOCIAL_MEDIA_PLATFORMS = [
  'LinkedIn',
  'Twitter',
  'GitHub',
  'Facebook',
  'Instagram',
  'YouTube',
  'Behance',
  'Dribbble',
  'Medium',
  'Pinterest',
  'TikTok',
  'Snapchat',
  'Discord',
  'Telegram',
  'WhatsApp',
  'Other',
];

export default function TeamFormPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const isEdit = id !== 'new';
  const [showPlatformSelector, setShowPlatformSelector] = useState(false);
  const [savedSocialMedia, setSavedSocialMedia] = useState<Set<number>>(new Set());
  const [savedSkills, setSavedSkills] = useState<Set<number>>(new Set());

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    control,
  } = useForm<TeamForm>({
    resolver: zodResolver(teamSchema),
    defaultValues: {
      isActive: true,
      order: 0,
      socialMedia: [],
      skills: [],
    },
  });

  const { fields: socialMediaFields, append: appendSocialMedia, remove: removeSocialMedia } = useFieldArray({
    control,
    name: 'socialMedia',
  });

  const { fields: skillFields, append: appendSkill, remove: removeSkill } = useFieldArray({
    control,
    name: 'skills',
  });

  const watchedSocialMediaRaw = useWatch({
    control,
    name: 'socialMedia',
    defaultValue: [],
  });

  const watchedSocialMedia = useMemo(() => {
    return watchedSocialMediaRaw || [];
  }, [watchedSocialMediaRaw]);

  // حساب المنصات المتاحة (المنصات التي لم يتم إضافتها بعد)
  const availablePlatforms = useMemo(() => {
    const usedPlatforms = watchedSocialMedia.map((sm: { platform: string; url: string }) => sm.platform);
    return SOCIAL_MEDIA_PLATFORMS.filter((platform) => !usedPlatforms.includes(platform));
  }, [watchedSocialMedia]);

  const fetchMember = useCallback(async () => {
    try {
      const member = await teamService.getById(id);
      
      // تحويل البيانات القديمة (linkedin, twitter) إلى تنسيق جديد إذا كانت موجودة
      const socialMedia: Array<{ platform: string; url: string }> = [];
      
      if (member.linkedin) {
        socialMedia.push({ platform: 'LinkedIn', url: member.linkedin });
      }
      if (member.twitter) {
        socialMedia.push({ platform: 'Twitter', url: member.twitter });
      }
      if (member.socialMedia && Array.isArray(member.socialMedia)) {
        socialMedia.push(...member.socialMedia);
      }

      // تعيين القيم
      Object.keys(member).forEach((key) => {
        if (key === 'socialMedia') {
          setValue('socialMedia', socialMedia.length > 0 ? socialMedia : []);
        } else if (key === 'skills') {
          setValue('skills', member.skills && Array.isArray(member.skills) ? member.skills : []);
        } else if (key === 'name' || key === 'position' || key === 'bio') {
          // Handle multilingual fields
          const value = member[key];
          if (typeof value === 'object' && value !== null && ('en' in value || 'ar' in value)) {
            setValue(key as keyof TeamForm, value as { en: string; ar: string });
          } else if (typeof value === 'string') {
            setValue(key as keyof TeamForm, { en: value, ar: value } as any);
          }
        } else if (key !== 'linkedin' && key !== 'twitter') {
          setValue(key as keyof TeamForm, member[key]);
        }
      });
      
      if (socialMedia.length > 0) {
        setValue('socialMedia', socialMedia);
        // تعيين جميع العناصر كمحفوظة عند التحميل
        setSavedSocialMedia(new Set(socialMedia.map((_: unknown, idx: number) => idx)));
      }
      
      // تعيين المهارات كمحفوظة عند التحميل
      if (member.skills && Array.isArray(member.skills) && member.skills.length > 0) {
        setSavedSkills(new Set(member.skills.map((_: unknown, idx: number) => idx)));
      }
    } catch (error) {
      console.error('Error fetching team member:', error);
      router.push('/dashboard/team');
    }
  }, [id, router, setValue]);

  useEffect(() => {
    if (isEdit) {
      fetchMember();
    }
  }, [isEdit, fetchMember]);

  const handleAddSocialMedia = (platform: string) => {
    appendSocialMedia({
      platform,
      url: '',
    });
    setShowPlatformSelector(false);
  };

  const handleSaveSocialMedia = async (index: number) => {
    const socialMedia = watch('socialMedia') || [];
    const item = socialMedia[index];
    
    if (!item?.platform || !item?.url) {
      toastError('يرجى ملء المنصة والرابط');
      return;
    }

    // التحقق من صحة URL
    try {
      new URL(item.url);
    } catch {
      toastError('يرجى إدخال رابط صحيح');
      return;
    }

    // حفظ العنصر (إضافة إلى القائمة المحفوظة)
    setSavedSocialMedia((prev) => new Set([...prev, index]));
    
    // إذا كان في وضع التعديل، حفظ فوري في الـ backend
    if (isEdit && id !== 'new') {
      try {
        const currentData = watch();
        const cleanedData = {
          ...currentData,
          socialMedia: currentData.socialMedia?.filter((sm: { platform: string; url: string }) => sm.platform && sm.url) || [],
        };
        await teamService.update(id, cleanedData);
        toastSuccess('تم حفظ وسائل التواصل الاجتماعي بنجاح');
      } catch (error) {
        console.error('Error saving social media:', error);
        toastError('فشل حفظ وسائل التواصل الاجتماعي');
      }
    }
  };

  const handleAddSkill = () => {
    appendSkill({
      name: '',
      percentage: 0,
    });
  };

  const handleSaveSkill = async (index: number) => {
    const skills = watch('skills') || [];
    const skill = skills[index];
    
    if (!skill?.name || skill.percentage < 0 || skill.percentage > 100) {
      toastError('يرجى ملء اسم المهارة والنسبة (0-100)');
      return;
    }

    // حفظ العنصر (إضافة إلى القائمة المحفوظة)
    setSavedSkills((prev) => new Set([...prev, index]));
    
    // إذا كان في وضع التعديل، حفظ فوري في الـ backend
    if (isEdit && id !== 'new') {
      try {
        const currentData = watch();
        const cleanedData = {
          ...currentData,
          skills: currentData.skills?.filter((s: { name: string; percentage: number }) => s.name && s.percentage >= 0) || [],
        };
        await teamService.update(id, cleanedData);
        toastSuccess('تم حفظ المهارة بنجاح');
      } catch (error) {
        console.error('Error saving skill:', error);
        toastError('فشل حفظ المهارة');
      }
    }
  };

  const onSubmit = async (data: TeamForm) => {
    try {
      // إزالة الحقول الفارغة من socialMedia و skills
      const cleanedData = {
        ...data,
        socialMedia: data.socialMedia?.filter((sm) => sm.platform && sm.url) || [],
        skills: data.skills?.filter((skill) => skill.name && skill.percentage >= 0) || [],
      };

      if (isEdit) {
        await teamService.update(id, cleanedData);
        toastSuccess('تم تحديث عضو الفريق بنجاح');
      } else {
        await teamService.create(cleanedData);
        toastSuccess('تم إنشاء عضو الفريق بنجاح');
      }
      router.push('/dashboard/team');
    } catch (error) {
      console.error('Error saving team member:', error);
      toastError('فشل حفظ عضو الفريق');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-900">{isEdit ? 'Edit Team Member' : 'New Team Member'}</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="bg-white shadow rounded-lg p-6 space-y-6">
        <div className="grid grid-cols-1 gap-6">
          <div className="space-y-4">
            <label className="block text-sm font-medium text-gray-700">Name *</label>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-gray-500 mb-1">English *</label>
                <input {...register('name.en')} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" placeholder="Name (English)" />
                {errors.name?.en && <p className="mt-1 text-sm text-red-600">{errors.name.en.message}</p>}
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">العربية *</label>
                <input {...register('name.ar')} dir="rtl" className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" placeholder="الاسم (عربي)" />
                {errors.name?.ar && <p className="mt-1 text-sm text-red-600">{errors.name.ar.message}</p>}
              </div>
            </div>
          </div>
          <div className="space-y-4">
            <label className="block text-sm font-medium text-gray-700">Position *</label>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-gray-500 mb-1">English *</label>
                <input {...register('position.en')} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" placeholder="Position (English)" />
                {errors.position?.en && <p className="mt-1 text-sm text-red-600">{errors.position.en.message}</p>}
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">العربية *</label>
                <input {...register('position.ar')} dir="rtl" className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" placeholder="المنصب (عربي)" />
                {errors.position?.ar && <p className="mt-1 text-sm text-red-600">{errors.position.ar.message}</p>}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-gray-700">Image URL *</label>
            <div className="flex gap-2">
              <input {...register('image')} type="url" className="flex-1 mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" />
              <div className="mt-1">
                <ImageUploadButton
                  onUploadComplete={(url) => setValue('image', url)}
                />
              </div>
            </div>
            {errors.image && <p className="mt-1 text-sm text-red-600">{errors.image.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Email</label>
            <input {...register('email')} type="email" className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Order</label>
            <input {...register('order', { valueAsNumber: true })} type="number" className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" />
          </div>
          <div className="flex items-center">
            <input {...register('isActive')} type="checkbox" className="h-4 w-4 text-indigo-600" />
            <label className="ml-2 block text-sm text-gray-700">Active</label>
          </div>
          <div className="space-y-4 sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700">Bio</label>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-gray-500 mb-1">English</label>
                <textarea {...register('bio.en')} rows={3} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" placeholder="Bio (English)" />
                {errors.bio?.en && <p className="mt-1 text-sm text-red-600">{errors.bio.en.message}</p>}
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">العربية</label>
                <textarea {...register('bio.ar')} dir="rtl" rows={3} className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900" placeholder="السيرة الذاتية (عربي)" />
                {errors.bio?.ar && <p className="mt-1 text-sm text-red-600">{errors.bio.ar.message}</p>}
              </div>
            </div>
          </div>
          </div>
        </div>

        {/* Social Media Section */}
        <div className="border-t pt-6 space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold text-gray-900">Social Media</h2>
            {!showPlatformSelector && availablePlatforms.length > 0 && (
              <button
                type="button"
                onClick={() => setShowPlatformSelector(true)}
                className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 text-sm"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Social Media
              </button>
            )}
          </div>

          {/* Platform Selector Slider */}
          {showPlatformSelector && availablePlatforms.length > 0 && (
            <div className="bg-gray-50 rounded-lg p-4 space-y-3">
              <div className="flex justify-between items-center">
                <p className="text-sm font-medium text-gray-700">Select Platform:</p>
                <button
                  type="button"
                  onClick={() => setShowPlatformSelector(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {availablePlatforms.map((platform) => (
                  <button
                    key={platform}
                    type="button"
                    onClick={() => handleAddSocialMedia(platform)}
                    className="px-4 py-2 bg-white border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 hover:border-indigo-500 hover:text-indigo-600 transition-colors"
                  >
                    {platform}
                  </button>
                ))}
              </div>
            </div>
          )}

          {availablePlatforms.length === 0 && socialMediaFields.length > 0 && (
            <p className="text-sm text-gray-500">All available platforms have been added.</p>
          )}

          {/* Social Media Inputs */}
          {socialMediaFields.length > 0 && (
            <div className="space-y-3">
              {socialMediaFields.map((field, index) => {
                const isSaved = savedSocialMedia.has(index);
                return (
                  <div key={field.id} className={`flex gap-3 items-start p-3 rounded-lg ${isSaved ? 'bg-green-50 border border-green-200' : 'bg-gray-50 border border-gray-200'}`}>
                    <div className="flex-1">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        {watchedSocialMedia[index]?.platform || 'Platform'} URL
                        {isSaved && (
                          <span className="ml-2 text-green-600 text-xs flex items-center gap-1">
                            <Check className="h-3 w-3" />
                            Saved
                          </span>
                        )}
                      </label>
                      <div className="flex gap-2">
                        <input
                          {...register(`socialMedia.${index}.platform`)}
                          type="text"
                          value={watchedSocialMedia[index]?.platform || ''}
                          readOnly
                          className="w-32 rounded-md border border-gray-300 px-3 py-2 bg-gray-50 text-gray-600 text-sm"
                        />
                        <input
                          {...register(`socialMedia.${index}.url`)}
                          type="url"
                          placeholder="Enter URL"
                          disabled={isSaved}
                          className={`flex-1 rounded-md border border-gray-300 px-3 py-2 ${isSaved ? 'bg-gray-100 text-gray-500' : 'text-gray-900'}`}
                        />
                      </div>
                      {errors.socialMedia?.[index]?.url && (
                        <p className="mt-1 text-sm text-red-600">
                          {errors.socialMedia[index]?.url?.message}
                        </p>
                      )}
                    </div>
                    <div className="flex gap-2 mt-7">
                      {!isSaved && (
                        <button
                          type="button"
                          onClick={() => handleSaveSocialMedia(index)}
                          className="px-3 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 text-sm"
                          title="Save"
                        >
                          Save
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          removeSocialMedia(index);
                          setSavedSocialMedia((prev) => {
                            const newSet = new Set(prev);
                            newSet.delete(index);
                            // تحديث الفهارس بعد الحذف
                            const updated = new Set<number>();
                            newSet.forEach((idx) => {
                              if (idx < index) updated.add(idx);
                              else if (idx > index) updated.add(idx - 1);
                            });
                            return updated;
                          });
                        }}
                        className="text-red-600 hover:text-red-800"
                        title="Remove"
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {socialMediaFields.length === 0 && (
            <p className="text-sm text-gray-500 text-center py-4">
              No social media accounts added yet. Click &quot;Add Social Media&quot; to add one.
            </p>
          )}
        </div>

        {/* Skills Section */}
        <div className="border-t pt-6 space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold text-gray-900">Skills</h2>
            <button
              type="button"
              onClick={handleAddSkill}
              className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 text-sm"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Skill
            </button>
          </div>

          {/* Skills Inputs */}
          {skillFields.length > 0 && (
            <div className="space-y-3">
              {skillFields.map((field, index) => {
                const isSaved = savedSkills.has(index);
                return (
                  <div key={field.id} className={`flex gap-3 items-start p-3 rounded-lg ${isSaved ? 'bg-green-50 border border-green-200' : 'bg-gray-50 border border-gray-200'}`}>
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Skill Name *
                          {isSaved && (
                            <span className="ml-2 text-green-600 text-xs flex items-center gap-1">
                              <Check className="h-3 w-3" />
                              Saved
                            </span>
                          )}
                        </label>
                        <input
                          {...register(`skills.${index}.name`)}
                          type="text"
                          placeholder="e.g., JavaScript, Design, Marketing"
                          disabled={isSaved}
                          className={`w-full rounded-md border border-gray-300 px-3 py-2 ${isSaved ? 'bg-gray-100 text-gray-500' : 'text-gray-900'}`}
                        />
                        {errors.skills?.[index]?.name && (
                          <p className="mt-1 text-sm text-red-600">
                            {errors.skills[index]?.name?.message}
                          </p>
                        )}
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Percentage (%) *
                        </label>
                        <div className="flex gap-2 items-center">
                          <input
                            {...register(`skills.${index}.percentage`, { valueAsNumber: true })}
                            type="number"
                            min="0"
                            max="100"
                            placeholder="0-100"
                            disabled={isSaved}
                            className={`flex-1 rounded-md border border-gray-300 px-3 py-2 ${isSaved ? 'bg-gray-100 text-gray-500' : 'text-gray-900'}`}
                          />
                          <span className="text-sm text-gray-500">%</span>
                        </div>
                        {errors.skills?.[index]?.percentage && (
                          <p className="mt-1 text-sm text-red-600">
                            {errors.skills[index]?.percentage?.message}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2 mt-7">
                      {!isSaved && (
                        <button
                          type="button"
                          onClick={() => handleSaveSkill(index)}
                          className="px-3 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 text-sm"
                          title="Save"
                        >
                          Save
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          removeSkill(index);
                          setSavedSkills((prev) => {
                            const newSet = new Set(prev);
                            newSet.delete(index);
                            // تحديث الفهارس بعد الحذف
                            const updated = new Set<number>();
                            newSet.forEach((idx) => {
                              if (idx < index) updated.add(idx);
                              else if (idx > index) updated.add(idx - 1);
                            });
                            return updated;
                          });
                        }}
                        className="text-red-600 hover:text-red-800"
                        title="Remove"
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {skillFields.length === 0 && (
            <p className="text-sm text-gray-500 text-center py-4">
              No skills added yet. Click &quot;Add Skill&quot; to add one.
            </p>
          )}
        </div>

        <div className="flex justify-end space-x-3 pt-4 border-t">
          <button type="button" onClick={() => router.push('/dashboard/team')} className="px-4 py-2 border rounded-md">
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

