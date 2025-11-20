"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useParams } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import Link from "next/link";

interface Module {
  id: string;
  title: string;
  content: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  timeRequired?: string;
  steps?: string[];
  ingredients?: string[];
}

interface Course {
  id: string;
  title: string;
  description: string;
  difficulty?: string;
  modules: Module[];
}

export default function AdminCourseDetailPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const courseId = params.id;

  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [moduleTitle, setModuleTitle] = useState("");
  const [moduleContent, setModuleContent] = useState("");
  const [moduleVideoUrl, setModuleVideoUrl] = useState("");
  const [moduleThumbnail, setModuleThumbnail] = useState("");
  const [moduleTimeRequired, setModuleTimeRequired] = useState("");
  const [moduleSteps, setModuleSteps] = useState("");
  const [moduleIngredients, setModuleIngredients] = useState("");
  const [thumbnailUploading, setThumbnailUploading] = useState(false);
  const [thumbnailError, setThumbnailError] = useState("");

  const thumbnailBucket = useMemo(
    () => process.env.NEXT_PUBLIC_SUPABASE_MODULE_BUCKET || "course-assets",
    []
  );

  useEffect(() => {
    if (status === "loading") return;
    if (status === "unauthenticated") {
      router.replace(
        `/login?callbackUrl=${encodeURIComponent(`/admin/courses/${courseId}`)}`
      );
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
    fetchCourse();
  }, [status, session, router, courseId]);

  const fetchCourse = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/courses/${courseId}`, { credentials: "include" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load course");
        return;
      }
      setCourse({ ...data, id: data.id });
      setError("");
    } catch {
      setError("Failed to load course");
    } finally {
      setLoading(false);
    }
  };

  const handleAddModule = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/courses/${courseId}/modules`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: moduleTitle,
          content: moduleContent,
          videoUrl: moduleVideoUrl || undefined,
          timeRequired: moduleTimeRequired || undefined,
          thumbnailUrl: moduleThumbnail || undefined,
          steps:
            moduleSteps
              .split("\n")
              .map((s) => s.trim())
              .filter(Boolean) || [],
          ingredients:
            moduleIngredients
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean) || [],
        }),
        credentials: "include",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        alert(data.error || "Failed to add module");
        return;
      }
      setModuleTitle("");
      setModuleContent("");
      setModuleVideoUrl("");
      setModuleThumbnail("");
      setModuleTimeRequired("");
      setModuleSteps("");
      setModuleIngredients("");
      fetchCourse();
    } catch {
      alert("Failed to add module");
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto py-16 px-4 text-center text-gray-600">
        Loading course...
      </div>
    );
  }

  if (!course) {
    return (
      <div className="max-w-4xl mx-auto py-16 px-4 text-center text-gray-600">
        Course not found.
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-16 px-4">
      <button
        onClick={() => router.push("/admin/courses")}
        className="text-sm text-gray-600 mb-4 hover:underline"
      >
        ← Back to courses
      </button>
      <h1 className="text-3xl font-bold mb-2">{course.title}</h1>
      <p className="text-gray-600 mb-6">{course.description}</p>

      <section className="mb-10 bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
        <h2 className="text-xl font-semibold mb-4">Add Module</h2>
        <form onSubmit={handleAddModule} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-1">Title</label>
            <input
              value={moduleTitle}
              onChange={(e) => setModuleTitle(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">Content</label>
            <textarea
              value={moduleContent}
              onChange={(e) => setModuleContent(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 min-h-[100px]"
              required
            />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-sm font-semibold mb-1">
                Video URL (YouTube, Shorts, or embed)
              </label>
              <input
                value={moduleVideoUrl}
                onChange={(e) => setModuleVideoUrl(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                placeholder="https://www.youtube.com/watch?v=..."
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">
                Thumbnail URL <span className="text-xs text-gray-500">(optional)</span>
              </label>
              <input
                value={moduleThumbnail}
                onChange={(e) => setModuleThumbnail(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                placeholder="/images/module-step.jpg or https://..."
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1">
                Time Required <span className="text-xs text-gray-500">(e.g. 10 min)</span>
              </label>
              <input
                value={moduleTimeRequired}
                onChange={(e) => setModuleTimeRequired(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                placeholder="10 min"
              />
            </div>
          </div>
          <div>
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
                    const fileName = `${courseId}/${crypto.randomUUID()}.${ext}`;
                    const { error } = await supabase.storage
                      .from(thumbnailBucket)
                      .upload(fileName, file, {
                        cacheControl: "3600",
                        upsert: false,
                      });
                    if (error) {
                      throw error;
                    }
                    const {
                      data: { publicUrl },
                    } = supabase.storage.from(thumbnailBucket).getPublicUrl(fileName);
                    setModuleThumbnail(publicUrl);
                  } catch (uploadError) {
                    console.error(uploadError);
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
              {moduleThumbnail && (
                <div className="flex items-center gap-3 mt-1">
                  <img
                    src={moduleThumbnail}
                    alt="Module thumbnail preview"
                    className="w-20 h-20 object-cover rounded-lg border border-gray-200"
                  />
                  <button
                    type="button"
                    className="text-xs text-red-500"
                    onClick={() => setModuleThumbnail("")}
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">
              Steps <span className="text-xs text-gray-500">(one per line)</span>
            </label>
            <textarea
              value={moduleSteps}
              onChange={(e) => setModuleSteps(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 min-h-[80px]"
              placeholder={"Identify basic spices\nLearn dry vs whole spices\nPractice tempering"}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1">
              Ingredients <span className="text-xs text-gray-500">(comma separated)</span>
            </label>
            <input
              value={moduleIngredients}
              onChange={(e) => setModuleIngredients(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
              placeholder="Cumin, Turmeric, Chili powder"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-yellow-400 text-black font-semibold hover:bg-yellow-300"
          >
            Add Module
          </button>
        </form>
      </section>

      <section>
        <h2 className="text-xl font-semibold mb-4">Modules</h2>
        {(!course.modules || course.modules.length === 0) ? (
          <div className="bg-white border border-gray-200 rounded-xl p-6 text-gray-500">
            No modules yet.
          </div>
        ) : (
          <ol className="space-y-3">
            {course.modules.map((m: Module, index: number) => (
              <li
                key={m.id}
                className="bg-white border border-gray-200 rounded-xl shadow-sm hover:border-yellow-300 transition"
              >
                <Link
                  href={`/courses/${course.id}/module/${m.id}`}
                  target="_blank"
                  className="block p-4 focus:outline-none focus:ring-2 focus:ring-yellow-400 rounded-xl"
                >
                  <p className="text-xs text-gray-500 mb-1">Module {index + 1}</p>
                  <div className="flex items-start gap-4">
                    {m.thumbnailUrl && (
                      <img
                        src={m.thumbnailUrl}
                        alt={m.title}
                        className="w-20 h-20 rounded-lg object-cover border border-gray-100"
                      />
                    )}
                    <div className="flex-1">
                      <h3 className="font-semibold mb-1">{m.title}</h3>
                      {m.timeRequired && (
                        <p className="text-xs text-gray-500 mb-1">{m.timeRequired}</p>
                      )}
                      <p className="text-sm text-gray-700 line-clamp-3">{m.content}</p>
                    </div>
                  </div>
                  {m.steps && m.steps.length > 0 && (
                    <ul className="mt-2 list-disc list-inside text-xs text-gray-600 space-y-1">
                      {m.steps.slice(0, 3).map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                      {m.steps.length > 3 && <li>…</li>}
                    </ul>
                  )}
                  <p className="mt-3 text-xs text-yellow-600 font-semibold">
                    Open learner view ↗
                  </p>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}


