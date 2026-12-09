import Link from "next/link";

export default function NotFoundPage() {
  return (
    <main className="stitch-canvas flex min-h-screen flex-col items-center justify-center p-6 text-center text-zinc-100">
      <div className="max-w-md rounded-2xl border border-white/12 bg-[#13161d] p-8">
        <p className="font-mono text-xs text-teal-300">404</p>
        <h1 className="mt-1 text-lg font-semibold text-white">
          Workspace route not found
        </h1>
        <p className="mt-2 text-xs text-zinc-400">
          Return to the TRIDEV command center to plan, challenge, and verify your event.
        </p>
        <Link
          href="/"
          className="mt-5 inline-flex rounded-lg bg-teal-400 px-4 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-teal-300"
        >
          Back to TRIDEV
        </Link>
      </div>
    </main>
  );
}
