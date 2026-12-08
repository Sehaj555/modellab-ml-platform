import apiClient from './client';

export const metricsApi = {
  getMetrics: async (runId) => {
    const response = await apiClient.get(`/runs/${runId}/metrics`);
    return response.data;
  },

  getMetric: async (runId, metricId) => {
    const response = await apiClient.get(`/runs/${runId}/metrics/${metricId}`);
    return response.data;
  },

  createMetric: async (runId, data) => {
    const response = await apiClient.post(`/runs/${runId}/metrics`, {
      name: data.name,
      value: parseFloat(data.value),
    });
    return response.data;
  },

  updateMetric: async (runId, metricId, data) => {
    const response = await apiClient.put(`/runs/${runId}/metrics/${metricId}`, {
      name: data.name,
      value: parseFloat(data.value),
    });
    return response.data;
  },

  deleteMetric: async (runId, metricId) => {
    const response = await apiClient.delete(`/runs/${runId}/metrics/${metricId}`);
    return response.data;
  },
};
