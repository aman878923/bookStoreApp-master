import React, { useState } from 'react';
import { FaBell, FaMoon, FaLock } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthProvider';
import apiClient from '../../api/client';

const DEFAULT_NOTIFICATIONS = {
  emailNotifications: true,
  orderUpdates: true,
  newsletter: false,
};

const Settings = () => {
  const { theme, toggleTheme, handleLogout } = useAuth();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState(() => {
    try {
      const saved = localStorage.getItem('notificationSettings');
      return saved ? { ...DEFAULT_NOTIFICATIONS, ...JSON.parse(saved) } : DEFAULT_NOTIFICATIONS;
    } catch {
      return DEFAULT_NOTIFICATIONS;
    }
  });

  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const handleToggleNotification = (key) => {
    setNotifications((prev) => {
      const updated = { ...prev, [key]: !prev[key] };
      localStorage.setItem('notificationSettings', JSON.stringify(updated));
      toast.success('Notification preference saved');
      return updated;
    });
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }

    try {
      setSavingPassword(true);
      const { data } = await apiClient.put('/user/change-password', {
        currentPassword,
        newPassword,
      });
      if (data?.success) {
        toast.success('Password updated successfully');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setShowPasswordForm(false);
      }
    } catch (error) {
      const details = error.response?.data?.errors?.[0];
      toast.error(details || error.response?.data?.message || 'Failed to update password');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSignOut = () => {
    handleLogout();
    toast.success('Logged out successfully');
    navigate('/');
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold dark:text-white">Settings</h2>

      {/* Notifications */}
      <div className="bg-gray-50 dark:bg-slate-700 rounded-lg p-6">
        <div className="flex items-center gap-3 mb-4">
          <FaBell className="text-pink-500" />
          <h3 className="text-lg font-semibold dark:text-white">Notifications</h3>
        </div>
        <div className="space-y-3">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-gray-700 dark:text-gray-300">Email Notifications</span>
            <input
              type="checkbox"
              className="toggle toggle-pink"
              checked={notifications.emailNotifications}
              onChange={() => handleToggleNotification('emailNotifications')}
            />
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-gray-700 dark:text-gray-300">Order Updates</span>
            <input
              type="checkbox"
              className="toggle toggle-pink"
              checked={notifications.orderUpdates}
              onChange={() => handleToggleNotification('orderUpdates')}
            />
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-gray-700 dark:text-gray-300">Newsletter</span>
            <input
              type="checkbox"
              className="toggle toggle-pink"
              checked={notifications.newsletter}
              onChange={() => handleToggleNotification('newsletter')}
            />
          </label>
        </div>
      </div>

      {/* Appearance */}
      <div className="bg-gray-50 dark:bg-slate-700 rounded-lg p-6">
        <div className="flex items-center gap-3 mb-4">
          <FaMoon className="text-pink-500" />
          <h3 className="text-lg font-semibold dark:text-white">Appearance</h3>
        </div>
        <div className="space-y-3">
          <label className="flex items-center justify-between cursor-pointer">
            <span className="text-gray-700 dark:text-gray-300">Dark Mode</span>
            <input
              type="checkbox"
              className="toggle toggle-pink"
              checked={theme === 'dark'}
              onChange={toggleTheme}
            />
          </label>
        </div>
      </div>

      {/* Security */}
      <div className="bg-gray-50 dark:bg-slate-700 rounded-lg p-6">
        <div className="flex items-center gap-3 mb-4">
          <FaLock className="text-pink-500" />
          <h3 className="text-lg font-semibold dark:text-white">Security</h3>
        </div>
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setShowPasswordForm((prev) => !prev)}
            className="w-full text-left px-4 py-2 bg-white dark:bg-slate-600 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-500 transition-colors font-medium"
          >
            {showPasswordForm ? 'Hide Change Password' : 'Change Password'}
          </button>

          {showPasswordForm && (
            <form onSubmit={handlePasswordSubmit} className="space-y-3 bg-white dark:bg-slate-800 p-4 rounded-lg border dark:border-slate-600">
              <input
                type="password"
                placeholder="Current password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border dark:bg-slate-700 dark:border-slate-600"
                required
              />
              <input
                type="password"
                placeholder="New password (8+ chars, upper, 2 digits, 1 symbol)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border dark:bg-slate-700 dark:border-slate-600"
                required
              />
              <input
                type="password"
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border dark:bg-slate-700 dark:border-slate-600"
                required
              />
              <button
                type="submit"
                disabled={savingPassword}
                className="px-4 py-2 bg-pink-500 text-white rounded-lg hover:bg-pink-600 transition-colors disabled:opacity-50"
              >
                {savingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          )}

          <button
            type="button"
            onClick={handleSignOut}
            className="w-full text-left px-4 py-2 bg-white dark:bg-slate-600 text-red-500 rounded-lg hover:bg-red-50 dark:hover:bg-slate-500 transition-colors font-medium"
          >
            Sign Out of Current Session
          </button>
        </div>
      </div>
    </div>
  );
};

export default Settings;
