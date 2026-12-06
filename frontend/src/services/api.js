import axios from 'axios';
import { handleStandaloneRequest } from './standaloneBackend.js';

const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api';
const defaultAdapter = axios.getAdapter(axios.defaults.adapter);

const isHostedWithoutBackend = () => {
  if (import.meta.env?.VITE_API_BASE_URL) return false;
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return Boolean(host && host !== 'localhost' && host !== '127.0.0.1');
};

const apiAdapter = async (config) => {
  if (isHostedWithoutBackend()) {
    return handleStandaloneRequest(config);
  }

  try {
    return await defaultAdapter(config);
  } catch (error) {
    // Only fall back when the backend is completely unreachable (no HTTP response).
    if (!error?.response) {
      return handleStandaloneRequest(config);
    }
    throw error;
  }
};

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 5000,
  adapter: apiAdapter,
});

// Automatically inject JWT Bearer token into outgoing requests
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('resq_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);
