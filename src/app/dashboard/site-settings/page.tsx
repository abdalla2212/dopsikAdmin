'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import {
  siteSettingsService,
  servicesService,
  projectsService,
  clientsService,
  blogService,
} from '@/lib/api-services';
import { toastError, toastSuccess } from '@/lib/toast';
import { dialog } from '@/lib/dialog';
import AddSectionDialog from '@/components/AddSectionDialog';
import ImageUploadButton from '@/components/ImageUploadButton';

type PageSection = {
  id: string;
  name?: string;
  visible?: boolean;
  order?: number;
  data?: Record<string, unknown>;
};

type MultilingualText = {
  en: string;
  ar: string;
};

type PageSEO = {
  title?: MultilingualText | string;
  description?: MultilingualText | string;
  keywords?: (MultilingualText | string)[];
  ogImage?: string;
  ogTitle?: MultilingualText | string;
  ogDescription?: MultilingualText | string;
  twitterCard?: string;
  twitterTitle?: MultilingualText | string;
  twitterDescription?: MultilingualText | string;
  twitterImage?: string;
  canonical?: string;
  robotsIndex?: boolean;
  robotsFollow?: boolean;
};

type PageConfig = {
  route: string;
  name: string;
  sections: PageSection[];
  staticContent?: Record<string, unknown>;
  seo?: PageSEO;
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
    route: '/landing',
    name: 'Landing Page',
    sections: [
      { id: 'hero', name: 'Hero', visible: true, order: 0 },
      { id: 'clients', name: 'Clients', visible: true, order: 1 },
      { id: 'serviceFeatures', name: 'Service Features', visible: true, order: 2 },
      { id: 'projectSamples', name: 'Project Samples', visible: true, order: 3 },
      { id: 'registerForm', name: 'Register Form', visible: true, order: 4 },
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
  {
    route: '/creative-design',
    name: 'Creative Design Landing',
    sections: [
      { id: 'hero', name: 'Hero', visible: true, order: 0 },
      { id: 'content', name: 'Content', visible: true, order: 1 },
    ],
  },
  {
    route: '/social-media-management',
    name: 'Social Media Management Landing',
    sections: [
      { id: 'hero', name: 'Hero', visible: true, order: 0 },
      { id: 'content', name: 'Content', visible: true, order: 1 },
    ],
  },
  {
    route: '/video-branding',
    name: 'Video Branding Landing',
    sections: [
      { id: 'hero', name: 'Hero', visible: true, order: 0 },
      { id: 'content', name: 'Content', visible: true, order: 1 },
    ],
  },
];

// Helper function to convert MultilingualText to object (for editing)
const multilingualToObject = (value: { en: string; ar: string } | string | undefined): { en: string; ar: string } => {
  if (!value) return { en: '', ar: '' };
  if (typeof value === 'string') return { en: value, ar: value };
  return { en: value.en || '', ar: value.ar || '' };
};

// Helper function to convert MultilingualText to string (for display)
const multilingualToString = (value: { en: string; ar: string } | string | undefined): string => {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return value.en || value.ar || '';
};

const normalizePages = (pages?: PageConfig[]): PageConfig[] => {
  const byRoute: Record<string, PageConfig> = {};

  // أولاً: سجّل صفحات الديفولت كأساس
  defaultPages.forEach((page) => {
    const safePage: PageConfig = {
      route: page.route,
      name: page.name,
      sections: [...(page.sections || [])]
        .map((s, idx) => ({
          id: typeof s.id === 'string' ? s.id : String(s.id || `section-${idx}`),
          name: typeof s.name === 'string' ? s.name : (s.name ? String(s.name) : undefined),
          visible: s.visible !== false,
          order: typeof s.order === 'number' ? s.order : idx,
          data: s.data,
        }))
        .sort((a, b) => (a.order || 0) - (b.order || 0)),
      staticContent: page.staticContent || {},
      seo: page.seo,
    };
    byRoute[safePage.route] = safePage;
  });

  // ثانياً: دمج إعدادات السيرفر مع الديفولت
  (pages || []).forEach((page) => {
    const base = byRoute[page.route];
    const hasCustomSections = Array.isArray(page.sections) && page.sections.length > 0;

    const sectionsSource = hasCustomSections ? page.sections! : base?.sections || page.sections || [];

    // Normalize SEO: keep MultilingualText format for editing
    let normalizedSEO: PageSEO | undefined;
    if (page.seo) {
      normalizedSEO = {
        title: page.seo.title ? multilingualToObject(page.seo.title as MultilingualText | string) : undefined,
        description: page.seo.description ? multilingualToObject(page.seo.description as MultilingualText | string) : undefined,
        keywords: Array.isArray(page.seo.keywords)
          ? page.seo.keywords.map((kw: MultilingualText | string) => multilingualToObject(kw))
          : [],
        ogImage: page.seo.ogImage,
        ogTitle: page.seo.ogTitle ? multilingualToObject(page.seo.ogTitle as MultilingualText | string) : undefined,
        ogDescription: page.seo.ogDescription ? multilingualToObject(page.seo.ogDescription as MultilingualText | string) : undefined,
        twitterCard: page.seo.twitterCard,
        twitterTitle: page.seo.twitterTitle ? multilingualToObject(page.seo.twitterTitle as MultilingualText | string) : undefined,
        twitterDescription: page.seo.twitterDescription ? multilingualToObject(page.seo.twitterDescription as MultilingualText | string) : undefined,
        twitterImage: page.seo.twitterImage,
        canonical: page.seo.canonical,
        robotsIndex: page.seo.robotsIndex !== false,
        robotsFollow: page.seo.robotsFollow !== false,
      };
    } else if (base?.seo) {
      normalizedSEO = base.seo;
    }

    const safePage: PageConfig = {
      route: page.route,
      name: page.name || base?.name || page.route,
      sections: [...(sectionsSource || [])]
        .map((s, idx) => ({
          id: typeof s.id === 'string' ? s.id : String(s.id || `section-${idx}`),
          name: typeof s.name === 'string' ? s.name : (s.name ? String(s.name) : undefined),
          visible: s.visible !== false,
          order: typeof s.order === 'number' ? s.order : idx,
          data: s.data,
        }))
        .sort((a, b) => (a.order || 0) - (b.order || 0)),
      staticContent: { ...(base?.staticContent || {}), ...(page.staticContent || {}) },
      seo: normalizedSEO,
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
  // تحديد رابط المعاينة حسب البيئة
  const getDefaultPreviewUrl = (): string => {
    // إذا كان هناك متغير بيئة محدد، استخدمه
    if (process.env.NEXT_PUBLIC_PREVIEW_URL) {
      return process.env.NEXT_PUBLIC_PREVIEW_URL;
    }
    
    // في بيئة الإنتاج، استخدم رابط الإنتاج
    if (process.env.NODE_ENV === 'production') {
      return 'https://dopsik-frontend.vercel.app';
    }
    
    // في التطوير، استخدم localhost
    return 'http://localhost:3000';
  };

  const [previewBase, setPreviewBase] = useState<string>(getDefaultPreviewUrl());
  const [iframeError, setIframeError] = useState<string | null>(null);
  const [isIframeLoading, setIsIframeLoading] = useState<boolean>(true);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [dynamicIds, setDynamicIds] = useState<{
    serviceId?: string;
    projectId?: string;
    clientId?: string;
    blogId?: string;
  }>({});
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [showAddSectionDialog, setShowAddSectionDialog] = useState(false);

  const currentPage = useMemo(() => {
    return settings.pages.find((p) => p.route === selectedRoute) || settings.pages[0];
  }, [settings.pages, selectedRoute]);

  // حساب Canonical URL الافتراضي بناءً على الصفحة الديناميكية
  const getDefaultCanonicalUrl = useCallback((route: string): string => {
    if (!route) return '';
    
    // إذا كانت الصفحة ديناميكية، استبدل [id] بـ ID حقيقي
    if (route.includes('[id]')) {
      if (route.startsWith('/services/')) {
        return dynamicIds.serviceId
          ? route.replace('[id]', dynamicIds.serviceId)
          : route;
      } else if (route.startsWith('/projects/')) {
        return dynamicIds.projectId
          ? route.replace('[id]', dynamicIds.projectId)
          : route;
      } else if (route.startsWith('/clients/')) {
        return dynamicIds.clientId
          ? route.replace('[id]', dynamicIds.clientId)
          : route;
      } else if (route.startsWith('/blog/')) {
        return dynamicIds.blogId
          ? route.replace('[id]', dynamicIds.blogId)
          : route;
      }
    }
    
    // للصفحات العادية، استخدم الـ route كما هو
    return route;
  }, [dynamicIds]);

  const defaultCanonicalUrl = useMemo(() => {
    return currentPage ? getDefaultCanonicalUrl(currentPage.route) : '';
  }, [currentPage, getDefaultCanonicalUrl]);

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

  // جلب IDs للصفحات الديناميكية
  useEffect(() => {
    const fetchDynamicIds = async () => {
      try {
        const [servicesRes, projectsRes, clientsRes, blogRes] = await Promise.allSettled([
          servicesService.getAll({ page: 1, limit: 1 }),
          projectsService.getAll({ page: 1, limit: 1 }),
          clientsService.getAll(),
          blogService.getAll({ page: 1, limit: 1 }),
        ]);

        const ids: {
          serviceId?: string;
          projectId?: string;
          clientId?: string;
          blogId?: string;
        } = {};

        // جلب service ID
        if (servicesRes.status === 'fulfilled') {
          const services = Array.isArray(servicesRes.value)
            ? servicesRes.value
            : (servicesRes.value as { data?: unknown[] })?.data || [];
          if (services.length > 0) {
            const service = services[0] as { _id?: string; id?: string };
            ids.serviceId = service._id || service.id;
          }
        }

        // جلب project ID
        if (projectsRes.status === 'fulfilled') {
          const projects = Array.isArray(projectsRes.value)
            ? projectsRes.value
            : (projectsRes.value as { data?: unknown[] })?.data || [];
          if (projects.length > 0) {
            const project = projects[0] as { _id?: string; id?: string };
            ids.projectId = project._id || project.id;
          }
        }

        // جلب client ID
        if (clientsRes.status === 'fulfilled') {
          const clients = Array.isArray(clientsRes.value)
            ? clientsRes.value
            : (clientsRes.value as { data?: unknown[] })?.data || [];
          if (clients.length > 0) {
            const client = clients[0] as { _id?: string; id?: string };
            ids.clientId = client._id || client.id;
          }
        }

        // جلب blog ID
        if (blogRes.status === 'fulfilled') {
          const blogs = Array.isArray(blogRes.value)
            ? blogRes.value
            : (blogRes.value as { data?: unknown[] })?.data || [];
          if (blogs.length > 0) {
            const blog = blogs[0] as { _id?: string; id?: string };
            ids.blogId = blog._id || blog.id;
          }
        }

        setDynamicIds(ids);
      } catch (error) {
        console.warn('Failed to fetch dynamic IDs', error);
      }
    };

    fetchDynamicIds();
  }, []);

  const buildPayload = useCallback((data: SiteSettings): Record<string, unknown> => {
    const payload = {
      pages: data.pages.map((p) => {
        // Convert SEO to MultilingualText format for backend
        let seoPayload: Record<string, unknown> | undefined;
        if (p.seo) {
          // استخدام القيمة الافتراضية لـ Canonical URL إذا لم تكن موجودة
          const canonicalUrl = p.seo.canonical || getDefaultCanonicalUrl(p.route);
          
          // Helper to ensure MultilingualText format
          const ensureMultilingual = (value: MultilingualText | string | undefined): { en: string; ar: string } | undefined => {
            if (!value) return undefined;
            if (typeof value === 'string') return { en: value, ar: value };
            return value;
          };
          
          seoPayload = {
            title: ensureMultilingual(p.seo.title as MultilingualText | string | undefined),
            description: ensureMultilingual(p.seo.description as MultilingualText | string | undefined),
            keywords: Array.isArray(p.seo.keywords) && p.seo.keywords.length > 0
              ? p.seo.keywords.map((kw: MultilingualText | string) => {
                  if (typeof kw === 'string') return { en: kw, ar: kw };
                  return kw;
                }).filter((kw): kw is { en: string; ar: string } => kw !== undefined)
              : undefined,
            ogImage: p.seo.ogImage,
            ogTitle: ensureMultilingual(p.seo.ogTitle as MultilingualText | string | undefined),
            ogDescription: ensureMultilingual(p.seo.ogDescription as MultilingualText | string | undefined),
            twitterCard: p.seo.twitterCard,
            twitterTitle: ensureMultilingual(p.seo.twitterTitle as MultilingualText | string | undefined),
            twitterDescription: ensureMultilingual(p.seo.twitterDescription as MultilingualText | string | undefined),
            twitterImage: p.seo.twitterImage,
            canonical: canonicalUrl || undefined,
            robotsIndex: p.seo.robotsIndex !== false,
            robotsFollow: p.seo.robotsFollow !== false,
          };
        }

        return {
          route: p.route,
          name: p.name,
          sections: [...(p.sections || [])].sort((a, b) => (a.order ?? 999) - (b.order ?? 999)),
          staticContent: p.staticContent || {},
          seo: seoPayload,
        };
      }),
      staticContent: data.staticContent || {},
    };
    // Debug logging
    const serviceDetailsPage = payload.pages.find((p: PageConfig) => p.route === '/services/[id]');
    if (serviceDetailsPage) {
      const contentKeys = Object.keys(serviceDetailsPage.staticContent || {});
      console.log('[SiteSettings] buildPayload - Service Details page has', contentKeys.length, 'keys:', contentKeys.slice(0, 10));
    }
    return payload;
  }, [getDefaultCanonicalUrl]);

  const persist = useCallback(async (data: SiteSettings) => {
    setSaving(true);
    try {
      const payload = buildPayload(data);
      const pagesArray = payload.pages as PageConfig[];
      console.log('[SiteSettings] Persisting - pages count:', pagesArray.length);
      console.log('[SiteSettings] Persisting - global staticContent keys:', Object.keys(payload.staticContent || {}).length);
      
      // Log specific page content
      const serviceDetailsPage = pagesArray.find((p: PageConfig) => p.route === '/services/[id]');
      if (serviceDetailsPage) {
        const keys = Object.keys(serviceDetailsPage.staticContent || {});
        console.log('[SiteSettings] Service Details staticContent keys:', keys);
        // Log first few values
        keys.slice(0, 3).forEach(key => {
          const value = serviceDetailsPage.staticContent?.[key];
          console.log(`[SiteSettings]   ${key}:`, typeof value === 'string' ? value.substring(0, 50) : value);
        });
      }
      
      const result = await siteSettingsService.update(payload);
      console.log('[SiteSettings] ✅ Persist successful!');
      
      // Verify the save by checking the response
      if (result && Array.isArray(result.pages)) {
        const savedServiceDetails = result.pages.find((p: PageConfig) => p.route === '/services/[id]');
        if (savedServiceDetails) {
          const savedKeys = Object.keys(savedServiceDetails.staticContent || {});
          console.log('[SiteSettings] ✅ Verified save - Service Details has', savedKeys.length, 'keys:', savedKeys.slice(0, 5));
        } else {
          console.warn('[SiteSettings] ⚠️ Service Details page not found in response');
        }
      } else {
        console.warn('[SiteSettings] ⚠️ Response does not contain pages array');
      }
    } catch (error: unknown) {
      console.error('[SiteSettings] ❌ Auto-save failed:', error);
      
      let errorMessage = 'فشل حفظ التعديلات.';
      
      if (error && typeof error === 'object' && 'response' in error) {
        const axiosError = error as { response?: { data?: unknown; status?: number } };
        if (axiosError.response?.status === 400) {
          errorMessage = 'خطأ في البيانات المرسلة. الرجاء التحقق من البيانات.';
          console.error('[SiteSettings] Validation error:', axiosError.response.data);
        } else if (axiosError.response?.status === 401) {
          errorMessage = 'غير مصرح لك. الرجاء تسجيل الدخول مرة أخرى.';
        } else if (axiosError.response?.status === 403) {
          errorMessage = 'ليس لديك صلاحية لتعديل الإعدادات.';
        } else if (axiosError.response?.status) {
          errorMessage = `خطأ من الخادم (${axiosError.response.status}). الرجاء المحاولة مرة أخرى.`;
        }
      } else if (error instanceof Error) {
        console.error('[SiteSettings] Error message:', error.message);
        console.error('[SiteSettings] Error stack:', error.stack);
        errorMessage = `خطأ: ${error.message}`;
      }
      
      // Show user-friendly error
      toastError(errorMessage);
    } finally {
      setSaving(false);
    }
  }, [buildPayload]);

  // Helper to match dynamic routes (e.g., /services/[id] matches /services/123)
  const matchesRoute = (pageRoute: string, currentRoute: string): boolean => {
    if (pageRoute === currentRoute) return true;
    // Handle dynamic routes like /services/[id]
    if (pageRoute.includes('[id]')) {
      // Simple string matching: /services/[id] should match /services/anything
      const basePath = pageRoute.split('[id]')[0];
      const afterId = pageRoute.split('[id]')[1] || '';
      // Check if currentRoute starts with basePath and ends with afterId
      if (currentRoute.startsWith(basePath) && currentRoute.endsWith(afterId)) {
        // Extract the ID part
        const idPart = currentRoute.slice(basePath.length, afterId ? -afterId.length : undefined);
        // ID should not be empty and should not contain slashes
        return idPart.length > 0 && !idPart.includes('/');
      }
    }
    return false;
  };

  // Listen for updates from iframe (contentUpdate/mediaUpdate)
  useEffect(() => {
    const handler = (event: MessageEvent) => {
      if (!event.data || !currentPage) {
        console.warn('[SiteSettings] Missing event.data or currentPage:', { hasData: !!event.data, hasCurrentPage: !!currentPage });
        return;
      }
      const { type, selector, contentKey, text, html, src, language, translations } = event.data;
      const key = contentKey || selector;
      
      if (!key) {
        console.warn('[SiteSettings] No contentKey or selector in event:', event.data);
        return;
      }
      
      if (type === 'contentUpdate' || type === 'mediaUpdate') {
        console.log('[SiteSettings] Received update:', { 
          type, 
          key, 
          currentPageRoute: currentPage.route,
          selectedRoute: selectedRoute,
          text: type === 'contentUpdate' ? text?.substring(0, 50) : undefined,
          src: type === 'mediaUpdate' ? src : undefined,
          language,
          translations,
        });
        
        // Check if it's a global key (footer.*, navbar.*)
        const isGlobalKey = key.startsWith('footer.') || key.startsWith('navbar.');
        
        setSettings((prev) => {
          let next: SiteSettings;
          
          if (isGlobalKey) {
            // Save to global staticContent with translations
            const globalStaticContent = { ...(prev.staticContent || {}) };
            if (type === 'contentUpdate') {
              // Save with translations if available
              if (translations && (translations.ar || translations.en)) {
                globalStaticContent[key] = {
                  text,
                  html,
                  ar: translations.ar || text,
                  en: translations.en || text,
                  language: language || 'ar',
                };
              } else {
                globalStaticContent[key] = { text, html };
              }
            } else if (type === 'mediaUpdate') {
              globalStaticContent[key] = { src, html };
            }
            next = { ...prev, staticContent: globalStaticContent };
            console.log('[SiteSettings] Saved to global staticContent:', key, globalStaticContent[key]);
          } else {
            // Save to page-specific staticContent with translations
            // Find the page that matches the current route (handles dynamic routes)
            let foundPage = false;
            const pages = prev.pages.map((p) => {
              // Direct match or dynamic route match
              const matches = p.route === currentPage.route || matchesRoute(p.route, currentPage.route);
              if (!matches) return p;
              foundPage = true;
              const staticContent = { ...(p.staticContent || {}) };
              if (type === 'contentUpdate') {
                // Save with translations if available
                if (translations && (translations.ar || translations.en)) {
                  staticContent[key] = {
                    text,
                    html,
                    ar: translations.ar || text,
                    en: translations.en || text,
                    language: language || 'ar',
                  };
                } else {
                  staticContent[key] = { text, html };
                }
              } else if (type === 'mediaUpdate') {
                staticContent[key] = { src, html };
              }
              console.log('[SiteSettings] Saved to page:', p.route, 'key:', key, 'text:', text?.substring(0, 50) + '...', 'translations:', translations);
              return { ...p, staticContent };
            });
            
            if (!foundPage) {
              console.error('[SiteSettings] No matching page found for route:', currentPage.route, 'Available routes:', prev.pages.map(p => p.route));
              // Fallback: try to find by selectedRoute
              const fallbackPage = prev.pages.find(p => p.route === selectedRoute);
              if (fallbackPage) {
                console.log('[SiteSettings] Using fallback page:', fallbackPage.route);
                const pagesWithFallback = prev.pages.map((p) => {
                  if (p.route !== selectedRoute) return p;
                  const staticContent = { ...(p.staticContent || {}) };
                  if (type === 'contentUpdate') {
                    // Save with translations if available
                    if (translations && (translations.ar || translations.en)) {
                      staticContent[key] = {
                        text,
                        html,
                        ar: translations.ar || text,
                        en: translations.en || text,
                        language: language || 'ar',
                      };
                    } else {
                      staticContent[key] = { text, html };
                    }
                  } else if (type === 'mediaUpdate') {
                    staticContent[key] = { src, html };
                  }
                  return { ...p, staticContent };
                });
                next = { ...prev, pages: pagesWithFallback };
              } else {
                next = { ...prev, pages };
              }
            } else {
              next = { ...prev, pages };
            }
          }
          
          // Auto-persist on each change
          persist(next).catch(err => {
            console.error('[SiteSettings] Persist error:', err);
          });
          
          // Reload iframe after media update to show image changes immediately
          if (type === 'mediaUpdate' && iframeRef.current) {
            const iframe = iframeRef.current;
            setTimeout(() => {
              // Use src reassignment instead of location.reload() to avoid cross-origin issues
              const currentSrc = iframe.src;
              if (currentSrc) {
                iframe.src = currentSrc;
              }
            }, 300);
          }
          
          return next;
        });
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [currentPage, selectedRoute, persist]);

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
    setShowAddSectionDialog(true);
  };

  const handleSectionSelect = async (sectionId: string, sectionName: string) => {
    if (!currentPage) return;

    setSettings((prev) => {
      const exists = prev.pages
        .find((p) => p.route === currentPage.route)
        ?.sections?.some((s) => s.id === sectionId);
      
      if (exists) {
        toastError('هذا القسم موجود بالفعل في هذه الصفحة');
        return prev;
      }

      const updatedPages = prev.pages.map((p) => {
        if (p.route === currentPage.route) {
          const newSections = [...(p.sections || []), { 
            id: sectionId, 
            name: sectionName, 
            visible: true, 
            order: p.sections?.length || 0 
          }];
          return { ...p, sections: newSections };
        }
        return p;
      });

      const newSettings = { ...prev, pages: updatedPages };
      
      // Save to backend
      persist(newSettings).catch((error) => {
        console.error('Failed to save section:', error);
        toastError('فشل حفظ القسم');
      });
      
      return newSettings;
    });

    setShowAddSectionDialog(false);
    toastSuccess('تم إضافة القسم بنجاح');
  };

  const handleCreateNewSection = async () => {
    setShowAddSectionDialog(false);
    
    const id = await dialog.prompt({
      title: 'إضافة قسم جديد',
      message: 'أدخل معرف القسم (فريد):',
      placeholder: 'section-id',
    });
    if (!id) return;

    const name = await dialog.prompt({
      title: 'إضافة قسم جديد',
      message: 'أدخل اسم القسم:',
      defaultValue: id,
      placeholder: 'اسم القسم',
    });

    if (!currentPage) return;

    setSettings((prev) => {
      const exists = prev.pages
        .find((p) => p.route === currentPage.route)
        ?.sections?.some((s) => s.id === id);
      
      if (exists) {
        toastError('هذا المعرف مستخدم بالفعل');
        return prev;
      }

      const updatedPages = prev.pages.map((p) => {
        if (p.route === currentPage.route) {
          const newSections = [...(p.sections || []), { 
            id, 
            name: name || id, 
            visible: true, 
            order: p.sections?.length || 0 
          }];
          return { ...p, sections: newSections };
        }
        return p;
      });

      const newSettings = { ...prev, pages: updatedPages };
      
      // Save to backend
      persist(newSettings).catch((error) => {
        console.error('Failed to save section:', error);
        toastError('فشل حفظ القسم');
      });
      
      return newSettings;
    });

    toastSuccess('تم إضافة القسم بنجاح');
  };

  const handleSave = async () => {
    try {
      await persist(settings);
      toastSuccess('تم حفظ إعدادات الموقع بنجاح');
    } catch {
      toastError('فشل حفظ إعدادات الموقع');
    }
  };

  const handleSaveSEO = async () => {
    if (!currentPage) return;
    try {
      await persist(settings);
      toastSuccess('تم حفظ إعدادات SEO بنجاح');
    } catch {
      toastError('فشل حفظ إعدادات SEO');
    }
  };

  const reloadPreview = async () => {
    setIsIframeLoading(true);
    setIframeError(null);
    
    // التحقق من أن الـ server يعمل قبل تحميل الـ iframe
    try {
      const testUrl = `${previewBase}/api/health` || `${previewBase}`;
      const response = await fetch(testUrl, { 
        method: 'HEAD',
        mode: 'no-cors',
        cache: 'no-cache'
      });
      // في حالة no-cors، لا يمكننا التحقق من الاستجابة، لكن على الأقل حاولنا
    } catch (error) {
      // لا نعرض خطأ هنا لأن no-cors قد يفشل حتى لو كان الـ server يعمل
    }
    
    if (iframeRef.current) {
      const currentSrc = iframeRef.current.src;
      iframeRef.current.src = '';
      setTimeout(() => {
        if (iframeRef.current) {
          iframeRef.current.src = currentSrc;
        }
      }, 100);
    }
  };

  const highlightInPreview = (sectionId: string) => {
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'highlightSection', sectionId },
      '*',
    );
  };

  // بناء preview URL مع استبدال [id] بـ IDs حقيقية
  const buildPreviewUrl = (route: string): string => {
    let finalRoute = route;

    // استبدال [id] بـ IDs حقيقية
    if (route.includes('[id]')) {
      if (route.startsWith('/services/')) {
        finalRoute = dynamicIds.serviceId
          ? route.replace('[id]', dynamicIds.serviceId)
          : route;
      } else if (route.startsWith('/projects/')) {
        finalRoute = dynamicIds.projectId
          ? route.replace('[id]', dynamicIds.projectId)
          : route;
      } else if (route.startsWith('/clients/')) {
        finalRoute = dynamicIds.clientId
          ? route.replace('[id]', dynamicIds.clientId)
          : route;
      } else if (route.startsWith('/blog/')) {
        finalRoute = dynamicIds.blogId ? route.replace('[id]', dynamicIds.blogId) : route;
      }
    }

    // إزالة أي مسافات أو أحرف غير صالحة من الـ URL
    const cleanBase = previewBase.trim().replace(/\/+$/, '');
    const cleanRoute = finalRoute.startsWith('/') ? finalRoute : `/${finalRoute}`;
    
    return `${cleanBase}${cleanRoute}?editMode=true`;
  };

  const previewUrl = buildPreviewUrl(currentPage?.route || '/');

  // إضافة timeout للتحقق من أن الـ iframe لم يتم تحميله
  useEffect(() => {
    if (isIframeLoading) {
      // تنظيف الـ timeout السابق
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      
      // إضافة timeout جديد - إذا لم يتم التحميل خلال 10 ثواني، اعرض خطأ
      timeoutRef.current = setTimeout(() => {
        if (isIframeLoading) {
          setIsIframeLoading(false);
          setIframeError(`فشل تحميل الصفحة من ${previewBase}. تأكد من أن الـ Frontend Server يعمل على هذا العنوان.`);
        }
      }, 10000);
    }

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [isIframeLoading, previewBase]);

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
        <div className="bg-white shadow-lg rounded-xl p-6 space-y-6 lg:col-span-1">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-700 block">الصفحة</label>
            <select
              value={currentPage?.route}
              onChange={(e) => setSelectedRoute(e.target.value)}
              className="w-full border-2 border-gray-200 rounded-lg px-4 py-2.5 text-gray-900 bg-white hover:border-indigo-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
            >
              {settings.pages.map((page) => (
                <option key={typeof page.route === 'string' ? page.route : String(page.route || '')} value={typeof page.route === 'string' ? page.route : String(page.route || '')}>
                  {typeof page.name === 'string' ? page.name : String(page.name || '')} ({typeof page.route === 'string' ? page.route : String(page.route || '')})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between pb-2 border-b border-gray-200">
            <h2 className="text-xl font-bold text-gray-900">سكاشن الصفحة</h2>
            <button
              onClick={handleAdd}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-all shadow-sm hover:shadow-md"
            >
              <Plus className="h-4 w-4" />
              إضافة سكشن
            </button>
          </div>

          <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2">
            {(currentPage?.sections || [])
              .sort((a, b) => (a.order || 0) - (b.order || 0))
              .map((section, index) => (
                <div
                  key={section.id}
                  className={`group relative bg-gradient-to-br ${
                    section.visible === false
                      ? 'from-gray-50 to-gray-100 border-gray-300 opacity-75'
                      : 'from-white to-indigo-50/30 border-indigo-200'
                  } border-2 rounded-xl p-4 shadow-sm hover:shadow-md transition-all duration-200`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="inline-flex items-center justify-center w-6 h-6 text-xs font-bold text-indigo-600 bg-indigo-100 rounded-full">
                          {typeof section.order === 'number' ? section.order : index}
                        </span>
                        <h3
                          className={`font-semibold text-base truncate ${
                            section.visible === false ? 'text-gray-500' : 'text-gray-900'
                          }`}
                        >
                          {typeof section.name === 'string' ? section.name : (typeof section.id === 'string' ? section.id : String(section.id || ''))}
                        </h3>
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                            section.visible === false
                              ? 'bg-gray-200 text-gray-600'
                              : 'bg-green-100 text-green-700'
                          }`}
                        >
                          {section.visible === false ? (
                            <>
                              <EyeOff className="h-3 w-3" />
                              مخفي
                            </>
                          ) : (
                            <>
                              <Eye className="h-3 w-3" />
                              مرئي
                            </>
                          )}
                        </span>
                        <span className="text-xs text-gray-400 font-mono">{typeof section.id === 'string' ? section.id : String(section.id || '')}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => handleMove(section.id, 'up')}
                        className="p-2 rounded-lg hover:bg-indigo-100 text-gray-600 hover:text-indigo-700 transition-colors"
                        title="نقل لأعلى"
                        disabled={index === 0}
                      >
                        <ArrowUp
                          className={`h-4 w-4 ${index === 0 ? 'opacity-30 cursor-not-allowed' : ''}`}
                        />
                      </button>
                      <button
                        onClick={() => handleMove(section.id, 'down')}
                        className="p-2 rounded-lg hover:bg-indigo-100 text-gray-600 hover:text-indigo-700 transition-colors"
                        title="نقل لأسفل"
                        disabled={index === (currentPage?.sections?.length || 0) - 1}
                      >
                        <ArrowDown
                          className={`h-4 w-4 ${
                            index === (currentPage?.sections?.length || 0) - 1
                              ? 'opacity-30 cursor-not-allowed'
                              : ''
                          }`}
                        />
                      </button>
                      <button
                        onClick={() => highlightInPreview(section.id)}
                        className="p-2 rounded-lg hover:bg-blue-100 text-gray-600 hover:text-blue-700 transition-colors"
                        title="إبراز في المعاينة"
                      >
                        <RefreshCw className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleToggleVisibility(section.id)}
                        className={`p-2 rounded-lg transition-colors ${
                          section.visible === false
                            ? 'hover:bg-green-100 text-gray-500 hover:text-green-700'
                            : 'hover:bg-gray-100 text-gray-600 hover:text-gray-700'
                        }`}
                        title={section.visible === false ? 'إظهار' : 'إخفاء'}
                      >
                        {section.visible === false ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                      <button
                        onClick={async () => {
                          const confirmed = await dialog.confirm({
                            title: 'حذف القسم',
                            message: `هل أنت متأكد من حذف "${section.name || section.id}"؟`,
                            variant: 'danger',
                          });
                          if (confirmed) {
                            handleRemove(section.id);
                          }
                        }}
                        className="p-2 rounded-lg hover:bg-red-100 text-red-500 hover:text-red-700 transition-colors"
                        title="حذف"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            {currentPage?.sections?.length === 0 && (
              <div className="text-center py-12 px-4">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 rounded-full mb-4">
                  <Plus className="h-8 w-8 text-gray-400" />
                </div>
                <p className="text-sm font-medium text-gray-500 mb-1">لا يوجد سكاشن مضافة</p>
                <p className="text-xs text-gray-400">اضغط على &quot;إضافة سكشن&quot; لإضافة سكشن جديد</p>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          {/* Live Preview */}
          <div className="bg-white shadow rounded-lg p-4">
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
                  onChange={(e) => {
                    setPreviewBase(e.target.value);
                    setIsIframeLoading(true);
                    setIframeError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      reloadPreview();
                    }
                  }}
                  className="border rounded-md px-2 py-1 text-sm text-gray-900 w-64"
                  placeholder="http://localhost:3000"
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

            <div className="rounded-md overflow-hidden border relative">
              {iframeError && (
                <div className="absolute inset-0 bg-red-50 border-2 border-red-200 rounded-md flex flex-col items-center justify-center p-6 z-10">
                  <div className="text-red-600 text-center">
                    <p className="font-semibold text-lg mb-2">⚠️ خطأ في الاتصال</p>
                    <p className="text-sm mb-4">{iframeError}</p>
                    <div className="text-xs text-gray-600 space-y-1">
                      <p>• تأكد من أن الـ Frontend Server يعمل على: {previewBase}</p>
                      <p>• تحقق من أن الـ URL صحيح</p>
                      <p>• جرب تغيير الـ URL في الحقل أعلاه</p>
                    </div>
                  </div>
                </div>
              )}
              {isIframeLoading && !iframeError && (
                <div className="absolute inset-0 bg-gray-50 flex items-center justify-center z-5">
                  <div className="text-center">
                    <RefreshCw className="h-8 w-8 animate-spin text-indigo-600 mx-auto mb-2" />
                    <p className="text-sm text-gray-600">جاري تحميل المعاينة...</p>
                  </div>
                </div>
              )}
              <iframe
                ref={iframeRef}
                src={previewUrl}
                className="w-full min-h-[600px]"
                title="Page preview"
                onLoad={() => {
                  setIsIframeLoading(false);
                  setIframeError(null);
                  // التحقق من أن الـ iframe تم تحميله بنجاح
                  try {
                    if (iframeRef.current?.contentWindow) {
                      // الـ iframe تم تحميله بنجاح
                    }
                  } catch (e) {
                    // CORS error - هذا طبيعي إذا كان الـ server يعمل
                    setIsIframeLoading(false);
                  }
                }}
                onError={() => {
                  setIsIframeLoading(false);
                  setIframeError(`فشل تحميل الصفحة من ${previewBase}. تأكد من أن الـ server يعمل.`);
                }}
              />
            </div>
            <p className="mt-2 text-sm text-gray-500">
              أثناء المعاينة: اضغط على النص لتعديله، أو على الصور لتغيير الـ URL مباشرة.
            </p>
            {previewBase && (
              <p className="mt-1 text-xs text-gray-400">
                المعاينة من: <span className="font-mono">{previewUrl}</span>
              </p>
            )}
          </div>

          {/* SEO Settings */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">إعدادات SEO</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Title
                </label>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">English</label>
                    <input
                      type="text"
                      value={multilingualToObject(currentPage?.seo?.title as MultilingualText | string | undefined).en}
                      onChange={(e) => {
                        if (!currentPage) return;
                        const current = multilingualToObject(currentPage?.seo?.title as MultilingualText | string | undefined);
                        setSettings((prev) => ({
                          ...prev,
                          pages: prev.pages.map((p) =>
                            p.route === currentPage.route
                              ? {
                                  ...p,
                                  seo: { ...(p.seo || {}), title: { ...current, en: e.target.value } },
                                }
                              : p,
                          ),
                        }));
                      }}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm text-gray-900"
                      placeholder="Page title (English)"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">العربية</label>
                    <input
                      type="text"
                      value={multilingualToObject(currentPage?.seo?.title as MultilingualText | string | undefined).ar}
                      onChange={(e) => {
                        if (!currentPage) return;
                        const current = multilingualToObject(currentPage?.seo?.title as MultilingualText | string | undefined);
                        setSettings((prev) => ({
                          ...prev,
                          pages: prev.pages.map((p) =>
                            p.route === currentPage.route
                              ? {
                                  ...p,
                                  seo: { ...(p.seo || {}), title: { ...current, ar: e.target.value } },
                                }
                              : p,
                          ),
                        }));
                      }}
                      dir="rtl"
                      className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm text-gray-900"
                      placeholder="عنوان الصفحة (عربي)"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">English</label>
                    <textarea
                      value={multilingualToObject(currentPage?.seo?.description as MultilingualText | string | undefined).en}
                      onChange={(e) => {
                        if (!currentPage) return;
                        const current = multilingualToObject(currentPage?.seo?.description as MultilingualText | string | undefined);
                        setSettings((prev) => ({
                          ...prev,
                          pages: prev.pages.map((p) =>
                            p.route === currentPage.route
                              ? {
                                  ...p,
                                  seo: { ...(p.seo || {}), description: { ...current, en: e.target.value } },
                                }
                              : p,
                          ),
                        }));
                      }}
                      rows={3}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm text-gray-900"
                      placeholder="Meta description (English)"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">العربية</label>
                    <textarea
                      value={multilingualToObject(currentPage?.seo?.description as MultilingualText | string | undefined).ar}
                      onChange={(e) => {
                        if (!currentPage) return;
                        const current = multilingualToObject(currentPage?.seo?.description as MultilingualText | string | undefined);
                        setSettings((prev) => ({
                          ...prev,
                          pages: prev.pages.map((p) =>
                            p.route === currentPage.route
                              ? {
                                  ...p,
                                  seo: { ...(p.seo || {}), description: { ...current, ar: e.target.value } },
                                }
                              : p,
                          ),
                        }));
                      }}
                      dir="rtl"
                      rows={3}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm text-gray-900"
                      placeholder="وصف الصفحة (عربي)"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Keywords (comma-separated)
                </label>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">English</label>
                    <input
                      type="text"
                      value={
                        Array.isArray(currentPage?.seo?.keywords)
                          ? currentPage.seo.keywords
                              .map((kw: MultilingualText | string) => multilingualToString(kw))
                              .filter(Boolean)
                              .join(', ')
                          : ''
                      }
                      onChange={(e) => {
                        if (!currentPage) return;
                        const keywords = e.target.value
                          .split(',')
                          .map((k) => k.trim())
                          .filter(Boolean)
                          .map((k) => ({ en: k, ar: k }));
                        setSettings((prev) => ({
                          ...prev,
                          pages: prev.pages.map((p) =>
                            p.route === currentPage.route
                              ? {
                                  ...p,
                                  seo: { ...(p.seo || {}), keywords },
                                }
                              : p,
                          ),
                        }));
                      }}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm text-gray-900"
                      placeholder="keyword1, keyword2, keyword3"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">العربية</label>
                    <input
                      type="text"
                      value={
                        Array.isArray(currentPage?.seo?.keywords)
                          ? currentPage.seo.keywords
                              .map((kw: MultilingualText | string) => {
                                const obj = multilingualToObject(kw);
                                return obj.ar;
                              })
                              .filter(Boolean)
                              .join(', ')
                          : ''
                      }
                      onChange={(e) => {
                        if (!currentPage) return;
                        const arKeywords = e.target.value
                          .split(',')
                          .map((k) => k.trim())
                          .filter(Boolean);
                        const currentKeywords = Array.isArray(currentPage?.seo?.keywords)
                          ? currentPage.seo.keywords
                          : [];
                        const keywords = arKeywords.map((arKw, idx) => {
                          const existing = currentKeywords[idx];
                          if (existing && typeof existing === 'object' && 'en' in existing) {
                            return { ...existing, ar: arKw };
                          }
                          return { en: arKw, ar: arKw };
                        });
                        setSettings((prev) => ({
                          ...prev,
                          pages: prev.pages.map((p) =>
                            p.route === currentPage.route
                              ? {
                                  ...p,
                                  seo: { ...(p.seo || {}), keywords },
                                }
                              : p,
                          ),
                        }));
                      }}
                      dir="rtl"
                      className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm text-gray-900"
                      placeholder="كلمة1، كلمة2، كلمة3"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  OG Image URL
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={currentPage?.seo?.ogImage || ''}
                    onChange={(e) => {
                      if (!currentPage) return;
                      setSettings((prev) => ({
                        ...prev,
                        pages: prev.pages.map((p) =>
                          p.route === currentPage.route
                            ? {
                                ...p,
                                seo: { ...(p.seo || {}), ogImage: e.target.value },
                              }
                            : p,
                        ),
                      }));
                    }}
                    className="flex-1 w-full border border-gray-300 rounded-md px-3 py-2 text-sm text-gray-900"
                    placeholder="https://example.com/og-image.jpg"
                  />
                  <ImageUploadButton
                    onUploadComplete={(url) => {
                      if (!currentPage) return;
                      setSettings((prev) => ({
                        ...prev,
                        pages: prev.pages.map((p) =>
                          p.route === currentPage.route
                            ? {
                                ...p,
                                seo: { ...(p.seo || {}), ogImage: url },
                              }
                            : p,
                        ),
                      }));
                    }}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  OG Title
                </label>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">English</label>
                    <input
                      type="text"
                      value={multilingualToObject(currentPage?.seo?.ogTitle as MultilingualText | string | undefined).en}
                      onChange={(e) => {
                        if (!currentPage) return;
                        const current = multilingualToObject(currentPage?.seo?.ogTitle as MultilingualText | string | undefined);
                        setSettings((prev) => ({
                          ...prev,
                          pages: prev.pages.map((p) =>
                            p.route === currentPage.route
                              ? {
                                  ...p,
                                  seo: { ...(p.seo || {}), ogTitle: { ...current, en: e.target.value } },
                                }
                              : p,
                          ),
                        }));
                      }}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm text-gray-900"
                      placeholder="Open Graph title (English)"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">العربية</label>
                    <input
                      type="text"
                      value={multilingualToObject(currentPage?.seo?.ogTitle as MultilingualText | string | undefined).ar}
                      onChange={(e) => {
                        if (!currentPage) return;
                        const current = multilingualToObject(currentPage?.seo?.ogTitle as MultilingualText | string | undefined);
                        setSettings((prev) => ({
                          ...prev,
                          pages: prev.pages.map((p) =>
                            p.route === currentPage.route
                              ? {
                                  ...p,
                                  seo: { ...(p.seo || {}), ogTitle: { ...current, ar: e.target.value } },
                                }
                              : p,
                          ),
                        }));
                      }}
                      dir="rtl"
                      className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm text-gray-900"
                      placeholder="عنوان Open Graph (عربي)"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  OG Description
                </label>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">English</label>
                    <textarea
                      value={multilingualToObject(currentPage?.seo?.ogDescription as MultilingualText | string | undefined).en}
                      onChange={(e) => {
                        if (!currentPage) return;
                        const current = multilingualToObject(currentPage?.seo?.ogDescription as MultilingualText | string | undefined);
                        setSettings((prev) => ({
                          ...prev,
                          pages: prev.pages.map((p) =>
                            p.route === currentPage.route
                              ? {
                                  ...p,
                                  seo: { ...(p.seo || {}), ogDescription: { ...current, en: e.target.value } },
                                }
                              : p,
                          ),
                        }));
                      }}
                      rows={2}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm text-gray-900"
                      placeholder="Open Graph description (English)"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">العربية</label>
                    <textarea
                      value={multilingualToObject(currentPage?.seo?.ogDescription as MultilingualText | string | undefined).ar}
                      onChange={(e) => {
                        if (!currentPage) return;
                        const current = multilingualToObject(currentPage?.seo?.ogDescription as MultilingualText | string | undefined);
                        setSettings((prev) => ({
                          ...prev,
                          pages: prev.pages.map((p) =>
                            p.route === currentPage.route
                              ? {
                                  ...p,
                                  seo: { ...(p.seo || {}), ogDescription: { ...current, ar: e.target.value } },
                                }
                              : p,
                          ),
                        }));
                      }}
                      dir="rtl"
                      rows={2}
                      className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm text-gray-900"
                      placeholder="وصف Open Graph (عربي)"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Canonical URL
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={currentPage?.seo?.canonical || ''}
                    onChange={(e) => {
                      if (!currentPage) return;
                      setSettings((prev) => ({
                        ...prev,
                        pages: prev.pages.map((p) =>
                          p.route === currentPage.route
                            ? {
                                ...p,
                                seo: { ...(p.seo || {}), canonical: e.target.value },
                              }
                            : p,
                        ),
                      }));
                    }}
                    className="flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm text-gray-900"
                    placeholder={defaultCanonicalUrl || '/page-url'}
                  />
                  {defaultCanonicalUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!currentPage) return;
                        setSettings((prev) => ({
                          ...prev,
                          pages: prev.pages.map((p) =>
                            p.route === currentPage.route
                              ? {
                                  ...p,
                                  seo: { ...(p.seo || {}), canonical: defaultCanonicalUrl },
                                }
                              : p,
                          ),
                        }));
                      }}
                      className="px-3 py-2 text-xs bg-indigo-100 text-indigo-700 rounded-md hover:bg-indigo-200 transition-colors"
                      title="استخدام القيمة الافتراضية"
                    >
                      استخدام الافتراضي
                    </button>
                  )}
                </div>
                {defaultCanonicalUrl && (
                  <p className="mt-1 text-xs text-gray-500">
                    {currentPage?.seo?.canonical ? (
                      <>القيمة الحالية: <span className="font-mono">{currentPage.seo.canonical}</span></>
                    ) : (
                      <>القيمة الافتراضية: <span className="font-mono">{defaultCanonicalUrl}</span> (سيتم استخدامها عند الحفظ)</>
                    )}
                  </p>
                )}
              </div>

              <div className="flex items-center space-x-4">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={currentPage?.seo?.robotsIndex !== false}
                    onChange={(e) => {
                      if (!currentPage) return;
                      setSettings((prev) => ({
                        ...prev,
                        pages: prev.pages.map((p) =>
                          p.route === currentPage.route
                            ? {
                                ...p,
                                seo: { ...(p.seo || {}), robotsIndex: e.target.checked },
                              }
                            : p,
                        ),
                      }));
                    }}
                    className="mr-2"
                  />
                  <span className="text-sm text-gray-700">Index</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={currentPage?.seo?.robotsFollow !== false}
                    onChange={(e) => {
                      if (!currentPage) return;
                      setSettings((prev) => ({
                        ...prev,
                        pages: prev.pages.map((p) =>
                          p.route === currentPage.route
                            ? {
                                ...p,
                                seo: { ...(p.seo || {}), robotsFollow: e.target.checked },
                              }
                            : p,
                        ),
                      }));
                    }}
                    className="mr-2"
                  />
                  <span className="text-sm text-gray-700">Follow</span>
                </label>
              </div>

              <div className="pt-4 border-t border-gray-200">
                <button
                  onClick={handleSaveSEO}
                  disabled={saving}
                  className="w-full inline-flex items-center justify-center px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
                >
                  <Save className="h-4 w-4 mr-2" />
                  {saving ? 'جاري الحفظ...' : 'حفظ إعدادات SEO'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {loading && (
        <div className="text-sm text-gray-600">جارٍ تحميل الإعدادات من الخادم...</div>
      )}

      <AddSectionDialog
        isOpen={showAddSectionDialog}
        pages={settings.pages}
        currentPageRoute={currentPage?.route || '/'}
        onConfirm={handleSectionSelect}
        onCancel={() => setShowAddSectionDialog(false)}
      />
    </div>
  );
}



