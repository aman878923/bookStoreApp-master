import React from "react";
import { FaUser, FaShoppingBag, FaHeart, FaMapMarkerAlt, FaCog, FaSignOutAlt } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthProvider";

const Sidebar = ({ activeSection, setActiveSection }) => {
  const { handleLogout: authLogout } = useAuth();
  const navigate = useNavigate();

  const menuItems = [
    { id: "profile", label: "Profile", icon: <FaUser className="w-3.5 h-3.5" /> },
    { id: "orders", label: "Orders", icon: <FaShoppingBag className="w-3.5 h-3.5" /> },
    { id: "wishlist", label: "Wishlist", icon: <FaHeart className="w-3.5 h-3.5" /> },
    { id: "addresses", label: "Addresses", icon: <FaMapMarkerAlt className="w-3.5 h-3.5" /> },
    { id: "settings", label: "Settings", icon: <FaCog className="w-3.5 h-3.5" /> },
  ];

  const handleLogout = () => {
    authLogout();
    toast.success("Signed out successfully");
    navigate("/");
  };

  return (
    <div className="space-y-1">
      {menuItems.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => setActiveSection(item.id)}
          className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
            activeSection === item.id
              ? "bg-ink text-paper dark:bg-[#F4EFE8] dark:text-espresso"
              : "text-stone-600 dark:text-stone-300 hover:bg-parchment dark:hover:bg-umber-soft"
          }`}
        >
          {item.icon}
          <span>{item.label}</span>
        </button>
      ))}

      <button
        type="button"
        onClick={handleLogout}
        className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-stone-500 hover:text-red-600 hover:bg-red-50 dark:text-stone-400 dark:hover:text-red-400 dark:hover:bg-red-500/10 mt-4 pt-4 border-t border-line dark:border-line-dark transition-colors"
      >
        <FaSignOutAlt className="w-3.5 h-3.5" />
        <span>Sign out</span>
      </button>
    </div>
  );
};

export default Sidebar;