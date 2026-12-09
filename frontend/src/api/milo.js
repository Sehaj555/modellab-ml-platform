import apiClient from './client';

export const miloApi = {
  chat: async ({ message, mode = 'auto', contextType = 'global', contextId = null, history = [] }) => {
    const response = await apiClient.post(
      '/milo/chat',
      {
        message,
        mode,
        context_type: contextType,
        context_id: contextId ? Number(contextId) : null,
        history,
      },
      { timeout: 65000 }
    );
    return response.data;
  },

  getSuggestions: async (contextType = 'global', contextId = null) => {
    const response = await apiClient.get('/milo/suggestions', {
      params: {
        context_type: contextType,
        ...(contextId ? { context_id: Number(contextId) } : {}),
      },
    });
    return response.data?.suggestions || [];
  },
};
