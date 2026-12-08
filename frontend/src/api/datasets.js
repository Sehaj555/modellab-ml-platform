import apiClient from './client';

export const datasetsApi = {
  getDatasets: async (projectId) => {
    const response = await apiClient.get(`/projects/${projectId}/datasets/`);
    return response.data;
  },

  getDataset: async (projectId, datasetId) => {
    const response = await apiClient.get(`/projects/${projectId}/datasets/${datasetId}`);
    return response.data;
  },

  createDataset: async (projectId, data) => {
    const response = await apiClient.post(`/projects/${projectId}/datasets/`, data);
    return response.data;
  },

  updateDataset: async (projectId, datasetId, data) => {
    const response = await apiClient.put(`/projects/${projectId}/datasets/${datasetId}`, data);
    return response.data;
  },

  deleteDataset: async (projectId, datasetId) => {
    const response = await apiClient.delete(`/projects/${projectId}/datasets/${datasetId}`);
    return response.data;
  },

  // Dataset Versions
  getVersions: async (projectId, datasetId) => {
    const response = await apiClient.get(
      `/projects/${projectId}/datasets/${datasetId}/versions/`
    );
    return response.data;
  },

  uploadVersion: async (projectId, datasetId, file, changeDescription = '') => {
    const formData = new FormData();
    formData.append('file', file);
    if (changeDescription && changeDescription.trim()) {
      formData.append('change_description', changeDescription.trim());
    }
    const response = await apiClient.post(
      `/projects/${projectId}/datasets/${datasetId}/versions/upload`,
      formData,
      {
        timeout: 120000,
        headers: { 'Content-Type': undefined },
      }
    );
    return response.data;
  },

  compareVersions: async (projectId, datasetId, versionA, versionB) => {
    const response = await apiClient.get(
      `/projects/${projectId}/datasets/${datasetId}/versions/compare`,
      {
        params: { version_a: versionA, version_b: versionB },
      }
    );
    return response.data;
  },

  getVersionProfile: async (projectId, datasetId, versionId) => {
    const response = await apiClient.get(
      `/projects/${projectId}/datasets/${datasetId}/versions/${versionId}/profile`
    );
    return response.data;
  },

  downloadVersion: async (projectId, datasetId, versionId, filename = 'dataset.csv') => {
    const response = await apiClient.get(
      `/projects/${projectId}/datasets/${datasetId}/versions/${versionId}/download`,
      { responseType: 'blob' }
    );
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};
