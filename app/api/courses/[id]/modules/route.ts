import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/authOptions";
import { ObjectId } from "mongodb";
import type { Course, CourseModule } from "@/models/course";

interface RouteParams {
  params: { id: string };
}

function normalizeYoutubeUrl(rawUrl?: string) {
  if (!rawUrl) return undefined;
  try {
    const url = new URL(rawUrl.trim());
    const host = url.hostname.replace("www.", "");
    if (host === "youtube.com" || host === "m.youtube.com") {
      const videoId = url.searchParams.get("v");
      if (videoId) {
        return `https://www.youtube.com/embed/${videoId}`;
      }
      const pathParts = url.pathname.split("/").filter(Boolean);
      if (
        (pathParts[0] === "embed" || pathParts[0] === "shorts") &&
        pathParts[1]
      ) {
        return `https://www.youtube.com/embed/${pathParts[1]}`;
      }
    }
    if (host === "youtu.be") {
      const id = url.pathname.replace("/", "");
      if (id) {
        return `https://www.youtube.com/embed/${id}`;
      }
    }
    return rawUrl;
  } catch {
    return rawUrl;
  }
}

// POST /api/courses/[id]/modules - add module (admin)
export async function POST(req: Request, { params }: RouteParams) {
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
  const {
    title,
    content,
    videoUrl,
    timeRequired,
    steps = [],
    ingredients = [],
    thumbnailUrl,
  } = body;

  if (!title || !content) {
    return NextResponse.json(
      { error: "Title and content are required" },
      { status: 400 }
    );
  }

  const client = await clientPromise;
  const db = client.db();

  const module: CourseModule = {
    _id: new ObjectId(),
    title,
    content,
    videoUrl: normalizeYoutubeUrl(videoUrl),
    thumbnailUrl: thumbnailUrl?.trim() || undefined,
    timeRequired: timeRequired?.trim() || undefined,
    steps: Array.isArray(steps)
      ? steps.map((step) => step.trim()).filter(Boolean)
      : [],
    ingredients: Array.isArray(ingredients)
      ? ingredients.map((item) => item.trim()).filter(Boolean)
      : [],
  };

  // Try to update by ObjectId first
  let result = await db.collection<Course>("courses").updateOne(
    { _id: new ObjectId(params.id) },
    {
      $push: { modules: module },
      $set: { updatedAt: new Date() },
    }
  );

  // Fallback: support courses stored with string id/_id
  if (!result.matchedCount) {
    result = await db.collection<Course>("courses").updateOne(
      { $or: [{ id: params.id }, { _id: params.id as any }] },
      {
        $push: { modules: module },
        $set: { updatedAt: new Date() },
      }
    );
  }

  return NextResponse.json(
    {
      id: module._id?.toString(),
      title: module.title,
      content: module.content,
      videoUrl: module.videoUrl,
      thumbnailUrl: module.thumbnailUrl,
      timeRequired: module.timeRequired,
      steps: module.steps,
      ingredients: module.ingredients,
    },
    { status: 201 }
  );
}


