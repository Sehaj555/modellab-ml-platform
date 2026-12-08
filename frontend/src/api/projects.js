import apiClient from './client';

export const projectsApi = {
  getProjects: async () => {
    const response = await apiClient.get('/projects/');
    return response.data;
  },

  getProject: async (projectId) => {
    const response = await apiClient.get(`/projects/${projectId}`);
    return response.data;
  },

  createProject: async (data) => {
    const response = await apiClient.post('/projects/', data);
    return response.data;
  },

  updateProject: async (projectId, data) => {
    const response = await apiClient.put(`/projects/${projectId}`, data);
    return response.data;
  },

  deleteProject: async (projectId) => {
    const response = await apiClient.delete(`/projects/${projectId}`);
    return response.data;
  },

  getProjectSummary: async (projectId) => {
    const response = await apiClient.get(`/projects/${projectId}/summary`);
    return response.data;
  },

  getProjectWorkspace: async (projectId) => {
    const response = await apiClient.get(`/projects/${projectId}/workspace`);
    return response.data;
  },
};
