import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for logging
api.interceptors.request.use(
  (config) => {
    console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    console.error('API Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    console.error('API Response Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

// Job API functions
export const createJob = async (jobData) => {
  const response = await api.post('/jobs', jobData);
  return response.data;
};

export const getJobStatus = async (type, jobId) => {
  const response = await api.get(`/jobs/${type}/${jobId}`);
  return response.data;
};

export const cancelJob = async (type, jobId) => {
  const response = await api.post('/jobs/cancel', { type, jobId });
  return response.data;
};

export const pauseJob = async (type, jobId) => {
  const response = await api.post('/jobs/pause', { type, jobId });
  return response.data;
};

export const playJob = async (type, jobId) => {
  const response = await api.post('/jobs/play', { type, jobId });
  return response.data;
};

export const retryJob = async (type, jobId) => {
  const response = await api.post('/jobs/retry', { type, jobId });
  return response.data;
};

export const getJobsByBrand = async (brand) => {
  const response = await api.get(`/jobs/brand/${brand}`);
  return response.data;
};

export default api;
