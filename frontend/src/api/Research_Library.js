
import apiClient from './client';

export const researchLibraryApi = {
  getDocuments: async () => {
    const response = await apiClient.get('/research-library/');
    return response.data;
  },

  uploadDocument: async (title, file) => {
    const formData = new FormData();
    formData.append('title', title);
    formData.append('file', file);

    const response = await apiClient.post(
      '/research-library/upload',
      formData,
      { timeout: 180000 }
    );

    return response.data;
  },

  getDocument: async (documentId) => {
    const response = await apiClient.get(`/research-library/${documentId}`);
    return response.data;
  },

  deleteDocument: async (documentId) => {
    const response = await apiClient.delete(`/research-library/${documentId}`);
    return response.data;
  },

  askQuestion: async (documentId, question) => {
    const response = await apiClient.post(
      `/research-library/${documentId}/ask`,
      { question },
      { timeout: 120000 }
    );

    return response.data;
  },
};
