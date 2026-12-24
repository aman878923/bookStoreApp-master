import React, { useState } from "react";
import toast from "react-hot-toast";
import { FaMapMarkerAlt, FaPlus, FaTrash } from "react-icons/fa";
import apiClient from "../../api/client";
import { useAuth } from "../../context/AuthProvider";

const EMPTY_FORM = {
  label: "Home",
  street: "",
  city: "",
  state: "",
  zipCode: "",
  country: "",
  isDefault: false,
};

const Addresses = () => {
  const { authUser, setAuthUser } = useAuth();
  const addresses = authUser?.addresses || [];
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const syncAddresses = (nextAddresses) => {
    const nextUser = { ...authUser, addresses: nextAddresses };
    localStorage.setItem("Users", JSON.stringify(nextUser));
    setAuthUser(nextUser);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const { data } = await apiClient.post("/user/addresses", form);
      if (data?.success && Array.isArray(data.addresses)) {
        syncAddresses(data.addresses);
        setForm(EMPTY_FORM);
        setShowForm(false);
        toast.success("Address saved");
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to save address");
    } finally {
      setSaving(false);
    }
  };

  const handleSetDefault = async (addr) => {
    try {
      const { data } = await apiClient.put(`/user/addresses/${addr._id}`, {
        ...addr,
        isDefault: true,
      });
      if (data?.success && Array.isArray(data.addresses)) {
        syncAddresses(data.addresses);
        toast.success("Default address updated");
      }
    } catch {
      toast.error("Failed to update address");
    }
  };

  const handleDelete = async (addressId) => {
    try {
      const { data } = await apiClient.delete(`/user/addresses/${addressId}`);
      if (data?.success && Array.isArray(data.addresses)) {
        syncAddresses(data.addresses);
        toast.success("Address removed");
      }
    } catch {
      toast.error("Failed to remove address");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-stone-600 dark:text-stone-400">
          {addresses.length} saved {addresses.length === 1 ? "address" : "addresses"}
        </p>
        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="btn-primary !py-2 !px-4 !text-xs"
        >
          <FaPlus className="w-3 h-3" />
          <span>{showForm ? "Cancel" : "Add Address"}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          className="p-5 rounded-2xl bg-parchment/50 dark:bg-espresso/40 border border-line dark:border-line-dark space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-1.5">
                Label
              </label>
              <input
                type="text"
                value={form.label}
                onChange={(e) => setForm((p) => ({ ...p, label: e.target.value }))}
                placeholder="Home, Office..."
                className="input-editorial"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-1.5">
                Street Address
              </label>
              <input
                type="text"
                required
                value={form.street}
                onChange={(e) => setForm((p) => ({ ...p, street: e.target.value }))}
                className="input-editorial"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-1.5">
                City
              </label>
              <input
                type="text"
                required
                value={form.city}
                onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
                className="input-editorial"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-1.5">
                State / Province
              </label>
              <input
                type="text"
                required
                value={form.state}
                onChange={(e) => setForm((p) => ({ ...p, state: e.target.value }))}
                className="input-editorial"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-1.5">
                ZIP / Postal Code
              </label>
              <input
                type="text"
                required
                value={form.zipCode}
                onChange={(e) => setForm((p) => ({ ...p, zipCode: e.target.value }))}
                className="input-editorial"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-1.5">
                Country
              </label>
              <input
                type="text"
                required
                value={form.country}
                onChange={(e) => setForm((p) => ({ ...p, country: e.target.value }))}
                className="input-editorial"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-stone-600 dark:text-stone-300 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isDefault}
              onChange={(e) => setForm((p) => ({ ...p, isDefault: e.target.checked }))}
              className="checkbox checkbox-xs rounded border-stone-400 checked:bg-clay-500 checked:border-clay-500"
            />
            <span>Set as default shipping address</span>
          </label>

          <div>
            <button type="submit" disabled={saving} className="btn-accent !py-2.5 !px-6">
              {saving ? "Saving..." : "Save Address"}
            </button>
          </div>
        </form>
      )}

      {addresses.length === 0 ? (
        <div className="text-center py-12 px-4 rounded-2xl bg-parchment/50 dark:bg-espresso/40 border border-line dark:border-line-dark space-y-3">
          <div className="w-11 h-11 mx-auto rounded-full bg-paper dark:bg-umber-soft border border-line dark:border-[#38322C] flex items-center justify-center text-clay-500 dark:text-clay-400">
            <FaMapMarkerAlt className="w-4 h-4" />
          </div>
          <h3 className="font-display text-xl font-medium text-ink dark:text-[#F4EFE8]">
            No saved addresses yet
          </h3>
          <p className="text-sm text-stone-600 dark:text-stone-400">
            Save a shipping address here or during checkout for faster orders.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {addresses.map((addr) => (
            <div
              key={addr._id}
              className="p-5 rounded-2xl bg-parchment/40 dark:bg-espresso/40 border border-line dark:border-line-dark flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-ink dark:text-[#F4EFE8]">
                    {addr.label || "Home"}
                  </span>
                  {addr.isDefault && (
                    <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-sage-50 text-sage-600 dark:bg-sage-500/20 dark:text-sage-400">
                      Default
                    </span>
                  )}
                </div>
                <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                  {addr.street}
                  <br />
                  {addr.city}, {addr.state} {addr.zipCode}
                  <br />
                  {addr.country}
                </p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-line dark:border-line-dark">
                {!addr.isDefault ? (
                  <button
                    type="button"
                    onClick={() => handleSetDefault(addr)}
                    className="text-xs font-semibold text-clay-600 dark:text-clay-400 hover:underline"
                  >
                    Set as default
                  </button>
                ) : (
                  <span className="text-xs text-stone-400">Primary address</span>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(addr._id)}
                  aria-label="Delete address"
                  className="p-1.5 text-stone-500 hover:text-red-600 dark:text-stone-400 dark:hover:text-red-400"
                >
                  <FaTrash className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Addresses;
