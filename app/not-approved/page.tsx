import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/authOptions";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function NotApprovedPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    redirect("/login");
  }

  if (session.user.approved || session.user.role === "admin") {
    redirect("/courses");
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-lg mx-auto bg-white shadow-lg rounded-2xl p-8 text-center border border-yellow-100">
        <p className="text-sm uppercase tracking-wide text-yellow-600 font-semibold mb-2">
          Access pending
        </p>
        <h1 className="text-2xl font-bold text-gray-900 mb-4">
          Your account is awaiting admin approval
        </h1>
        <p className="text-gray-600 mb-4">
          {session.user.approvalRequested
            ? "Thanks for requesting access! Our team is reviewing your application. You’ll get an email once you’re approved."
            : "To unlock the learning roadmap, please submit a short request. Let us know why you’d like access and we’ll review it ASAP."}
        </p>
        <div className="flex flex-col gap-3">
          {session.user.approvalRequested ? (
            <div className="px-4 py-2 rounded-lg bg-gray-100 text-gray-700 text-sm">
              Request status: <strong>Pending review</strong>
            </div>
          ) : (
            <Link
              href="/courses/request-access"
              className="px-4 py-2 rounded-lg bg-yellow-400 text-black font-semibold hover:bg-yellow-300 transition"
            >
              Request course access
            </Link>
          )}
          <Link
            href="/"
            className="text-sm text-gray-500 hover:text-gray-700 underline transition"
          >
            Back to recipes
          </Link>
        </div>
      </div>
    </div>
  );
}



