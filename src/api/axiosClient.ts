import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

// On the live site vercel.json forwards /api to the backend, so the session
// cookie belongs to this domain. Calling the backend's own domain directly
// makes it a third-party cookie, which browsers drop.
export const API_URL = import.meta.env.PROD ? '/api' : import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

/** Fired when the session is really over, so the app can show the signed-out state. */
export const SESSION_ENDED = 'serielat:session-ended';

export const axiosClient = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' }
});

axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshing: Promise<string> | null = null;

/** Gets a new access token. Requests that expire together share one refresh. */
function refreshAccessToken() {
  refreshing ??= axios
    .post(`${API_URL}/auth/refresh-token`, {}, { withCredentials: true })
    .then(({ data }) => {
      localStorage.setItem('accessToken', data.accessToken);
      return data.accessToken as string;
    })
    .finally(() => { refreshing = null; });
  return refreshing;
}

axiosClient.interceptors.response.use(undefined, async (error: AxiosError) => {
  const request = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined;

  // A 401 from /auth/* means wrong credentials, not an expired session.
  if (error.response?.status !== 401 || !request || request._retry || request.url?.startsWith('/auth/')) {
    return Promise.reject(error);
  }

  request._retry = true;
  try {
    await refreshAccessToken();
  } catch (refreshError) {
    // Keep the session when the server was merely unreachable.
    if (axios.isAxiosError(refreshError) && refreshError.response?.status === 401) {
      localStorage.removeItem('accessToken');
      window.dispatchEvent(new Event(SESSION_ENDED));
    }
    return Promise.reject(error);
  }
  return axiosClient(request);
});

export default axiosClient;
