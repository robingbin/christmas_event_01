import { useEffect, useMemo, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { churchCatalog, searchChurches } from "@/lib/churchSearch";
import { tidy } from "@/lib/registration";

const MAX = 6;

/**
 * Church name box that suggests CSI Kanyakumari churches (and names already used at this event)
 * as you type. Anything else can still be typed.
 */
export default function ChurchInput({ value, onChange, extraNames = [], ...inputProps }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const box = useRef(null);

  const catalog = useMemo(() => churchCatalog(extraNames), [extraNames]);
  const suggestions = useMemo(() => searchChurches(catalog, value, MAX), [catalog, value]);

  // Nothing to suggest when the box already holds exactly one of them
  const exact = suggestions.length && suggestions.every((s) => s.name.toLowerCase() === tidy(value).toLowerCase());
  const show = open && suggestions.length > 0 && !exact;

  const pick = (name) => {
    onChange(name);
    setOpen(false);
    setActive(-1);
  };

  // Escape closes only the list. A dialog listens for Escape before the box does,
  // so catch it first, at the window, while the list is open.
  useEffect(() => {
    if (!show) return undefined;
    const onEscape = (e) => {
      if (e.key !== "Escape" || document.activeElement !== box.current) return;
      e.stopPropagation();
      e.preventDefault();
      setOpen(false);
    };
    window.addEventListener("keydown", onEscape, true);
    return () => window.removeEventListener("keydown", onEscape, true);
  }, [show]);

  const onKeyDown = (e) => {
    if (!show) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((i) => (i + 1) % suggestions.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => (i <= 0 ? suggestions.length : i) - 1); }
    else if (e.key === "Enter" && active >= 0) { e.preventDefault(); pick(suggestions[active].name); }
  };

  const testid = inputProps["data-testid"];
  return (
    <div>
      <Input
        {...inputProps}
        ref={box}
        value={value}
        autoComplete="off"
        role="combobox"
        aria-expanded={show}
        aria-autocomplete="list"
        onChange={(e) => { onChange(e.target.value); setOpen(true); setActive(-1); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      {show && (
        <ul role="listbox" className="mt-1 rounded-md border border-evergreen/20 bg-white shadow-sm overflow-hidden" data-testid={testid ? `${testid}-suggestions` : undefined}>
          {suggestions.map((s, i) => (
            <li key={`${s.name}|${s.district}`} role="option" aria-selected={i === active}>
              <button
                type="button"
                // keep the focus in the box, so the pick lands before the list closes
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(s.name)}
                className={`w-full text-left px-3 py-2.5 flex items-baseline justify-between gap-3 border-b last:border-b-0 border-evergreen/10 ${i === active ? "bg-evergreen/10" : "hover:bg-evergreen/5"}`}
                data-testid={testid ? `${testid}-option-${i}` : undefined}
              >
                <span className="text-evergreen font-medium">{s.name}</span>
                <span className="text-xs text-evergreen/55 shrink-0">{s.district ? `${s.district} district` : "Already registered"}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
