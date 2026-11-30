import axios from 'axios';
import { clearClientSession, getClientToken } from './clientSession.js';

const clientApi = axios.create({
  baseURL: (
    import.meta.env.VITE_API_BASE_URL
    || 'http://localhost:8000/api/v1'
  ).replace(/\/+$/, ''),
  headers: { Accept: 'application/json' },
});

clientApi.interceptors.request.use((config) => {
  const url = (config.url || '').replace(/\/+$/, '');
  const isPublicAuth = url.endsWith('/cliente/login') || url.endsWith('/cliente/registro');
  const isPrivateClientRequest = url.startsWith('/cliente/') && !isPublicAuth;
  const token = getClientToken();

  if (isPrivateClientRequest && token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

clientApi.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = (error.config?.url || '').replace(/\/+$/, '');
    const isPublicAuth = url.endsWith('/cliente/login') || url.endsWith('/cliente/registro');

    if ((status === 401 || status === 403) && !isPublicAuth) {
      clearClientSession();
      window.dispatchEvent(new CustomEvent('client:session-expired', { detail: { status } }));
    }

    if (error.response) {
      error.message = error.response.data?.message || `Error HTTP ${status}.`;
    }

    return Promise.reject(error);
  },
);

export async function registerClient(credentials) {
  const { data } = await clientApi.post('/cliente/registro', credentials);
  return data.data;
}

export async function loginClient(credentials) {
  const { data } = await clientApi.post('/cliente/login', credentials);
  return data.data;
}

export async function logoutClient() {
  await clientApi.post('/cliente/logout');
}

export async function getClientProfile() {
  const { data } = await clientApi.get('/cliente/perfil');
  return data.data;
}

export async function updateClientProfile(profile) {
  const { data } = await clientApi.patch('/cliente/perfil', profile);
  return data.data;
}

export async function getClientRecords() {
  const { data } = await clientApi.get('/cliente/mis-registros');
  return data.data;
}

export async function getClientRecord(id) {
  const { data } = await clientApi.get(`/cliente/mis-registros/${encodeURIComponent(id)}`);
  return data.data;
}

export async function createClientRecord(record) {
  const { data } = await clientApi.post('/cliente/mis-registros', record);
  return data.data;
}

export async function cancelClientRecord(id) {
  const { data } = await clientApi.delete(`/cliente/mis-registros/${encodeURIComponent(id)}`);
  return data;
}

