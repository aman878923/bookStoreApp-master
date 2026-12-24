import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import axios from "axios";
import { io } from "socket.io-client";
import toast from "react-hot-toast";
import apiClient, { API_BASE_URL } from "../api/client";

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
  const [wishlistItems, setWishlistItems] = useState([]);
  const [socket, setSocket] = useState(null);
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
    setWishlistItems([]);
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

  const fetchWishlistItems = useCallback(async () => {
    if (!authUser?._id) return;
    try {
      const response = await apiClient.get("/wishlist");
      setWishlistItems(response.data.items || []);
    } catch (error) {
      console.error("Error fetching wishlist:", error);
    }
  }, [authUser?._id]);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem("Token");
    if (!token) return;
    try {
      const { data } = await apiClient.get("/user/me");
      if (data?.success && data.user) {
        localStorage.setItem("Users", JSON.stringify(data.user));
        setAuthUser(data.user);
      }
    } catch (error) {
      console.error("Error refreshing user profile:", error);
    }
  }, []);

  // Fetch cart, wishlist, and fresh user profile on login
  useEffect(() => {
    if (authUser) {
      fetchCartItems();
      fetchWishlistItems();
    }
  }, [authUser?._id, fetchCartItems, fetchWishlistItems]);

  useEffect(() => {
    if (localStorage.getItem("Token")) {
      refreshUser();
    }
  }, [refreshUser]);

  // Maintain authenticated Socket.IO connection for live order updates
  useEffect(() => {
    const token = localStorage.getItem("Token");
    if (!authUser?._id || !token) {
      setSocket((prev) => {
        if (prev) prev.disconnect();
        return null;
      });
      return undefined;
    }

    const socketInstance = io(API_BASE_URL, {
      auth: { token },
      transports: ["websocket", "polling"],
    });

    socketInstance.on("order:statusUpdated", (payload) => {
      const ownerId =
        typeof payload?.order?.user === "object" && payload.order.user?._id
          ? payload.order.user._id
          : payload?.order?.user;
      if (ownerId && String(ownerId) === String(authUser._id) && payload?.orderId) {
        const shortId = String(payload.orderId).slice(-6);
        toast.success(`Order #${shortId} is now ${payload.status}`);
      }
    });

    setSocket(socketInstance);

    return () => {
      socketInstance.disconnect();
    };
  }, [authUser?._id]);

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

  const toggleWishlist = async (bookId) => {
    const { data } = await apiClient.post("/wishlist/toggle", { bookId });
    if (Array.isArray(data?.items)) {
      setWishlistItems(data.items);
    }
    return Boolean(data?.saved);
  };

  const removeFromWishlist = async (bookId) => {
    const { data } = await apiClient.post("/wishlist/remove", { bookId });
    if (Array.isArray(data?.items)) {
      setWishlistItems(data.items);
    }
  };

  const wishlistIdSet = useMemo(
    () =>
      new Set(
        (wishlistItems || [])
          .map((item) => item?.bookId?._id)
          .filter(Boolean)
          .map(String)
      ),
    [wishlistItems]
  );

  const isInWishlist = useCallback(
    (bookId) => Boolean(bookId && wishlistIdSet.has(String(bookId))),
    [wishlistIdSet]
  );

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
    wishlistItems,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    toggleWishlist,
    removeFromWishlist,
    isInWishlist,
    fetchWishlistItems,
    refreshUser,
    handleLogin,
    handleLogout,
    theme,
    toggleTheme,
    socket,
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
