import React, { useState } from "react";
import { useAuth } from "../../context/AuthProvider";
import Sidebar from "./Sidebar";
import Profile from "./Profile";
import Orders from "./Orders";
import Wishlist from "./Wishlist";
import Settings from "./Settings";
import { useEffect } from "react";
const Dashboard = () => {
  const [activeSection, setActiveSection] = useState("profile");
  const { authUser } = useAuth();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authUser) {
      setLoading(false);
    }
  }, [authUser]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-pink-500"></div>
      </div>
    );
  }

  const renderContent = () => {
    switch (activeSection) {
      case "profile":
        return <Profile user={authUser} />;
      case "orders":
        return <Orders />;
      case "wishlist":
        return <Wishlist />;
      case "settings":
        return <Settings />;
      default:
        return <Profile user={authUser} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pt-28 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row gap-6">
          <div className="md:w-1/4">
            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 md:sticky md:top-28">
              <div className="text-center mb-6">
                <div className="w-24 h-24 mx-auto rounded-full overflow-hidden bg-gradient-to-r from-pink-500 to-purple-600 flex items-center justify-center text-white text-3xl font-bold shadow-md">
                  {authUser?.profileImage ? (
                    <img
                      src={authUser.profileImage}
                      alt={authUser?.fullname || "Profile"}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    authUser?.fullname?.charAt(0)?.toUpperCase() || "U"
                  )}
                </div>
                <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white truncate">
                  {authUser?.fullname}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 truncate">
                  {authUser?.email}
                </p>
              </div>
              <Sidebar activeSection={activeSection} setActiveSection={setActiveSection} />
            </div>
          </div>

          <div className="md:w-3/4">
            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 sm:p-8">
              <div className="border-b border-slate-200 dark:border-slate-700 pb-4 mb-6">
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                  {activeSection.charAt(0).toUpperCase() + activeSection.slice(1)}
                </h1>
              </div>
              {renderContent()}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default Dashboard;