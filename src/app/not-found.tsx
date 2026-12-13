import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page not found",
  description: "The page you are looking for doesn't exist or has been moved.",
  // robots noindex is added by Next for not-found pages.
};

export default function NotFound() {
  return (
    <div className="py-10">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="mt-2 text-fg-2">The page you are looking for doesn&rsquo;t exist or has been moved.</p>
      <Link href="/" className="mt-4 inline-flex min-h-11 items-center text-accent underline">
        Go back to homepage
      </Link>
    </div>
  );
}
