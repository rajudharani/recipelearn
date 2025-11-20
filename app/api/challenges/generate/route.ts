import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/authOptions";
import clientPromise from "@/lib/mongodb";

// Ingredients pool
const INGREDIENTS = [
  "Chicken", "Beef", "Pork", "Fish", "Shrimp", "Tofu", "Eggs",
  "Tomatoes", "Onions", "Garlic", "Bell Peppers", "Mushrooms", "Spinach", "Carrots",
  "Potatoes", "Rice", "Pasta", "Bread", "Flour", "Cheese", "Milk", "Butter",
  "Olive Oil", "Lemon", "Lime", "Herbs", "Spices", "Chili", "Ginger", "Coconut"
];

// Themes pool
const THEMES = [
  "Italian street style",
  "Asian fusion",
  "Mediterranean vibes",
  "Comfort food",
  "Healthy & fresh",
  "Spicy & bold",
  "Sweet & savory",
  "Rustic farmhouse",
  "Modern twist",
  "Classic comfort",
  "Street food style",
  "Gourmet at home",
  "Quick & easy",
  "One-pot wonder",
  "Colorful & vibrant"
];

// Time limits (in minutes)
const TIME_LIMITS = [30, 45, 60, 90, 120];

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const client = await clientPromise;
    const db = client.db();

    // Check if user has an active challenge (use email for consistency across auth methods)
    const activeChallenge = await db.collection("challenges").findOne({
      userEmail: session.user.email,
      status: "active"
    });

    if (activeChallenge) {
      return NextResponse.json({
        error: "You already have an active challenge",
        challenge: activeChallenge
      }, { status: 400 });
    }

    // Generate random challenge
    const shuffledIngredients = [...INGREDIENTS].sort(() => Math.random() - 0.5);
    const selectedIngredients = shuffledIngredients.slice(0, 3);
    const randomTheme = THEMES[Math.floor(Math.random() * THEMES.length)];
    const randomTimeLimit = TIME_LIMITS[Math.floor(Math.random() * TIME_LIMITS.length)];

    const challenge = {
      userId: session.user.id,
      userEmail: session.user.email,
      ingredients: selectedIngredients,
      theme: randomTheme,
      timeLimit: randomTimeLimit, // in minutes
      status: "active",
      createdAt: new Date(),
      startedAt: new Date(),
      expiresAt: new Date(Date.now() + randomTimeLimit * 60 * 1000), // Convert to milliseconds
      submission: null
    };

    const result = await db.collection("challenges").insertOne(challenge);

    return NextResponse.json({
      success: true,
      challenge: {
        ...challenge,
        _id: result.insertedId.toString()
      }
    }, { status: 201 });

  } catch (error: any) {
    console.error("Error generating challenge:", error);
    return NextResponse.json(
      { error: "Failed to generate challenge", details: error?.message },
      { status: 500 }
    );
  }
}

