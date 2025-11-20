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

    // Get active challenge (use email for consistency across auth methods)
    const challenge = await db.collection("challenges").findOne({
      userEmail: session.user.email,
      status: "active"
    });

    if (!challenge) {
      return NextResponse.json({ challenge: null }, { status: 200 });
    }

    // Check if expired
    const now = new Date();
    const expiresAt = new Date(challenge.expiresAt);
    const isExpired = now > expiresAt;

    if (isExpired && challenge.status === "active") {
      // Auto-expire the challenge
      await db.collection("challenges").updateOne(
        { _id: challenge._id },
        { $set: { status: "expired" } }
      );
      return NextResponse.json({ challenge: null }, { status: 200 });
    }

    return NextResponse.json({
      challenge: {
        _id: challenge._id.toString(),
        ingredients: challenge.ingredients,
        theme: challenge.theme,
        timeLimit: challenge.timeLimit,
        status: challenge.status,
        createdAt: challenge.createdAt,
        startedAt: challenge.startedAt,
        expiresAt: challenge.expiresAt
      }
    }, { status: 200 });

  } catch (error: any) {
    console.error("Error fetching active challenge:", error);
    return NextResponse.json(
      { error: "Failed to fetch active challenge", details: error?.message },
      { status: 500 }
    );
  }
}

