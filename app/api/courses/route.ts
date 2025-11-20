import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/authOptions";
import { ObjectId } from "mongodb";
import type { Course } from "@/models/course";

// GET /api/courses - list all courses (approved or admin only)
export async function GET() {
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

  const courses = (await db
    .collection<Course>("courses")
    .find({})
    .sort({ createdAt: -1 })
    .toArray()) as any[];

  return NextResponse.json({
    courses: courses.map((c) => {
      const modulesCount =
        c.totalModules ??
        (Array.isArray(c.modules) ? c.modules.length : 0);

      return {
        id: c._id?.toString(),
        title: c.title,
        description: c.description,
        thumbnail: c.thumbnail,
        difficulty: c.difficulty,
        duration: c.duration,
        totalModules: modulesCount,
        tags: c.tags || [],
        createdBy: c.createdBy,
        createdAt: c.createdAt,
        modulesCount,
      };
    }),
  });
}

// POST /api/courses - create course (admin only)
export async function POST(req: Request) {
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
  const { title, description, thumbnail, modules, difficulty, duration, tags } = body;

  if (!title || !description) {
    return NextResponse.json(
      { error: "Title and description are required" },
      { status: 400 }
    );
  }

  const client = await clientPromise;
  const db = client.db();

  const course: Course = {
    title,
    description,
    thumbnail,
    modules: Array.isArray(modules) ? modules : [],
    difficulty,
    duration,
    totalModules: Array.isArray(modules) ? modules.length : 0,
    tags: Array.isArray(tags) ? tags : undefined,
    createdBy: new ObjectId(session.user.id),
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const result = await db.collection<Course>("courses").insertOne(course);

  return NextResponse.json({ id: result.insertedId.toString() }, { status: 201 });
}


