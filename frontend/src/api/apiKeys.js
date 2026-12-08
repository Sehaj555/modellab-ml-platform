import apiClient from './client';

export const apiKeysApi = {
  getMe: async () => {
    const response = await apiClient.get('/auth/me');
    return response.data;
  },

  listKeys: async () => {
    const response = await apiClient.get('/api-keys/');
    return response.data;
  },

  createKey: async (name) => {
    const response = await apiClient.post('/api-keys/', { name });
    return response.data;
  },

  revokeKey: async (keyId) => {
    const response = await apiClient.delete(`/api-keys/${keyId}`);
    return response.data;
  },
};
