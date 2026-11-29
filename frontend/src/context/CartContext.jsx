import React, { createContext, useState, useEffect } from 'react';

export const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState(() => {
    try {
      const saved = localStorage.getItem('solix_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('solix_cart', JSON.stringify(cartItems));
  }, [cartItems]);

  const addToCart = (product, quantity = 1, variantName = 'Tiêu chuẩn', note = '') => {
    setCartItems(prev => {
      const idx = prev.findIndex(item => item.product._id === product._id && item.variantName === variantName);
      if (idx > -1) {
        const next = [...prev];
        next[idx].quantity += quantity;
        if (note) next[idx].note = note;
        return next;
      } else {
        return [...prev, {
          product,
          quantity,
          variantName,
          price: product.price,
          note
        }];
      }
    });
  };

  const updateQuantity = (productId, variantName, quantity) => {
    setCartItems(prev => {
      if (quantity <= 0) {
        return prev.filter(item => !(item.product._id === productId && item.variantName === variantName));
      }
      return prev.map(item => {
        if (item.product._id === productId && item.variantName === variantName) {
          return { ...item, quantity };
        }
        return item;
      });
    });
  };

  const removeFromCart = (productId, variantName) => {
    setCartItems(prev => prev.filter(item => !(item.product._id === productId && item.variantName === variantName)));
  };

  const clearCart = () => setCartItems([]);

  const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  return (
    <CartContext.Provider value={{ cartItems, addToCart, updateQuantity, removeFromCart, clearCart, totalItems, subtotal }}>
      {children}
    </CartContext.Provider>
  );
};
