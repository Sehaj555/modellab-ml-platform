import apiClient from './client';
import { initialDatasets } from './demoData';

let localDatasets = { ...initialDatasets };
const isDemo = () => localStorage.getItem('modellab_token') === 'demo-preview-jwt-token';

export const datasetsApi = {
  getDatasets: async (projectId) => {
    try {
      const response = await apiClient.get(`/projects/${projectId}/datasets/`);
      return response.data;
    } catch (err) {
      if (isDemo()) {
        return localDatasets[projectId] || [
          { id: 1, project_id: Number(projectId), name: 'features_v1.parquet', description: 'Normalized features', file_path: 'data/features.parquet' },
        ];
      }
      throw err;
    }
  },

  getDataset: async (projectId, datasetId) => {
    try {
      const response = await apiClient.get(`/projects/${projectId}/datasets/${datasetId}`);
      return response.data;
    } catch (err) {
      if (isDemo()) {
        const list = localDatasets[projectId] || [];
        return list.find((d) => String(d.id) === String(datasetId)) || list[0];
      }
      throw err;
    }
  },

  createDataset: async (projectId, data) => {
    try {
      const response = await apiClient.post(`/projects/${projectId}/datasets/`, data);
      return response.data;
    } catch (err) {
      if (isDemo()) {
        const newD = { id: Date.now(), project_id: Number(projectId), ...data };
        if (!localDatasets[projectId]) localDatasets[projectId] = [];
        localDatasets[projectId].push(newD);
        return newD;
      }
      throw err;
    }
  },

  updateDataset: async (projectId, datasetId, data) => {
    try {
      const response = await apiClient.put(`/projects/${projectId}/datasets/${datasetId}`, data);
      return response.data;
    } catch (err) {
      if (isDemo()) return { id: Number(datasetId), project_id: Number(projectId), ...data };
      throw err;
    }
  },

  deleteDataset: async (projectId, datasetId) => {
    try {
      const response = await apiClient.delete(`/projects/${projectId}/datasets/${datasetId}`);
      return response.data;
    } catch (err) {
      if (isDemo()) {
        if (localDatasets[projectId]) {
          localDatasets[projectId] = localDatasets[projectId].filter((d) => String(d.id) !== String(datasetId));
        }
        return { message: 'Dataset deleted successfully' };
      }
      throw err;
    }
  },
};
