import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import apiClient from '../../api/client';
import { useAuth } from '../../context/AuthProvider';

const Profile = ({ user }) => {
  const { setAuthUser } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [fullname, setFullname] = useState(user?.fullname || '');
  const [profileImage, setProfileImage] = useState(user?.profileImage || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFullname(user?.fullname || '');
    setProfileImage(user?.profileImage || '');
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!fullname.trim() || fullname.trim().length < 2) {
      toast.error('Full name must be at least 2 characters');
      return;
    }

    try {
      setSaving(true);
      const { data } = await apiClient.put('/user/profile', {
        fullname: fullname.trim(),
        profileImage: profileImage.trim(),
      });

      if (data?.success && data.user) {
        localStorage.setItem('Users', JSON.stringify(data.user));
        setAuthUser(data.user);
        setIsEditing(false);
        toast.success('Profile updated successfully');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold dark:text-white">Profile</h2>
      <form onSubmit={handleSave} className="flex flex-col md:flex-row gap-8">
        {/* Profile Image Section */}
        <div className="md:w-1/3">
          <div className="aspect-square w-full max-w-[250px] mx-auto bg-gradient-to-r from-pink-500 to-purple-600 rounded-full overflow-hidden flex items-center justify-center text-white text-6xl font-bold">
            {profileImage ? (
              <img
                src={profileImage}
                alt="Profile"
                className="w-full h-full object-cover"
              />
            ) : (
              <span>{user?.fullname?.charAt(0)?.toUpperCase() || 'U'}</span>
            )}
          </div>
          {isEditing && (
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Photo URL
              </label>
              <input
                type="url"
                value={profileImage}
                onChange={(e) => setProfileImage(e.target.value)}
                placeholder="https://example.com/avatar.jpg"
                className="w-full px-3 py-2 rounded-lg border dark:bg-slate-700 dark:border-slate-600 text-sm"
              />
            </div>
          )}
        </div>

        {/* Profile Info Section */}
        <div className="md:w-2/3 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Full Name
            </label>
            <input
              type="text"
              value={fullname}
              onChange={(e) => setFullname(e.target.value)}
              className="w-full px-4 py-2 rounded-lg border dark:bg-slate-700 dark:border-slate-600"
              readOnly={!isEditing}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Email
            </label>
            <input
              type="email"
              value={user?.email || ''}
              className="w-full px-4 py-2 rounded-lg border bg-gray-50 dark:bg-slate-700/60 dark:border-slate-600"
              readOnly
            />
          </div>
          <div className="flex gap-3">
            {isEditing ? (
              <>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2 bg-pink-500 text-white rounded-lg hover:bg-pink-600 transition-colors disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFullname(user?.fullname || '');
                    setProfileImage(user?.profileImage || '');
                    setIsEditing(false);
                  }}
                  className="px-6 py-2 bg-gray-200 dark:bg-slate-600 text-gray-800 dark:text-white rounded-lg hover:bg-gray-300 dark:hover:bg-slate-500 transition-colors"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="px-6 py-2 bg-pink-500 text-white rounded-lg hover:bg-pink-600 transition-colors"
              >
                Edit Profile
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
};

export default Profile;
