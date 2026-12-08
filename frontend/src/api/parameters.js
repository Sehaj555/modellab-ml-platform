import apiClient from './client';

export const parametersApi = {
  getParameters: async (runId) => {
    const response = await apiClient.get(`/runs/${runId}/parameters`);
    return response.data;
  },

  getParameter: async (runId, parameterId) => {
    const response = await apiClient.get(`/runs/${runId}/parameters/${parameterId}`);
    return response.data;
  },

  createParameter: async (runId, data) => {
    const response = await apiClient.post(`/runs/${runId}/parameters`, {
      name: data.name,
      value: String(data.value),
    });
    return response.data;
  },

  updateParameter: async (runId, parameterId, data) => {
    const response = await apiClient.put(`/runs/${runId}/parameters/${parameterId}`, {
      name: data.name,
      value: String(data.value),
    });
    return response.data;
  },

  deleteParameter: async (runId, parameterId) => {
    const response = await apiClient.delete(`/runs/${runId}/parameters/${parameterId}`);
    return response.data;
  },
};
