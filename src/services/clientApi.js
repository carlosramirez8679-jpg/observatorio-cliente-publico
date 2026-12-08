import axios from 'axios';
import { clearClientSession, getClientToken, hasExpiredClientToken } from './clientSession.js';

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

  if (isPrivateClientRequest && !token) {
    if (hasExpiredClientToken()) {
      clearClientSession();
    }
    window.dispatchEvent(new CustomEvent('client:session-expired', { detail: { status: 401 } }));
    return Promise.reject(new Error('Tu sesión venció o no has iniciado sesión.'));
  }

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
    } else if (!error.message || error.message === 'Network Error') {
      error.message = 'No se pudo conectar con el servidor. Verifica que la API esté disponible.';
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

export async function getClientOrders(userId) {
  const endpoint = userId
    ? `/cliente/pedidos/usuario/${encodeURIComponent(userId)}`
    : '/cliente/pedidos';
  const { data } = await clientApi.get(endpoint);
  return data.data;
}

export async function createClientOrder(order) {
  const { data } = await clientApi.post('/cliente/pedidos', order);
  return data.data;
}

export async function cancelClientOrder(id) {
  const { data } = await clientApi.delete(`/cliente/pedidos/${encodeURIComponent(id)}`);
  return data.data;
}

export async function getClientApartados() {
  const { data } = await clientApi.get('/cliente/apartados');
  return data.data;
}

export async function createClientApartado(apartado) {
  const { data } = await clientApi.post('/cliente/apartados', apartado);
  return data.data;
}

export async function confirmClientApartado(id) {
  const { data } = await clientApi.patch(`/cliente/apartados/${encodeURIComponent(id)}/confirmar`);
  return data.data;
}

export async function cancelClientApartado(id) {
  const { data } = await clientApi.delete(`/cliente/apartados/${encodeURIComponent(id)}`);
  return data.data;
}

export async function getReservationAvailability(categoryId, date) {
  const { data } = await clientApi.get('/cliente/reservaciones/disponibilidad', {
    params: { categoria_id: categoryId, fecha: date },
  });
  return data.data;
}

export async function getClientReservations() {
  const { data } = await clientApi.get('/cliente/reservaciones');
  return data.data;
}

export async function createClientReservation(reservation) {
  const { data } = await clientApi.post('/cliente/reservaciones', reservation);
  return data.data;
}

export async function cancelClientReservation(id) {
  const { data } = await clientApi.delete(`/cliente/reservaciones/${encodeURIComponent(id)}`);
  return data.data;
}

export async function getClientPayments(userId) {
  const endpoint = userId
    ? `/cliente/pagos/usuario/${encodeURIComponent(userId)}`
    : '/cliente/pagos';
  const { data } = await clientApi.get(endpoint);
  return data.data;
}

export async function payClientOrder(id, method, idempotencyKey = null) {
  const { data } = await clientApi.post(
    `/cliente/pedidos/${encodeURIComponent(id)}/pagos`,
    { metodo: method, ...(idempotencyKey ? { idempotency_key: idempotencyKey } : {}) },
  );
  return data.data;
}

export async function payClientApartado(id, method, idempotencyKey = null) {
  const { data } = await clientApi.post(
    `/cliente/apartados/${encodeURIComponent(id)}/pagos`,
    { metodo: method, ...(idempotencyKey ? { idempotency_key: idempotencyKey } : {}) },
  );
  return data.data;
}

export async function payClientReservation(id, method, idempotencyKey = null) {
  const { data } = await clientApi.post(
    `/cliente/reservaciones/${encodeURIComponent(id)}/pagos`,
    { metodo: method, ...(idempotencyKey ? { idempotency_key: idempotencyKey } : {}) },
  );
  return data.data;
}

