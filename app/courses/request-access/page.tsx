import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/authOptions";
import { redirect } from "next/navigation";
import RequestAccessForm from "./request-access-form";

export default async function RequestAccessPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }
  if (session.user.approved || session.user.role === "admin") {
    redirect("/courses");
  }

  return (
    <div className="max-w-xl mx-auto py-16 px-4">
      <h1 className="text-3xl font-bold mb-4">Request Course Access</h1>
      <p className="text-gray-600 mb-6">
        Tell us a bit about your cooking goals. Once you submit, our admin team will review
        your request and unlock the cooking roadmap as soon as possible.
      </p>
      <RequestAccessForm />
    </div>
  );
}


