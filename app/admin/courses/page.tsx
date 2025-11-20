"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";

interface Course {
  id: string;
  title: string;
  description: string;
  thumbnail?: string;
  difficulty?: string;
  duration?: string;
  totalModules?: number;
  tags?: string[];
  modulesCount: number;
}

interface CourseStats {
  courseId: string;
  learnersCount: number;
  completedCount: number;
}

export default function AdminCoursesPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [courses, setCourses] = useState<Course[]>([]);
  const [stats, setStats] = useState<CourseStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [difficulty, setDifficulty] = useState("beginner");
  const [thumbnail, setThumbnail] = useState("");
  const [duration, setDuration] = useState("");
  const [tags, setTags] = useState("");
  const [thumbnailUploading, setThumbnailUploading] = useState(false);
  const [thumbnailError, setThumbnailError] = useState("");
  const [thumbnailEditing, setThumbnailEditing] = useState<{ id: string; url?: string } | null>(
    null
  );
  const [thumbnailEditUploading, setThumbnailEditUploading] = useState(false);
  const [thumbnailEditError, setThumbnailEditError] = useState("");

  const courseThumbnailBucket = useMemo(
    () => process.env.NEXT_PUBLIC_SUPABASE_COURSE_BUCKET || "course-assets",
    []
  );

  useEffect(() => {
    if (status === "loading") return;
    if (status === "unauthenticated") {
      router.replace(`/login?callbackUrl=${encodeURIComponent("/admin/courses")}`);
      return;
    }
    const email = (session?.user?.email || "").toLowerCase();
    const envAdmin = (process.env.NEXT_PUBLIC_ADMIN_EMAIL || "").toLowerCase();
    const isAdminEmail = email && envAdmin && email === envAdmin;
    const isAdminRole = session?.user?.role === "admin";
    if (!isAdminRole && !isAdminEmail) {
      router.replace("/");
      return;
    }
    fetchData();
  }, [status, session, router]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [coursesRes, statsRes] = await Promise.all([
        fetch("/api/courses", { credentials: "include" }),
        fetch("/api/admin/course-stats", { credentials: "include" }),
      ]);
      const coursesData = await coursesRes.json();
      const statsData = await statsRes.json();
      if (!coursesRes.ok) {
        setError(coursesData.error || "Failed to fetch courses");
        return;
      }
      setCourses(coursesData.courses || []);
      setStats(statsData.stats || []);
      setError("");
    } catch {
      setError("Failed to load courses");
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          difficulty,
          thumbnail: thumbnail || undefined,
          duration: duration || undefined,
          tags:
            tags
              .split(",")
              .map((t) => t.trim())
              .filter(Boolean) || [],
        }),
        credentials: "include",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        alert(data.error || "Failed to create course");
        return;
      }
      setTitle("");
      setDescription("");
      setDifficulty("beginner");
      setThumbnail("");
      setDuration("");
      setTags("");
        fetchData();
    } catch {
      alert("Failed to create course");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this course? This cannot be undone.")) return;
    try {
      const res = await fetch(`/api/courses/${id}`, { method: "DELETE", credentials: "include" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        alert(data.error || "Failed to delete course");
        return;
      }
      fetchData();
    } catch {
      alert("Failed to delete course");
    }
  };

  const getStats = (courseId: string) =>
    stats.find((s) => s.courseId === courseId) || {
      courseId,
      learnersCount: 0,
      completedCount: 0,
    };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto py-16 px-4 text-center text-gray-600">
        Loading courses...
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto py-16 px-4">
      <h1 className="text-3xl font-bold mb-4">Manage Courses</h1>
      <p className="text-gray-600 mb-6">
        Create and manage the structured courses for your learners. Track how many users
        have started and completed each course.
      </p>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded mb-4 text-sm">
          {error}
        </div>
      )}

      <section className="mb-10 bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
        <h2 className="text-xl font-semibold mb-4">Create New Course</h2>
        <form onSubmit={handleCreate} className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="block text-sm font-semibold mb-1">Title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
              required
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-semibold mb-1">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 min-h-[80px]"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Thumbnail URL</label>
            <input
              value={thumbnail}
              onChange={(e) => setThumbnail(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
              placeholder="/images/indian-course.jpg or https://..."
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-semibold mb-1">Upload Thumbnail</label>
            <div className="flex flex-col gap-2">
              <input
                type="file"
                accept="image/*"
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  setThumbnailError("");
                  setThumbnailUploading(true);
                  try {
                    const ext = file.name.split(".").pop();
                    const fileName = `courses/${crypto.randomUUID()}.${ext}`;
                    const { error } = await supabase.storage
                      .from(courseThumbnailBucket)
                      .upload(fileName, file, {
                        cacheControl: "3600",
                        upsert: false,
                      });
                    if (error) {
                      throw error;
                    }
                    const {
                      data: { publicUrl },
                    } = supabase.storage.from(courseThumbnailBucket).getPublicUrl(fileName);
                    setThumbnail(publicUrl);
                  } catch (err) {
                    console.error(err);
                    setThumbnailError("Failed to upload thumbnail. Please try again.");
                  } finally {
                    setThumbnailUploading(false);
                  }
                }}
              />
              {thumbnailUploading && (
                <p className="text-xs text-gray-500">Uploading thumbnail…</p>
              )}
              {thumbnailError && <p className="text-xs text-red-500">{thumbnailError}</p>}
              {thumbnail && (
                <div className="flex items-center gap-3 mt-1">
                  <img
                    src={thumbnail}
                    alt="Course thumbnail preview"
                    className="w-24 h-16 object-cover rounded-lg border border-gray-200"
                  />
                  <button
                    type="button"
                    className="text-xs text-red-500"
                    onClick={() => setThumbnail("")}
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Duration (e.g. 3 hours)</label>
            <input
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
              placeholder="3 hours"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Difficulty</label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">
              Tags <span className="text-xs text-gray-500">(comma separated)</span>
            </label>
            <input
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
              placeholder="Indian, Basics, Beginner"
            />
          </div>
          <div className="flex items-end justify-end">
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-yellow-400 text-black font-semibold hover:bg-yellow-300"
            >
              Create Course
            </button>
          </div>
        </form>
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-4">Existing Courses</h2>
        {courses.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-xl p-6 text-gray-500">
            No courses created yet.
          </div>
        ) : (
          <div className="space-y-4">
            {courses.map((course) => {
              const s = getStats(course.id);
              const editing = thumbnailEditing?.id === course.id;
              return (
                <div
                  key={course.id}
                  className="bg-white border border-gray-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4 shadow-sm"
                >
                  <div className="flex gap-4">
                    {(course.thumbnail || editing) && (
                      <div className="relative">
                        <img
                          src={
                            editing && thumbnailEditing?.url !== undefined
                              ? thumbnailEditing.url || "/cooking1.png"
                              : course.thumbnail || "/cooking1.png"
                          }
                          alt={course.title}
                          className="w-28 h-20 rounded-lg object-cover border border-gray-200"
                        />
                        {!editing && (
                          <div className="absolute top-1 right-1 flex gap-1">
                            <button
                              type="button"
                              className="text-[10px] px-2 py-1 bg-white/80 rounded shadow"
                              onClick={() =>
                                setThumbnailEditing({ id: course.id, url: course.thumbnail })
                              }
                            >
                              Change
                            </button>
                            <button
                              type="button"
                              className="text-[10px] px-2 py-1 bg-white/80 rounded shadow text-red-600"
                              onClick={async () => {
                                setThumbnailEditError("");
                                setThumbnailEditUploading(true);
                                try {
                                  const res = await fetch(`/api/courses/${course.id}`, {
                                    method: "PUT",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ thumbnail: null }),
                                    credentials: "include",
                                  });
                                  if (!res.ok) {
                                    throw new Error("Failed to remove thumbnail");
                                  }
                                  fetchData();
                                } catch (err) {
                                  console.error(err);
                                  setThumbnailEditError("Unable to remove thumbnail.");
                                } finally {
                                  setThumbnailEditUploading(false);
                                }
                              }}
                            >
                              Remove
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                    <div className="flex-1">
                      <p className="text-xs uppercase text-gray-500 mb-1">
                        {course.difficulty || "beginner"} course
                      </p>
                      <h3 className="text-lg font-semibold mb-1">{course.title}</h3>
                      <p className="text-sm text-gray-600 mb-2 line-clamp-2">
                        {course.description}
                      </p>
                      <p className="text-xs text-gray-500">
                        {course.totalModules ?? course.modulesCount} modules
                        {course.duration && ` · ${course.duration}`}
                        {" · "}
                        {s.learnersCount} learners · {s.completedCount} completed
                      </p>
                      {course.tags && course.tags.length > 0 && (
                        <p className="mt-1 text-[11px] text-gray-500">
                          Tags: {course.tags.join(", ")}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    {editing ? (
                      <div className="flex flex-col gap-2 w-full md:w-auto">
                        <div className="flex flex-col md:flex-row gap-2">
                          <input
                            type="text"
                            value={thumbnailEditing?.url || ""}
                            onChange={(event) =>
                              setThumbnailEditing((prev) =>
                                prev ? { ...prev, url: event.target.value } : prev
                              )
                            }
                            placeholder="Paste image URL"
                            className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm"
                            disabled={thumbnailEditUploading}
                          />
                          <input
                            type="file"
                            accept="image/*"
                            className="text-sm"
                            disabled={thumbnailEditUploading}
                            onChange={async (event) => {
                              const file = event.target.files?.[0];
                              if (!file) return;
                              setThumbnailEditError("");
                              setThumbnailEditUploading(true);
                              try {
                                const ext = file.name.split(".").pop();
                                const fileName = `courses/${crypto.randomUUID()}.${ext}`;
                                const { error } = await supabase.storage
                                  .from(courseThumbnailBucket)
                                  .upload(fileName, file, {
                                    cacheControl: "3600",
                                    upsert: false,
                                  });
                                if (error) {
                                  throw error;
                                }
                                const {
                                  data: { publicUrl },
                                } = supabase.storage.from(courseThumbnailBucket).getPublicUrl(fileName);
                                await fetch(`/api/courses/${course.id}`, {
                                  method: "PUT",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ thumbnail: publicUrl }),
                                  credentials: "include",
                                });
                                setThumbnailEditing(null);
                                fetchData();
                              } catch (err) {
                                console.error(err);
                                setThumbnailEditError("Unable to upload file.");
                              } finally {
                                setThumbnailEditUploading(false);
                                event.target.value = "";
                              }
                            }}
                          />
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            className="px-3 py-2 text-sm rounded-lg bg-green-500 text-white hover:bg-green-600"
                            disabled={thumbnailEditUploading}
                            onClick={async () => {
                              if (!thumbnailEditing?.id) return;
                              setThumbnailEditError("");
                              setThumbnailEditUploading(true);
                              try {
                                const trimmed = thumbnailEditing.url?.trim() || "";
                                const res = await fetch(`/api/courses/${thumbnailEditing.id}`, {
                                  method: "PUT",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({
                                    thumbnail: trimmed.length ? trimmed : null,
                                  }),
                                  credentials: "include",
                                });
                                if (!res.ok) {
                                  throw new Error("Failed to save thumbnail URL");
                                }
                                setThumbnailEditing(null);
                                fetchData();
                              } catch (err) {
                                console.error(err);
                                setThumbnailEditError("Unable to save thumbnail URL.");
                              } finally {
                                setThumbnailEditUploading(false);
                              }
                            }}
                          >
                            Save URL
                          </button>
                          <button
                            type="button"
                            className="px-3 py-2 text-sm rounded-lg bg-gray-200 text-gray-700 hover:bg-gray-300"
                            disabled={thumbnailEditUploading}
                            onClick={() => {
                              setThumbnailEditing(null);
                              setThumbnailEditError("");
                            }}
                          >
                            Cancel
                          </button>
                        </div>
                        {thumbnailEditError && (
                          <p className="text-xs text-red-500">{thumbnailEditError}</p>
                        )}
                      </div>
                    ) : (
                      <>
                        <button
                          onClick={() => router.push(`/admin/courses/${course.id}`)}
                          className="px-3 py-2 text-sm rounded-lg bg-gray-900 text-yellow-200 hover:bg-gray-800"
                        >
                          Edit modules
                        </button>
                        <button
                          onClick={() => handleDelete(course.id)}
                          className="px-3 py-2 text-sm rounded-lg bg-red-500 text-white hover:bg-red-600"
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}


