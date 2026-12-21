import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import axios from "axios";
import apiClient from "../api/client";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [authUser, setAuthUser] = useState(() => {
    const savedUser = localStorage.getItem("Users");
    const token = localStorage.getItem("Token");
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    }
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const [cartItems, setCartItems] = useState([]);
  const [theme, setTheme] = useState(() => {
    const savedTheme = localStorage.getItem("theme");
    return savedTheme ? savedTheme : "light";
  });

  const handleLogout = useCallback(() => {
    localStorage.removeItem("Token");
    localStorage.removeItem("Users");
    delete axios.defaults.headers.common['Authorization'];
    setAuthUser(null);
    setCartItems([]);
  }, []);

  useEffect(() => {
    const onAuthExpired = () => handleLogout();
    window.addEventListener("auth:expired", onAuthExpired);
    return () => window.removeEventListener("auth:expired", onAuthExpired);
  }, [handleLogout]);

  const fetchCartItems = useCallback(async () => {
    if (!authUser?._id) return;
    try {
      const response = await apiClient.get(`/cart/${authUser._id}`);
      setCartItems(response.data.items || []);
    } catch (error) {
      console.error("Error fetching cart items:", error);
    }
  }, [authUser?._id]);

  // Fetch cart items on user login
  useEffect(() => {
    if (authUser) {
      fetchCartItems();
    }
  }, [authUser, fetchCartItems]);

  // Update theme in localStorage and apply to document
  useEffect(() => {
    localStorage.setItem("theme", theme);
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const addToCart = async (bookId, quantity = 1) => {
    try {
      await apiClient.post('/cart/add', {
        bookId,
        quantity
      });
      await fetchCartItems();
    } catch (error) {
      console.error("Error adding to cart:", error);
      throw error;
    }
  };

  const updateCartQuantity = async (bookId, quantity) => {
    try {
      await apiClient.put('/cart/update', {
        bookId,
        quantity
      });
      await fetchCartItems();
    } catch (error) {
      console.error("Error updating cart quantity:", error);
      throw error;
    }
  };

  const removeFromCart = async (bookId) => {
    try {
      await apiClient.post('/cart/remove', {
        bookId
      });
      await fetchCartItems();
    } catch (error) {
      console.error("Error removing from cart:", error);
      throw error;
    }
  };

  const clearCart = async () => {
    try {
      await apiClient.post('/cart/clear');
      setCartItems([]);
    } catch (error) {
      console.error("Error clearing cart:", error);
      throw error;
    }
  };

  const handleLogin = async (loginData) => {
    try {
      const response = await apiClient.post('/user/login', loginData);
      
      const { token, user } = response.data;
      
      // Set token in axios headers
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      
      // Store in localStorage
      localStorage.setItem("Token", token);
      localStorage.setItem("Users", JSON.stringify(user));
      
      setAuthUser(user);
      return { success: true, user };
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.message || "Login failed" 
      };
    }
  };

  const toggleTheme = () => {
    setTheme((prevTheme) => (prevTheme === "light" ? "dark" : "light"));
  };

  const value = {
    authUser,
    setAuthUser,
    cartItems,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    handleLogin,
    handleLogout,
    theme,
    toggleTheme,
    token: localStorage.getItem("Token"),
    fetchCartItems 
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
