import React, { useState, useEffect } from "react";
import Logo from "./Logo";
import {
  fetchAuthStatus,
  loginAdmin,
  setupFirstAdmin,
  isAdminAuthenticated,
} from "../lib/adminAuth";

interface AdminLoginProps {
  onLoginSuccess: () => void;
}

export default function AdminLogin({ onLoginSuccess }: AdminLoginProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(true);
  const [needsInitialSetup, setNeedsInitialSetup] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let mounted = true;
    if (isAdminAuthenticated()) {
      onLoginSuccess();
      return;
    }
    fetchAuthStatus()
      .then((status) => {
        if (!mounted) return;
        setNeedsInitialSetup(!status.initialized && !status.envConfigured);
        if (status.authenticated) {
          onLoginSuccess();
        }
      })
      .catch(() => {
        if (!mounted) return;
        setNeedsInitialSetup(false);
      })
      .finally(() => {
        if (mounted) setIsCheckingStatus(false);
      });
    return () => {
      mounted = false;
    };
  }, [onLoginSuccess]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (needsInitialSetup) {
      if (password.length < 8) {
        setErrorMessage("Password must be at least 8 characters long.");
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage("Passwords do not match. Please re-enter carefully.");
        return;
      }
    }

    setIsLoading(true);
    try {
      const result = needsInitialSetup
        ? await setupFirstAdmin(email.trim(), password)
        : await loginAdmin(email.trim(), password);

      if (result.success) {
        setPassword("");
        setConfirmPassword("");
        onLoginSuccess();
      } else {
        setErrorMessage(result.message || "Authentication failed. Please check your credentials.");
      }
    } catch {
      setErrorMessage("Unable to reach the authentication server. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-4 overflow-hidden font-body-md text-slate-100">
      {/* Ambient Background */}
      <div className="animated-mesh"></div>
      <div className="floating-orb top-[-10%] left-[-5%]" id="orb1"></div>
      <div className="floating-orb bottom-[-10%] right-[-5%]" id="orb2"></div>

      {/* Main Container */}
      <div className="w-full max-w-md z-10">
        {/* Login Card */}
        <main className="glass-card rounded-[24px] p-8 md:p-12 transition-all duration-700 animate-in fade-in slide-in-from-bottom-8">
          {/* Logo Section */}
          <header className="flex flex-col items-center mb-8">
            <div className="mb-3 flex items-center justify-center">
              <Logo variant="full" forceDarkSurface />
            </div>
            <p className="font-label-caps text-xs text-amber-400 font-semibold uppercase tracking-widest">
              {needsInitialSetup ? "First-Time Admin Setup" : "Admin Console Access"}
            </p>
          </header>

          {/* Title */}
          <div className="mb-6">
            <h2 className="font-headline-lg text-headline-lg text-white">
              {needsInitialSetup ? "Create Admin Account" : "Welcome Back"}
            </h2>
            <p className="font-body-md text-sm text-slate-300 mt-1">
              {needsInitialSetup
                ? "No administrator account exists yet. Claim ownership by setting your email and a strong password."
                : "Sign in with your verified administrator credentials."}
            </p>
          </div>

          {/* Error Alert */}
          {errorMessage && (
            <div className="mb-6 p-4 rounded-[16px] bg-red-500/15 border border-red-500/30 text-red-200 text-sm flex items-center space-x-3 animate-in fade-in duration-300">
              <span className="material-symbols-outlined text-red-400 text-xl flex-shrink-0">
                error
              </span>
              <span>{errorMessage}</span>
            </div>
          )}

          {isCheckingStatus ? (
            <div className="py-10 flex flex-col items-center justify-center text-slate-300 gap-3">
              <svg className="animate-spin h-6 w-6 text-amber-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
              </svg>
              <span className="text-xs uppercase tracking-wider">Verifying security status...</span>
            </div>
          ) : (
            <form className="space-y-5" onSubmit={handleSubmit} autoComplete="off">
              {/* Email Field */}
              <div className="space-y-2 flex flex-col">
                <label className="font-label-caps text-xs text-slate-300 uppercase tracking-wider" htmlFor="email">
                  Email Address
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">
                    mail
                  </span>
                  <input
                    className="w-full bg-white/10 border border-white/15 rounded-[18px] py-4 pl-12 pr-4 text-white font-body-md focus:outline-none focus:ring-2 focus:ring-primary-container/25 focus:border-primary-container transition-all placeholder:text-slate-400"
                    id="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@goldmonitor.org"
                    type="email"
                    autoComplete="username"
                    required
                  />
                </div>
              </div>

              {/* Password Field */}
              <div className="space-y-2 flex flex-col">
                <label className="font-label-caps text-xs text-slate-300 uppercase tracking-wider" htmlFor="password">
                  Password
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">
                    lock
                  </span>
                  <input
                    className="w-full bg-white/10 border border-white/15 rounded-[18px] py-4 pl-12 pr-12 text-white font-body-md focus:outline-none focus:ring-2 focus:ring-primary-container/25 focus:border-primary-container transition-all placeholder:text-slate-400"
                    id="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={needsInitialSetup ? "Min 8 chars, letters + numbers/symbols" : "Enter password"}
                    type={showPassword ? "text" : "password"}
                    autoComplete={needsInitialSetup ? "new-password" : "current-password"}
                    required
                  />
                  <button
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 hover:text-primary-container transition-colors"
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    <span className="material-symbols-outlined text-[20px]">
                      {showPassword ? "visibility_off" : "visibility"}
                    </span>
                  </button>
                </div>
              </div>

              {/* Confirm Password Field (First-run setup only) */}
              {needsInitialSetup && (
                <div className="space-y-2 flex flex-col">
                  <label className="font-label-caps text-xs text-slate-300 uppercase tracking-wider" htmlFor="confirmPassword">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">
                      verified_user
                    </span>
                    <input
                      className="w-full bg-white/10 border border-white/15 rounded-[18px] py-4 pl-12 pr-4 text-white font-body-md focus:outline-none focus:ring-2 focus:ring-primary-container/25 focus:border-primary-container transition-all placeholder:text-slate-400"
                      id="confirmPassword"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      required
                    />
                  </div>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-primary-container hover:bg-primary-fixed-dim text-on-primary-container font-headline-md text-lg py-4 rounded-[18px] transition-all duration-300 transform active:scale-[0.98] shadow-lg shadow-primary-container/20 flex items-center justify-center space-x-2 mt-4 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <svg className="animate-spin h-5 w-5 text-on-primary-container mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>{needsInitialSetup ? "Creating Account..." : "Authenticating..."}</span>
                  </>
                ) : (
                  <>
                    <span>{needsInitialSetup ? "Claim Admin & Sign In" : "Sign In"}</span>
                    <span className="material-symbols-outlined text-md">arrow_forward</span>
                  </>
                )}
              </button>
            </form>
          )}
        </main>
      </div>
    </div>
  );
}
