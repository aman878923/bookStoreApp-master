import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import axios from "axios";
import toast from "react-hot-toast";
import { FaCheck } from "react-icons/fa";
import apiClient from "../api/client";
import { useAuth } from "../context/AuthProvider";

function Signup() {
  const { setAuthUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const from = location.state?.from?.pathname || "/";
  const preFilledEmail = location.state?.email || "";

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: { email: preFilledEmail },
    mode: "onChange",
  });

  const password = watch("password", "");

  const requirements = [
    { label: "At least 8 characters", met: password.length >= 8 },
    { label: "One uppercase letter", met: /[A-Z]/.test(password) },
    { label: "Two numbers", met: /\d.*\d/.test(password) },
    { label: "One special character", met: /[!@#$%^&*(),.?":{}|<>]/.test(password) },
  ];

  const validatePassword = (value) => {
    if (!value) return "Password is required";
    if (value.length < 8) return "Password must be at least 8 characters";
    if (value.length > 100) return "Password must be less than 100 characters";
    if (!/[A-Z]/.test(value))
      return "Password must contain at least one uppercase letter";
    if (!/[a-z]/.test(value))
      return "Password must contain at least one lowercase letter";
    if (!/\d.*\d/.test(value))
      return "Password must contain at least 2 numbers";
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(value))
      return "Password must contain at least 1 special character";
    if (/\s/.test(value)) return "Password cannot contain spaces";
    return true;
  };

  const onSubmit = async (data) => {
    try {
      setLoading(true);
      const response = await apiClient.post("/user/signup", {
        fullname: data.fullname,
        email: data.email,
        password: data.password,
      });

      if (response.data) {
        toast.success("Welcome to bookWonder!");
        localStorage.setItem("Users", JSON.stringify(response.data.user));
        localStorage.setItem("Token", response.data.token);
        axios.defaults.headers.common["Authorization"] = `Bearer ${response.data.token}`;
        setAuthUser(response.data.user);
        navigate(from, { replace: true });
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Signup failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center py-28 px-4 bg-paper dark:bg-espresso">
      <div className="surface-card p-8 sm:p-10 max-w-md w-full shadow-lift dark:shadow-dark-lift">
        <div className="mb-8">
          <p className="eyebrow mb-2">bookWonder</p>
          <h1 className="font-display text-3xl font-medium text-ink dark:text-[#F4EFE8]">
            Create your account
          </h1>
          <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
            Already have one?{" "}
            <button
              type="button"
              onClick={() => document.getElementById("my_modal_3")?.showModal()}
              className="font-semibold text-clay-600 dark:text-clay-400 hover:underline"
            >
              Sign in
            </button>
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-2">
              Full Name
            </label>
            <input
              type="text"
              placeholder="Jane Doe"
              className={`input-editorial ${errors.fullname ? "!border-red-500" : ""}`}
              {...register("fullname", {
                required: "Full name is required",
                minLength: { value: 2, message: "Name must be at least 2 characters" },
              })}
            />
            {errors.fullname && (
              <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">
                {errors.fullname.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-2">
              Email Address
            </label>
            <input
              type="email"
              placeholder="you@example.com"
              className={`input-editorial ${errors.email ? "!border-red-500" : ""}`}
              {...register("email", {
                required: "Email is required",
                pattern: {
                  value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                  message: "Invalid email address",
                },
              })}
            />
            {errors.email && (
              <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">
                {errors.email.message}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-2">
              Password
            </label>
            <input
              type="password"
              placeholder="••••••••"
              className={`input-editorial ${errors.password ? "!border-red-500" : ""}`}
              {...register("password", { validate: validatePassword })}
            />
            {errors.password && (
              <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">
                {errors.password.message}
              </p>
            )}

            <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2 p-3.5 rounded-xl bg-parchment/70 dark:bg-espresso/50 border border-line dark:border-line-dark">
              {requirements.map((req) => (
                <li
                  key={req.label}
                  className={`text-xs flex items-center gap-2 ${
                    req.met
                      ? "text-sage-600 dark:text-sage-400 font-medium"
                      : "text-stone-500 dark:text-stone-400"
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                      req.met
                        ? "bg-sage-500 text-white"
                        : "border border-stone-300 dark:border-stone-600"
                    }`}
                  >
                    {req.met && <FaCheck className="w-2 h-2" />}
                  </span>
                  <span>{req.label}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full !py-3"
          >
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Signup;
