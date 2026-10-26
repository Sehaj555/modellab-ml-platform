import apiClient from './client';
import { initialProjects } from './demoData';

let localProjects = [...initialProjects];
const isDemo = () => localStorage.getItem('modellab_token') === 'demo-preview-jwt-token';

export const projectsApi = {
  getProjects: async () => {
    try {
      const response = await apiClient.get('/projects/');
      return response.data;
    } catch (err) {
      if (isDemo()) return localProjects;
      throw err;
    }
  },

  getProject: async (projectId) => {
    try {
      const response = await apiClient.get(`/projects/${projectId}`);
      return response.data;
    } catch (err) {
      if (isDemo()) {
        return localProjects.find((p) => String(p.id) === String(projectId)) || localProjects[0];
      }
      throw err;
    }
  },

  createProject: async (data) => {
    try {
      const response = await apiClient.post('/projects/', data);
      return response.data;
    } catch (err) {
      if (isDemo()) {
        const newProj = { id: Date.now(), name: data.name, description: data.description };
        localProjects.push(newProj);
        return newProj;
      }
      throw err;
    }
  },

  updateProject: async (projectId, data) => {
    try {
      const response = await apiClient.put(`/projects/${projectId}`, data);
      return response.data;
    } catch (err) {
      if (isDemo()) {
        localProjects = localProjects.map((p) =>
          String(p.id) === String(projectId) ? { ...p, ...data } : p
        );
        return { id: Number(projectId), ...data };
      }
      throw err;
    }
  },

  deleteProject: async (projectId) => {
    try {
      const response = await apiClient.delete(`/projects/${projectId}`);
      return response.data;
    } catch (err) {
      if (isDemo()) {
        localProjects = localProjects.filter((p) => String(p.id) !== String(projectId));
        return { message: 'Project deleted successfully' };
      }
      throw err;
    }
  },

  getProjectSummary: async (projectId) => {
    try {
      const response = await apiClient.get(`/projects/${projectId}/summary`);
      return response.data;
    } catch (err) {
      if (isDemo()) {
        return {
          project_id: Number(projectId),
          project_name: localProjects.find((p) => String(p.id) === String(projectId))?.name || 'ML Workspace',
          total_experiments: 2,
          total_runs: 4,
          completed_runs: 3,
          running_runs: 1,
        };
      }
      throw err;
    }
  },
};
