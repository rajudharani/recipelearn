"use client";
import { useState, useRef } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const search = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(search.get("error") || null);

  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const callbackUrl = "/";

  const validateEmail = (value: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? "" : "Invalid email format";

  const validatePassword = (value: string) =>
    value.length >= 6 ? "" : "Password must be at least 6 characters";

  const handleEmailBlur = () => {
    const err = validateEmail(email);
    setEmailError(err);
    if (err) emailRef.current?.focus();
  };

  const handlePasswordBlur = () => {
    const err = validatePassword(password);
    setPasswordError(err);
    if (err) passwordRef.current?.focus();
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate before submitting
    const emailErr = validateEmail(email);
    const passwordErr = validatePassword(password);

    setEmailError(emailErr);
    setPasswordError(passwordErr);

    if (emailErr) return emailRef.current?.focus();
    if (passwordErr) return passwordRef.current?.focus();

    setError(null);
    setLoading(true);

    try {
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
        callbackUrl,
      });

      if (!res || res.error) {
        setError(res?.error || "Invalid email or password");
        return;
      }

      // Success → always redirect to home page
      window.location.href = "/";
    } catch (err: any) {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white rounded-xl shadow-lg p-6 mt-10 border border-gray-200">
      <h1 className="text-2xl font-bold mb-2 text-gray-900">Welcome back</h1>
      <p className="text-sm text-gray-600 mb-4">
        Please login or register to access recipe pages
      </p>

      <button
        type="button"
        onClick={() =>
          signIn("google", { callbackUrl: "/" })
        }
        className="w-full mb-4 px-4 py-2 rounded-md bg-red-600 text-white hover:bg-red-700 active:bg-red-800 transition-colors"
        aria-label="Continue with Google"
      >
        Continue with Google
      </button>

      <div className="relative my-4">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-gray-200" />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="bg-white px-2 text-gray-500">or</span>
        </div>
      </div>

      <form onSubmit={handleLogin} className="space-y-3">
        <input
          ref={emailRef}
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onBlur={handleEmailBlur}
          className="w-full border border-gray-300 rounded-md px-3 py-2 bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:border-transparent"
          required
        />
        {emailError && <p className="text-sm text-red-600">{emailError}</p>}

        <input
          ref={passwordRef}
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onBlur={handlePasswordBlur}
          className="w-full border border-gray-300 rounded-md px-3 py-2 bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:border-transparent"
          required
        />
        {passwordError && <p className="text-sm text-red-600">{passwordError}</p>}

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full px-4 py-2 rounded-md bg-yellow-400 text-black hover:bg-yellow-500 active:bg-yellow-600 transition-colors disabled:opacity-50"
        >
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>

      <p className="mt-4 text-sm text-gray-600">
        Don&apos;t have an account?{" "}
        <Link href="/register" className="text-yellow-700 hover:underline">
          Register
        </Link>
      </p>
    </div>
  );
}
