/**
 * Hover "lamp" for clickable cards, same idea as the header menu (NavLinks): ::before is a soft radial light filling the card,
 * behind the content (isolate + -z-10), faded in on hover. Strength: alpha in rgb(.../0.12). Softness: radial-gradient stops.
 */
export const CARD_GLOW =
  "relative isolate before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:rounded-lg before:bg-[radial-gradient(farthest-corner,rgb(231_234_238/0.12),transparent)] before:opacity-0 before:transition-opacity before:duration-200 hover:before:opacity-100 motion-reduce:before:transition-none";
