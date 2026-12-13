"use client";
import { usePathname } from "next/navigation";
import { useSearch } from "@/lib/client-hooks";

/**
 * "tickcadence.com" watermark, fixed in the bottom-right corner of the screen, for screenshots posted on X.
 * Shown on any page when the URL has ?screen= with any non-empty value (?screen=1); invisible to clicks and screen readers.
 * Link icon: the one X uses for links.
 */
export function ScreenWatermark() {
  usePathname(); // re-render after client-side navigation, so the URL is read again
  if (!new URLSearchParams(useSearch()).has("screen")) return null;

  return (
    // Full-width fixed strip with a page-col inside: the link lines up with the right edge of the content column, not the screen.
    <div
      aria-hidden="true"
      className="page-col pointer-events-none fixed inset-x-0 bottom-4 z-50 flex items-center justify-end text-lg text-fg-2 select-none"
    >
      <span className="relative isolate inline-flex w-fit items-center gap-2 before:pointer-events-none before:absolute before:-inset-x-48 before:-inset-y-8 before:-z-10 before:bg-[radial-gradient(45%_45%_at_50%_50%,rgb(231_234_238/0.22),transparent)] before:blur-xl">
        <svg viewBox="0 0 24 24" className="size-5" fill="currentColor">
          <path d="M18.36 5.64c-1.95-1.96-5.11-1.96-7.07 0L9.88 7.05 8.46 5.64l1.42-1.42c2.73-2.73 7.16-2.73 9.9 0 2.73 2.74 2.73 7.17 0 9.9l-1.42 1.42-1.41-1.42 1.41-1.41c1.96-1.96 1.96-5.12 0-7.07zm-2.12 3.53l-7.07 7.07-1.41-1.41 7.07-7.07 1.41 1.41zm-12.02.71l1.42-1.42 1.41 1.42-1.41 1.41c-1.96 1.96-1.96 5.12 0 7.07 1.95 1.96 5.11 1.96 7.07 0l1.41-1.41 1.42 1.41-1.42 1.42c-2.73 2.73-7.16 2.73-9.9 0-2.73-2.74-2.73-7.17 0-9.9z" />
        </svg>
        tickcadence.com
      </span>
    </div>
  );
}
