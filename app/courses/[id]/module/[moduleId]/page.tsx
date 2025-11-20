import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/authOptions";
import { redirect } from "next/navigation";
import { headers } from "next/headers";

type ModuleParams = { id: string; moduleId: string };

function buildBaseUrl(headerList: Headers | null) {
  const host = headerList?.get("host");
  const protocol =
    process.env.NEXT_PUBLIC_VERCEL_ENV === "production" ||
    process.env.NODE_ENV === "production"
      ? "https"
      : "http";
  const baseUrlEnv = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_BASE_URL;
  return baseUrlEnv || (host ? `${protocol}://${host}` : "http://localhost:3000");
}

async function fetchCourse(baseUrl: string, id: string, cookie?: string) {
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

async function fetchProgress(
  baseUrl: string,
  id: string,
  cookie?: string
) {
  const res = await fetch(`${baseUrl}/api/courses/${id}/progress`, {
    next: { revalidate: 0 },
    headers: cookie
      ? {
          cookie,
        }
      : undefined,
  });
  if (!res.ok) {
    return { progress: 0, completedModules: [], xp: 0 };
  }
  return res.json();
}

function getEmbedUrl(src?: string) {
  if (!src) return undefined;
  try {
    const url = new URL(src);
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
    return src;
  } catch {
    return src;
  }
}

function applyEmbedParams(embedUrl: string, origin: string) {
  const joiner = embedUrl.includes("?") ? "&" : "?";
  const originParam = encodeURIComponent(origin);
  return `${embedUrl}${joiner}rel=0&modestbranding=1&origin=${originParam}`;
}

interface ModulePageProps {
  params: ModuleParams | Promise<ModuleParams>;
}

export default async function ModulePage({ params }: ModulePageProps) {
  const resolvedParams = await Promise.resolve(params);
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect("/login");
  }

  if (!session.user.approved && session.user.role !== "admin") {
    redirect("/not-approved");
  }

  const headerList = await headers();
  const baseUrl = buildBaseUrl(headerList);
  const cookieHeader = headerList.get("cookie") || undefined;

  const [course, progress] = await Promise.all([
    fetchCourse(baseUrl, resolvedParams.id, cookieHeader),
    fetchProgress(baseUrl, resolvedParams.id, cookieHeader),
  ]);

  const module = course.modules?.find(
    (m: any) => m.id === resolvedParams.moduleId
  );

  if (!module) {
    redirect(`/courses/${resolvedParams.id}`);
  }

  const isCompleted = progress.completedModules?.includes(resolvedParams.moduleId);
  const baseOrigin = baseUrl.replace(/\/$/, "");
  const embedUrl = getEmbedUrl(module.videoUrl);
  const iframeSrc = embedUrl ? applyEmbedParams(embedUrl, baseOrigin) : undefined;

  return (
    <div className="max-w-3xl mx-auto py-10 px-4">
      <p className="text-sm text-gray-500 mb-2">
        {course.title} &raquo; {module.title}
      </p>
      <h1 className="text-3xl font-bold mb-4 flex flex-col gap-1">
        {module.title}
        {module.timeRequired && (
          <span className="text-sm font-normal text-gray-500">
            Estimated time: {module.timeRequired}
          </span>
        )}
      </h1>
      {module.thumbnailUrl && (
        <img
          src={module.thumbnailUrl}
          alt={module.title}
          className="w-full h-64 object-cover rounded-xl mb-6 border border-gray-100"
        />
      )}
      {iframeSrc && (
        <div className="mb-6 rounded-xl border border-gray-200 overflow-hidden bg-black">
          <div className="aspect-video w-full">
            <iframe
              src={iframeSrc}
              className="w-full h-full"
              referrerPolicy="strict-origin-when-cross-origin"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              title={module.title}
            />
          </div>
        </div>
      )}
      <div className="prose max-w-none mb-6 whitespace-pre-line">
        {module.content}
      </div>
      {module.steps && module.steps.length > 0 && (
        <div className="mb-6 bg-white border border-gray-100 rounded-xl p-5 shadow-sm">
          <h2 className="text-xl font-semibold mb-3">Steps</h2>
          <ol className="space-y-2 list-decimal list-inside text-gray-700">
            {module.steps.map((step: string, index: number) => (
              <li key={`${step}-${index}`}>{step}</li>
            ))}
          </ol>
        </div>
      )}
      {module.ingredients && module.ingredients.length > 0 && (
        <div className="mb-6 bg-white border border-gray-100 rounded-xl p-5 shadow-sm">
          <h2 className="text-xl font-semibold mb-3">Ingredients</h2>
          <ul className="space-y-1 list-disc list-inside text-gray-700">
            {module.ingredients.map((ingredient: string, index: number) => (
              <li key={`${ingredient}-${index}`}>{ingredient}</li>
            ))}
          </ul>
        </div>
      )}
      <div className="flex items-center justify-between">
        <div className="text-sm text-gray-600">
          Course progress: <span className="font-semibold">{progress.progress}%</span> · XP:{" "}
          <span className="font-semibold">{progress.xp}</span>
        </div>
        {!isCompleted && (
          <form
            action={async () => {
              "use server";
              const actionHeaders = await headers();
              const actionBaseUrl = buildBaseUrl(actionHeaders);
              await fetch(
                `${actionBaseUrl}/api/courses/${resolvedParams.id}/progress`,
                {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ moduleId: resolvedParams.moduleId }),
                }
              );
              redirect(`/courses/${resolvedParams.id}`);
            }}
          >
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-green-500 text-white text-sm font-semibold hover:bg-green-600"
            >
              Mark as completed
            </button>
          </form>
        )}
      </div>
    </div>
  );
}


