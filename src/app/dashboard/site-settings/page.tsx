'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Plus,
  RefreshCw,
  Save,
  X,
} from 'lucide-react';
import { siteSettingsService } from '@/lib/api-services';

type PageSection = {
  id: string;
  name?: string;
  visible?: boolean;
  order?: number;
  data?: Record<string, unknown>;
};

type PageConfig = {
  route: string;
  name: string;
  sections: PageSection[];
  staticContent?: Record<string, unknown>;
};

type SiteSettings = {
  pages: PageConfig[];
  staticContent?: Record<string, unknown>;
};

const defaultPages: PageConfig[] = [
  {
    route: '/',
    name: 'Home',
    sections: [
      { id: 'hero', name: 'Hero', visible: true, order: 0 },
      { id: 'gallery', name: 'Gallery', visible: true, order: 1 },
      { id: 'projects', name: 'Projects', visible: true, order: 2 },
      { id: 'leadership', name: 'Leadership', visible: true, order: 3 },
      { id: 'clients', name: 'Clients', visible: true, order: 4 },
    ],
  },
  {
    route: '/projects',
    name: 'Projects',
    sections: [{ id: 'projects', name: 'Projects', visible: true, order: 0 }],
  },
  {
    route: '/services',
    name: 'Services',
    sections: [{ id: 'services', name: 'Services', visible: true, order: 0 }],
  },
  {
    route: '/about',
    name: 'About Page',
    sections: [
      { id: 'hero', name: 'Hero', visible: true, order: 0 },
      { id: 'behindScenes', name: 'Behind the Scenes', visible: true, order: 1 },
      { id: 'testimonials', name: 'Testimonials', visible: true, order: 2 },
      { id: 'trustedClients', name: 'Trusted Clients', visible: true, order: 3 },
      { id: 'leadership', name: 'Leadership', visible: true, order: 4 },
      { id: 'milestones', name: 'Milestones', visible: true, order: 5 },
      { id: 'blog', name: 'Blog', visible: true, order: 6 },
    ],
  },
  {
    route: '/services/[id]',
    name: 'Service Details',
    sections: [
      { id: 'hero', name: 'Hero', visible: true, order: 0 },
      { id: 'clientCategories', name: 'Client Categories', visible: true, order: 1 },
      { id: 'specialClients', name: 'Special Clients', visible: true, order: 2 },
      { id: 'registerForm', name: 'Register Form', visible: true, order: 3 },
    ],
  },
  {
    route: '/projects/[id]',
    name: 'Project Details',
    sections: [
      { id: 'hero', name: 'Hero', visible: true, order: 0 },
      { id: 'projectFeatures', name: 'Project Features', visible: true, order: 1 },
      { id: 'otherProjects', name: 'Other Projects', visible: true, order: 2 },
    ],
  },
  {
    route: '/clients/[id]',
    name: 'Client Details',
    sections: [
      { id: 'hero', name: 'Hero', visible: true, order: 0 },
      { id: 'clientDetails', name: 'Client Details', visible: true, order: 1 },
      { id: 'stories', name: 'Stories', visible: true, order: 2 },
      { id: 'services', name: 'Services', visible: true, order: 3 },
      { id: 'registerForm', name: 'Register Form', visible: true, order: 4 },
    ],
  },
  {
    route: '/contact',
    name: 'Contact',
    sections: [
      { id: 'hero', name: 'Hero', visible: true, order: 0 },
      { id: 'intro', name: 'Intro', visible: true, order: 1 },
      { id: 'contactForm', name: 'Contact Form', visible: true, order: 2 },
      { id: 'contactInfo', name: 'Contact Info', visible: true, order: 3 },
      { id: 'offices', name: 'Offices', visible: true, order: 4 },
      { id: 'map', name: 'Map', visible: true, order: 5 },
    ],
  },
  {
    route: '/blog',
    name: 'Blog',
    sections: [
      { id: 'hero', name: 'Hero', visible: true, order: 0 },
      { id: 'blogContent', name: 'Blog Content', visible: true, order: 1 },
    ],
  },
  {
    route: '/blog/[id]',
    name: 'Blog Post',
    sections: [
      { id: 'hero', name: 'Hero', visible: true, order: 0 },
      { id: 'postContent', name: 'Post Content', visible: true, order: 1 },
      { id: 'quote', name: 'Quote', visible: true, order: 2 },
      { id: 'socialShare', name: 'Social Share', visible: true, order: 3 },
      { id: 'sidebar', name: 'Sidebar (Similar Posts)', visible: true, order: 4 },
      { id: 'relatedProjects', name: 'Related Projects', visible: true, order: 5 },
    ],
  },
];

const normalizePages = (pages?: PageConfig[]): PageConfig[] => {
  const byRoute: Record<string, PageConfig> = {};

  // أولاً: سجّل صفحات الديفولت كأساس
  defaultPages.forEach((page) => {
    const safePage: PageConfig = {
      route: page.route,
      name: page.name,
      sections: [...(page.sections || [])]
        .map((s, idx) => ({
          id: s.id,
          name: s.name,
          visible: s.visible !== false,
          order: typeof s.order === 'number' ? s.order : idx,
          data: s.data,
        }))
        .sort((a, b) => (a.order || 0) - (b.order || 0)),
      staticContent: page.staticContent || {},
    };
    byRoute[safePage.route] = safePage;
  });

  // ثانياً: دمج إعدادات السيرفر مع الديفولت
  (pages || []).forEach((page) => {
    const base = byRoute[page.route];
    const hasCustomSections = Array.isArray(page.sections) && page.sections.length > 0;

    const sectionsSource = hasCustomSections ? page.sections! : base?.sections || page.sections || [];

    const safePage: PageConfig = {
      route: page.route,
      name: page.name || base?.name || page.route,
      sections: [...(sectionsSource || [])]
        .map((s, idx) => ({
          id: s.id,
          name: s.name,
          visible: s.visible !== false,
          order: typeof s.order === 'number' ? s.order : idx,
          data: s.data,
        }))
        .sort((a, b) => (a.order || 0) - (b.order || 0)),
      staticContent: { ...(base?.staticContent || {}), ...(page.staticContent || {}) },
    };

    byRoute[safePage.route] = safePage;
  });

  return Object.values(byRoute);
};

export default function SiteSettingsPage() {
  const [settings, setSettings] = useState<SiteSettings>({ pages: defaultPages });
  const [selectedRoute, setSelectedRoute] = useState<string>('/');
  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [previewBase, setPreviewBase] = useState<string>(
    process.env.NEXT_PUBLIC_PREVIEW_URL || 'http://localhost:3000',
  );
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const currentPage = useMemo(() => {
    return settings.pages.find((p) => p.route === selectedRoute) || settings.pages[0];
  }, [settings.pages, selectedRoute]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await siteSettingsService.get();
        setSettings({
          pages: normalizePages(data?.pages),
          staticContent: data?.staticContent || {},
        });
      } catch (error) {
        console.warn('Failed to load site settings, using defaults', error);
        setSettings({ pages: normalizePages(), staticContent: {} });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const buildPayload = (data: SiteSettings): SiteSettings => ({
    ...data,
    pages: data.pages.map((p) => ({
      ...p,
      sections: [...(p.sections || [])].sort((a, b) => (a.order ?? 999) - (b.order ?? 999)),
    })),
  });

  const persist = async (data: SiteSettings) => {
    setSaving(true);
    try {
      const payload = buildPayload(data);
      await siteSettingsService.update(payload as unknown as Record<string, unknown>);
    } catch (error) {
      console.error('Auto-save failed', error);
    } finally {
      setSaving(false);
    }
  };

  // Listen for updates from iframe (contentUpdate/mediaUpdate)
  useEffect(() => {
    const handler = (event: MessageEvent) => {
      if (!event.data || !currentPage) return;
      const { type, selector, contentKey, text, html, src } = event.data;
      const key = contentKey || selector;
      if (type === 'contentUpdate' || type === 'mediaUpdate') {
        // Check if it's a global key (footer.*, navbar.*)
        const isGlobalKey = key.startsWith('footer.') || key.startsWith('navbar.');
        
        setSettings((prev) => {
          let next: SiteSettings;
          
          if (isGlobalKey) {
            // Save to global staticContent
            const globalStaticContent = { ...(prev.staticContent || {}) };
            if (type === 'contentUpdate') {
              globalStaticContent[key] = { text, html };
            } else if (type === 'mediaUpdate') {
              globalStaticContent[key] = { src, html };
            }
            next = { ...prev, staticContent: globalStaticContent };
          } else {
            // Save to page-specific staticContent
            const pages = prev.pages.map((p) => {
              if (p.route !== currentPage.route) return p;
              const staticContent = { ...(p.staticContent || {}) };
              if (type === 'contentUpdate') {
                staticContent[key] = { text, html };
              } else if (type === 'mediaUpdate') {
                staticContent[key] = { src, html };
              }
              return { ...p, staticContent };
            });
            next = { ...prev, pages };
          }
          
          // Auto-persist on each change
          persist(next);
          return next;
        });
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [currentPage]);

  const updateSections = (updater: (sections: PageSection[]) => PageSection[]) => {
    if (!currentPage) return;
    setSettings((prev) => ({
      ...prev,
      pages: prev.pages.map((p) =>
        p.route === currentPage.route ? { ...p, sections: updater(p.sections || []) } : p,
      ),
    }));
  };

  const handleToggleVisibility = (id: string) => {
    updateSections((sections) =>
      sections.map((s) => (s.id === id ? { ...s, visible: !s.visible } : s)),
    );
  };

  const handleMove = (id: string, direction: 'up' | 'down') => {
    updateSections((sections) => {
      const sorted = [...sections].sort((a, b) => (a.order || 0) - (b.order || 0));
      const index = sorted.findIndex((s) => s.id === id);
      if (index === -1) return sections;
      const swapIndex = direction === 'up' ? index - 1 : index + 1;
      if (swapIndex < 0 || swapIndex >= sorted.length) return sections;
      [sorted[index], sorted[swapIndex]] = [sorted[swapIndex], sorted[index]];
      return sorted.map((s, idx) => ({ ...s, order: idx }));
    });
  };

  const handleRemove = (id: string) => {
    updateSections((sections) => sections.filter((s) => s.id !== id));
  };

  const handleAdd = () => {
    const id = window.prompt('Section ID (unique)', '');
    const name = window.prompt('Section name', id || '');
    if (!id) return;
    updateSections((sections) => {
      const exists = sections.some((s) => s.id === id);
      if (exists) return sections;
      return [...sections, { id, name: name || id, visible: true, order: sections.length }];
    });
  };

  const handleSave = async () => {
    try {
      await persist(settings);
      alert('Saved site settings');
    } catch {
      alert('Saving failed');
    }
  };

  const reloadPreview = () => {
    if (iframeRef.current) {
      iframeRef.current.src = iframeRef.current.src;
    }
  };

  const highlightInPreview = (sectionId: string) => {
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'highlightSection', sectionId },
      '*',
    );
  };

  const previewUrl = `${previewBase}${currentPage?.route || '/'}?editMode=true`;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Site Settings / Page Builder</h1>
          <p className="mt-2 text-gray-600">
            اختر الصفحة، رتّب السكاشن، وفعل اللايف إيديت داخل المعاينة.
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-60"
        >
          <Save className="h-5 w-5 mr-2" />
          {saving ? 'Saving...' : 'Save'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white shadow rounded-lg p-4 space-y-4 lg:col-span-1">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700">الصفحة</label>
            <select
              value={currentPage?.route}
              onChange={(e) => setSelectedRoute(e.target.value)}
              className="w-full border rounded-md px-3 py-2 text-gray-900"
            >
              {settings.pages.map((page) => (
                <option key={page.route} value={page.route}>
                  {page.name} ({page.route})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">سكاشن الصفحة</h2>
            <button
              onClick={handleAdd}
              className="inline-flex items-center text-sm text-indigo-600 hover:text-indigo-800"
            >
              <Plus className="h-4 w-4 mr-1" />
              إضافة سكشن
            </button>
          </div>

          <div className="space-y-2">
            {(currentPage?.sections || []).map((section) => (
              <div
                key={section.id}
                className="flex items-center justify-between border rounded-md px-3 py-2"
              >
                <div>
                  <div className="font-semibold text-gray-900">{section.name || section.id}</div>
                  <div className="text-xs text-gray-500">order: {section.order}</div>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => handleMove(section.id, 'up')}
                    className="p-1 rounded hover:bg-gray-100"
                    title="Move up"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleMove(section.id, 'down')}
                    className="p-1 rounded hover:bg-gray-100"
                    title="Move down"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => highlightInPreview(section.id)}
                    className="p-1 rounded hover:bg-gray-100"
                    title="Highlight in preview"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleToggleVisibility(section.id)}
                    className="p-1 rounded hover:bg-gray-100"
                    title="Toggle visibility"
                  >
                    {section.visible === false ? (
                      <EyeOff className="h-4 w-4 text-gray-500" />
                    ) : (
                      <Eye className="h-4 w-4 text-gray-700" />
                    )}
                  </button>
                  <button
                    onClick={() => handleRemove(section.id)}
                    className="p-1 rounded hover:bg-red-50 text-red-600"
                    title="Remove"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
            {currentPage?.sections?.length === 0 && (
              <div className="text-sm text-gray-500">لا يوجد سكاشن مضافة لهذه الصفحة.</div>
            )}
          </div>
        </div>

        <div className="bg-white shadow rounded-lg p-4 lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">معاينة لايف</h2>
              <p className="text-sm text-gray-600">
                أي عنوان أو صورة داخل الـ iframe قابل للتعديل مباشرة.
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <input
                value={previewBase}
                onChange={(e) => setPreviewBase(e.target.value)}
                className="border rounded-md px-2 py-1 text-sm text-gray-900 w-64"
                placeholder="Preview base URL"
              />
              <button
                onClick={reloadPreview}
                className="inline-flex items-center px-3 py-1.5 border rounded-md text-sm hover:bg-gray-50"
              >
                <RefreshCw className="h-4 w-4 mr-1" />
                Reload
              </button>
            </div>
          </div>

          <div className="rounded-md overflow-hidden border">
            <iframe
              ref={iframeRef}
              src={previewUrl}
              className="w-full min-h-[600px]"
              title="Page preview"
            />
          </div>
          <p className="mt-2 text-sm text-gray-500">
            أثناء المعاينة: اضغط على النص لتعديله، أو على الصور لتغيير الـ URL مباشرة.
          </p>
        </div>
      </div>

      {loading && (
        <div className="text-sm text-gray-600">جارٍ تحميل الإعدادات من الخادم...</div>
      )}
    </div>
  );
}



