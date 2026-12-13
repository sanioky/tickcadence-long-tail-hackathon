// Main sections, in header order. A plain module (not in NavLinks.tsx, a client file) so server components can read the list too.
export const NAV = [
  ["/", "Home"],
  ["/events", "Events"],
  ["/unlocks", "Unlocks"],
  ["/briefs", "Briefs"],
  ["/macro", "Macro"],
] as const;
