import React, { useState, useEffect } from "react";
import Logo from "./Logo";
import {
  fetchAuthStatus,
  loginAdmin,
  loginWithGoogleAdmin,
  setupFirstAdmin,
  isAdminAuthenticated,
  subscribeAdminAuth,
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
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(true);
  const [serverAuthAvailable, setServerAuthAvailable] = useState(false);
  const [needsInitialSetup, setNeedsInitialSetup] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let mounted = true;
    if (isAdminAuthenticated()) {
      onLoginSuccess();
      return;
    }

    const unsub = subscribeAdminAuth((authed) => {
      if (mounted && authed) {
        onLoginSuccess();
      }
    });

    fetchAuthStatus()
      .then((status) => {
        if (!mounted) return;
        setServerAuthAvailable(true);
        setNeedsInitialSetup(!status.initialized && !status.envConfigured);
        if (status.authenticated) {
          onLoginSuccess();
        }
      })
      .catch(() => {
        if (!mounted) return;
        setServerAuthAvailable(false);
        setNeedsInitialSetup(false);
      })
      .finally(() => {
        if (mounted) setIsCheckingStatus(false);
      });

    return () => {
      mounted = false;
      unsub();
    };
  }, [onLoginSuccess]);

  const handleGoogleSignIn = async () => {
    setErrorMessage("");
    setIsGoogleLoading(true);
    try {
      const result = await loginWithGoogleAdmin();
      if (result.success) {
        onLoginSuccess();
      } else {
        setErrorMessage(result.message || "Google sign-in failed. Please try again.");
      }
    } catch {
      setErrorMessage("Unable to open Google sign-in. Please allow popups and try again.");
    } finally {
      setIsGoogleLoading(false);
    }
  };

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
              Admin Console Access
            </p>
          </header>

          {/* Title */}
          <div className="mb-6">
            <h2 className="font-headline-lg text-headline-lg text-white">
              Welcome Back
            </h2>
            <p className="font-body-md text-sm text-slate-300 mt-1">
              Sign in with your authorized administrator account to publish live prices and news.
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

          {/* Primary Google Sign-In Button (Works everywhere with live Firestore sync) */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isGoogleLoading || isLoading}
            className="w-full bg-white hover:bg-slate-100 text-slate-900 font-semibold text-base py-3.5 px-4 rounded-[18px] transition-all duration-200 active:scale-[0.98] shadow-lg flex items-center justify-center gap-3 cursor-pointer disabled:opacity-70"
          >
            {isGoogleLoading ? (
              <svg className="animate-spin h-5 w-5 text-slate-700" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
              </svg>
            ) : (
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
            )}
            <span>{isGoogleLoading ? "Signing in..." : "Sign in with Google"}</span>
          </button>

          {!isCheckingStatus && serverAuthAvailable && (
            <>
              <div className="my-6 flex items-center gap-3">
                <div className="h-px flex-1 bg-white/15"></div>
                <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">Or</span>
                <div className="h-px flex-1 bg-white/15"></div>
              </div>

              <form className="space-y-4" onSubmit={handleSubmit} autoComplete="off">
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
                      className="w-full bg-white/10 border border-white/15 rounded-[18px] py-3.5 pl-12 pr-4 text-white font-body-md focus:outline-none focus:ring-2 focus:ring-primary-container/25 focus:border-primary-container transition-all placeholder:text-slate-400"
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
                      className="w-full bg-white/10 border border-white/15 rounded-[18px] py-3.5 pl-12 pr-12 text-white font-body-md focus:outline-none focus:ring-2 focus:ring-primary-container/25 focus:border-primary-container transition-all placeholder:text-slate-400"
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
                        className="w-full bg-white/10 border border-white/15 rounded-[18px] py-3.5 pl-12 pr-4 text-white font-body-md focus:outline-none focus:ring-2 focus:ring-primary-container/25 focus:border-primary-container transition-all placeholder:text-slate-400"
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
                  disabled={isLoading || isGoogleLoading}
                  className="w-full bg-primary-container hover:bg-primary-fixed-dim text-on-primary-container font-headline-md text-lg py-3.5 rounded-[18px] transition-all duration-300 transform active:scale-[0.98] shadow-lg shadow-primary-container/20 flex items-center justify-center space-x-2 mt-2 cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <svg className="animate-spin h-5 w-5 text-on-primary-container mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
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
            </>
          )}
        </main>
      </div>
    </div>
  );
}
