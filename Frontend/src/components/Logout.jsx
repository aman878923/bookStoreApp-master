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
      toast.success("Signed out successfully");
      navigate("/");
    } catch (error) {
      toast.error("Failed to sign out");
    }
  };

  return (
    <button
      type="button"
      onClick={handleLogout}
      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium text-stone-700 dark:text-stone-300 border border-line dark:border-[#38322C] hover:border-clay-500 hover:text-clay-600 dark:hover:border-clay-400 dark:hover:text-clay-400 transition-colors"
    >
      <FaSignOutAlt className="h-3 w-3" />
      <span>Sign out</span>
    </button>
  );
}

export default Logout;
