const TOKEN_KEY = 'observatorio.client.token';
const USER_KEY = 'observatorio.client.user';

export function getClientSession() {
  const token = sessionStorage.getItem(TOKEN_KEY);
  const userJson = sessionStorage.getItem(USER_KEY);

  if (!token || !userJson) {
    clearClientSession();
    return null;
  }

  try {
    const user = JSON.parse(userJson);
    if (!user || typeof user.id !== 'number') {
      clearClientSession();
      return null;
    }

    return { token, user };
  } catch {
    clearClientSession();
    return null;
  }
}

export function saveClientSession(token, user) {
  if (typeof token !== 'string' || token.length === 0 || !user || user.id == null) {
    throw new Error('El servidor no devolvió los datos necesarios para iniciar sesión.');
  }

  const safeUser = {
    id: Number(user.id),
    nombre: user.nombre || user.name || 'Cliente',
    email: user.email || '',
  };
  sessionStorage.setItem(TOKEN_KEY, token);
  sessionStorage.setItem(USER_KEY, JSON.stringify(safeUser));

  return { token, user: safeUser };
}

export function clearClientSession() {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
}

export function getClientToken() {
  return sessionStorage.getItem(TOKEN_KEY);
}
