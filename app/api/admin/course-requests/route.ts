import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/authOptions";
import clientPromise from "@/lib/mongodb";
import { ObjectId } from "mongodb";

async function assertAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return null;
  const email = (session.user.email || "").toLowerCase();
  const envAdmin = (process.env.ADMIN_EMAIL || "").toLowerCase();
  const isAdminEmail = email && envAdmin && email === envAdmin;
  const isAdminRole = session.user.role === "admin";
  return isAdminRole || isAdminEmail ? session : null;
}

export async function GET() {
  const session = await assertAdmin();
  if (!session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const client = await clientPromise;
  const db = client.db();

  const requests = await db
    .collection("courseRequests")
    .find({})
    .sort({ createdAt: -1 })
    .limit(100)
    .toArray();

  return NextResponse.json({
    requests: requests.map((req: any) => ({
      id: req._id.toString(),
      name: req.name,
      email: req.email,
      motivation: req.motivation,
      status: req.status,
      createdAt: req.createdAt,
      updatedAt: req.updatedAt,
    })),
  });
}

export async function POST(request: Request) {
  const session = await assertAdmin();
  if (!session) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { requestId, action } = await request.json();
  if (!requestId || !["approve", "reject"].includes(action)) {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  const client = await clientPromise;
  const db = client.db();
  const reqId = new ObjectId(requestId);

  const requestDoc = await db.collection("courseRequests").findOne({ _id: reqId });
  if (!requestDoc) {
    return NextResponse.json({ error: "Request not found" }, { status: 404 });
  }

  if (action === "approve") {
    await db.collection("courseRequests").updateOne(
      { _id: reqId },
      { $set: { status: "approved", updatedAt: new Date() } }
    );
    await db.collection("users").updateOne(
      { email: requestDoc.email },
      {
        $set: {
          approved: true,
          approvalRequested: false,
          role: "approved",
        },
      }
    );
  } else if (action === "reject") {
    await db.collection("courseRequests").updateOne(
      { _id: reqId },
      { $set: { status: "rejected", updatedAt: new Date() } }
    );
    await db.collection("users").updateOne(
      { email: requestDoc.email },
      {
        $set: {
          approved: false,
          approvalRequested: false,
          role: "user",
        },
      }
    );
  }

  return NextResponse.json({ success: true });
}


