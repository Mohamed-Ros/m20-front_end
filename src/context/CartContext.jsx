import React, { createContext, useContext, useState, useEffect } from 'react';

const CART_STORAGE_KEY = 'elan_cart';

const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Sync cart to localStorage on every change
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // localStorage unavailable (private mode, quota exceeded, etc.)
    }
  }, [cart]);

  const addToCart = (product, variant = null, quantity = 1) => {
    const selectedVariant = variant || (product.variants && product.variants[0]) || { size: '100ml', price: product.price || 150 };
    setCart((prevCart) => {
      const existingIndex = prevCart.findIndex(
        (item) => !item.bundleInstanceId && item.product._id === product._id && item.variant?.size === selectedVariant?.size
      );
      if (existingIndex > -1) {
        const updated = [...prevCart];
        updated[existingIndex].quantity += quantity;
        return updated;
      }
      return [...prevCart, { product, variant: selectedVariant, quantity }];
    });
    setIsCartOpen(true);
  };

  // Adds all lines of a bundle offer as one linked group. Lines are never merged
  // with regular items, so removing the bundle can't affect normal cart lines.
  // `bundleTotal` is the exact bundle price. It is split across units so the
  // line totals always add up to exactly that amount (no rounding drift).
  const addBundleToCart = (offerId, lines, { bundleTotal = 0, name = '' } = {}) => {
    const bundleInstanceId = `${offerId}-${Date.now()}`;
    // Expand to one entry per unit so the remainder can be spread in whole EGP.
    const units = lines.flatMap(({ product, variant, quantity }) =>
      Array.from({ length: quantity || 1 }, () => ({ product, variant }))
    );
    const total = Math.round(Number(bundleTotal) || 0);
    const base = total > 0 && units.length ? Math.floor(total / units.length) : 0;
    const remainder = total > 0 ? total - base * units.length : 0;

    setCart((prevCart) => [
      ...prevCart,
      ...units.map(({ product, variant }, i) => ({
        product,
        variant: total > 0
          ? { ...variant, price: base + (i < remainder ? 1 : 0), compareAtPrice: variant.compareAtPrice ?? variant.price }
          : variant,
        quantity: 1,
        bundleInstanceId,
        bundleName: name,
      })),
    ]);
    setIsCartOpen(true);
  };

  // Removing any line of a bundle removes the whole bundle, because the
  // discounted price only applies when all of its items are present.
  const removeFromCart = (index) => {
    setCart((prev) => {
      const target = prev[index];
      if (!target) return prev;
      if (target.bundleInstanceId) {
        return prev.filter((item) => item.bundleInstanceId !== target.bundleInstanceId);
      }
      return prev.filter((_, i) => i !== index);
    });
  };

  const updateQuantity = (index, delta) => {
    setCart((prev) => {
      const target = prev[index];
      if (!target) return prev;
      // Bundle quantities are fixed; any change attempt just removes the bundle on decrease.
      if (target.bundleInstanceId) {
        return delta < 0
          ? prev.filter((item) => item.bundleInstanceId !== target.bundleInstanceId)
          : prev;
      }
      const updated = [...prev];
      const newQty = target.quantity + delta;
      if (newQty <= 0) {
        return prev.filter((_, i) => i !== index);
      }
      updated[index] = { ...target, quantity: newQty };
      return updated;
    });
  };

  const clearCart = () => {
    setCart([]);
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + (item.variant?.price || 0) * item.quantity, 0);

  // Display groups: each bundle becomes ONE entry; regular items stay single.
  const cartGroups = (() => {
    const groups = [];
    const bundleMap = new Map();
    cart.forEach((item, index) => {
      if (!item.bundleInstanceId) {
        groups.push({ type: 'item', key: `i-${index}`, item, index, total: (item.variant?.price || 0) * item.quantity });
        return;
      }
      let group = bundleMap.get(item.bundleInstanceId);
      if (!group) {
        group = {
          type: 'bundle',
          key: item.bundleInstanceId,
          name: item.bundleName || '',
          index, // index of first line; removeFromCart removes the whole bundle
          lines: [],
          total: 0,
          original: 0,
        };
        bundleMap.set(item.bundleInstanceId, group);
        groups.push(group);
      }
      group.lines.push(item);
      group.total += (item.variant?.price || 0) * item.quantity;
      group.original += (item.variant?.compareAtPrice || item.variant?.price || 0) * item.quantity;
    });
    return groups;
  })();

  return (
    <CartContext.Provider
      value={{
        cart,
        cartGroups,
        addToCart,
        addBundleToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        cartCount,
        cartSubtotal,
        isCartOpen,
        setIsCartOpen,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
