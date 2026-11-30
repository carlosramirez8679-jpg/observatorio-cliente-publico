const STORAGE_KEY = 'observatorio.public.selection.v1';
const EMPTY_SELECTIONS = { cart: [], favorites: [], reservations: [] };

export function getTemporarySelections() {
  const saved = sessionStorage.getItem(STORAGE_KEY);
  if (!saved) return EMPTY_SELECTIONS;

  try {
    const parsed = JSON.parse(saved);
    return {
      cart: Array.isArray(parsed.cart)
        ? parsed.cart.filter((item) => Number.isInteger(item.categoryId) && Number.isInteger(item.quantity) && item.quantity > 0)
        : [],
      favorites: Array.isArray(parsed.favorites)
        ? parsed.favorites.filter((item) => Number.isInteger(item.categoryId))
        : [],
      reservations: Array.isArray(parsed.reservations)
        ? parsed.reservations.filter((item) => (
            typeof item.id === 'string'
            && Number.isInteger(item.categoryId)
            && typeof item.date === 'string'
            && typeof item.time === 'string'
          ))
        : [],
    };
  } catch {
    sessionStorage.removeItem(STORAGE_KEY);
    return EMPTY_SELECTIONS;
  }
}

export function saveTemporarySelections(selections) {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(selections));
}
