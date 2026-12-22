import { useState } from "react";
import api from "@/lib/api";
import { useLive } from "@/lib/useLive";
import { CARDS_PER_SHEET, printCards } from "@/lib/printSlip";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Printer } from "lucide-react";

const MAX = 100;
const clean = (v, low, high) => Math.min(high, Math.max(low, Math.floor(Number(v)) || 0));

/** Blank token cards to print and cut before the event, so the desk only hands them out. */
export default function TokenCardsTab() {
  const [cats, setCats] = useState([]);
  const [title, setTitle] = useState("");
  const [rows, setRows] = useState({}); // category id -> { from, count }

  useLive(async () => {
    try {
      const [c, s] = await Promise.all([api.get("/categories"), api.get("/settings")]);
      setCats(c.data.filter((x) => x.active));
      setTitle(s.data.event_title || "");
    } catch (e) { console.error(e); }
  });

  const row = (c) => rows[c.id] || { from: 1, count: CARDS_PER_SHEET };
  const change = (c, patch) => setRows((r) => ({ ...r, [c.id]: { ...row(c), ...patch } }));

  const cards = cats.flatMap((c) => {
    const from = clean(row(c).from, 1, 900);
    return Array.from({ length: clean(row(c).count, 0, MAX) }, (_, i) => ({
      token: `${c.prefix}-${String(from + i).padStart(3, "0")}`,
      category: c.name,
    }));
  });
  const sheets = Math.ceil(cards.length / CARDS_PER_SHEET);
  const spare = sheets * CARDS_PER_SHEET - cards.length;

  return (
    <Card className="p-4 sm:p-6 bg-white border-gold/20 shadow-md max-w-2xl">
      <h2 className="font-serif text-2xl text-evergreen font-bold">Token Cards</h2>
      <p className="text-sm text-evergreen/60 mt-1 mb-4">
        Print these before the event and cut along the dashed lines. When the desk gives a token, hand over the card with the same number.
      </p>
      <div className="grid grid-cols-[1fr_5rem_5rem] sm:grid-cols-[1fr_7rem_7rem] gap-2 items-center">
        <div className="text-xs font-semibold text-evergreen">Category</div>
        <div className="text-xs font-semibold text-evergreen">Start at</div>
        <div className="text-xs font-semibold text-evergreen">Cards</div>
        {cats.map((c) => (
          <div key={c.id} className="contents">
            <div className="min-w-0 text-sm text-evergreen">
              <span className="font-serif font-bold text-cranberry">{c.prefix}</span> {c.name}
            </div>
            <Input type="number" min={1} max={900} value={row(c).from} onChange={(e) => change(c, { from: e.target.value })} aria-label={`${c.name}: first number`} data-testid={`cards-from-${c.prefix}`} />
            <Input type="number" min={0} max={MAX} value={row(c).count} onChange={(e) => change(c, { count: e.target.value })} aria-label={`${c.name}: number of cards`} data-testid={`cards-count-${c.prefix}`} />
          </div>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button onClick={() => printCards(cards, title)} disabled={!cards.length} className="bg-evergreen hover:bg-evergreenDark text-cream" data-testid="cards-print-btn">
          <Printer className="w-4 h-4 mr-2" /> Print cards
        </Button>
        <span className="text-sm text-evergreen/70" data-testid="cards-summary">
          {cards.length} cards on {sheets} A4 {sheets === 1 ? "sheet" : "sheets"}{spare > 0 && ` (room for ${spare} more)`}
        </span>
      </div>
      <p className="text-xs text-evergreen/60 mt-3">In the print window choose A4 paper and Scale 100%.</p>
    </Card>
  );
}
