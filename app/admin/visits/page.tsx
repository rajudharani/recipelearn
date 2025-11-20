"use client";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Image from "next/image";

interface MostVisitedRecipe {
  id: string;
  title: string;
  visit_count: number;
  image?: string;
}

export default function AdminVisitsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [range, setRange] = useState<"7d" | "30d" | "90d">("30d");
  const [loading, setLoading] = useState(true);
  const [loadingTrend, setLoadingTrend] = useState(true);
  const [recipes, setRecipes] = useState<MostVisitedRecipe[]>([]);
  const [trend, setTrend] = useState<{ date: string; count: number }[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status === "loading") return;
    if (status === "unauthenticated") {
      router.replace(`/login`);
      return;
    }
    if (status === "authenticated") {
      const adminEmail = (process.env.NEXT_PUBLIC_ADMIN_EMAIL || "admin@example.com").toLowerCase();
      const isAdminEmail = (session?.user?.email || "").toLowerCase() === adminEmail;
      if (session?.user?.role === "admin" || isAdminEmail) {
        fetchSummary(range);
        fetchTrend(range);
      } else {
        setError("Forbidden");
      }
    }
  }, [status, session, router, range]);

  const fetchSummary = async (r: string) => {
    try {
      setLoading(true);
      const res = await fetch(`/api/admin/visits/summary?range=${encodeURIComponent(r)}`, { credentials: "include" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        // fallback to counter endpoint
        const res2 = await fetch("/api/admin/most-visited", { credentials: "include" });
        const data2 = await res2.json().catch(() => ({}));
        if (!res2.ok) {
          setRecipes([]);
        } else {
          setRecipes((data2.recipes as MostVisitedRecipe[]) || []);
        }
      } else {
        const list = (data.recipes as MostVisitedRecipe[]) || [];
        if (!list.length) {
          const res2 = await fetch("/api/admin/most-visited", { credentials: "include" });
          const data2 = await res2.json().catch(() => ({}));
          setRecipes((data2.recipes as MostVisitedRecipe[]) || []);
        } else {
          setRecipes(list);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchTrend = async (r: string) => {
    try {
      setLoadingTrend(true);
      const res = await fetch(`/api/admin/visits/trend?range=${encodeURIComponent(r)}`, { credentials: "include" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setTrend([]);
      } else {
        setTrend((data.series as { date: string; count: number }[]) || []);
      }
    } finally {
      setLoadingTrend(false);
    }
  };

  if (status === "loading") {
    return (
      <div className="max-w-5xl mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-400 mb-4"></div>
            <p className="text-gray-600">Loading...</p>
          </div>
        </div>
      </div>
    );
  }

  if (status !== "authenticated") return null;

  return (
    <div className="max-w-5xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-2">Manage Visited</h1>
      <p className="mb-4 opacity-80">Signed in as {session?.user?.email}</p>

      <div className="mb-4 flex gap-2">
        {(["7d","30d","90d"] as const).map(r => (
          <button
            key={r}
            onClick={() => setRange(r)}
            className={`px-3 py-1 rounded border text-sm ${range === r ? "bg-yellow-400 border-yellow-500 text-black" : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50"}`}
          >
            {r === "7d" ? "Last 7 days" : r === "30d" ? "Last 30 days" : "Last 90 days"}
          </button>
        ))}
      </div>

      {/* Trend */}
      <div className="mb-6 bg-white rounded-xl shadow overflow-hidden">
        <div className="px-6 py-4 border-b bg-gray-50 flex items-center gap-3">
          <span className="text-2xl">📊</span>
          <h2 className="text-xl font-semibold">Daily Visits Trend</h2>
        </div>
        <div className="p-6">
          {loadingTrend ? (
            <div className="text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-yellow-400 mb-2"></div>
              <p className="text-gray-600 text-sm">Loading trend...</p>
            </div>
          ) : trend.length === 0 ? (
            <div className="text-center text-gray-500">No data for this range.</div>
          ) : (
            <div className="w-full overflow-x-auto">
              {(() => {
                const width = Math.max(trend.length * 24, 320);
                const height = 160;
                const max = Math.max(...trend.map(p => p.count), 1);
                const points = trend.map((p, i) => {
                  const x = (i / (trend.length - 1 || 1)) * (width - 24) + 12;
                  const y = height - (p.count / max) * (height - 24) - 12;
                  return `${x},${y}`;
                }).join(" ");
                return (
                  <svg width={width} height={height} className="min-w-full">
                    <rect x="0" y="0" width={width} height={height} fill="#fff" />
                    {[0, 0.25, 0.5, 0.75, 1].map((g, idx) => (
                      <line key={idx} x1="0" x2={width} y1={height - 12 - g*(height-24)} y2={height - 12 - g*(height-24)} stroke="#eee" />
                    ))}
                    <polyline fill="none" stroke="#facc15" strokeWidth="2" points={points} />
                    {trend.map((p, i) => {
                      const x = (i / (trend.length - 1 || 1)) * (width - 24) + 12;
                      const y = height - (p.count / max) * (height - 24) - 12;
                      return <circle key={i} cx={x} cy={y} r="2.5" fill="#f59e0b" />;
                    })}
                  </svg>
                );
              })()}
            </div>
          )}
        </div>
      </div>

      {/* List */}
      <div className="mb-6 bg-white rounded-xl shadow overflow-hidden">
        <div className="px-6 py-4 border-b bg-gray-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">📈</span>
            <h2 className="text-xl font-semibold">Mostly Visited Recipes</h2>
          </div>
          {recipes.length > 0 && (
            <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-medium">
              {recipes.length}
            </span>
          )}
        </div>
        {loading ? (
          <div className="p-6 text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-yellow-400 mb-2"></div>
            <p className="text-gray-600 text-sm">Loading recipes...</p>
          </div>
        ) : recipes.length === 0 ? (
          <div className="p-6 text-center text-gray-500">
            No visit data available yet.
          </div>
        ) : (
          <div className="max-h-96 overflow-y-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="p-3 font-semibold">Rank</th>
                  <th className="p-3 font-semibold">Recipe</th>
                  <th className="p-3 font-semibold text-right">Visits</th>
                </tr>
              </thead>
              <tbody>
                {recipes.map((recipe, index) => (
                  <tr key={recipe.id} className="border-b last:border-0 hover:bg-gray-50 transition">
                    <td className="p-3">
                      <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold ${
                        index === 0 ? 'bg-yellow-400 text-black' :
                        index === 1 ? 'bg-gray-300 text-gray-800' :
                        index === 2 ? 'bg-orange-300 text-orange-900' :
                        'bg-gray-100 text-gray-600'
                      }`}>
                        {index + 1}
                      </span>
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        {recipe.image && (
                          <Image 
                            src={recipe.image} 
                            alt={recipe.title}
                            width={48}
                            height={48}
                            className="w-12 h-12 object-cover rounded"
                          />
                        )}
                        <span className="font-medium">{recipe.title}</span>
                      </div>
                    </td>
                    <td className="p-3 text-right">
                      <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-semibold">
                        {recipe.visit_count}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}


