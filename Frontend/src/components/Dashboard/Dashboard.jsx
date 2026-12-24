import React, { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthProvider";
import Sidebar from "./Sidebar";
import Profile from "./Profile";
import Orders from "./Orders";
import Wishlist from "./Wishlist";
import Addresses from "./Addresses";
import Settings from "./Settings";

const SECTION_META = {
  profile: { title: "Profile", desc: "Manage your name and reader photo." },
  orders: { title: "Orders", desc: "Track recent purchases with live status updates." },
  wishlist: { title: "Wishlist", desc: "Books saved for your next reading session." },
  addresses: { title: "Addresses", desc: "Manage saved shipping addresses for faster checkout." },
  settings: { title: "Settings", desc: "Preferences, appearance, and account security." },
};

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
      <div className="min-h-screen flex items-center justify-center bg-paper dark:bg-espresso">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-line border-t-clay-500" />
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
      case "addresses":
        return <Addresses />;
      case "settings":
        return <Settings />;
      default:
        return <Profile user={authUser} />;
    }
  };

  const meta = SECTION_META[activeSection] || SECTION_META.profile;

  return (
    <div className="min-h-screen bg-paper dark:bg-espresso pt-28 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <aside className="md:col-span-3">
            <div className="surface-card p-6 md:sticky md:top-28">
              <div className="text-center pb-6 mb-5 border-b border-line dark:border-line-dark">
                <div className="w-20 h-20 mx-auto rounded-full overflow-hidden bg-parchment dark:bg-umber-soft border border-line dark:border-[#38322C] flex items-center justify-center font-display text-2xl font-medium text-clay-600 dark:text-clay-400">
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
                <h2 className="mt-3.5 font-display text-xl font-medium text-ink dark:text-[#F4EFE8] truncate">
                  {authUser?.fullname}
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400 truncate mt-0.5">
                  {authUser?.email}
                </p>
              </div>
              <Sidebar activeSection={activeSection} setActiveSection={setActiveSection} />
            </div>
          </aside>

          <div className="md:col-span-9">
            <div className="surface-card p-6 sm:p-10">
              <div className="border-b border-line dark:border-line-dark pb-5 mb-7">
                <h1 className="font-display text-3xl font-medium text-ink dark:text-[#F4EFE8]">
                  {meta.title}
                </h1>
                <p className="text-sm text-stone-500 dark:text-stone-400 mt-1">
                  {meta.desc}
                </p>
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