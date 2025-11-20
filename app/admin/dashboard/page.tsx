"use client";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Image from "next/image";

interface User {
  _id: string;
  name: string;
  email: string;
  role: string;
  emailVerified: boolean;
}

interface MostVisitedRecipe {
  id: string;
  title: string;
  visit_count: number;
  image?: string;
}

interface BadgeStats {
  first_challenge: number;
  on_time_chef: number;
  speed_demon: number;
  theme_master: number;
}

interface UserWithBadges {
  _id: string;
  name: string;
  email: string;
  role: string;
  badges: string[];
  badgeCount: number;
}

interface ChallengeStats {
  total: number;
  completed: number;
  active: number;
  expired: number;
}

const BADGE_INFO: Record<string, { name: string; icon: string }> = {
  first_challenge: { name: "First Challenge", icon: "🎉" },
  on_time_chef: { name: "On-Time Chef", icon: "⏰" },
  speed_demon: { name: "Speed Demon", icon: "⚡" },
  theme_master: { name: "Theme Master", icon: "👑" }
};

export default function AdminPage() {
  const { data: session, status } = useSession();
  const [users, setUsers] = useState<User[]>([]);
  const [mostVisitedRecipes, setMostVisitedRecipes] = useState<MostVisitedRecipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingRecipes, setLoadingRecipes] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showMostVisited, setShowMostVisited] = useState(false);
  const [range, setRange] = useState<"7d" | "30d" | "90d">("30d");
  const [trend, setTrend] = useState<{ date: string; count: number }[]>([]);
  const [badgeStats, setBadgeStats] = useState<BadgeStats | null>(null);
  const [usersWithBadges, setUsersWithBadges] = useState<UserWithBadges[]>([]);
  const [challengeStats, setChallengeStats] = useState<ChallengeStats | null>(null);
  const [topUsers, setTopUsers] = useState<UserWithBadges[]>([]);
  const [loadingBadges, setLoadingBadges] = useState(true);
  const [showBadges, setShowBadges] = useState(false);
  const router = useRouter();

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
      fetchUsers();
      fetchMostVisitedRecipes(range);
      fetchTrend(range);
      fetchBadgeStats();
      }
    }
  }, [status, session, router, range]);

  const fetchUsers = async () => {
    try {
      setError(null);
      const res = await fetch("/api/admin/users", { credentials: "include" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError((data && (data.error || data.details)) || "Failed to fetch users");
        setUsers([]);
        return;
      }
      setUsers((data.users as User[]) || []);
    } catch (error) {
      console.error("Error fetching users:", error);
      setError("Failed to fetch users");
    } finally {
      setLoading(false);
    }
  };

  const fetchMostVisitedRecipes = async (r?: string) => {
    try {
      // prefer event-based summary; fall back to counter endpoint if needed
      const res = await fetch(`/api/admin/visits/summary?range=${encodeURIComponent(r || range)}`, { credentials: "include" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const res2 = await fetch("/api/admin/most-visited", { credentials: "include" });
        const data2 = await res2.json().catch(() => ({}));
        if (!res2.ok) {
          console.error("Error fetching most visited recipes:", data.error || "Failed to fetch");
          setMostVisitedRecipes([]);
          return;
        }
        setMostVisitedRecipes((data2.recipes as MostVisitedRecipe[]) || []);
      } else {
        const list = (data.recipes as MostVisitedRecipe[]) || [];
        // If summary endpoint returns empty (e.g., no recipe_visits table or no events),
        // fall back to visit_count-based endpoint so admin still sees data.
        if (!list.length) {
          const res2 = await fetch("/api/admin/most-visited", { credentials: "include" });
          const data2 = await res2.json().catch(() => ({}));
          if (res2.ok) {
            setMostVisitedRecipes((data2.recipes as MostVisitedRecipe[]) || []);
          } else {
            setMostVisitedRecipes([]);
          }
        } else {
          setMostVisitedRecipes(list);
        }
      }
    } catch (error) {
      console.error("Error fetching most visited recipes:", error);
      setMostVisitedRecipes([]);
    } finally {
      setLoadingRecipes(false);
    }
  };

  const fetchTrend = async (r?: string) => {
    try {
      const res = await fetch(`/api/admin/visits/trend?range=${encodeURIComponent(r || range)}`, { credentials: "include" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setTrend([]);
        return;
      }
      setTrend((data.series as { date: string; count: number }[]) || []);
    } catch (e) {
      setTrend([]);
    }
  };

  const fetchBadgeStats = async () => {
    try {
      setLoadingBadges(true);
      const res = await fetch("/api/admin/badges", { credentials: "include" });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setBadgeStats(data.badgeStats || null);
        setUsersWithBadges(data.usersWithBadges || []);
        setChallengeStats(data.challengeStats || null);
        setTopUsers(data.topUsers || []);
      }
    } catch (error) {
      console.error("Error fetching badge stats:", error);
    } finally {
      setLoadingBadges(false);
    }
  };

  if (status === "loading" || loading) {
    return (
      <div className="max-w-5xl mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-400 mb-4"></div>
            <p className="text-gray-600">Loading dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  if (status !== "authenticated") {
    return null;
  }

  return (
    <div className="max-w-5xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Admin Dashboard</h1>
      <p className="mb-4 opacity-80">Signed in as {session.user.email}</p>

      {/* Range Filters */}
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
      {error && (
        <div className="mb-4 p-3 rounded bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}
      
      {/* Visualization: Top Visited Recipes (Bar Chart) */}
      <div className="mb-6 bg-white rounded-xl shadow overflow-hidden">
        <div className="px-6 py-4 border-b bg-gray-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">📈</span>
            <h2 className="text-xl font-semibold">Visits Overview</h2>
          </div>
          {mostVisitedRecipes.length > 0 && (
            <span className="text-sm text-gray-600">
              Top {Math.min(10, mostVisitedRecipes.length)} by total visits
            </span>
          )}
        </div>
        <div className="p-6">
          {loadingRecipes ? (
            <div className="text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-yellow-400 mb-2"></div>
              <p className="text-gray-600 text-sm">Loading visualization...</p>
            </div>
          ) : mostVisitedRecipes.length === 0 ? (
            <div className="text-center text-gray-500">
              No visit data yet. Once users view recipes, a chart will appear here.
            </div>
          ) : (
            <div className="space-y-4">
              {(() => {
                const data = [...mostVisitedRecipes]
                  .sort((a, b) => b.visit_count - a.visit_count)
                  .slice(0, 10);
                const max = Math.max(...data.map(d => d.visit_count), 1);
                return data.map((d, idx) => (
                  <div key={d.id}>
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-6 text-right text-xs font-bold text-gray-500">{idx + 1}</span>
                        <span className="truncate font-medium">{d.title}</span>
                      </div>
                      <span className="text-xs font-semibold text-gray-600">{d.visit_count}</span>
                    </div>
                    <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${idx === 0 ? "bg-yellow-400" : idx === 1 ? "bg-gray-300" : idx === 2 ? "bg-orange-300" : "bg-blue-300"}`}
                        style={{ width: `${Math.round((d.visit_count / max) * 100)}%` }}
                      ></div>
                    </div>
                  </div>
                ));
              })()}
            </div>
          )}
        </div>
      </div>

      {/* Trend Line (daily visits) */}
      <div className="mb-6 bg-white rounded-xl shadow overflow-hidden">
        <div className="px-6 py-4 border-b bg-gray-50 flex items-center gap-3">
          <span className="text-2xl">📊</span>
          <h2 className="text-xl font-semibold">Daily Visits Trend</h2>
        </div>
        <div className="p-6">
          {trend.length === 0 ? (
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
                    {/* grid */}
                    {[0, 0.25, 0.5, 0.75, 1].map((g, idx) => (
                      <line key={idx} x1="0" x2={width} y1={height - 12 - g*(height-24)} y2={height - 12 - g*(height-24)} stroke="#eee" />
                    ))}
                    {/* area */}
                    <polyline fill="none" stroke="#facc15" strokeWidth="2" points={points} />
                    {/* dots */}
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

      {/* Most Visited Recipes Dropdown */}
      <div className="mb-6 bg-white rounded-xl shadow overflow-hidden">
        <button
          onClick={() => setShowMostVisited(!showMostVisited)}
          className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition"
        >
          <div className="flex items-center gap-3">
            <span className="text-2xl">📊</span>
            <h2 className="text-xl font-semibold">Mostly Visited Recipes</h2>
            {mostVisitedRecipes.length > 0 && (
              <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-medium">
                {mostVisitedRecipes.length}
              </span>
            )}
          </div>
          <span className={`transform transition-transform ${showMostVisited ? 'rotate-180' : ''}`}>
            ▼
          </span>
        </button>
        
        {showMostVisited && (
          <div className="border-t">
            {loadingRecipes ? (
              <div className="p-6 text-center">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-yellow-400 mb-2"></div>
                <p className="text-gray-600 text-sm">Loading recipes...</p>
              </div>
            ) : mostVisitedRecipes.length === 0 ? (
              <div className="p-6 text-center text-gray-500">
                No visit data available yet. Recipes will appear here once users start visiting them.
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
                    {mostVisitedRecipes.map((recipe, index) => (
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
        )}
      </div>

      {/* Badges & Challenges Statistics */}
      <div className="mb-6 bg-white rounded-xl shadow overflow-hidden">
        <button
          onClick={() => setShowBadges(!showBadges)}
          className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition"
        >
          <div className="flex items-center gap-3">
            <span className="text-2xl">🏆</span>
            <h2 className="text-xl font-semibold">Badges & Challenges Statistics</h2>
            {challengeStats && (
              <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-medium">
                {challengeStats.total} challenges
              </span>
            )}
          </div>
          <span className={`transform transition-transform ${showBadges ? 'rotate-180' : ''}`}>
            ▼
          </span>
        </button>
        
        {showBadges && (
          <div className="border-t p-6">
            {loadingBadges ? (
              <div className="text-center py-8">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-yellow-400 mb-2"></div>
                <p className="text-gray-600 text-sm">Loading badge statistics...</p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Challenge Statistics */}
                {challengeStats && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-blue-50 p-4 rounded-lg text-center">
                      <div className="text-2xl font-bold text-blue-600">{challengeStats.total}</div>
                      <div className="text-sm text-gray-600 mt-1">Total Challenges</div>
                    </div>
                    <div className="bg-green-50 p-4 rounded-lg text-center">
                      <div className="text-2xl font-bold text-green-600">{challengeStats.completed}</div>
                      <div className="text-sm text-gray-600 mt-1">Completed</div>
                    </div>
                    <div className="bg-yellow-50 p-4 rounded-lg text-center">
                      <div className="text-2xl font-bold text-yellow-600">{challengeStats.active}</div>
                      <div className="text-sm text-gray-600 mt-1">Active</div>
                    </div>
                    <div className="bg-red-50 p-4 rounded-lg text-center">
                      <div className="text-2xl font-bold text-red-600">{challengeStats.expired}</div>
                      <div className="text-sm text-gray-600 mt-1">Expired</div>
                    </div>
                  </div>
                )}

                {/* Badge Statistics */}
                {badgeStats && (
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Badge Distribution</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {Object.entries(badgeStats).map(([badgeId, count]) => {
                        const badge = BADGE_INFO[badgeId];
                        if (!badge) return null;
                        return (
                          <div key={badgeId} className="bg-gradient-to-br from-yellow-50 to-orange-50 p-4 rounded-lg border-2 border-yellow-200">
                            <div className="text-3xl mb-2">{badge.icon}</div>
                            <div className="text-xl font-bold text-gray-800">{count}</div>
                            <div className="text-xs text-gray-600 mt-1">{badge.name}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Top Users by Badges */}
                {topUsers.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Top Users by Badges</h3>
                    <div className="space-y-2">
                      {topUsers.map((user, index) => (
                        <div
                          key={user._id}
                          className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
                        >
                          <div className="flex items-center gap-3">
                            <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                              index === 0 ? 'bg-yellow-400 text-black' :
                              index === 1 ? 'bg-gray-300 text-gray-800' :
                              index === 2 ? 'bg-orange-300 text-orange-900' :
                              'bg-gray-200 text-gray-600'
                            }`}>
                              {index + 1}
                            </span>
                            <div>
                              <div className="font-medium">{user.name || user.email}</div>
                              <div className="text-xs text-gray-500">{user.email}</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="flex gap-1">
                              {user.badges.slice(0, 4).map((badgeId) => {
                                const badge = BADGE_INFO[badgeId];
                                return badge ? (
                                  <span key={badgeId} className="text-xl" title={badge.name}>
                                    {badge.icon}
                                  </span>
                                ) : null;
                              })}
                              {user.badges.length > 4 && (
                                <span className="text-xs text-gray-500">+{user.badges.length - 4}</span>
                              )}
                            </div>
                            <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-semibold">
                              {user.badgeCount}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* All Users with Badges Table */}
                {usersWithBadges.length > 0 && (
                  <div>
                    <h3 className="text-lg font-semibold mb-3">All Users with Badges</h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead>
                          <tr className="border-b bg-gray-50">
                            <th className="p-3 font-semibold text-sm">User</th>
                            <th className="p-3 font-semibold text-sm">Badges</th>
                            <th className="p-3 font-semibold text-sm text-right">Count</th>
                          </tr>
                        </thead>
                        <tbody>
                          {usersWithBadges
                            .filter(u => u.badgeCount > 0)
                            .map((user) => (
                              <tr key={user._id} className="border-b last:border-0 hover:bg-gray-50 transition">
                                <td className="p-3">
                                  <div>
                                    <div className="font-medium">{user.name || "Unknown"}</div>
                                    <div className="text-xs text-gray-500">{user.email}</div>
                                  </div>
                                </td>
                                <td className="p-3">
                                  <div className="flex flex-wrap gap-1">
                                    {user.badges.map((badgeId) => {
                                      const badge = BADGE_INFO[badgeId];
                                      return badge ? (
                                        <span
                                          key={badgeId}
                                          className="text-lg"
                                          title={badge.name}
                                        >
                                          {badge.icon}
                                        </span>
                                      ) : null;
                                    })}
                                  </div>
                                </td>
                                <td className="p-3 text-right">
                                  <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-semibold">
                                    {user.badgeCount}
                                  </span>
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-xl shadow overflow-hidden">
        {users.length === 0 ? (
          <div className="p-6 text-center text-gray-500">
            No users found
          </div>
        ) : (
          <table className="w-full text-left">
            <thead>
              <tr className="border-b bg-gray-50">
                <th className="p-3 font-semibold">Name</th>
                <th className="p-3 font-semibold">Email</th>
                <th className="p-3 font-semibold">Role</th>
                <th className="p-3 font-semibold">Verified</th>
                <th className="p-3 font-semibold">User ID</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u: any) => (
                <tr key={u._id.toString()} className="border-b last:border-0 hover:bg-gray-50 transition">
                  <td className="p-3">{u.name || "—"}</td>
                  <td className="p-3">{u.email}</td>
                  <td className="p-3">
                    <span className={`px-2 py-1 rounded text-sm font-medium ${
                      u.role === "admin" 
                        ? "bg-purple-100 text-purple-800" 
                        : "bg-blue-100 text-blue-800"
                    }`}>
                      {u.role || "user"}
                    </span>
                  </td>
                  <td className="p-3">{u.emailVerified ? "✓ Yes" : "✗ No"}</td>
                  <td className="p-3 text-xs opacity-60 font-mono">
                    {u._id.toString().slice(-8)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <div className="mt-4 text-sm opacity-60">
        Total Users: {users.length}
      </div>
    </div>
  );
}


