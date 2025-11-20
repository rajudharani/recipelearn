import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../../auth/[...nextauth]/authOptions";
import clientPromise from "@/lib/mongodb";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    // Get session using next-auth v4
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
    
    const raw = await db
      .collection("users")
      .find({}, { projection: { password: 0, passwordHash: 0 } })
      .sort({ _id: -1 })
      .limit(100)
      .toArray();

    // Shape response and attach createdAt from ObjectId timestamp
    const users = raw.map((u: any) => ({
      _id: u._id,
      name: u.name || null,
      email: u.email,
      role: u.role || "user",
      approvalRequested: Boolean(u.approvalRequested),
      approved: Boolean(u.approved),
      emailVerified: Boolean(u.emailVerified),
      createdAt: new Date(u._id.getTimestamp ? u._id.getTimestamp() : u._id).toISOString(),
      // Expose presence of password hash to indicate login method on UI
      passwordHash: u.password ? true : false,
    }));

    return NextResponse.json({ users, count: users.length }, { status: 200 });
  } catch (error: any) {
    console.error("Error fetching users:", error);
    return NextResponse.json(
      { error: "Failed to fetch users", details: error?.message },
      { status: 500 }
    );
  }
}
