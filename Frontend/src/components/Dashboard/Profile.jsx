import React, { useState, useEffect } from "react";
import toast from "react-hot-toast";
import apiClient from "../../api/client";
import { useAuth } from "../../context/AuthProvider";

const Profile = ({ user }) => {
  const { setAuthUser } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [fullname, setFullname] = useState(user?.fullname || "");
  const [profileImage, setProfileImage] = useState(user?.profileImage || "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFullname(user?.fullname || "");
    setProfileImage(user?.profileImage || "");
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!fullname.trim() || fullname.trim().length < 2) {
      toast.error("Full name must be at least 2 characters");
      return;
    }

    try {
      setSaving(true);
      const { data } = await apiClient.put("/user/profile", {
        fullname: fullname.trim(),
        profileImage: profileImage.trim(),
      });

      if (data?.success && data.user) {
        localStorage.setItem("Users", JSON.stringify(data.user));
        setAuthUser(data.user);
        setIsEditing(false);
        toast.success("Profile updated");
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
      <div className="md:col-span-4 space-y-4">
        <div className="aspect-square w-full max-w-[180px] mx-auto md:mx-0 rounded-full overflow-hidden bg-parchment dark:bg-umber-soft border border-line dark:border-[#38322C] flex items-center justify-center font-display text-5xl font-medium text-clay-600 dark:text-clay-400">
          {profileImage ? (
            <img
              src={profileImage}
              alt="Profile"
              className="w-full h-full object-cover"
            />
          ) : (
            <span>{user?.fullname?.charAt(0)?.toUpperCase() || "U"}</span>
          )}
        </div>
        {isEditing && (
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-2">
              Photo URL
            </label>
            <input
              type="url"
              value={profileImage}
              onChange={(e) => setProfileImage(e.target.value)}
              placeholder="https://example.com/avatar.jpg"
              className="input-editorial"
            />
          </div>
        )}
      </div>

      <div className="md:col-span-8 space-y-5">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-2">
            Full Name
          </label>
          <input
            type="text"
            value={fullname}
            onChange={(e) => setFullname(e.target.value)}
            className={`input-editorial ${!isEditing ? "bg-parchment/50 dark:bg-espresso/30" : ""}`}
            readOnly={!isEditing}
            required
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-2">
            Email Address
          </label>
          <input
            type="email"
            value={user?.email || ""}
            className="input-editorial bg-parchment/50 dark:bg-espresso/30 text-stone-500"
            readOnly
          />
        </div>
        <div className="flex gap-3 pt-2">
          {isEditing ? (
            <>
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? "Saving..." : "Save Changes"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setFullname(user?.fullname || "");
                  setProfileImage(user?.profileImage || "");
                  setIsEditing(false);
                }}
                className="btn-secondary"
              >
                Cancel
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="btn-primary"
            >
              Edit Profile
            </button>
          )}
        </div>
      </div>
    </form>
  );
};

export default Profile;
