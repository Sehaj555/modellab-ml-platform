import apiClient from './client';

export const authApi = {
  login: async (email, password) => {
    // FastAPI OAuth2PasswordRequestForm expects form-urlencoded username & password
    const params = new URLSearchParams();
    params.append('username', email);
    params.append('password', password);

    const response = await apiClient.post('/auth/login', params, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });
    return response.data;
  },

  register: async (email, password) => {
    const response = await apiClient.post('/auth/register', {
      email,
      password,
    });
    return response.data;
  },
};
