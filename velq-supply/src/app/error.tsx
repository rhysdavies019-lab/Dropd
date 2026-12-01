"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <section className="bg-ink py-24 text-paper">
      <div className="wrap">
        <h1 className="text-huge">Something went wrong</h1>
        <p className="mt-4 text-paper/75">Try again — if it keeps happening, message us on Instagram.</p>
        <button onClick={reset} className="btn btn-light mt-8">Try again</button>
      </div>
    </section>
  );
}
