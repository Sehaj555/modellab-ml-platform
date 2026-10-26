import apiClient from './client';

const isDemo = () => localStorage.getItem('modellab_token') === 'demo-preview-jwt-token';

const fallbackParams = {
  24: [
    { id: 1, run_id: 24, name: 'learning_rate', value: '0.01' },
    { id: 2, run_id: 24, name: 'n_estimators', value: '100' },
    { id: 3, run_id: 24, name: 'max_depth', value: '10' },
  ],
  23: [
    { id: 4, run_id: 23, name: 'learning_rate', value: '0.05' },
    { id: 5, run_id: 23, name: 'n_estimators', value: '150' },
    { id: 6, run_id: 23, name: 'max_depth', value: '6' },
  ],
  22: [
    { id: 7, run_id: 22, name: 'C', value: '1.0' },
    { id: 8, run_id: 22, name: 'solver', value: 'lbfgs' },
  ],
  25: [
    { id: 9, run_id: 25, name: 'learning_rate', value: '0.02' },
    { id: 10, run_id: 25, name: 'num_leaves', value: '31' },
  ],
};

export const parametersApi = {
  getParameters: async (runId) => {
    try {
      const response = await apiClient.get(`/runs/${runId}/parameters`);
      return response.data;
    } catch (err) {
      if (isDemo()) {
        return fallbackParams[runId] || [{ id: 1, run_id: Number(runId), name: 'n_estimators', value: '100' }];
      }
      throw err;
    }
  },

  getParameter: async (runId, parameterId) => {
    try {
      const response = await apiClient.get(`/runs/${runId}/parameters/${parameterId}`);
      return response.data;
    } catch (err) {
      if (isDemo()) return { id: Number(parameterId), run_id: Number(runId), name: 'n_estimators', value: '100' };
      throw err;
    }
  },

  createParameter: async (runId, data) => {
    try {
      const response = await apiClient.post(`/runs/${runId}/parameters`, {
        name: data.name,
        value: String(data.value),
      });
      return response.data;
    } catch (err) {
      if (isDemo()) {
        const newP = { id: Date.now(), run_id: Number(runId), name: data.name, value: String(data.value) };
        if (!fallbackParams[runId]) fallbackParams[runId] = [];
        fallbackParams[runId].push(newP);
        return newP;
      }
      throw err;
    }
  },

  updateParameter: async (runId, parameterId, data) => {
    try {
      const response = await apiClient.put(`/runs/${runId}/parameters/${parameterId}`, {
        name: data.name,
        value: String(data.value),
      });
      return response.data;
    } catch (err) {
      if (isDemo()) return { id: Number(parameterId), run_id: Number(runId), name: data.name, value: String(data.value) };
      throw err;
    }
  },

  deleteParameter: async (runId, parameterId) => {
    try {
      const response = await apiClient.delete(`/runs/${runId}/parameters/${parameterId}`);
      return response.data;
    } catch (err) {
      if (isDemo()) {
        if (fallbackParams[runId]) {
          fallbackParams[runId] = fallbackParams[runId].filter((p) => String(p.id) !== String(parameterId));
        }
        return { message: 'Parameter deleted successfully' };
      }
      throw err;
    }
  },
};
