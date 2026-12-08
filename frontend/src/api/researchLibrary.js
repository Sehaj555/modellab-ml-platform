import apiClient from './client';

export const researchLibraryApi = {
  getDocuments: async () => {
    const response = await apiClient.get('/research-library/');
    return response.data;
  },

  uploadDocument: async (title, file, meta = {}) => {
    const formData = new FormData();
    formData.append('title', title);
    formData.append('file', file);
    if (meta.authors?.trim()) formData.append('authors', meta.authors.trim());
    if (meta.publication_year) formData.append('publication_year', String(meta.publication_year));
    if (meta.topic_tags?.trim()) formData.append('topic_tags', meta.topic_tags.trim());

    const response = await apiClient.post('/research-library/upload', formData, {
      timeout: 180000,
      headers: {
        'Content-Type': undefined,
      },
    });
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

  retryDocument: async (id) => {
    const response = await apiClient.post(`/research-library/${id}/retry`);
    return response.data;
  },

  getJobStatus: async (jobId) => {
    const response = await apiClient.get(`/jobs/${jobId}`);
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

  searchSemantic: async (query, topK = 8) => {
    const response = await apiClient.get('/research-library/search', {
      params: { q: query, top_k: topK },
      timeout: 30000,
    });
    return response.data;
  },

  addLink: async (documentId, payload) => {
    const response = await apiClient.post(`/research-library/${documentId}/links`, payload);
    return response.data;
  },

  removeLink: async (documentId, linkId) => {
    const response = await apiClient.delete(`/research-library/${documentId}/links/${linkId}`);
    return response.data;
  },

  fetchPdfBlobUrl: async (documentId) => {
    const response = await apiClient.get(`/research-library/${documentId}/pdf`, {
      responseType: 'blob',
      timeout: 60000,
    });
    const blob = new Blob([response.data], { type: 'application/pdf' });
    return window.URL.createObjectURL(blob);
  },
};
