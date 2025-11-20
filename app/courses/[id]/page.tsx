import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/authOptions";
import { redirect } from "next/navigation";
import { headers } from "next/headers";

async function fetchCourse(baseUrl: string, id: string, cookie: string | undefined) {
  const res = await fetch(`${baseUrl}/api/courses/${id}`, {
    next: { revalidate: 0 },
    headers: cookie
      ? {
          cookie,
        }
      : undefined,
  });
  if (!res.ok) {
    throw new Error("Failed to load course");
  }
  return res.json();
}

export default async function CourseDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect("/login");
  }

  if (!session.user.approved && session.user.role !== "admin") {
    redirect("/not-approved");
  }

  const headerList = await headers();
  const host = headerList.get("host");
  const protocol =
    process.env.NEXT_PUBLIC_VERCEL_ENV === "production" ||
    process.env.NODE_ENV === "production"
      ? "https"
      : "http";
  const baseUrlEnv = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_BASE_URL;
  const baseUrl = baseUrlEnv || (host ? `${protocol}://${host}` : "http://localhost:3000");
  const cookieHeader = headerList.get("cookie") || undefined;

  const course = await fetchCourse(baseUrl, params.id, cookieHeader);

  return (
    <div className="max-w-4xl mx-auto py-10 px-4">
      <h1 className="text-3xl font-bold mb-4">{course.title}</h1>
      <p className="text-gray-700 mb-4">{course.description}</p>
      {course.thumbnail && (
        <img
          src={course.thumbnail}
          alt={course.title}
          className="w-full h-64 object-cover rounded-xl mb-6"
        />
      )}

      <h2 className="text-2xl font-semibold mb-3">Modules</h2>
      {(!course.modules || course.modules.length === 0) && (
        <p className="text-gray-500">No modules yet.</p>
      )}
      <div className="space-y-3">
        {course.modules?.map((m: any, index: number) => (
          <a
            key={m.id}
            href={`/courses/${course.id || params.id}/module/${m.id}`}
            className="block bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition"
          >
            <div className="flex gap-4 items-center">
              {m.thumbnailUrl && (
                <img
                  src={m.thumbnailUrl}
                  alt={m.title}
                  className="w-24 h-24 rounded-lg object-cover border border-gray-100"
                />
              )}
              <div className="flex-1">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Module {index + 1}</p>
                    <h3 className="text-lg font-semibold">{m.title}</h3>
                  </div>
                  {m.timeRequired && (
                    <span className="text-sm text-gray-500">{m.timeRequired}</span>
                  )}
                </div>
                <p className="text-gray-600 text-sm line-clamp-2 mt-2">{m.content}</p>
              </div>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}


