"use client";

import Link from "next/link";

export default function AgentPageError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main>
      <section className="card p-5">
        <h1 className="m-0 text-2xl">Agent page failed to load</h1>
        <p className="mt-2 text-slate-300">{error.message || "Unexpected error in agent detail page."}</p>
        <div className="mt-2 flex gap-2">
          <button
            className="cursor-pointer rounded-lg border border-slate-400/60 bg-transparent px-3 py-2 text-slate-100"
            onClick={reset}
          >
            Retry
          </button>
          <Link className="rounded-lg border border-slate-400/60 px-3 py-2 text-slate-100 no-underline" href="/">
            Back
          </Link>
        </div>
      </section>
    </main>
  );
}
