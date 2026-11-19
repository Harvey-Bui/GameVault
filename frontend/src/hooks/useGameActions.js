// Shared "Add to cart" / "Wishlist" / "Buy now" behaviour used by cards and the details page.
import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { wishlistApi } from '../services/api';

export default function useGameActions() {
  const { user } = useAuth();
  const cart = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [busy, setBusy] = useState(null); // e.g. 'cart-12'

  const requireLogin = () => {
    if (user) return true;
    toast.info('Please log in to continue');
    navigate('/login', { state: { from: location.pathname + location.search } });
    return false;
  };

  const run = async (key, fn) => {
    if (!requireLogin()) return false;
    setBusy(key);
    try {
      const msg = await fn();
      if (msg) toast.success(msg);
      return true;
    } catch (err) {
      toast.error(err.message);
      return false;
    } finally {
      setBusy(null);
    }
  };

  return {
    busy,
    addToCart: (gameId) => run(`cart-${gameId}`, () => cart.add(gameId)),
    removeFromCart: (gameId) => run(`cart-${gameId}`, () => cart.remove(gameId)),
    addToWishlist: (gameId) => run(`wish-${gameId}`, async () => (await wishlistApi.add(gameId)).message),
    removeFromWishlist: (gameId) => run(`wish-${gameId}`, async () => (await wishlistApi.remove(gameId)).message),
    buyNow: async (gameId) => {
      if (!requireLogin()) return;
      if (!cart.has(gameId)) {
        const ok = await run(`buy-${gameId}`, async () => { await cart.add(gameId); });
        if (!ok) return;
      }
      navigate('/checkout');
    },
  };
}
