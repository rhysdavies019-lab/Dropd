import Link from "next/link";

export default function NotFound() {
  return (
    <section className="grain relative bg-raised py-24 text-fg">
      <div className="wrap">
        <p className="eyebrow text-fg/60">404</p>
        <h1 className="mt-3 text-mega">Not in stock</h1>
        <p className="mt-4 max-w-md text-fg/75">That page doesn&apos;t exist — or it&apos;s already sold.</p>
        <div className="mt-8 flex flex-wrap gap-2">
          <Link href="/" className="btn btn-light">Home</Link>
          <Link href="/shop" className="btn btn-ghost-light">Shop</Link>
        </div>
      </div>
    </section>
  );
}
