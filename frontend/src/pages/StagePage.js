import { useState } from "react";
import api from "@/lib/api";
import { useLive } from "@/lib/useLive";
import { useWakeLock } from "@/lib/useWakeLock";
import LiveBadge from "@/components/LiveBadge";
import { Check, Loader2 } from "lucide-react";

function Section({ title, count, children, testId }) {
  return (
    <section data-testid={testId}>
      <h2 className="flex items-baseline justify-between px-1 pb-1.5 font-bold text-evergreen">
        {title}{count !== undefined && <span className="font-sans text-sm font-semibold text-evergreen/70">{count}</span>}
      </h2>
      <ol className="rounded-xl bg-white border border-evergreen/15 divide-y divide-evergreen/10 overflow-hidden">{children}</ol>
    </section>
  );
}

function Row({ reg, lead, big, done }) {
  return (
    <li className={`flex items-center gap-3 px-3 ${big ? "py-3" : "py-2"}`} data-testid={`stage-row-${reg.token}`}>
      <span className={`shrink-0 grid place-items-center rounded-full font-bold tabular-nums ${big ? "w-9 h-9 bg-evergreen text-white" : "w-7 h-7 text-sm bg-evergreen/10 text-evergreen"}`}>{lead}</span>
      <span className="min-w-0 flex-1">
        <span className={`block font-bold leading-snug [overflow-wrap:anywhere] ${big ? "text-xl text-evergreen" : "text-base"} ${done ? "text-evergreen/70" : "text-evergreen"}`}>{reg.church_name}</span>
        <span className="block text-sm text-evergreen/75">{reg.category_name}</span>
      </span>
      <span className={`shrink-0 font-bold tabular-nums ${big ? "text-lg text-cranberry" : "text-sm text-evergreen/70"}`}>{reg.token}</span>
    </li>
  );
}

/** For the people on the stage: who is on now, who comes next and what is finished, read from a phone. */
export default function StagePage() {
  const [state, setState] = useState(null);
  useWakeLock();
  useLive(async () => {
    try { setState((await api.get("/public/state")).data); } catch { /* the next update or the 30 s refresh tries again */ }
  });

  if (!state) return <div className="min-h-screen bg-cream grid place-items-center"><Loader2 className="w-8 h-8 animate-spin text-evergreen" /></div>;

  const { now, completed } = state;
  const queue = [state.next, ...state.waiting].filter(Boolean);
  const soon = queue.slice(0, 3);
  const later = queue.slice(3);

  return (
    <div className="min-h-screen bg-cream" data-testid="stage-page">
      <main className="max-w-md mx-auto p-3 pb-8 space-y-5">
        <div className="sticky top-0 z-10 -mx-3 -mt-3 px-3 pt-3 pb-1 bg-cream">
          <div className="rounded-2xl bg-cranberry text-white px-4 pt-3 pb-4 shadow-md" data-testid="stage-now">
            <div className="flex items-center justify-between gap-2">
              <h1 className="font-bold">இப்போது மேடையில்</h1>
              <LiveBadge dark />
            </div>
            {now ? (
              <>
                <p className={`mt-2 font-extrabold leading-tight [overflow-wrap:anywhere] ${now.church_name.length > 28 ? "text-2xl" : "text-3xl"}`}>{now.church_name}</p>
                <p className="mt-1.5 flex items-baseline justify-between gap-3 text-lg font-semibold">
                  <span>{now.category_name}</span><span className="shrink-0 tabular-nums text-[#FFD54F]">{now.token}</span>
                </p>
              </>
            ) : <p className="mt-2 text-lg">யாரும் இல்லை</p>}
          </div>
        </div>

        <Section title="அடுத்து" testId="stage-next">
          {soon.map((r, i) => <Row key={r.id} reg={r} lead={i + 1} big />)}
          {soon.length === 0 && <li className="px-3 py-3 text-evergreen/70">வரிசையில் யாரும் இல்லை</li>}
        </Section>

        {later.length > 0 && (
          <Section title="காத்திருப்பவர்கள்" count={`${later.length} அணிகள்`} testId="stage-later">
            {later.map((r, i) => <Row key={r.id} reg={r} lead={i + 4} />)}
          </Section>
        )}

        {completed.length > 0 && (
          <Section title="முடிந்தவை" count={`${completed.length} அணிகள்`} testId="stage-done">
            {[...completed].reverse().map((r) => <Row key={r.id} reg={r} lead={<Check className="w-4 h-4" />} done />)}
          </Section>
        )}
      </main>
    </div>
  );
}
