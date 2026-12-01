"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { getCurrentUser, login, register } from "@/lib/api";
import {
  buildLoginHref,
  buildRegisterHref,
  sanitizeRedirectPath,
} from "@/lib/helpers/navigation";
import { notifyAuthChanged } from "@/components/layout/Navbar";
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  EyeIcon,
  EyeOffIcon,
  MailIcon,
} from "@/components/ui/Icons";

interface AuthCardProps {
  mode: "login" | "register";
}

interface AuthCardInnerProps {
  mode: "login" | "register";
  initialEmail: string;
  safeNext: string;
  registeredBanner: boolean;
}

export default function AuthCard({ mode }: AuthCardProps) {
  const searchParams = useSearchParams();
  const isRegister = mode === "register";
  const initialEmail = !isRegister ? (searchParams.get("email") ?? "") : "";
  const safeNext = sanitizeRedirectPath(searchParams.get("next"), "");
  const registeredBanner = !isRegister && searchParams.get("registered") === "1";

  return (
    <AuthCardInner
      key={`${mode}-${initialEmail}`}
      mode={mode}
      initialEmail={initialEmail}
      safeNext={safeNext}
      registeredBanner={registeredBanner}
    />
  );
}

function AuthCardInner({
  mode,
  initialEmail,
  safeNext,
  registeredBanner,
}: AuthCardInnerProps) {
  const router = useRouter();
  const isRegister = mode === "register";

  const redirectTarget = safeNext || "/dashboard";
  const loginHref = buildLoginHref(safeNext);
  const registerHref = buildRegisterHref(safeNext);

  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then((user) => {
        if (active && user) {
          router.replace(redirectTarget);
        }
      })
      .catch(() => {
        // Not signed in
      });
    return () => {
      active = false;
    };
  }, [router, redirectTarget]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const formElement = e.currentTarget;

    if (isRegister && password !== confirmPassword) {
      setError("Passwords do not match. Please verify and try again.");
      return;
    }

    setLoading(true);
    const trimmedEmail = email.trim();

    try {
      if (isRegister) {
        await register(trimmedEmail, password);
        formElement.reset();
        setEmail("");
        setPassword("");
        setConfirmPassword("");
        const params = new URLSearchParams();
        params.set("email", trimmedEmail);
        params.set("registered", "1");
        if (safeNext) {
          params.set("next", safeNext);
        }
        router.replace(`/login?${params.toString()}`);
      } else {
        await login(trimmedEmail, password);
        const user = await getCurrentUser();
        if (!user) {
          throw new Error("Login succeeded, but no active session was found.");
        }
        notifyAuthChanged();
        router.push(redirectTarget);
        router.refresh();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "An unexpected error occurred.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="w-full flex-1 flex flex-col justify-center items-center px-4 sm:px-6 py-12 relative overflow-hidden bg-[#FAF8F5]">
      {/* Warm Ambient Radial Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 -left-40 w-[30rem] h-[30rem] rounded-full bg-[#FFDBCA]/45 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/4 -right-40 w-[28rem] h-[28rem] rounded-full bg-[#DDE1FF]/45 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 left-1/3 w-[26rem] h-[26rem] rounded-full bg-[#6FFBEE]/25 blur-3xl"
      />

      <div className="w-full max-w-lg mx-auto relative z-10">
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#E7E1DC] shadow-sm">
          {/* Header */}
          <div className="flex flex-col items-center text-center mb-6">
            <Link
              href="/"
              className="font-pacifico text-3xl text-[#1D1B18] mb-3 hover:opacity-85 transition-opacity"
            >
              OpenFest
            </Link>

          

            <h1 className="font-display-serif text-3xl sm:text-4xl text-[#1D1B18] tracking-tight leading-snug font-normal">
              {isRegister ? "Join OpenFest Under Open Skies" : "Welcome Back"}
            </h1>
            <p className="text-sm text-[#444655] mt-1.5 max-w-sm">
              {isRegister
                ? "Create your account to reserve spots for outdoor gatherings."
                : "Sign in to access your tickets and dashboard."}
            </p>
          </div>

          {/* Segmented Mode Switcher */}
          <div className="bg-[#F9F2ED] p-1 rounded-full flex items-center justify-between mb-6 border border-[#E7E1DC]">
            <Link
              href={loginHref}
              className={`w-1/2 py-2 rounded-full text-xs font-bold text-center transition-all ${
                !isRegister
                  ? "bg-[#1D1B18] text-white shadow-sm"
                  : "text-[#444655] hover:text-[#1D1B18]"
              }`}
            >
              Sign In
            </Link>
            <Link
              href={registerHref}
              className={`w-1/2 py-2 rounded-full text-xs font-bold text-center transition-all ${
                isRegister
                  ? "bg-[#1D1B18] text-white shadow-sm"
                  : "text-[#444655] hover:text-[#1D1B18]"
              }`}
            >
              Create Account
            </Link>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="auth-email"
                className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#1D1B18]"
              >
                Email Address
              </label>
              <div className="relative">
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl bg-[#F9F2ED] border border-[#E7E1DC] pl-4 pr-11 py-3 text-sm text-[#1D1B18] placeholder:text-[#747687] focus:bg-white focus:border-[#0038C4] focus:ring-2 focus:ring-[#0038C4]/15 outline-none transition-all"
                />
                <MailIcon className="w-4 h-4 text-[#747687] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="auth-password"
                  className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#1D1B18]"
                >
                  Password
                </label>
                {isRegister && (
                  <span className="font-mono text-[10px] text-[#747687]">
                    8–72 characters
                  </span>
                )}
              </div>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={isRegister ? 8 : undefined}
                  maxLength={isRegister ? 72 : undefined}
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    isRegister ? "Create a password" : "Enter your password"
                  }
                  className="w-full rounded-xl bg-[#F9F2ED] border border-[#E7E1DC] pl-4 pr-11 py-3 text-sm text-[#1D1B18] placeholder:text-[#747687] focus:bg-white focus:border-[#0038C4] focus:ring-2 focus:ring-[#0038C4]/15 outline-none transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#747687] hover:text-[#1D1B18] p-1 transition-colors"
                >
                  {showPassword ? (
                    <EyeOffIcon className="w-4 h-4" />
                  ) : (
                    <EyeIcon className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {isRegister && (
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-confirm-password"
                  className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#1D1B18]"
                >
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    id="auth-confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    minLength={8}
                    maxLength={72}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    className="w-full rounded-xl bg-[#F9F2ED] border border-[#E7E1DC] pl-4 pr-11 py-3 text-sm text-[#1D1B18] placeholder:text-[#747687] focus:bg-white focus:border-[#0038C4] focus:ring-2 focus:ring-[#0038C4]/15 outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword ? "Hide password" : "Show password"
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#747687] hover:text-[#1D1B18] p-1 transition-colors"
                  >
                    {showConfirmPassword ? (
                      <EyeOffIcon className="w-4 h-4" />
                    ) : (
                      <EyeIcon className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {registeredBanner && !error && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3 text-xs text-[#047857]"
              >
                <CheckCircleIcon className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Account created! Enter your password below to sign in
                  {safeNext ? " and continue." : "."}
                </span>
              </div>
            )}

            {error && (
              <div
                id="auth-form-error"
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs text-[#B91C1C]"
              >
                <AlertCircleIcon className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3.5 px-6 rounded-full bg-[#1D1B18] hover:bg-[#0038C4] text-white font-bold text-sm tracking-wide transition-all duration-200 flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
            >
              <span>
                {loading
                  ? isRegister
                    ? "Creating Account..."
                    : "Signing In..."
                  : isRegister
                    ? "Create OpenFest Account"
                    : "Sign In to OpenFest"}
              </span>
              <ArrowRightIcon className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-[#E7E1DC] flex items-center justify-center gap-2 text-[#747687]"></div>
          <div className="mt-6 text-center">
            <p className="text-xs text-[#444655]">
              {isRegister ? (
                <>
                  Already have an account?{" "}
                  <Link
                    href={loginHref}
                    className="text-[#1D1B18] font-bold hover:text-[#0038C4] underline ml-1 transition-colors"
                  >
                    Sign In
                  </Link>
                </>
              ) : (
                <>
                  New to OpenFest?{" "}
                  <Link
                    href={registerHref}
                    className="text-[#1D1B18] font-bold hover:text-[#0038C4] underline ml-1 transition-colors"
                  >
                    Create an account
                  </Link>
                </>
              )}
            </p>
          </div>

          
        </div>

        <div className="mt-5 text-center flex items-center justify-center gap-4 text-xs font-medium text-[#444655]">
          <Link
            href="/events"
            className="inline-flex items-center gap-1.5 hover:text-[#0038C4] transition-colors"
          >
            <ArrowLeftIcon className="w-3.5 h-3.5" />
            <span>Return to Explore Events</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
