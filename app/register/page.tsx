"use client";
import { useState, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

export default function RegisterPage() {
  const router = useRouter();
  const search = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);

  const validateEmail = (value: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? "" : "Invalid email format";

  const validatePassword = (value: string) =>
    value.length >= 6 ? "" : "Password must be at least 6 characters";

  const validateConfirmPassword = (value: string) =>
    value === password ? "" : "Passwords do not match";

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

  const handleConfirmBlur = () => {
    const err = validateConfirmPassword(confirmPassword);
    setConfirmPasswordError(err);
    if (err) confirmRef.current?.focus();
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate all fields
    const emailErr = validateEmail(email);
    const passwordErr = validatePassword(password);
    const confirmErr = validateConfirmPassword(confirmPassword);

    setEmailError(emailErr);
    setPasswordError(passwordErr);
    setConfirmPasswordError(confirmErr);

    if (emailErr) return emailRef.current?.focus();
    if (passwordErr) return passwordRef.current?.focus();
    if (confirmErr) return confirmRef.current?.focus();

    setError(null);
    setLoading(true);

    try {
      // Call your API route to register user
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.message || "Registration failed");
        return;
      }

      // Success → redirect to login page
      router.push("/login");
    } catch (err: any) {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white rounded-xl shadow-lg p-6 mt-10 border border-gray-200">
      <h1 className="text-2xl font-bold mb-2 text-gray-900">Create Account</h1>
      <p className="text-sm text-gray-600 mb-4">Fill in your details to register</p>

      <form onSubmit={handleRegister} className="space-y-3">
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

        <input
          ref={confirmRef}
          type="password"
          placeholder="Confirm Password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          onBlur={handleConfirmBlur}
          className="w-full border border-gray-300 rounded-md px-3 py-2 bg-white text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:border-transparent"
          required
        />
        {confirmPasswordError && <p className="text-sm text-red-600">{confirmPasswordError}</p>}

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full px-4 py-2 rounded-md bg-yellow-400 text-black hover:bg-yellow-500 active:bg-yellow-600 transition-colors disabled:opacity-50"
        >
          {loading ? "Registering..." : "Register"}
        </button>
      </form>

      <p className="mt-4 text-sm text-gray-600">
        Already have an account?{" "}
        <Link href="/login" className="text-yellow-700 hover:underline">
          Login
        </Link>
      </p>
    </div>
  );
}
