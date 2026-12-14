import type { ReactNode } from "react";

/** Link to another site, opened in a new tab. `nofollow` by default (user-generated or third-party sources); `follow` for our own and official pages. */
export function ExternalLink({
  href,
  follow = false,
  className,
  children,
}: {
  href: string;
  follow?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <a href={href} target="_blank" rel={follow ? "noopener" : "noopener nofollow"} className={className}>
      {children}
    </a>
  );
}
