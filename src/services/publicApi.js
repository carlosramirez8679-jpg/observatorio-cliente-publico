import axios from 'axios';

const publicApi = axios.create({
  baseURL: (
    import.meta.env.VITE_PUBLIC_API_URL
    || 'http://localhost:8000/api/v1/publico'
  ).replace(/\/+$/, ''),
  headers: { Accept: 'application/json' },
});

export async function getPublicCatalog() {
  const { data } = await publicApi.get('/catalogo');
  return data.data.catalogo;
}

export async function getPublicCategory(id) {
  const { data } = await publicApi.get(`/catalogo/${encodeURIComponent(id)}`);
  return data.data;
}

export async function getPublicInformation() {
  const { data } = await publicApi.get('/informacion');
  return data.data;
}
