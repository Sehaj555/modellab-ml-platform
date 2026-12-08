import apiClient from './client';

export const experimentsApi = {
  getExperiments: async (projectId) => {
    const response = await apiClient.get(`/projects/${projectId}/experiments`);
    return response.data;
  },

  getExperiment: async (projectId, experimentId) => {
    const response = await apiClient.get(`/projects/${projectId}/experiments/${experimentId}`);
    return response.data;
  },

  createExperiment: async (projectId, data) => {
    const response = await apiClient.post(`/projects/${projectId}/experiments`, data);
    return response.data;
  },

  updateExperiment: async (projectId, experimentId, data) => {
    const response = await apiClient.put(`/projects/${projectId}/experiments/${experimentId}`, data);
    return response.data;
  },

  deleteExperiment: async (projectId, experimentId) => {
    const response = await apiClient.delete(`/projects/${projectId}/experiments/${experimentId}`);
    return response.data;
  },

  compareRuns: async (projectId, experimentId) => {
    const response = await apiClient.get(
      `/projects/${projectId}/experiments/${experimentId}/compare`
    );
    return response.data;
  },
};
