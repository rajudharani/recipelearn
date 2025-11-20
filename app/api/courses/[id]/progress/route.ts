import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/authOptions";
import { ObjectId } from "mongodb";
import type { CourseProgress, LearningProfile } from "@/models/course";

interface RouteParams {
  params: { id: string };
}

// GET /api/courses/[id]/progress - get current user's progress for this course
export async function GET(_req: Request, { params }: RouteParams) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const client = await clientPromise;
  const db = client.db();

  const progress = await db.collection<CourseProgress>("courseProgress").findOne({
    userId: new ObjectId(session.user.id),
    courseId: new ObjectId(params.id),
  });

  if (!progress) {
    return NextResponse.json({
      progress: 0,
      completedModules: [],
      xp: 0,
      certificateIssued: false,
    });
  }

  return NextResponse.json({
    progress: progress.progress,
    completedModules: progress.completedModules.map((id) => id.toString()),
    xp: progress.xp || 0,
    certificateIssued: Boolean(progress.certificateIssued),
  });
}

// POST /api/courses/[id]/progress - mark module completed for current user
export async function POST(req: Request, { params }: RouteParams) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { moduleId } = await req.json();

  if (!moduleId) {
    return NextResponse.json({ error: "moduleId is required" }, { status: 400 });
  }

  const client = await clientPromise;
  const db = client.db();

  // Count total modules of course for progress calculation
  const course = await db.collection("courses").findOne({ _id: new ObjectId(params.id) });
  const totalModules = Array.isArray((course as any)?.modules)
    ? (course as any).modules.length
    : 0;

  const moduleObjectId = new ObjectId(moduleId);
  const userId = new ObjectId(session.user.id);
  const courseId = new ObjectId(params.id);

  // Upsert progress document
  const existing = await db.collection<CourseProgress>("courseProgress").findOne({
    userId,
    courseId,
  });

  let completedModules: ObjectId[] = [];
  let xp = 0;

  if (existing) {
    const hasModule = existing.completedModules.some(
      (id) => id.toString() === moduleObjectId.toString()
    );
    completedModules = hasModule
      ? existing.completedModules
      : [...existing.completedModules, moduleObjectId];
    xp = existing.xp || 0;
  } else {
    completedModules = [moduleObjectId];
  }

  // Simple XP: 10 XP per module
  const xpGain = 10;
  xp += xpGain;

  const progressPercent =
    totalModules > 0 ? Math.round((completedModules.length / totalModules) * 100) : 0;

  const certificateIssued = progressPercent === 100;

  await db.collection<CourseProgress>("courseProgress").updateOne(
    { userId, courseId },
    {
      $set: {
        userId,
        courseId,
        completedModules,
        progress: progressPercent,
        xp,
        certificateIssued,
        completedAt: certificateIssued ? new Date() : existing?.completedAt || null,
        updatedAt: new Date(),
      },
      $setOnInsert: { createdAt: new Date() },
    },
    { upsert: true }
  );
  // Track learner aggregate stats
  const learningProfile = await db
    .collection<LearningProfile>("learningProfiles")
    .findOne({ userId });

  const totalXp = (learningProfile?.totalXp || 0) + xpGain;
  const completedCourses = new Set(
    (learningProfile?.completedCourses || []).map((id) => id.toString())
  );
  if (certificateIssued) {
    completedCourses.add(courseId.toString());
  }
  const level = Math.max(1, Math.floor(totalXp / 100) + 1);

  await db.collection<LearningProfile>("learningProfiles").updateOne(
    { userId },
    {
      $set: {
        userId,
        totalXp,
        level,
        completedCourses: Array.from(completedCourses).map((id) => new ObjectId(id)),
        updatedAt: new Date(),
      },
      $setOnInsert: {
        createdAt: new Date(),
        badges: [],
      },
    },
    { upsert: true }
  );

  return NextResponse.json({
    progress: progressPercent,
    completedModules: completedModules.map((id) => id.toString()),
    xp,
    certificateIssued,
  });
}


