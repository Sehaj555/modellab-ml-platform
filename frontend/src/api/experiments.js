import apiClient from './client';
import { initialExperiments } from './demoData';

let localExperiments = { ...initialExperiments };
const isDemo = () => localStorage.getItem('modellab_token') === 'demo-preview-jwt-token';

export const experimentsApi = {
  getExperiments: async (projectId) => {
    try {
      const response = await apiClient.get(`/projects/${projectId}/experiments`);
      return response.data;
    } catch (err) {
      if (isDemo()) {
        return localExperiments[projectId] || [
          { id: 101, project_id: Number(projectId), name: 'Model Baseline Sweep', description: 'Evaluation pipeline' },
        ];
      }
      throw err;
    }
  },

  getExperiment: async (projectId, experimentId) => {
    try {
      const response = await apiClient.get(`/projects/${projectId}/experiments/${experimentId}`);
      return response.data;
    } catch (err) {
      if (isDemo()) {
        const list = localExperiments[projectId] || [];
        return list.find((e) => String(e.id) === String(experimentId)) || list[0];
      }
      throw err;
    }
  },

  createExperiment: async (projectId, data) => {
    try {
      const response = await apiClient.post(`/projects/${projectId}/experiments`, data);
      return response.data;
    } catch (err) {
      if (isDemo()) {
        const newExp = { id: Date.now(), project_id: Number(projectId), ...data };
        if (!localExperiments[projectId]) localExperiments[projectId] = [];
        localExperiments[projectId].push(newExp);
        return newExp;
      }
      throw err;
    }
  },

  updateExperiment: async (projectId, experimentId, data) => {
    try {
      const response = await apiClient.put(`/projects/${projectId}/experiments/${experimentId}`, data);
      return response.data;
    } catch (err) {
      if (isDemo()) return { id: Number(experimentId), project_id: Number(projectId), ...data };
      throw err;
    }
  },

  deleteExperiment: async (projectId, experimentId) => {
    try {
      const response = await apiClient.delete(`/projects/${projectId}/experiments/${experimentId}`);
      return response.data;
    } catch (err) {
      if (isDemo()) {
        if (localExperiments[projectId]) {
          localExperiments[projectId] = localExperiments[projectId].filter((e) => String(e.id) !== String(experimentId));
        }
        return { message: 'Experiment deleted successfully' };
      }
      throw err;
    }
  },

  compareRuns: async (projectId, experimentId) => {
    try {
      const response = await apiClient.get(`/projects/${projectId}/experiments/${experimentId}/compare`);
      return response.data;
    } catch (err) {
      if (isDemo()) {
        return {
          experiment_id: Number(experimentId),
          runs: [
            { run_id: 24, model_name: 'Random Forest', status: 'COMPLETED', parameters: { learning_rate: '0.01', n_estimators: '100', max_depth: '10' }, metrics: { accuracy: 0.948, f1_score: 0.943 } },
            { run_id: 23, model_name: 'XGBoost', status: 'COMPLETED', parameters: { learning_rate: '0.05', n_estimators: '150', max_depth: '6' }, metrics: { accuracy: 0.939, f1_score: 0.935 } },
            { run_id: 22, model_name: 'Logistic Regression', status: 'COMPLETED', parameters: { C: '1.0', solver: 'lbfgs' }, metrics: { accuracy: 0.917, f1_score: 0.911 } },
          ],
        };
      }
      throw err;
    }
  },
};
