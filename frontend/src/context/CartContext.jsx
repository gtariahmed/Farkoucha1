import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { USE_MOCK } from '../services/api';
import cartService from '../services/cartService';
import favoriteService from '../services/favoriteService';

const CartContext = createContext(null);
const KEY = 'fk_cart';
const WISH = 'fk_wishlist';
const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;
// Même plafond que le serveur (modèle Cart : max 20 par ligne). Avant : 10 à l'ajout, 20 à la modification.
const MAX_QTY = 20;

const load = (k, fallback) => {
  try { return JSON.parse(localStorage.getItem(k)) ?? fallback; } catch { return fallback; }
};

const lineKeyOf = (item) => `${item.productId}|${item.size}|${item.color}`;

const normalizeGuestCartItem = (item) => ({
  ...item,
  qty: Number(item.qty),
});

export function CartProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState(() => load(KEY, []));
  const [wishlist, setWishlist] = useState(() => load(WISH, []));
  const [syncing, setSyncing] = useState(false);
  const userId = user?._id;
  const hasServerAccount = !USE_MOCK && Boolean(userId);

  useEffect(() => {
    let active = true;

    if (USE_MOCK || !userId) {
      setItems(load(KEY, []));
      setWishlist(load(WISH, []));
      setSyncing(false);
      return () => { active = false; };
    }

    setSyncing(true);
    const synchronize = async () => {
      try {
        const savedItems = load(KEY, []);
        const guestItems = (Array.isArray(savedItems) ? savedItems : [])
          .filter((item) => item && OBJECT_ID_PATTERN.test(String(item.productId))
            && Number.isInteger(Number(item.qty)) && Number(item.qty) > 0
            && item.size && item.color)
          .map((item) => ({
            productId: String(item.productId),
            size: item.size,
            color: item.color,
            quantity: Number(item.qty),
          }));
        const skipped = (Array.isArray(savedItems) ? savedItems.length : 0) - guestItems.length;
        const serverItems = guestItems.length
          ? await cartService.merge(guestItems)
          : await cartService.get();

        if (!active) return;
        setItems(serverItems);
        localStorage.removeItem(KEY);
        const returnedLines = new Set(serverItems.map(lineKeyOf));
        const unavailable = guestItems.filter((item) => !returnedLines.has(lineKeyOf(item))).length;
        if (skipped || unavailable) {
          toast('Certains articles indisponibles du panier invité n’ont pas pu être transférés.', 'error');
        }
      } catch (error) {
        if (active) toast(`Impossible de synchroniser le panier : ${error.message}`, 'error');
      }

      try {
        const savedWishlist = load(WISH, []);
        const guestIds = [...new Set((Array.isArray(savedWishlist) ? savedWishlist : [])
          .filter((id) => OBJECT_ID_PATTERN.test(String(id))).map(String))];
        const skipped = (Array.isArray(savedWishlist) ? savedWishlist.length : 0) - guestIds.length;
        const persistedIds = new Set((await favoriteService.ids()).map(String));
        const missingIds = guestIds.filter((id) => !persistedIds.has(id));
        const results = await Promise.allSettled(missingIds.map((id) => favoriteService.add(id)));
        const failedIds = [];
        results.forEach((result, index) => {
          if (result.status === 'fulfilled') persistedIds.add(missingIds[index]);
          else failedIds.push(missingIds[index]);
        });

        if (!active) return;
        setWishlist([...persistedIds]);
        if (failedIds.length) localStorage.setItem(WISH, JSON.stringify(failedIds));
        else localStorage.removeItem(WISH);
        if (skipped || failedIds.length) {
          toast('Certains favoris n’ont pas pu être transférés vers votre compte.', 'error');
        }
      } catch (error) {
        if (active) toast(`Impossible de synchroniser les favoris : ${error.message}`, 'error');
      } finally {
        if (active) setSyncing(false);
      }
    };

    synchronize();
    return () => { active = false; };
  }, [userId, toast]);

  const lineKey = lineKeyOf;

  const addItem = async (item) => {
    if (hasServerAccount) {
      if (syncing) throw new Error('Le panier est en cours de synchronisation. Réessayez dans un instant.');
      setItems(await cartService.add(item));
      return;
    }
    const normalized = normalizeGuestCartItem(item);
    const key = lineKey(normalized);
    const found = items.find((current) => lineKey(current) === key);
    const next = found
      ? items.map((current) => (lineKey(current) === key
        ? { ...current, qty: Math.min(MAX_QTY, current.qty + normalized.qty) }
        : current))
      : [...items, normalized];
    localStorage.setItem(KEY, JSON.stringify(next));
    setItems(next);
  };

  const updateQty = async (key, qty) => {
    const nextQty = Math.max(1, Math.min(MAX_QTY, Number(qty)));
    if (hasServerAccount) {
      if (syncing) throw new Error('Le panier est en cours de synchronisation. Réessayez dans un instant.');
      const item = items.find((current) => lineKey(current) === key);
      if (!item?._id) throw new Error('La ligne du panier n’est pas encore disponible.');
      setItems(await cartService.update(item._id, nextQty));
      return;
    }
    const next = items.map((item) => (lineKey(item) === key ? { ...item, qty: nextQty } : item));
    localStorage.setItem(KEY, JSON.stringify(next));
    setItems(next);
  };

  const removeItem = async (key) => {
    if (hasServerAccount) {
      if (syncing) throw new Error('Le panier est en cours de synchronisation. Réessayez dans un instant.');
      const item = items.find((current) => lineKey(current) === key);
      if (!item?._id) throw new Error('La ligne du panier n’est pas encore disponible.');
      setItems(await cartService.remove(item._id));
      return;
    }
    const next = items.filter((item) => lineKey(item) !== key);
    localStorage.setItem(KEY, JSON.stringify(next));
    setItems(next);
  };

  const clear = () => {
    setItems([]);
    if (!hasServerAccount) localStorage.setItem(KEY, JSON.stringify([]));
  };

  const toggleWish = async (productId) => {
    const isSaved = wishlist.includes(productId);
    if (hasServerAccount) {
      if (syncing) throw new Error('Les favoris sont en cours de synchronisation. Réessayez dans un instant.');
      if (isSaved) await favoriteService.remove(productId);
      else await favoriteService.add(productId);
      const next = isSaved ? wishlist.filter((id) => id !== productId) : [...wishlist, productId];
      setWishlist(next);
      const pending = load(WISH, []).filter((id) => id !== productId);
      if (pending.length) localStorage.setItem(WISH, JSON.stringify(pending));
      else localStorage.removeItem(WISH);
      return;
    }
    const next = isSaved ? wishlist.filter((id) => id !== productId) : [...wishlist, productId];
    localStorage.setItem(WISH, JSON.stringify(next));
    setWishlist(next);
  };

  const value = useMemo(() => ({
    items,
    count: items.reduce((s, i) => s + i.qty, 0),
    subtotal: items.reduce((s, i) => s + i.price * i.qty, 0),
    addItem, updateQty, removeItem, clear, lineKey,
    wishlist, toggleWish, syncing,
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [items, wishlist, userId, syncing]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
