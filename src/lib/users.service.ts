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

// Users API
export const usersService = {
  getAll: async () => {
    const response = await api.get('/users');
    return unwrap(response);
  },
  getById: async (id: string) => {
    const response = await api.get(`/users/${id}`);
    return unwrap(response);
  },
  create: async (data: Record<string, unknown>) => {
    const response = await api.post('/users', data);
    return unwrap(response);
  },
  update: async (id: string, data: Record<string, unknown>) => {
    const response = await api.put(`/users/${id}`, data);
    return unwrap(response);
  },
  delete: async (id: string) => {
    await api.delete(`/users/${id}`);
  },
};

