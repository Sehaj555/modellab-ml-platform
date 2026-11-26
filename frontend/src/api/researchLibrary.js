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
    {
      timeout: 180000,
      headers: {
        'Content-Type': undefined,
      },
    }
  );

  return response.data;
},
  getDocument: async (id) => {
    const response = await apiClient.get(`/research-library/${id}`);
    return response.data;
  },

  deleteDocument: async (id) => {
    const response = await apiClient.delete(`/research-library/${id}`);
    return response.data;
  },

  askQuestion: async (id, question) => {
    const response = await apiClient.post(
      `/research-library/${id}/ask`,
      { question },
      { timeout: 120000 }
    );
    return response.data;
  },
};
