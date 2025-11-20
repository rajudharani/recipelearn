"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";

export default function UserDropdown({ user }: { user: any }) {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center space-x-2 font-semibold text-white hover:text-yellow-400 transition"
      >
        <span>{user?.name || user?.email}</span>
        <svg
          className={`w-4 h-4 transform transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-48 bg-white text-gray-800 rounded-lg shadow-lg ring-1 ring-black ring-opacity-5 z-50">
          {(user?.approved || user?.role === "admin") && (
            <Link
              href="/courses"
              className="block px-4 py-2 hover:bg-yellow-100 rounded-lg"
              onClick={() => setOpen(false)}
            >
              📚 Courses
            </Link>
          )}
          <Link
            href="/challenge"
            className="block px-4 py-2 hover:bg-yellow-100 rounded-lg"
            onClick={() => setOpen(false)}
          >
            🧩 Mystery Bag Challenge
          </Link>
        </div>
      )}
    </div>
  );
}
