import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/authOptions";
import clientPromise from "@/lib/mongodb";
import { ObjectId } from "mongodb";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (session.user.approved || session.user.role === "admin") {
    return NextResponse.json({ error: "You already have access" }, { status: 400 });
  }

  const { motivation } = await request.json().catch(() => ({ motivation: "" }));

  const client = await clientPromise;
  const db = client.db();
  const userId = new ObjectId(session.user.id);

  const existingPending = await db.collection("courseRequests").findOne({
    userId,
    status: { $in: ["pending", "in_review"] },
  });

  if (existingPending) {
    return NextResponse.json(
      { error: "Request already submitted", status: existingPending.status },
      { status: 409 }
    );
  }

  await db.collection("courseRequests").insertOne({
    userId,
    email: session.user.email,
    name: session.user.name,
    motivation: (motivation || "").toString().slice(0, 1000),
    status: "pending",
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  await db.collection("users").updateOne(
    { _id: userId },
    { $set: { approvalRequested: true } }
  );

  return NextResponse.json({ success: true });
}


