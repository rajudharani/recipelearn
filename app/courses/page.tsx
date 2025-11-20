import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/authOptions";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";

async function fetchCourses(baseUrl: string, cookie: string | undefined) {
  const res = await fetch(`${baseUrl}/api/courses`, {
    next: { revalidate: 0 },
    headers: cookie
      ? {
          cookie,
        }
      : undefined,
  });
  if (!res.ok) {
    throw new Error("Failed to load courses");
  }
  return res.json();
}

export default async function CoursesPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect("/login");
  }

  if (!session.user.approved && session.user.role !== "admin") {
    redirect("/not-approved");
  }

  const baseUrl =
    process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

  // Forward cookies so the API sees the user's session
  const headerList = await headers();
  const cookieHeader = headerList.get("cookie") || undefined;

  const data = await fetchCourses(baseUrl, cookieHeader);
  const allCourses: any[] = data.courses || [];
  const coursesByDifficulty: Record<string, any[]> = {
    beginner: [],
    intermediate: [],
    advanced: [],
  };
  const fallbackThumbs: Record<string, string> = {
    beginner: "/cooking1.png",
    intermediate: "/cooking2.png",
    advanced: "/cooking5learn.png",
  };
  for (const c of allCourses) {
    const diff = c.difficulty || "beginner";
    coursesByDifficulty[diff] = coursesByDifficulty[diff] || [];
    coursesByDifficulty[diff].push(c);
  }

  return (
    <div className="max-w-5xl mx-auto py-10 px-4">
      <h1 className="text-3xl font-bold mb-3">Cooking Courses Roadmap</h1>
      <p className="text-gray-600 mb-8">
        Move from kitchen basics to advanced techniques with a structured learning journey.
        Start with Beginner, then unlock Intermediate and Advanced courses as you grow.
      </p>

      {allCourses.length > 0 && (
        <section id="my-learning" className="mb-10 scroll-mt-28">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-semibold">My Learning</h2>
            <span className="text-xs uppercase tracking-wide text-gray-500">
              {allCourses.length} course{allCourses.length === 1 ? "" : "s"}
            </span>
          </div>
          <div className="space-y-4">
            {allCourses.map((course) => {
              const level = (course.difficulty || "beginner") as keyof typeof fallbackThumbs;
              const fallback = fallbackThumbs[level] || fallbackThumbs.beginner;
              return (
                <div
                  key={course.id}
                  className="border border-gray-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white shadow-sm"
                >
                  <div className="flex items-center gap-4">
                    {(course.thumbnail || fallback) && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={course.thumbnail || fallback}
                        alt={course.title}
                        className="w-28 h-20 rounded-lg object-cover border border-gray-100"
                      />
                    )}
                    <div>
                      <p className="text-xs uppercase text-gray-500 mb-1">
                        {(course.difficulty || "Beginner") + " course"}
                      </p>
                      <h3 className="text-lg font-semibold">{course.title}</h3>
                      <p className="text-sm text-gray-600 line-clamp-2">{course.description}</p>
                    </div>
                  </div>
                  <Link
                    href={`/courses/${course.id}`}
                    className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-gray-900 text-yellow-200 text-sm font-semibold hover:bg-gray-800"
                  >
                    Continue
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {["beginner", "intermediate", "advanced"].map((level) => {
        const list = coursesByDifficulty[level] || [];
        if (!list.length && level !== "beginner") return null;
        const label =
          level === "beginner"
            ? "Beginner · Foundations"
            : level === "intermediate"
            ? "Intermediate · Skills in action"
            : "Advanced · Mastery";

        return (
          <section key={level} className="mb-8">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xl font-semibold">{label}</h2>
              <span className="text-xs uppercase tracking-wide text-gray-500">
                {list.length} course{list.length === 1 ? "" : "s"}
              </span>
            </div>
            {list.length === 0 ? (
              <p className="text-sm text-gray-500">
                No {level} courses yet. Check back soon!
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {list.map((course: any) => (
                  <a
                    key={course.id}
                    href={`/courses/${course.id}`}
                    className="block bg-white rounded-xl shadow hover:shadow-lg transition p-5 border border-gray-100"
                  >
                        {course.thumbnail || fallbackThumbs[level] ? (
                      <img
                        src={course.thumbnail || fallbackThumbs[level]}
                        alt={course.title}
                        className="w-full h-40 object-cover rounded-lg mb-4"
                      />
                        ) : null}
                    <h3 className="text-lg font-semibold mb-2">{course.title}</h3>
                    <p className="text-gray-600 text-sm mb-3">{course.description}</p>
                    <div className="flex justify-between items-center text-xs text-gray-500">
                      <span className="capitalize">{level}</span>
                      <span>{course.modulesCount} modules</span>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}


