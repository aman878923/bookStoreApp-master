import React, { useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Home from "./home/Home";
import Courses from "./courses/Courses";
import Signup from "./components/Signup";
import About from "./components/About";
import Contact from "./components/Contact";
import Buy from "./components/Buy";
import Cart from "./components/Cart";
import { useAuth } from "./context/AuthProvider.jsx";
import Navbar from "./components/Navbar";
import Login from "./components/Login";
import Dashboard from "./components/Dashboard/Dashboard";
import SearchResults from "./components/SearchResults";
import Checkout from "./components/Checkout";
import OrderDetails from "./components/OrderDetails";
import ResetPassword from "./components/ResetPassword";
import ChatButton from "./components/Chat/ChatButton.jsx";
import AdminDashboard from "./components/Admin/AdminDashboard.jsx";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);
  return null;
}

function App() {
  const { authUser } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100 transition-colors duration-200">
      <ScrollToTop />
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/bookStoreApp-master" element={<Navigate to="/" replace />} />
          <Route path="/course/*" element={authUser ? <Courses /> : <Navigate to="/signup" />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/buy/:id" element={<Buy />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/search" element={<SearchResults />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/login" element={<Login isPage />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
          <Route 
            path="/checkout" 
            element={authUser ? <Checkout /> : <Navigate to="/login" state={{ from: '/checkout' }} />} 
          />
          <Route
            path="/order-success/:orderId"
            element={authUser ? <OrderDetails /> : <Navigate to="/login" />}
          />
          <Route
            path="/orders/:orderId"
            element={authUser ? <OrderDetails /> : <Navigate to="/login" />}
          />
         
          <Route
            path="/dashboard/*"
            element={authUser ? <Dashboard /> : <Navigate to="/login" state={{ from: '/dashboard' }} />}
          />
          <Route
            path="/admin"
            element={
              !authUser ? (
                <Navigate to="/login" state={{ from: "/admin" }} />
              ) : authUser.role === "admin" ? (
                <AdminDashboard />
              ) : (
                <Navigate to="/" replace />
              )
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Login />
      <ChatButton />
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          className:
            "dark:bg-slate-800 dark:text-white border border-slate-200 dark:border-slate-700 shadow-lg",
        }}
      />
    </div>
  );
}

export default App;
