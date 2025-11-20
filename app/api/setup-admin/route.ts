import { NextResponse } from "next/server";
import clientPromise from "../../../lib/mongodb";
import { hash } from "bcrypt";

/**
 * POST /api/setup-admin
 * Creates an admin user if it doesn't exist
 * 
 * Body: { email: string, password: string, name?: string }
 */
export async function POST(request: Request) {
  try {
    const { email, password, name } = await request.json();
    
    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db();

    // Check if user already exists
    const existing = await db.collection("users").findOne({ email });
    
    if (existing) {
      // User exists, update to admin if not already
      await db.collection("users").updateOne(
        { email },
        { 
          $set: { 
            role: "admin",
            ...(password && existing.password ? {} : { password: await hash(password, 10) })
          } 
        }
      );
      
      return NextResponse.json({
        success: true,
        message: `User ${email} has been updated to admin role`,
        action: "updated"
      });
    }

    // Create new admin user
    const passwordHash = await hash(password, 10);
    const doc = {
      name: name || email.split("@")[0],
      email,
      password: passwordHash,
      emailVerified: null,
      image: null,
      role: "admin",
    };
    
    await db.collection("users").insertOne(doc);
    
    return NextResponse.json({
      success: true,
      message: `Admin user ${email} has been created`,
      action: "created"
    }, { status: 201 });
    
  } catch (err: any) {
    return NextResponse.json(
      { error: "Internal error", details: err?.message },
      { status: 500 }
    );
  }
}

