import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/authOptions";
import clientPromise from "@/lib/mongodb";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const email = (session.user.email || "").toLowerCase();
  const envAdmin = (process.env.ADMIN_EMAIL || "").toLowerCase();
  const isAdminEmail = email && envAdmin && email === envAdmin;
  const isAdminRole = session.user.role === "admin";
  if (!isAdminRole && !isAdminEmail) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const client = await clientPromise;
  const db = client.db();

  const pipeline = [
    {
      $group: {
        _id: "$courseId",
        learners: { $addToSet: "$userId" },
        completed: {
          $addToSet: {
            $cond: [{ $eq: ["$progress", 100] }, "$userId", null],
          },
        },
      },
    },
  ];

  const agg = await db.collection("courseProgress").aggregate(pipeline).toArray();

  const stats = agg.map((row: any) => {
    const learnersCount = row.learners.filter(Boolean).length;
    const completedCount = row.completed.filter(Boolean).length;
    return {
      courseId: row._id.toString(),
      learnersCount,
      completedCount,
    };
  });

  return NextResponse.json({ stats });
}


