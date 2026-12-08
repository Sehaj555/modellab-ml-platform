import apiClient from './client';

export const runsApi = {
  getRuns: async (experimentId) => {
    const response = await apiClient.get(`/experiments/${experimentId}/runs`);
    return response.data;
  },

  getRun: async (experimentId, runId) => {
    const response = await apiClient.get(`/experiments/${experimentId}/runs/${runId}`);
    return response.data;
  },

  getRunDetails: async (experimentId, runId) => {
    const response = await apiClient.get(`/experiments/${experimentId}/runs/${runId}/details`);
    return response.data;
  },

  createRun: async (experimentId, data) => {
    const response = await apiClient.post(`/experiments/${experimentId}/runs`, data);
    return response.data;
  },

  updateRun: async (experimentId, runId, data) => {
    const response = await apiClient.put(`/experiments/${experimentId}/runs/${runId}`, data);
    return response.data;
  },

  deleteRun: async (experimentId, runId) => {
    const response = await apiClient.delete(`/experiments/${experimentId}/runs/${runId}`);
    return response.data;
  },

  startRun: async (experimentId, runId) => {
    const response = await apiClient.post(`/experiments/${experimentId}/runs/${runId}/start`);
    return response.data;
  },

  completeRun: async (experimentId, runId) => {
    const response = await apiClient.post(`/experiments/${experimentId}/runs/${runId}/complete`);
    return response.data;
  },

  failRun: async (experimentId, runId) => {
    const response = await apiClient.post(`/experiments/${experimentId}/runs/${runId}/fail`);
    return response.data;
  },
};
