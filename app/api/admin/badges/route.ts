import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/authOptions";
import clientPromise from "@/lib/mongodb";

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    const email = session?.user?.email || "";
    const isAdminEmail = process.env.ADMIN_EMAIL && email
      ? email.toLowerCase() === process.env.ADMIN_EMAIL.toLowerCase()
      : false;
    const isAdminRole = session?.user?.role === "admin";

    if (!session?.user || (!isAdminRole && !isAdminEmail)) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 403 }
      );
    }

    const client = await clientPromise;
    const db = client.db();

    // Get all users with badges
    const users = await db.collection("users")
      .find({}, { projection: { name: 1, email: 1, badges: 1, role: 1 } })
      .toArray();

    // Get all challenges for statistics
    const challenges = await db.collection("challenges")
      .find({})
      .toArray();

    // Calculate badge statistics
    const badgeStats: Record<string, number> = {
      first_challenge: 0,
      on_time_chef: 0,
      speed_demon: 0,
      theme_master: 0
    };

    const usersWithBadges = users.map((user: any) => {
      const userBadges = user.badges || [];
      // Count badges for statistics
      userBadges.forEach((badge: string) => {
        if (badgeStats.hasOwnProperty(badge)) {
          badgeStats[badge]++;
        }
      });

      return {
        _id: user._id.toString(),
        name: user.name || "Unknown",
        email: user.email,
        role: user.role || "user",
        badges: userBadges,
        badgeCount: userBadges.length
      };
    });

    // Challenge statistics
    const totalChallenges = challenges.length;
    const completedChallenges = challenges.filter((c: any) => c.status === "completed").length;
    const activeChallenges = challenges.filter((c: any) => c.status === "active").length;
    const expiredChallenges = challenges.filter((c: any) => c.status === "expired").length;

    // Users with most badges
    const topUsers = [...usersWithBadges]
      .sort((a, b) => b.badgeCount - a.badgeCount)
      .slice(0, 10);

    return NextResponse.json({
      usersWithBadges,
      badgeStats,
      challengeStats: {
        total: totalChallenges,
        completed: completedChallenges,
        active: activeChallenges,
        expired: expiredChallenges
      },
      topUsers
    }, { status: 200 });

  } catch (error: any) {
    console.error("Error fetching badge statistics:", error);
    return NextResponse.json(
      { error: "Failed to fetch badge statistics", details: error?.message },
      { status: 500 }
    );
  }
}

