
import apiClient from './client';

export const researchLibraryApi = {
  // Fetch all papers belonging to the authenticated user
  getDocuments: async () => {
    const response = await apiClient.get('/research-library/');
    return response.data;
  },

  // Upload a PDF and process it through the backend pipeline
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
          'Content-Type': 'multipart/form-data',
        },
      }
    );

    return response.data;
  },

  // Fetch one paper with its revision notes
  getDocument: async (documentId) => {
    const response = await apiClient.get(
      `/research-library/${documentId}`
    );
    return response.data;
  },

  // Delete a paper
  deleteDocument: async (documentId) => {
    const response = await apiClient.delete(
      `/research-library/${documentId}`
    );
    return response.data;
  },

  // Ask a question about a specific paper
  askQuestion: async (documentId, question) => {
    const response = await apiClient.post(
      `/research-library/${documentId}/ask`,
      { question },
      { timeout: 120000 }
    );

    return response.data;
  },
};
