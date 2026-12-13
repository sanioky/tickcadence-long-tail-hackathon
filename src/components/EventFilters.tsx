"use client";
import { useEffect, useRef, useState } from "react";
import { replaceSearch, useSearch } from "@/lib/client-hooks";
import { IMPACT_LABEL, plural, TYPE_LABEL } from "@/lib/format";
import { EVENT_TYPES, IMPACTS, type CalEvent, type EventType, type Impact } from "@/lib/schema";
import { CheckboxSelect } from "./CheckboxSelect";
import { CHIP as chip, CHIP_OFF as chipOff, CHIP_ON as chipOn } from "./filter-styles";

// Event filters shared by the home calendar and the monthly archive pages. State lives in the URL (?type=a,b&impact=high,medium).
// Empty list = no filter. Impact levels are listed high first.

const IMPACT_ORDER: Impact[] = [...IMPACTS].reverse();
const IMPACT_OPTIONS = IMPACT_ORDER.map((i) => ({ id: i, label: IMPACT_LABEL[i] }));

function parseFilters(search: string): { types: EventType[]; impact: Impact[] } {
  const q = new URLSearchParams(search);
  const list = (key: string) => (q.get(key) ?? "").split(",");
  const types = list("type").filter((t): t is EventType => (EVENT_TYPES as readonly string[]).includes(t));
  const impact = list("impact").filter((i): i is Impact => (IMPACTS as readonly string[]).includes(i));
  return { types, impact };
}

function writeFilters(types: EventType[], impact: Impact[]) {
  const q = new URLSearchParams(window.location.search);
  if (types.length) q.set("type", types.join(","));
  else q.delete("type");
  if (impact.length) q.set("impact", impact.join(","));
  else q.delete("impact");
  replaceSearch(q);
}

/** Current filters from the URL (empty on the server and during hydration: everything shown). */
export function useEventFilters() {
  return parseFilters(useSearch());
}

export type Filters = ReturnType<typeof useEventFilters>;

export function matchesFilters(e: CalEvent, { types, impact }: Filters) {
  if (types.length > 0 && !types.includes(e.type)) return false;
  if (impact.length > 0 && !(e.impact !== undefined && impact.includes(e.impact))) return false;
  return true;
}

/** Event types that occur in `events`, in canonical order: the chips of the filter bar. */
export const presentTypesOf = (events: CalEvent[]) => EVENT_TYPES.filter((t) => events.some((e) => e.type === t));

const CHIP_GAP = 8; // gap-2 in the chip row

/**
 * True when the chips need more than one line (only where they wrap: pointer: fine). Re-checked on resize.
 * Compares the chips' one-line width with the room the row has, instead of reading wrapped positions: switching the impact
 * block to a column makes it narrower (the count moves under the select), which gives the chips more room, and could unwrap
 * them and flip back. So while wrapped, the chips count as fitting only if they also fit with the count beside the select.
 */
function useWrapped(row: React.RefObject<HTMLDivElement | null>, count: React.RefObject<HTMLElement | null>, chipCount: number) {
  const [wrapped, setWrapped] = useState(false);
  const current = useRef(false);
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const check = () => {
      if (getComputedStyle(el).flexWrap !== "wrap") return void setWrapped((current.current = false));
      const chips = [...el.children] as HTMLElement[];
      const need = chips.reduce((w, c) => w + c.offsetWidth, 0) + CHIP_GAP * (chips.length - 1);
      const extra = current.current ? (count.current?.offsetWidth ?? 0) + 12 : 0;
      setWrapped((current.current = need > el.clientWidth - extra));
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [row, count, chipCount]);
  return wrapped;
}

/**
 * Filter bar: type chips + impact dropdown (checkboxes, several levels: ?impact=high,medium) + number of events shown. The page itself never scrolls horizontally.
 * Touch screens: chips on one row that scrolls sideways by swipe (hidden scrollbar).
 * Mouse/trackpad (pointer: fine): a hidden-scrollbar row can't be scrolled with a mouse, so the chips wrap onto more rows,
 * at any width; the impact block sits on their right, and once the chips take 2+ rows it turns into a full-height column: select at the top, count at the bottom (level with the last chip row).
 * Bordered card like the other blocks; sticks 8 px below the header. No overflow-hidden: the impact dropdown panel opens below the card.
 * Phones: chips on one row, impact dropdown + count below. From 768 px: chips and select side by side, top-aligned
 * (when the chips wrap, the select stays level with the first row; on one row it is the same as centred: both are 44 px).
 */
export function FilterBar({ presentTypes, filters: { types, impact }, count }: { presentTypes: EventType[]; filters: Filters; count: number }) {
  const chipRow = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const wrapped = useWrapped(chipRow, countRef, presentTypes.length);

  const toggleType = (t: EventType) => writeFilters(types.includes(t) ? types.filter((x) => x !== t) : [...types, t], impact);

  return (
    <div className="sticky top-[calc(var(--header-h)+0.5rem)] z-10 mt-2 rounded-lg border border-line bg-black/30 px-3 py-2 backdrop-blur-md backdrop-saturate-150 md:flex md:items-start md:gap-3 pointer-fine:flex pointer-fine:items-start pointer-fine:gap-3">
      <div ref={chipRow} className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1 [scrollbar-width:none] md:mx-0 md:min-w-0 md:flex-1 md:px-0 md:pb-0 pointer-fine:mx-0 pointer-fine:min-w-0 pointer-fine:flex-1 pointer-fine:flex-wrap pointer-fine:overflow-visible pointer-fine:px-0 pointer-fine:pb-0" role="group" aria-label="Filter by type">
        <button type="button" className={`${chip} ${types.length === 0 ? chipOn : chipOff}`} aria-pressed={types.length === 0} onClick={() => writeFilters([], impact)}>
          All
        </button>
        {presentTypes.map((t) => (
          <button key={t} type="button" className={`${chip} ${types.includes(t) ? chipOn : chipOff}`} aria-pressed={types.includes(t)} onClick={() => toggleType(t)}>
            {TYPE_LABEL[t]}
          </button>
        ))}
      </div>
      <div className={`mt-1 flex shrink-0 text-sm text-fg-2 md:mt-0 pointer-fine:mt-0 ${wrapped ? "flex-col items-end justify-between gap-1 self-stretch" : "items-center gap-2 md:gap-3"}`}>
        <CheckboxSelect
          name="Impact"
          allLabel="All"
          options={IMPACT_OPTIONS}
          selected={impact}
          onToggle={(i) => writeFilters(types, impact.includes(i as Impact) ? impact.filter((x) => x !== i) : IMPACT_ORDER.filter((x) => x === i || impact.includes(x)))}
          onClear={() => writeFilters(types, [])}
          panelClass="left-0 md:right-0 md:left-auto pointer-fine:right-0 pointer-fine:left-auto"
        />
        <span ref={countRef} className="ml-auto text-xs text-muted">
          {plural(count, "event")}
        </span>
      </div>
    </div>
  );
}

/** Shown instead of the list when the filters leave nothing. */
export function NoMatches() {
  return (
    <div className="mt-6 rounded-lg border border-line p-4 text-fg-2">
      <p>No events match these filters.</p>
      <button type="button" className={`${chip} ${chipOff} mt-3`} onClick={() => writeFilters([], [])}>
        Clear filters
      </button>
    </div>
  );
}
