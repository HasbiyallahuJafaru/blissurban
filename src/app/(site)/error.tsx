"use client";

export default function Error({ retry }: { error: Error; retry: () => void }) {
  return (
    <div role="alert" className="mx-auto max-w-xl px-5 py-28 text-center">
      <h1 className="display text-4xl text-ink">Something went wrong.</h1>
      <p className="mt-4 text-ink-2">Try again, or call the front desk. The number is at the foot of the page.</p>
      <button onClick={() => retry()} className="press mt-8 rounded-full border border-ink/40 px-6 py-3 text-sm text-ink">
        Try again
      </button>
    </div>
  );
}
