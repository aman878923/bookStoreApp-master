import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { FaTimes } from "react-icons/fa";
import { useAuth } from "../context/AuthProvider";
import apiClient from "../api/client";

function Login({ isPage = false }) {
  const { handleLogin } = useAuth();
  const [loading, setLoading] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [sendingReset, setSendingReset] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const from =
    typeof location.state?.from === "string"
      ? location.state.from
      : location.state?.from?.pathname || "/";

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ mode: "onChange" });

  const onSubmit = async (data) => {
    try {
      setLoading(true);
      const result = await handleLogin({
        email: data.email,
        password: data.password,
      });

      if (result.success) {
        toast.success("Welcome back");
        if (!isPage) {
          document.getElementById("my_modal_3")?.close();
        }
        navigate(from, { replace: true });
      } else {
        toast.error(result.error);
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    if (!resetEmail.trim()) {
      toast.error("Please enter your email address");
      return;
    }

    try {
      setSendingReset(true);
      const { data } = await apiClient.post("/user/forgot-password", {
        email: resetEmail.trim(),
      });
      toast.success(
        data?.message || "If an account exists, a reset link has been sent."
      );
      setForgotMode(false);
      setResetEmail("");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to send reset email"
      );
    } finally {
      setSendingReset(false);
    }
  };

  const formContent = (
    <div className="surface-card p-8 sm:p-10 max-w-md w-full mx-auto relative shadow-lift dark:shadow-dark-lift">
      {!isPage && (
        <form method="dialog" className="absolute top-4 right-4">
          <button
            aria-label="Close sign in dialog"
            className="p-2 rounded-full text-stone-500 hover:text-ink hover:bg-parchment dark:hover:text-[#F4EFE8] dark:hover:bg-umber-soft transition-colors"
          >
            <FaTimes className="w-4 h-4" />
          </button>
        </form>
      )}

      <div className="mb-8">
        <p className="eyebrow mb-2">bookWonder</p>
        <h2 className="font-display text-3xl font-medium text-ink dark:text-[#F4EFE8]">
          {forgotMode ? "Reset password" : "Welcome back"}
        </h2>
        {!forgotMode && (
          <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
            New here?{" "}
            <button
              type="button"
              onClick={() => {
                if (!isPage) {
                  document.getElementById("my_modal_3")?.close();
                }
                navigate("/signup");
              }}
              className="font-semibold text-clay-600 dark:text-clay-400 hover:underline"
            >
              Create an account
            </button>
          </p>
        )}
      </div>

      {forgotMode ? (
        <form onSubmit={handleForgotPassword} className="space-y-5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400 mb-2">
              Email Address
            </label>
            <input
              type="email"
              placeholder="you@example.com"
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              className="input-editorial"
              required
            />
          </div>
          <button
            type="submit"
            disabled={sendingReset}
            className="btn-primary w-full !py-3"
          >
            {sendingReset ? "Sending reset link..." : "Send Reset Link"}
          </button>
          <div className="text-center">
            <button
              type="button"
              onClick={() => setForgotMode(false)}
              className="text-xs font-medium text-stone-500 hover:text-clay-600 dark:text-stone-400 dark:hover:text-clay-400"
            >
              ← Back to Sign in
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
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
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-stone-600 dark:text-stone-400">
                Password
              </label>
              <button
                type="button"
                onClick={() => setForgotMode(true)}
                className="text-xs font-medium text-clay-600 dark:text-clay-400 hover:underline"
              >
                Forgot password?
              </button>
            </div>
            <input
              type="password"
              placeholder="••••••••"
              className={`input-editorial ${errors.password ? "!border-red-500" : ""}`}
              {...register("password", {
                required: "Password is required",
              })}
            />
            {errors.password && (
              <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">
                {errors.password.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full !py-3"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>
      )}
    </div>
  );

  if (isPage) {
    return (
      <div className="min-h-screen flex items-center justify-center py-24 px-4 bg-paper dark:bg-espresso">
        {formContent}
      </div>
    );
  }

  return (
    <dialog id="my_modal_3" className="modal backdrop:bg-espresso/50 backdrop:backdrop-blur-xs">
      <div className="modal-box p-0 bg-transparent shadow-none max-w-md w-full">
        {formContent}
      </div>
    </dialog>
  );
}

export default Login;
