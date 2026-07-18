import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// In development, localhost works for simulators, but for physical devices running Expo Go,
// you might need to replace this with your computer's local IP address (e.g. 192.168.x.x)
const API_BASE_URL = 'http://127.0.0.1:8000';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Automatically inject JWT Token if stored
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('user_token');
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (e) {
      console.error('Failed to retrieve token from storage:', e);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Auto logout / redirect on 401 Unauthorized
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response && error.response.status === 401) {
      try {
        await AsyncStorage.removeItem('user_token');
        if (typeof window !== 'undefined') {
          window.location.reload();
        }
      } catch (e) {
        console.error('Failed to clear expired token:', e);
      }
    }
    return Promise.reject(error);
  }
);

export const AuthAPI = {
  register: (payload: any) => api.post('/auth/register', payload).then(res => res.data),
  login: (payload: any) => api.post('/auth/login', payload).then(res => res.data),
  logout: async () => {
    try {
      await AsyncStorage.removeItem('user_token');
    } catch (e) {
      console.error('Failed to clear token during logout:', e);
    }
  }
};

export const TransactionsAPI = {
  list: () => api.get('/transactions').then(res => res.data),
  create: (payload: any) => api.post('/transactions', payload).then(res => res.data),
  update: (id: number, payload: any) => api.put(`/transactions/${id}`, payload).then(res => res.data),
  delete: (id: number) => api.delete(`/transactions/${id}`).then(res => res.data),
  uploadStatement: (fileUri: string, fileName: string, fileType: string, rawFile?: any) => {
    const formData = new FormData();
    if (rawFile) {
      formData.append('file', rawFile);
    } else {
      // @ts-ignore
      formData.append('file', {
        uri: fileUri,
        name: fileName,
        type: fileType || 'application/pdf',
      });
    }
    return api.post('/transactions/upload-statement', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }).then(res => res.data);
  }
};

export const BudgetsAPI = {
  list: () => api.get('/budgets').then(res => res.data),
  create: (payload: any) => api.post('/budgets', payload).then(res => res.data),
  update: (id: number, payload: any) => api.put(`/budgets/${id}`, payload).then(res => res.data),
  delete: (id: number) => api.delete(`/budgets/${id}`).then(res => res.data),
};

export const GoalsAPI = {
  list: () => api.get('/goals').then(res => res.data),
  create: (payload: any) => api.post('/goals', payload).then(res => res.data),
  update: (id: number, payload: any) => api.put(`/goals/${id}`, payload).then(res => res.data),
  delete: (id: number) => api.delete(`/goals/${id}`).then(res => res.data),
};

export const InsightsAPI = {
  get: () => api.get('/insights').then(res => res.data),
};

export const RecommendationsAPI = {
  list: () => api.get('/recommendations').then(res => res.data),
  chat: (query: string) => api.post('/recommendations/chat', { user_query: query }).then(res => res.data),
};
export default api;
