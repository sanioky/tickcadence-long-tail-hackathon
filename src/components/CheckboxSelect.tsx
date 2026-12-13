"use client";
// Round dropdown with a checkbox per option (several at once; none selected = everything). Fixed width (button = panel, so the bar does not jump); opens under the button;
// closes on Escape, a click outside or focus moving elsewhere. The whole row toggles, not only the checkbox.
import { useEffect, useRef, useState } from "react";
import { CHIP, CHIP_OFF, CHIP_ON } from "./filter-styles";

export type SelectOption = { id: string; label: string; count?: number };

export function CheckboxSelect({
  name,
  allLabel,
  options,
  selected,
  onToggle,
  onClear,
  panelClass = "left-0",
}: {
  /** Small caption above the value: "Network" */
  name: string;
  /** Value while nothing is selected */
  allLabel: string;
  options: SelectOption[];
  selected: string[];
  onToggle: (id: string) => void;
  onClear: () => void;
  /** Where the panel sits under the button (e.g. "right-0" when the button is at the right edge) */
  panelClass?: string;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (options.length === 0) return null;
  const names = options.filter((o) => selected.includes(o.id)).map((o) => o.label);
  const value = names.length === 0 ? allLabel : names.length <= 2 ? names.join(", ") : `${names.length} selected`;

  return (
    <div
      ref={root}
      className="relative w-52 max-w-full"
      // Tab moved focus out of the dropdown. A null target is a click on a non-focusable spot (a label): the pointerdown listener decides then.
      onBlur={(e) => e.relatedTarget && !root.current?.contains(e.relatedTarget as Node) && setOpen(false)}
    >
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`${CHIP} w-full justify-between gap-1.5 ${selected.length ? CHIP_ON : `${CHIP_OFF} bg-surface`}`}
      >
        <span className="min-w-0 text-left leading-tight">
          <span className="block text-[10px] text-muted">{name}</span>
          <span className="block truncate">{value}</span>
        </span>
        <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5 text-fg-2" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="m4 6 4 4 4-4" />
        </svg>
      </button>
      {open && (
        <div role="group" aria-label={`Filter by ${name.toLowerCase()}`} className={`absolute ${panelClass} z-20 mt-1 w-full rounded-lg border border-line bg-bg shadow-lg`}>
          <ul className="max-h-72 overflow-y-auto py-1">
            {options.map((o) => (
              <li key={o.id}>
                <label className="flex min-h-[2.625rem] cursor-pointer items-center gap-2.5 md:min-h-[2.375rem] px-3 text-sm hover:bg-surface-2">
                  <input type="checkbox" checked={selected.includes(o.id)} onChange={() => onToggle(o.id)} className="size-4 accent-(--accent)" />
                  <span className="min-w-0 flex-1 truncate">{o.label}</span>
                  {o.count !== undefined && <span className="text-muted">{o.count}</span>}
                </label>
              </li>
            ))}
          </ul>
          {selected.length > 0 && (
            <button type="button" onClick={onClear} className="min-h-11 w-full border-t border-line px-3 text-left text-sm text-accent hover:bg-surface-2">
              Clear
            </button>
          )}
        </div>
      )}
    </div>
  );
}
