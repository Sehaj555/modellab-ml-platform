import apiClient from './client';
import { initialRuns } from './demoData';

let localRuns = { ...initialRuns };
const isDemo = () => localStorage.getItem('modellab_token') === 'demo-preview-jwt-token';

export const runsApi = {
  getRuns: async (experimentId) => {
    try {
      const response = await apiClient.get(`/experiments/${experimentId}/runs`);
      return response.data;
    } catch (err) {
      if (isDemo()) {
        return (
          localRuns[experimentId] || [
            { id: 24, experiment_id: Number(experimentId), model_name: 'Random Forest', status: 'COMPLETED', started_at: '2026-10-17T11:45:00Z', completed_at: '2026-10-17T11:48:32Z' },
            { id: 23, experiment_id: Number(experimentId), model_name: 'XGBoost', status: 'COMPLETED', started_at: '2026-10-17T11:30:00Z', completed_at: '2026-10-17T11:33:14Z' },
          ]
        );
      }
      throw err;
    }
  },

  getRun: async (experimentId, runId) => {
    try {
      const response = await apiClient.get(`/experiments/${experimentId}/runs/${runId}`);
      return response.data;
    } catch (err) {
      if (isDemo()) {
        const list = localRuns[experimentId] || [];
        return (
          list.find((r) => String(r.id) === String(runId)) || {
            id: Number(runId), experiment_id: Number(experimentId), model_name: 'Random Forest', status: 'COMPLETED',
            started_at: '2026-10-17T11:45:00Z', completed_at: '2026-10-17T11:48:32Z',
          }
        );
      }
      throw err;
    }
  },

  createRun: async (experimentId, data) => {
    try {
      const response = await apiClient.post(`/experiments/${experimentId}/runs`, data);
      return response.data;
    } catch (err) {
      if (isDemo()) {
        const newR = {
          id: Math.floor(Math.random() * 900) + 100,
          experiment_id: Number(experimentId),
          model_name: data.model_name,
          status: 'PENDING',
          started_at: null,
          completed_at: null,
          metrics: [],
          parameters: [],
          model_versions: [],
        };
        if (!localRuns[experimentId]) localRuns[experimentId] = [];
        localRuns[experimentId].unshift(newR);
        return newR;
      }
      throw err;
    }
  },

  updateRun: async (experimentId, runId, data) => {
    try {
      const response = await apiClient.put(`/experiments/${experimentId}/runs/${runId}`, data);
      return response.data;
    } catch (err) {
      if (isDemo()) return { id: Number(runId), experiment_id: Number(experimentId), ...data };
      throw err;
    }
  },

  deleteRun: async (experimentId, runId) => {
    try {
      const response = await apiClient.delete(`/experiments/${experimentId}/runs/${runId}`);
      return response.data;
    } catch (err) {
      if (isDemo()) {
        if (localRuns[experimentId]) {
          localRuns[experimentId] = localRuns[experimentId].filter((r) => String(r.id) !== String(runId));
        }
        return { message: 'Run deleted successfully' };
      }
      throw err;
    }
  },

  startRun: async (experimentId, runId) => {
    try {
      const response = await apiClient.post(`/experiments/${experimentId}/runs/${runId}/start`);
      return response.data;
    } catch (err) {
      if (isDemo()) {
        const r = (localRuns[experimentId] || []).find((x) => String(x.id) === String(runId));
        if (r) {
          r.status = 'RUNNING';
          r.started_at = new Date().toISOString();
          return r;
        }
        return { id: Number(runId), status: 'RUNNING', started_at: new Date().toISOString() };
      }
      throw err;
    }
  },

  completeRun: async (experimentId, runId) => {
    try {
      const response = await apiClient.post(`/experiments/${experimentId}/runs/${runId}/complete`);
      return response.data;
    } catch (err) {
      if (isDemo()) {
        const r = (localRuns[experimentId] || []).find((x) => String(x.id) === String(runId));
        if (r) {
          r.status = 'COMPLETED';
          r.completed_at = new Date().toISOString();
          return r;
        }
        return { id: Number(runId), status: 'COMPLETED', completed_at: new Date().toISOString() };
      }
      throw err;
    }
  },
};
