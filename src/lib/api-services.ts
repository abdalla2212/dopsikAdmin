import api from './api';

// Helper to unwrap response data
const unwrap = <T>(response: { data: { data: T } | T }): T => {
  if (
    response.data &&
    typeof response.data === 'object' &&
    'data' in response.data &&
    !('id' in response.data) &&
    !('_id' in response.data)
  ) {
    return (response.data as { data: T }).data;
  }
  return response.data as T;
};

// Projects API
export const projectsService = {
  getAll: async (params?: {
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    search?: string;
    category?: string;
  }) => {
    const response = await api.get('/projects', params ? { params } : {});
    return unwrap(response);
  },
  getById: async (id: string) => {
    // Request raw data to get full multilingual objects for editing
    const response = await api.get(`/projects/${id}`, { params: { raw: 'true' } });
    return unwrap(response);
  },
  getCategories: async () => {
    const response = await api.get('/projects/categories');
    return unwrap(response);
  },
  create: async (data: Record<string, unknown>) => {
    const response = await api.post('/projects', data);
    return unwrap(response);
  },
  update: async (id: string, data: Record<string, unknown>) => {
    const response = await api.put(`/projects/${id}`, data);
    return unwrap(response);
  },
  delete: async (id: string) => {
    await api.delete(`/projects/${id}`);
  },
  addFeature: async (id: string, data: Record<string, unknown>) => {
    const response = await api.post(`/projects/${id}/features`, data);
    return unwrap(response);
  },
  updateFeature: async (id: string, featureIndex: number, data: Record<string, unknown>) => {
    const response = await api.put(`/projects/${id}/features/${featureIndex}`, data);
    return unwrap(response);
  },
  deleteFeature: async (id: string, featureIndex: number) => {
    await api.delete(`/projects/${id}/features/${featureIndex}`);
  },
};

// Clients API
export const clientsService = {
  getAll: async () => {
    // Use Arabic as the default language for the admin dashboard listing
    const response = await api.get('/clients', { params: { lang: 'ar' } });
    return unwrap(response);
  },
  getById: async (id: string) => {
    // Request raw data to get full multilingual objects for editing
    const response = await api.get(`/clients/${id}`, { params: { raw: 'true' } });
    return unwrap(response);
  },
  getProjects: async (id: string) => {
    // Request all projects including unpublished ones for admin dashboard
    const response = await api.get(`/clients/${id}/projects`, { 
      params: { includeUnpublished: 'true' } 
    });
    return unwrap(response);
  },
  create: async (data: Record<string, unknown>) => {
    const response = await api.post('/clients', data);
    return unwrap(response);
  },
  update: async (id: string, data: Record<string, unknown>) => {
    const response = await api.put(`/clients/${id}`, data);
    return unwrap(response);
  },
  delete: async (id: string) => {
    await api.delete(`/clients/${id}`);
  },
};

// Team API
export const teamService = {
  getAll: async () => {
    const response = await api.get('/team');
    return unwrap(response);
  },
  getById: async (id: string) => {
    const response = await api.get(`/team/${id}`, { params: { raw: 'true' } });
    return unwrap(response);
  },
  create: async (data: Record<string, unknown>) => {
    const response = await api.post('/team', data);
    return unwrap(response);
  },
  update: async (id: string, data: Record<string, unknown>) => {
    const response = await api.put(`/team/${id}`, data);
    return unwrap(response);
  },
  delete: async (id: string) => {
    await api.delete(`/team/${id}`);
  },
};

// Blog API
export const blogService = {
  getAll: async (params?: {
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    search?: string;
    category?: string;
  }) => {
    const response = await api.get('/blog', params ? { params } : {});
    return unwrap(response);
  },
  getById: async (id: string) => {
    const response = await api.get(`/blog/${id}`, { params: { raw: 'true' } });
    return unwrap(response);
  },
  getBySlug: async (slug: string) => {
    const response = await api.get(`/blog/slug/${slug}`);
    return unwrap(response);
  },
  getCategories: async () => {
    const response = await api.get('/blog/categories');
    return unwrap(response);
  },
  create: async (data: Record<string, unknown>) => {
    const response = await api.post('/blog', data);
    return unwrap(response);
  },
  update: async (id: string, data: Record<string, unknown>) => {
    const response = await api.put(`/blog/${id}`, data);
    return unwrap(response);
  },
  delete: async (id: string) => {
    await api.delete(`/blog/${id}`);
  },
  uploadImage: async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('image', file);
    // Don't set Content-Type header - axios will set it automatically with boundary for FormData
    const response = await api.post('/blog/upload-image', formData);
    const result = unwrap(response) as { url: string };
    return result.url;
  },
  uploadImages: async (files: File[]): Promise<string[]> => {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('images', file);
    });
    // Don't set Content-Type header - axios will set it automatically with boundary for FormData
    const response = await api.post('/blog/upload-images', formData);
    const result = unwrap(response) as { urls: string[] };
    return result.urls;
  },
};

// Services API
export const servicesService = {
  getAll: async (params?: {
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    search?: string;
    category?: string;
  }) => {
    const response = await api.get('/services', params ? { params } : {});
    return unwrap(response);
  },
  getById: async (id: string) => {
    const response = await api.get(`/services/${id}`, { params: { raw: 'true' } });
    return unwrap(response);
  },
  getProjects: async (id: string) => {
    const response = await api.get(`/services/${id}/projects`);
    return unwrap(response);
  },
  getCategories: async () => {
    const response = await api.get('/services/categories');
    return unwrap(response);
  },
  create: async (data: Record<string, unknown>) => {
    const response = await api.post('/services', data);
    return unwrap(response);
  },
  update: async (id: string, data: Record<string, unknown>) => {
    const response = await api.put(`/services/${id}`, data);
    return unwrap(response);
  },
  delete: async (id: string) => {
    await api.delete(`/services/${id}`);
  },
};

// Contact API
export const contactService = {
  getAll: async () => {
    const response = await api.get('/contact');
    return unwrap(response);
  },
  getById: async (id: string) => {
    const response = await api.get(`/contact/${id}`);
    return unwrap(response);
  },
  markAsRead: async (id: string) => {
    const response = await api.put(`/contact/${id}/read`);
    return unwrap(response);
  },
  delete: async (id: string) => {
    await api.delete(`/contact/${id}`);
  },
};

// FAQ API
export const faqService = {
  getAll: async () => {
    const response = await api.get('/faq');
    return unwrap(response);
  },
  getById: async (id: string) => {
    const response = await api.get(`/faq/${id}`, { params: { raw: 'true' } });
    return unwrap(response);
  },
  create: async (data: Record<string, unknown>) => {
    const response = await api.post('/faq', data);
    return unwrap(response);
  },
  update: async (id: string, data: Record<string, unknown>) => {
    const response = await api.put(`/faq/${id}`, data);
    return unwrap(response);
  },
  delete: async (id: string) => {
    await api.delete(`/faq/${id}`);
  },
};

// Stories API
export const storiesService = {
  getAll: async (serviceId?: string) => {
    const response = await api.get('/stories', { params: serviceId ? { serviceId } : {} });
    return unwrap(response);
  },
  getById: async (id: string) => {
    const response = await api.get(`/stories/${id}`);
    return unwrap(response);
  },
  getGrouped: async () => {
    const response = await api.get('/stories/grouped');
    return unwrap(response);
  },
  getByService: async (serviceId: string) => {
    const response = await api.get(`/stories/service/${serviceId}`);
    return unwrap(response);
  },
  create: async (data: Record<string, unknown>) => {
    const response = await api.post('/stories', data);
    return unwrap(response);
  },
  update: async (id: string, data: Record<string, unknown>) => {
    const response = await api.put(`/stories/${id}`, data);
    return unwrap(response);
  },
  delete: async (id: string) => {
    await api.delete(`/stories/${id}`);
  },
};

// Site Settings API
export const siteSettingsService = {
  get: async () => {
    const response = await api.get('/site-settings');
    return unwrap(response);
  },
  update: async (data: Record<string, unknown>) => {
    const response = await api.put('/site-settings', data);
    return unwrap(response);
  },
};

// Users API - Re-export from separate file for Turbopack compatibility
export { usersService } from './users.service';

// Upload API
export const uploadService = {
  uploadImage: async (file: File): Promise<string> => {
    // Validate file
    if (!file || !(file instanceof File)) {
      throw new Error('Invalid file provided');
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      throw new Error('File must be an image');
    }

    // Validate file size (10MB limit)
    const maxSize = 10 * 1024 * 1024;
    if (file.size > maxSize) {
      throw new Error(`File size must be less than ${maxSize / 1024 / 1024}MB`);
    }

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await api.post('/upload/image', formData, {
        timeout: 60000, // 60 seconds timeout
      });

      const result = unwrap(response) as { url: string } | string;

      // Handle different response formats
      let imageUrl: string;
      if (typeof result === 'string') {
        imageUrl = result;
      } else if (result && typeof result === 'object' && 'url' in result) {
        imageUrl = result.url;
      } else {
        throw new Error('Unexpected response format from upload endpoint');
      }

      if (!imageUrl || typeof imageUrl !== 'string') {
        throw new Error('No valid URL returned from upload endpoint');
      }

      return imageUrl;
    } catch (error) {
      // Extract user-friendly error message
      const errorResponse = (error as {
        response?: { status?: number; data?: { message?: string } };
        message?: string;
      })?.response;

      if (errorResponse?.data?.message) {
        throw new Error(errorResponse.data.message);
      }

      if (errorResponse?.status === 400) {
        throw new Error('Invalid file. Please check file type and size.');
      }

      if (errorResponse?.status === 500) {
        throw new Error(
          'Upload failed. Please check Cloudinary configuration or try again later.',
        );
      }

      throw error instanceof Error
        ? error
        : new Error('Failed to upload image');
    }
  },
  uploadImages: async (files: File[]): Promise<string[]> => {
    if (!files || files.length === 0) {
      throw new Error('No files provided');
    }

    // Validate all files
    files.forEach((file, index) => {
      if (!file || !(file instanceof File)) {
        throw new Error(`Invalid file at index ${index}`);
      }
      if (!file.type.startsWith('image/')) {
        throw new Error(`File at index ${index} must be an image`);
      }
      const maxSize = 10 * 1024 * 1024;
      if (file.size > maxSize) {
        throw new Error(
          `File at index ${index} exceeds size limit of ${maxSize / 1024 / 1024}MB`,
        );
      }
    });

    const formData = new FormData();
    files.forEach((file) => {
      formData.append('files', file);
    });

    try {
      const response = await api.post('/upload/images', formData, {
        timeout: 120000, // 120 seconds for multiple files
      });

      const result = unwrap(response) as { urls: string[] };

      if (!result.urls || !Array.isArray(result.urls)) {
        throw new Error('Unexpected response format from upload endpoint');
      }

      return result.urls;
    } catch (error) {
      const errorResponse = (error as {
        response?: { status?: number; data?: { message?: string } };
        message?: string;
      })?.response;

      if (errorResponse?.data?.message) {
        throw new Error(errorResponse.data.message);
      }

      throw error instanceof Error
        ? error
        : new Error('Failed to upload images');
    }
  },
};

