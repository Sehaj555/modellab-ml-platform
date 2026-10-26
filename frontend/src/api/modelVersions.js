import apiClient from './client';

const isDemo = () => localStorage.getItem('modellab_token') === 'demo-preview-jwt-token';

const fallbackVersions = {
  24: [{ id: 1, run_id: 24, version: 'v1.2', model_name: 'Random Forest', file_path: 'models/random_forest_v1.2.pkl', created_at: '2026-10-17T11:49:00Z' }],
  23: [{ id: 2, run_id: 23, version: 'v1.1', model_name: 'XGBoost', file_path: 'models/xgboost_v1.1.json', created_at: '2026-10-17T11:34:00Z' }],
  22: [{ id: 3, run_id: 22, version: 'v1.0', model_name: 'Logistic Regression', file_path: 'models/logistic_v1.0.joblib', created_at: '2026-10-17T10:17:00Z' }],
};

export const modelVersionsApi = {
  getModelVersions: async (runId) => {
    try {
      const response = await apiClient.get(`/runs/${runId}/model-versions`);
      return response.data;
    } catch (err) {
      if (isDemo()) return fallbackVersions[runId] || [];
      throw err;
    }
  },

  getModelVersion: async (runId, modelVersionId) => {
    try {
      const response = await apiClient.get(`/runs/${runId}/model-versions/${modelVersionId}`);
      return response.data;
    } catch (err) {
      if (isDemo()) {
        return fallbackVersions[runId]?.[0] || { id: Number(modelVersionId), run_id: Number(runId), version: 'v1.0', model_name: 'Model' };
      }
      throw err;
    }
  },

  createModelVersion: async (runId, data) => {
    try {
      const response = await apiClient.post(`/runs/${runId}/model-versions`, {
        version: data.version,
        model_name: data.model_name,
        file_path: data.file_path || null,
      });
      return response.data;
    } catch (err) {
      if (isDemo()) {
        const newV = {
          id: Date.now(),
          run_id: Number(runId),
          version: data.version,
          model_name: data.model_name,
          file_path: data.file_path || null,
          created_at: new Date().toISOString(),
        };
        if (!fallbackVersions[runId]) fallbackVersions[runId] = [];
        fallbackVersions[runId].push(newV);
        return newV;
      }
      throw err;
    }
  },

  updateModelVersion: async (runId, modelVersionId, data) => {
    try {
      const response = await apiClient.put(`/runs/${runId}/model-versions/${modelVersionId}`, {
        version: data.version,
        model_name: data.model_name,
        file_path: data.file_path || null,
      });
      return response.data;
    } catch (err) {
      if (isDemo()) return { id: Number(modelVersionId), run_id: Number(runId), ...data };
      throw err;
    }
  },

  deleteModelVersion: async (runId, modelVersionId) => {
    try {
      const response = await apiClient.delete(`/runs/${runId}/model-versions/${modelVersionId}`);
      return response.data;
    } catch (err) {
      if (isDemo()) {
        if (fallbackVersions[runId]) {
          fallbackVersions[runId] = fallbackVersions[runId].filter((v) => String(v.id) !== String(modelVersionId));
        }
        return { message: 'Model version deleted successfully' };
      }
      throw err;
    }
  },
};
