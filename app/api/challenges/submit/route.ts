import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/authOptions";
import clientPromise from "@/lib/mongodb";
import { ObjectId } from "mongodb";

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const challengeId = formData.get("challengeId") as string;
    const dishName = formData.get("dishName") as string;
    const description = formData.get("description") as string;
    const photo = formData.get("photo") as File | null;

    if (!challengeId || !dishName) {
      return NextResponse.json(
        { error: "Challenge ID and dish name are required" },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db();

    // Find the challenge (use email for consistency across auth methods)
    const challenge = await db.collection("challenges").findOne({
      _id: new ObjectId(challengeId),
      userEmail: session.user.email
    });

    if (!challenge) {
      return NextResponse.json(
        { error: "Challenge not found" },
        { status: 404 }
      );
    }

    if (challenge.status !== "active") {
      return NextResponse.json(
        { error: "Challenge is not active" },
        { status: 400 }
      );
    }

    // Check if challenge expired
    const now = new Date();
    const expiresAt = new Date(challenge.expiresAt);
    const isExpired = now > expiresAt;
    const completedInTime = !isExpired;

    // Handle photo upload (convert to base64 for simplicity)
    let photoBase64 = null;
    if (photo && photo.size > 0) {
      const bytes = await photo.arrayBuffer();
      const buffer = Buffer.from(bytes);
      photoBase64 = `data:${photo.type};base64,${buffer.toString("base64")}`;
    }

    // Calculate badges earned
    const badges: string[] = [];
    
    // First challenge badge (use email for consistency)
    const userChallenges = await db.collection("challenges").countDocuments({
      userEmail: session.user.email,
      status: "completed"
    });
    if (userChallenges === 0) {
      badges.push("first_challenge");
    }

    // On-time completion badge
    if (completedInTime) {
      badges.push("on_time_chef");
    }

    // Speed badge (completed in less than half the time)
    const timeTaken = (now.getTime() - new Date(challenge.startedAt).getTime()) / (1000 * 60); // minutes
    if (timeTaken < challenge.timeLimit / 2) {
      badges.push("speed_demon");
    }

    // Theme master badge (5 challenges with same theme) (use email for consistency)
    const themeChallenges = await db.collection("challenges").countDocuments({
      userEmail: session.user.email,
      theme: challenge.theme,
      status: "completed"
    });
    if (themeChallenges >= 4) { // 4 previous + this one = 5
      badges.push("theme_master");
    }

    // Update challenge with submission
    await db.collection("challenges").updateOne(
      { _id: new ObjectId(challengeId) },
      {
        $set: {
          status: "completed",
          completedAt: now,
          completedInTime,
          submission: {
            dishName,
            description: description || "",
            photo: photoBase64,
            submittedAt: now
          }
        }
      }
    );

    // Add badges to user
    if (badges.length > 0) {
      const user = await db.collection("users").findOne({ email: session.user.email });
      if (user) {
        // Initialize badges array if it doesn't exist, then add new badges
        if (!user.badges) {
          await db.collection("users").updateOne(
            { email: session.user.email },
            { $set: { badges: badges } }
          );
        } else {
          // Use $addToSet to avoid duplicates
          await db.collection("users").updateOne(
            { email: session.user.email },
            { $addToSet: { badges: { $each: badges } } }
          );
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: "Challenge submitted successfully!",
      badges: badges.length > 0 ? badges : [],
      completedInTime
    }, { status: 200 });

  } catch (error: any) {
    console.error("Error submitting challenge:", error);
    return NextResponse.json(
      { error: "Failed to submit challenge", details: error?.message },
      { status: 500 }
    );
  }
}

