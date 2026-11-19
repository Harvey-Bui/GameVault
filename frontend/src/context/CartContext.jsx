// Cart state shared by the navbar badge, game pages and the cart page.
// The database is the source of truth: every change calls the API and stores the
// cart the server returns.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { cartApi } from '../services/api';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);
const EMPTY = { items: [], summary: { item_count: 0, subtotal: 0, discount: 0, total: 0 } };

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState(EMPTY);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) { setCart(EMPTY); return; }
    setLoading(true);
    try { setCart(await cartApi.get()); } finally { setLoading(false); }
  }, [user]);

  useEffect(() => { refresh().catch(() => {}); }, [refresh]);

  const add = useCallback(async (gameId) => {
    const { data, message } = await cartApi.add(gameId);
    setCart(data);
    return message;
  }, []);

  const remove = useCallback(async (gameId) => {
    const { data, message } = await cartApi.remove(gameId);
    setCart(data);
    return message;
  }, []);

  const clear = useCallback(async () => {
    const { data, message } = await cartApi.clear();
    setCart(data);
    return message;
  }, []);

  const value = useMemo(() => ({
    cart, loading, refresh, add, remove, clear,
    count: cart.items.length,
    has: (gameId) => cart.items.some((i) => i.game_id === Number(gameId)),
  }), [cart, loading, refresh, add, remove, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
