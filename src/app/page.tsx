import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function Home() {
  const session = await getServerSession(authOptions);

  if (session) {
    redirect("/dashboard");
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-16">
      <div className="max-w-2xl text-center">
        <h1 className="text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl">
          Organize your work with{" "}
          <span className="text-brand-600">TaskFlow</span>
        </h1>
        <p className="mt-6 text-lg leading-8 text-gray-600">
          A simple and effective Kanban board to manage your tasks. Create
          boards, organize columns, and drag tasks to track progress from start
          to finish.
        </p>
        <div className="mt-10 flex items-center justify-center gap-4">
          <Link href="/signup" className="btn-primary px-6 py-3 text-base">
            Get Started
          </Link>
          <Link href="/signin" className="btn-secondary px-6 py-3 text-base">
            Sign In
          </Link>
        </div>

        <div className="mt-16 grid grid-cols-1 gap-8 sm:grid-cols-3">
          <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
            <div className="mb-3 text-2xl font-semibold text-brand-600">
              Boards
            </div>
            <p className="text-sm text-gray-600">
              Create multiple boards to separate different projects or
              workflows.
            </p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
            <div className="mb-3 text-2xl font-semibold text-brand-600">
              Drag & Drop
            </div>
            <p className="text-sm text-gray-600">
              Move tasks between columns with intuitive drag and drop
              interactions.
            </p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
            <div className="mb-3 text-2xl font-semibold text-brand-600">
              Priorities
            </div>
            <p className="text-sm text-gray-600">
              Set task priorities and due dates to stay on top of deadlines.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
