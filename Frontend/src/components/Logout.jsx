import React from "react";
import { useNavigate } from "react-router-dom";
import { FaSignOutAlt } from "react-icons/fa";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthProvider";

function Logout() {
  const { handleLogout: authLogout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    try {
      authLogout();
      toast.success("Logged out successfully");
      navigate("/");
    } catch (error) {
      toast.error("Failed to log out");
    }
  };

  return (
    <button
      type="button"
      onClick={handleLogout}
      className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 hover:bg-red-100 dark:hover:bg-red-500/20 border border-red-200/70 dark:border-red-500/20 transition-colors"
    >
      <FaSignOutAlt className="h-3.5 w-3.5" />
      <span>Logout</span>
    </button>
  );
}

export default Logout;
