import apiClient from './client';

export const intelligenceApi = {
  investigateProject: async (
    projectId,
    { run_a_id, run_b_id, use_llm = true, save_report = true } = {}
  ) => {
    const response = await apiClient.post(
      `/intelligence/projects/${projectId}/investigate`,
      {
        run_a_id: run_a_id ? Number(run_a_id) : null,
        run_b_id: run_b_id ? Number(run_b_id) : null,
        use_llm,
        save_report,
      },
      { timeout: 60000 }
    );
    return response.data;
  },

  getHistory: async (projectId, limit = 15) => {
    const response = await apiClient.get(`/intelligence/projects/${projectId}/history`, {
      params: { limit },
    });
    return response.data;
  },

  deleteReport: async (reportId) => {
    const response = await apiClient.delete(`/intelligence/reports/${reportId}`);
    return response.data;
  },
};
