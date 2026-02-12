"use client";

export default function GlobalError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-[60vh] w-full max-w-sm flex-col items-center justify-center p-6 text-center">
      <div className="animate-fade-in">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/15 text-2xl text-red-400">
          !
        </div>
        <h1 className="m-0 text-xl font-bold tracking-tight">Something went wrong</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">
          {error.message || "An unexpected error occurred. Please try again."}
        </p>
        <button
          className="mt-5 cursor-pointer rounded-xl border border-red-400/30 bg-red-500/10 px-6 py-2.5 text-sm font-medium text-red-300 hover:bg-red-500/20"
          onClick={reset}
        >
          Try Again
        </button>
      </div>
    </main>
  );
}
