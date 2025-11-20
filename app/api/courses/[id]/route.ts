import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/authOptions";
import { ObjectId } from "mongodb";
import type { Course } from "@/models/course";

interface RouteParams {
  params: { id: string };
}

// GET /api/courses/[id] - get single course (approved/admin)
export async function GET(_req: Request, { params }: RouteParams) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const email = (session.user.email || "").toLowerCase();
  const envAdmin = (process.env.ADMIN_EMAIL || "").toLowerCase();
  const isAdminEmail = email && envAdmin && email === envAdmin;
  const isAdminRole = session.user.role === "admin";
  const isApprovedRole = session.user.role === "approved";

  if (!isAdminRole && !isAdminEmail && !isApprovedRole) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const client = await clientPromise;
  const db = client.db();

  let course = await db
    .collection<Course>("courses")
    .findOne({ _id: new ObjectId(params.id) });

  // Fallback: support documents that may store a string id field instead of ObjectId
  if (!course) {
    course = await db.collection<Course>("courses").findOne({
      $or: [{ id: params.id }, { _id: params.id as any }],
    });
  }

  if (!course) {
    return NextResponse.json({ error: "Course not found" }, { status: 404 });
  }

  return NextResponse.json({
    id: course._id?.toString(),
    title: course.title,
    description: course.description,
    thumbnail: course.thumbnail,
    difficulty: course.difficulty,
    duration: course.duration,
    totalModules:
      course.totalModules ??
      (Array.isArray(course.modules) ? course.modules.length : 0),
    tags: course.tags || [],
    modules:
      course.modules?.map((m, index) => ({
        id: (m._id || index.toString()).toString(),
        title: m.title,
        content: m.content,
        videoUrl: m.videoUrl,
        thumbnailUrl: m.thumbnailUrl,
        timeRequired: m.timeRequired,
        steps: m.steps || [],
        ingredients: m.ingredients || [],
        downloadablePdf: m.downloadablePdf,
        quiz: m.quiz || [],
      })) || [],
  });
}

// PUT /api/courses/[id] - update course (admin)
export async function PUT(req: Request, { params }: RouteParams) {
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

  const body = await req.json();

  const client = await clientPromise;
  const db = client.db();

  const update: Partial<Course> = {
    ...body,
    updatedAt: new Date(),
  };

  await db
    .collection<Course>("courses")
    .updateOne({ _id: new ObjectId(params.id) }, { $set: update });

  return NextResponse.json({ success: true });
}

// DELETE /api/courses/[id] - delete course (admin)
export async function DELETE(_req: Request, { params }: RouteParams) {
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

  const collection = db.collection<Course>("courses");
  let objectId: ObjectId | null = null;
  try {
    objectId = new ObjectId(params.id);
  } catch {
    objectId = null;
  }

  if (objectId) {
    const deleteByObjectId = await collection.deleteOne({ _id: objectId });
    if (deleteByObjectId.deletedCount) {
      return NextResponse.json({ success: true });
    }
  }

  await collection.deleteOne({ $or: [{ id: params.id }, { _id: params.id as any }] });

  return NextResponse.json({ success: true });
}


