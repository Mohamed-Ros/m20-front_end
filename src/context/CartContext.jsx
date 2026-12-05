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
  const addBundleToCart = (offerId, lines) => {
    const bundleInstanceId = `${offerId}-${Date.now()}`;
    setCart((prevCart) => [
      ...prevCart,
      ...lines.map(({ product, variant, quantity }) => ({
        product,
        variant,
        quantity,
        bundleInstanceId,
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

  return (
    <CartContext.Provider
      value={{
        cart,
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
