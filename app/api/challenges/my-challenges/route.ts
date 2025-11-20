import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/authOptions";
import clientPromise from "@/lib/mongodb";

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const client = await clientPromise;
    const db = client.db();

    // Get all challenges for user (use email for consistency across auth methods)
    const challenges = await db.collection("challenges")
      .find({ userEmail: session.user.email })
      .sort({ createdAt: -1 })
      .toArray();

    // Get user badges
    const user = await db.collection("users").findOne({
      email: session.user.email
    });

    const badges = user?.badges || [];

    return NextResponse.json({
      challenges: challenges.map((challenge: any) => ({
        _id: challenge._id.toString(),
        ingredients: challenge.ingredients,
        theme: challenge.theme,
        timeLimit: challenge.timeLimit,
        status: challenge.status,
        createdAt: challenge.createdAt,
        startedAt: challenge.startedAt,
        expiresAt: challenge.expiresAt,
        completedAt: challenge.completedAt,
        completedInTime: challenge.completedInTime,
        submission: challenge.submission
      })),
      badges
    }, { status: 200 });

  } catch (error: any) {
    console.error("Error fetching challenges:", error);
    return NextResponse.json(
      { error: "Failed to fetch challenges", details: error?.message },
      { status: 500 }
    );
  }
}

