"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

interface CourseRequest {
  id: string;
  name?: string;
  email?: string;
  motivation?: string;
  status: string;
  createdAt?: string;
  updatedAt?: string;
}

export default function CourseRequestsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [requests, setRequests] = useState<CourseRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actioningId, setActioningId] = useState<string | null>(null);

  useEffect(() => {
    if (status === "loading") return;
    if (status === "unauthenticated") {
      router.replace(`/login?callbackUrl=${encodeURIComponent("/admin/course-requests")}`);
      return;
    }
    const email = (session?.user?.email || "").toLowerCase();
    const envAdmin = (process.env.NEXT_PUBLIC_ADMIN_EMAIL || "").toLowerCase();
    const isAdminEmail = email && envAdmin && email === envAdmin;
    const isAdminRole = session?.user?.role === "admin";
    if (!isAdminRole && !isAdminEmail) {
      router.replace("/");
      return;
    }
    fetchRequests();
  }, [status, session, router]);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/course-requests", { credentials: "include" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load requests");
        return;
      }
      setRequests(data.requests || []);
      setError("");
    } catch {
      setError("Failed to fetch course requests");
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (requestId: string, action: "approve" | "reject") => {
    if (!confirm(`Are you sure you want to ${action} this request?`)) return;
    try {
      setActioningId(requestId);
      const res = await fetch("/api/admin/course-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId, action }),
        credentials: "include",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        alert(data.error || "Failed to update request");
        return;
      }
      await fetchRequests();
    } finally {
      setActioningId(null);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto py-20 text-center text-gray-600">
        Loading course requests...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-16 px-4">
      <h1 className="text-3xl font-bold mb-2">Course Access Requests</h1>
      <p className="text-gray-600 mb-6">
        Review learner motivations and approve access to the learning roadmap.
      </p>
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded mb-4 text-sm">
          {error}
        </div>
      )}
      {requests.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-xl p-8 text-center text-gray-500">
          No requests yet.
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((req) => (
            <div
              key={req.id}
              className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm"
            >
              <div className="flex flex-wrap justify-between gap-3 mb-3">
                <div>
                  <p className="text-sm text-gray-500">Name</p>
                  <p className="font-semibold">{req.name || "Unknown"}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Email</p>
                  <p className="font-semibold">{req.email}</p>
                </div>
                <div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      req.status === "approved"
                        ? "bg-green-100 text-green-800"
                        : req.status === "rejected"
                        ? "bg-red-100 text-red-700"
                        : "bg-yellow-100 text-yellow-800"
                    }`}
                  >
                    {req.status}
                  </span>
                </div>
              </div>
              <div className="bg-gray-50 rounded-lg p-4 text-sm text-gray-700 mb-4 whitespace-pre-wrap">
                {req.motivation || "No message provided"}
              </div>
              <div className="flex gap-3 flex-wrap">
                <button
                  onClick={() => handleAction(req.id, "approve")}
                  disabled={req.status === "approved" || actioningId === req.id}
                  className="px-4 py-2 rounded-lg bg-green-500 text-white text-sm font-semibold disabled:opacity-70"
                >
                  Approve
                </button>
                <button
                  onClick={() => handleAction(req.id, "reject")}
                  disabled={req.status === "rejected" || actioningId === req.id}
                  className="px-4 py-2 rounded-lg bg-red-500 text-white text-sm font-semibold disabled:opacity-70"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}


