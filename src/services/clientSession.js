const TOKEN_KEY = 'observatorio.client.token';
const USER_KEY = 'observatorio.client.user';
const EXPIRES_AT_KEY = 'observatorio.client.expires_at';

export function isSessionExpired(expiresAt) {
  if (!expiresAt) return false;
  const parsed = Date.parse(expiresAt);
  if (Number.isNaN(parsed)) return true;
  return Date.now() >= parsed;
}

export function getClientSession() {
  const token = sessionStorage.getItem(TOKEN_KEY);
  const userJson = sessionStorage.getItem(USER_KEY);
  const expiresAt = sessionStorage.getItem(EXPIRES_AT_KEY);

  if (!token || !userJson) {
    clearClientSession();
    return null;
  }

  if (isSessionExpired(expiresAt)) {
    clearClientSession();
    return null;
  }

  try {
    const user = JSON.parse(userJson);
    if (!user || typeof user.id !== 'number') {
      clearClientSession();
      return null;
    }

    return { token, user, expiresAt: expiresAt || null };
  } catch {
    clearClientSession();
    return null;
  }
}

export function saveClientSession(token, user, expiresAt = null) {
  if (typeof token !== 'string' || token.length === 0 || !user || user.id == null) {
    throw new Error('El servidor no devolvió los datos necesarios para iniciar sesión.');
  }

  const resolvedExpiresAt = expiresAt || sessionStorage.getItem(EXPIRES_AT_KEY) || null;
  const safeUser = {
    id: Number(user.id),
    nombre: user.nombre || user.name || 'Cliente',
    email: user.email || '',
  };
  sessionStorage.setItem(TOKEN_KEY, token);
  sessionStorage.setItem(USER_KEY, JSON.stringify(safeUser));
  if (resolvedExpiresAt) {
    sessionStorage.setItem(EXPIRES_AT_KEY, resolvedExpiresAt);
  }

  return { token, user: safeUser, expiresAt: resolvedExpiresAt };
}

export function clearClientSession() {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(EXPIRES_AT_KEY);
}

export function getClientToken() {
  const token = sessionStorage.getItem(TOKEN_KEY);
  const expiresAt = sessionStorage.getItem(EXPIRES_AT_KEY);
  if (!token || isSessionExpired(expiresAt)) {
    if (token) {
      clearClientSession();
    }
    return null;
  }
  return token;
}

export function hasExpiredClientToken() {
  const token = sessionStorage.getItem(TOKEN_KEY);
  const expiresAt = sessionStorage.getItem(EXPIRES_AT_KEY);
  return Boolean(token && isSessionExpired(expiresAt));
}
