import apiClient from './client';

const isDemo = () => localStorage.getItem('modellab_token') === 'demo-preview-jwt-token';

const fallbackMetrics = {
  24: [
    { id: 1, run_id: 24, name: 'accuracy', value: 0.948 },
    { id: 2, run_id: 24, name: 'f1_score', value: 0.943 },
    { id: 3, run_id: 24, name: 'precision', value: 0.945 },
    { id: 4, run_id: 24, name: 'recall', value: 0.941 },
  ],
  23: [
    { id: 5, run_id: 23, name: 'accuracy', value: 0.939 },
    { id: 6, run_id: 23, name: 'f1_score', value: 0.935 },
  ],
  22: [
    { id: 7, run_id: 22, name: 'accuracy', value: 0.917 },
    { id: 8, run_id: 22, name: 'f1_score', value: 0.911 },
  ],
  25: [{ id: 9, run_id: 25, name: 'accuracy', value: 0.952 }],
};

export const metricsApi = {
  getMetrics: async (runId) => {
    try {
      const response = await apiClient.get(`/runs/${runId}/metrics`);
      return response.data;
    } catch (err) {
      if (isDemo()) {
        return fallbackMetrics[runId] || [
          { id: 10, run_id: Number(runId), name: 'accuracy', value: 0.932 },
          { id: 11, run_id: Number(runId), name: 'f1_score', value: 0.928 },
        ];
      }
      throw err;
    }
  },

  getMetric: async (runId, metricId) => {
    try {
      const response = await apiClient.get(`/runs/${runId}/metrics/${metricId}`);
      return response.data;
    } catch (err) {
      if (isDemo()) return { id: Number(metricId), run_id: Number(runId), name: 'accuracy', value: 0.948 };
      throw err;
    }
  },

  createMetric: async (runId, data) => {
    try {
      const response = await apiClient.post(`/runs/${runId}/metrics`, {
        name: data.name,
        value: parseFloat(data.value),
      });
      return response.data;
    } catch (err) {
      if (isDemo()) {
        const newM = { id: Date.now(), run_id: Number(runId), name: data.name, value: parseFloat(data.value) };
        if (!fallbackMetrics[runId]) fallbackMetrics[runId] = [];
        fallbackMetrics[runId].push(newM);
        return newM;
      }
      throw err;
    }
  },

  updateMetric: async (runId, metricId, data) => {
    try {
      const response = await apiClient.put(`/runs/${runId}/metrics/${metricId}`, {
        name: data.name,
        value: parseFloat(data.value),
      });
      return response.data;
    } catch (err) {
      if (isDemo()) return { id: Number(metricId), run_id: Number(runId), name: data.name, value: parseFloat(data.value) };
      throw err;
    }
  },

  deleteMetric: async (runId, metricId) => {
    try {
      const response = await apiClient.delete(`/runs/${runId}/metrics/${metricId}`);
      return response.data;
    } catch (err) {
      if (isDemo()) {
        if (fallbackMetrics[runId]) {
          fallbackMetrics[runId] = fallbackMetrics[runId].filter((m) => String(m.id) !== String(metricId));
        }
        return { message: 'Metric deleted successfully' };
      }
      throw err;
    }
  },
};
