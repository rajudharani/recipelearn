import { ObjectId } from "mongodb";

export interface CourseModule {
  _id?: ObjectId;
  title: string;
  content: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  timeRequired?: string; // e.g. "10 min"
  steps: string[];
  ingredients?: string[];
  downloadablePdf?: string;
  quiz?: {
    question: string;
    options: string[];
    answer: string;
  }[];
}

export interface Course {
  _id?: ObjectId;
  title: string;
  description: string;
  thumbnail?: string;
  modules: CourseModule[];
  difficulty?: "beginner" | "intermediate" | "advanced";
  duration?: string; // e.g. "3 hours"
  totalModules?: number;
  tags?: string[];
  createdBy: ObjectId | string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface CourseProgress {
  _id?: ObjectId;
  userId: ObjectId;
  courseId: ObjectId;
  completedModules: ObjectId[]; // store module _ids
  progress: number; // 0-100
  xp?: number;
  certificateIssued?: boolean;
  completedAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface LearningProfile {
  _id?: ObjectId;
  userId: ObjectId;
  totalXp: number;
  level?: number;
  completedCourses: ObjectId[];
  badges?: string[];
  createdAt?: Date;
  updatedAt?: Date;
}


