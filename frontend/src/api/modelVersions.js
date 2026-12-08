import apiClient from './client';

export const modelVersionsApi = {
  getModelVersions: async (runId) => {
    const response = await apiClient.get(`/runs/${runId}/model-versions`);
    return response.data;
  },

  getModelVersion: async (runId, modelVersionId) => {
    const response = await apiClient.get(`/runs/${runId}/model-versions/${modelVersionId}`);
    return response.data;
  },

  createModelVersion: async (runId, data) => {
    const response = await apiClient.post(`/runs/${runId}/model-versions`, {
      version: data.version,
      model_name: data.model_name,
      file_path: data.file_path || null,
    });
    return response.data;
  },

  updateModelVersion: async (runId, modelVersionId, data) => {
    const response = await apiClient.put(`/runs/${runId}/model-versions/${modelVersionId}`, {
      version: data.version,
      model_name: data.model_name,
      file_path: data.file_path || null,
    });
    return response.data;
  },

  deleteModelVersion: async (runId, modelVersionId) => {
    const response = await apiClient.delete(`/runs/${runId}/model-versions/${modelVersionId}`);
    return response.data;
  },
};
