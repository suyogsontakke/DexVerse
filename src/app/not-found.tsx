import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="min-h-[60svh]">
      <h1 className="text-4xl sm:text-5xl">This page doesn&apos;t exist</h1>
      <p className="mt-3 max-w-[46ch] text-lg text-soft">The address may be mistyped, or the page has moved.</p>
      <Link href="/" className="btn btn-main mt-7">Go to the home page</Link>
    </div>
  );
}
