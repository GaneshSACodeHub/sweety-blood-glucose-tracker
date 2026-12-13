import axios from 'axios';

export const TOKEN_KEY = 'sweety_token';
export const UNAUTHORIZED_EVENT = 'sweety:unauthorized';

const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 15000,
});

http.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

http.interceptors.response.use(
  (response) => response,
  (error) => {
    // An expired/invalid session anywhere in the app logs the user out.
    if (error.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) {
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    return Promise.reject(error);
  },
);

/** Normalises API/network errors into { message, fields } for the UI. */
export function parseApiError(error) {
  const apiError = error?.response?.data?.error;
  if (apiError) {
    const fields = apiError.fields || (apiError.field ? { [apiError.field]: apiError.message } : {});
    return { message: apiError.message, fields };
  }
  if (error?.request) return { message: 'Cannot reach the server. Check that the API is running.', fields: {} };
  return { message: 'Something went wrong. Please try again.', fields: {} };
}

export default http;
