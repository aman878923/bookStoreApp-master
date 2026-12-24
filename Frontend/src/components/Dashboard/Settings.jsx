import React, { useState, useEffect } from "react";
import { FaBell, FaMoon, FaLock } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthProvider";
import apiClient from "../../api/client";

const DEFAULT_NOTIFICATIONS = {
  emailNotifications: true,
  orderUpdates: true,
  newsletter: false,
};

const Settings = () => {
  const { authUser, setAuthUser, theme, toggleTheme, handleLogout } = useAuth();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState({
    ...DEFAULT_NOTIFICATIONS,
    ...(authUser?.notificationPreferences || {}),
  });
  const [savingPref, setSavingPref] = useState(false);

  useEffect(() => {
    if (authUser?.notificationPreferences) {
      setNotifications({
        ...DEFAULT_NOTIFICATIONS,
        ...authUser.notificationPreferences,
      });
    }
  }, [authUser?.notificationPreferences]);

  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const handleToggleNotification = async (key) => {
    const previous = notifications;
    const updated = { ...notifications, [key]: !notifications[key] };
    setNotifications(updated);
    try {
      setSavingPref(true);
      const { data } = await apiClient.put("/user/notifications", {
        [key]: updated[key],
      });
      if (data?.success && data.notificationPreferences) {
        setNotifications(data.notificationPreferences);
        const nextUser = {
          ...authUser,
          notificationPreferences: data.notificationPreferences,
        };
        localStorage.setItem("Users", JSON.stringify(nextUser));
        setAuthUser(nextUser);
        toast.success("Preference saved to your account");
      }
    } catch {
      setNotifications(previous);
      toast.error("Failed to save preference");
    } finally {
      setSavingPref(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match");
      return;
    }

    try {
      setSavingPassword(true);
      const { data } = await apiClient.put("/user/change-password", {
        currentPassword,
        newPassword,
      });
      if (data?.success) {
        toast.success("Password updated");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setShowPasswordForm(false);
      }
    } catch (error) {
      const details = error.response?.data?.errors?.[0];
      toast.error(details || error.response?.data?.message || "Failed to update password");
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSignOut = () => {
    handleLogout();
    toast.success("Signed out successfully");
    navigate("/");
  };

  const notifItems = [
    { key: "emailNotifications", label: "Email Notifications" },
    { key: "orderUpdates", label: "Order Confirmation & Status Emails" },
    { key: "newsletter", label: "Sunday Reading List Newsletter" },
  ];

  return (
    <div className="divide-y divide-line dark:divide-line-dark">
      {/* Notifications (Server-Side) */}
      <div className="pb-7 space-y-4">
        <div className="flex items-center gap-2.5">
          <FaBell className="w-3.5 h-3.5 text-clay-500 dark:text-clay-400" />
          <h3 className="font-display text-xl font-medium text-ink dark:text-[#F4EFE8]">
            Notifications
          </h3>
        </div>
        <div className="space-y-3">
          {notifItems.map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-between cursor-pointer py-1"
            >
              <span className="text-sm text-stone-700 dark:text-stone-300">
                {item.label}
              </span>
              <input
                type="checkbox"
                disabled={savingPref}
                className="toggle toggle-sm checked:bg-clay-500 checked:border-clay-500"
                checked={Boolean(notifications[item.key])}
                onChange={() => handleToggleNotification(item.key)}
              />
            </label>
          ))}
        </div>
      </div>

      {/* Appearance */}
      <div className="py-7 space-y-4">
        <div className="flex items-center gap-2.5">
          <FaMoon className="w-3.5 h-3.5 text-clay-500 dark:text-clay-400" />
          <h3 className="font-display text-xl font-medium text-ink dark:text-[#F4EFE8]">
            Appearance
          </h3>
        </div>
        <label className="flex items-center justify-between cursor-pointer py-1">
          <span className="text-sm text-stone-700 dark:text-stone-300">
            Dark Mode (Espresso Theme)
          </span>
          <input
            type="checkbox"
            className="toggle toggle-sm checked:bg-clay-500 checked:border-clay-500"
            checked={theme === "dark"}
            onChange={toggleTheme}
          />
        </label>
      </div>

      {/* Security */}
      <div className="pt-7 space-y-4">
        <div className="flex items-center gap-2.5">
          <FaLock className="w-3.5 h-3.5 text-clay-500 dark:text-clay-400" />
          <h3 className="font-display text-xl font-medium text-ink dark:text-[#F4EFE8]">
            Security
          </h3>
        </div>
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setShowPasswordForm((prev) => !prev)}
            className="btn-secondary !py-2.5 !px-5"
          >
            {showPasswordForm ? "Hide password form" : "Change password"}
          </button>

          {showPasswordForm && (
            <form
              onSubmit={handlePasswordSubmit}
              className="space-y-3.5 p-5 rounded-xl bg-parchment/60 dark:bg-espresso/50 border border-line dark:border-line-dark max-w-md"
            >
              <input
                type="password"
                placeholder="Current password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="input-editorial"
                required
              />
              <input
                type="password"
                placeholder="New password (8+ chars, upper, 2 digits, 1 symbol)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="input-editorial"
                required
              />
              <input
                type="password"
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="input-editorial"
                required
              />
              <button type="submit" disabled={savingPassword} className="btn-primary !py-2.5">
                {savingPassword ? "Updating..." : "Update Password"}
              </button>
            </form>
          )}

          <div className="pt-2">
            <button
              type="button"
              onClick={handleSignOut}
              className="text-sm font-medium text-red-600 dark:text-red-400 hover:underline"
            >
              Sign out of current session
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
