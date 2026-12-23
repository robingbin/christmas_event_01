import { useEffect, useState } from "react";
import api from "@/lib/api";
import { useLive } from "@/lib/useLive";
import { cleanMobile, isMobile, tidy } from "@/lib/registration";
import ChurchInput from "@/components/ChurchInput";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Loader2, QrCode } from "lucide-react";
import { QrBackdrop, QrPoster } from "@/components/QrScene";
import themeLogo from "@/assets/theme-logo.webp";

const TICKET_KEY = "gate_ticket";
const TOKENS_KEY = "gate_tokens";

const MESSAGES = {
  gate_closed: "வாசல் பதிவு இப்போது மூடப்பட்டுள்ளது. பதிவு மேசையை அணுகவும்.",
  code_expired: "இந்த QR code பழையது. வாசலில் உள்ள QR-ஐ மீண்டும் scan செய்யவும்.",
  ticket_expired: "நேரம் முடிந்தது. வாசலில் உள்ள QR-ஐ மீண்டும் scan செய்யவும்.",
  ticket_invalid: "வாசலில் உள்ள QR-ஐ மீண்டும் scan செய்யவும்.",
  bad_mobile: "10 இலக்க கைபேசி எண்ணை உள்ளிடவும்.",
  bad_category: "இந்த போட்டி இப்போது இல்லை. வேறு போட்டியைத் தேர்ந்தெடுக்கவும்.",
  missing_fields: "எல்லா விவரங்களையும் நிரப்பவும்.",
  too_many: "ஒரு scan-ல் இவ்வளவு பதிவுகள் தான். மேலும் பதிவுக்கு பதிவு மேசையை அணுகவும்.",
};
const OFFLINE = "இணைப்பு இல்லை. சில நொடிகள் காத்திருந்து மீண்டும் முயற்சிக்கவும்.";
const RESCAN = ["code_expired", "ticket_expired", "ticket_invalid"];

const errorCode = (err) => err?.response?.data?.detail;
const readJson = (store, key, fallback) => { try { return JSON.parse(store.getItem(key)) ?? fallback; } catch { return fallback; } };

function loadTicket() {
  const t = readJson(sessionStorage, TICKET_KEY, null);
  return t && new Date(t.expires_at) > new Date() ? t : null;
}

const queueOf = (state) => [state.now, state.next, ...state.waiting].filter(Boolean);

/** Signed up, but the desk has not confirmed yet (or has removed the sign-up). */
function AtCounter({ mine, gone }) {
  if (!gone) {
    return (
      <Card className="bg-white p-5 text-center text-[#5A0B10]" data-testid="join-pending">
        <p className="text-sm text-[#5A0B10]/70">உங்கள் token</p>
        <p className="font-serif font-black text-cranberry leading-none whitespace-nowrap text-[clamp(2.5rem,14vw,4.5rem)]" data-testid="join-pending-token">{mine.token}</p>
        <p className="mt-2 font-semibold">{mine.church_name}</p>
        <p className="text-sm text-[#5A0B10]/75">{mine.category_name}</p>
        <p className="mt-4 rounded-lg bg-gold/25 px-3 py-3 text-lg font-bold text-balance">Counter-க்கு வந்து இந்த token எண்ணைச் சொல்லுங்கள்</p>
        <p className="mt-3 text-sm text-balance">Counter-ல் உறுதி செய்ததும், வரிசையில் உங்கள் இடம் இங்கே தானாக வரும்.</p>
      </Card>
    );
  }
  return (
    <Card className="bg-white p-5 text-center text-[#5A0B10]" data-testid="join-gone">
      <p className="text-2xl font-bold text-cranberry text-balance">இந்தப் பதிவு நீக்கப்பட்டது</p>
      <p className="mt-3 font-semibold">{mine.church_name}</p>
      <p className="text-sm text-[#5A0B10]/75">{mine.category_name}</p>
      <p className="mt-4 text-balance">விவரங்களுக்கு counter-ஐ அணுகவும்.</p>
    </Card>
  );
}

/** This phone's main token: the number, its place, and the teams up to it in order. */
function MyToken({ mine, state }) {
  const is = (r) => r.id === mine.id;
  const line = state && queueOf(state);
  const at = line ? line.findIndex(is) : -1;
  const done = state?.completed.some(is);
  let place = "";
  if (at === 0) place = "இப்போது நீங்கள் மேடையில்!";
  else if (at === 1) place = "அடுத்தது நீங்கள் தான்";
  else if (at > 1) place = `உங்களுக்கு முன் ${at} அணிகள்`;
  else if (done) place = "நிகழ்ச்சி முடிந்தது. நன்றி!";
  else if (state) place = "நீக்கப்பட்டது. பதிவு மேசையை அணுகவும்.";

  return (
    <Card className="bg-white overflow-hidden" data-testid={`join-token-${mine.token}`}>
      <div className="p-5 text-center">
        <p className="text-sm text-[#5A0B10]/70">உங்கள் token</p>
        <p className="font-serif font-black text-cranberry leading-none whitespace-nowrap text-[clamp(2.5rem,14vw,4.5rem)]">{mine.token}</p>
        <p className="mt-2 text-[#5A0B10] font-semibold">{mine.church_name}</p>
        <p className="text-sm text-[#5A0B10]/70">{mine.category_name}</p>
        {at > 0 && (
          <p className="mt-4 text-[#5A0B10] text-lg">
            வரிசையில் நீங்கள் <b className="text-3xl text-cranberry tabular-nums" data-testid="join-place">{at + 1}</b>-வது
          </p>
        )}
        {place && <p className={`${at > 0 ? "mt-0.5" : "mt-4 text-lg"} font-medium text-[#5A0B10]`}>{place}</p>}
      </div>
      {at > 0 && (
        <ol className="border-t border-[#5A0B10]/15 divide-y divide-[#5A0B10]/10" data-testid="join-line">
          {line.slice(0, at + 1).map((r, i) => (
            <li key={r.id} className={`flex items-center gap-3 px-4 py-2.5 text-[#5A0B10] ${i === at ? "bg-gold/25 font-bold" : ""}`}>
              <span className="w-6 shrink-0 text-center font-bold tabular-nums">{i + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="block leading-snug [overflow-wrap:anywhere]">{r.church_name}</span>
                <span className="block text-xs font-normal text-[#5A0B10]/75">{r.category_name}{i === 0 && " · இப்போது மேடையில்"}{i === at && " · நீங்கள்"}</span>
              </span>
              <span className="shrink-0 text-sm font-semibold tabular-nums">{r.token}</span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

/** Public page that a team opens by scanning the QR code at the entrance. */
export default function JoinPage() {
  const [phase, setPhase] = useState("checking"); // checking | form | done | scan | closed
  const [message, setMessage] = useState("");
  const [ticket, setTicket] = useState(loadTicket);
  const [tokens, setTokens] = useState(() => readJson(localStorage, TOKENS_KEY, []));
  const [justGot, setJustGot] = useState(null);
  const [categories, setCategories] = useState([]);
  const [title, setTitle] = useState("");
  const [state, setState] = useState(null);
  const [atDesk, setAtDesk] = useState({}); // sign-up id -> pending | confirmed | gone
  const [form, setForm] = useState({ church_name: "", category_id: "", incharge_name: "", mobile: "" });
  const [saving, setSaving] = useState(false);

  // Exchange the code from the QR for a ticket, then drop it from the address
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("c");
    window.history.replaceState(null, "", window.location.pathname);
    if (!code) { setPhase(loadTicket() ? "form" : "scan"); return; }
    api.post("/gate/ticket", { code })
      .then(({ data }) => {
        sessionStorage.setItem(TICKET_KEY, JSON.stringify(data));
        setTicket(data);
        setPhase("form");
      })
      .catch((err) => {
        const c = errorCode(err);
        if (loadTicket() && c === "code_expired") { setPhase("form"); return; }
        setMessage(MESSAGES[c] || OFFLINE);
        setPhase(c === "gate_closed" ? "closed" : "scan");
      });
  }, []);

  // Ask only about sign-ups the desk had not confirmed yet, and remember it (`ok`) once it has.
  // Returns the change to make, so that and the team's place in the queue appear together.
  const follow = async (list) => {
    const open = list.filter((t) => !t.ok && atDesk[t.id] !== "gone");
    if (!open.length) return () => {};
    const got = await Promise.all(open.map((t) => api.get(`/gate/requests/${t.id}/status`).then((r) => r.data)));
    const by = Object.fromEntries(open.map((t, i) => [t.id, got[i]]));
    return () => {
      setAtDesk((old) => ({ ...old, ...Object.fromEntries(open.map((t) => [t.id, by[t.id].status])) }));
      if (!got.some((g) => g.status === "confirmed")) return;
      setTokens((all) => {
        const next = all.map((t) => (by[t.id]?.status === "confirmed" ? { ...t, ok: true } : t));
        localStorage.setItem(TOKENS_KEY, JSON.stringify(next));
        return next;
      });
    };
  };

  useLive(async () => {
    try {
      const applyFollow = await follow(tokens);
      const [cats, s, pub] = await Promise.all([api.get("/categories"), api.get("/settings"), api.get("/public/state")]);
      setCategories(cats.data.filter((c) => c.active));
      setTitle(tidy(s.data.event_title || "").split("\n")[0]);
      setState(pub.data);
      applyFollow();
    } catch { /* the next update or the 30 s refresh tries again */ }
  });

  // One in full: the one just made, else the newest waiting for the desk, else the newest in the queue,
  // else the newest finished. Others still open get one line each. Removed ones are not shown.
  const newest = [...tokens].reverse();
  const inQueue = state ? newest.filter((t) => queueOf(state).some((r) => r.id === t.id)) : [];
  const pending = newest.filter((t) => !t.ok && atDesk[t.id] === "pending");
  const main = newest.find((t) => t.id === justGot?.id) || pending[0] || inQueue[0]
    || newest.find((t) => state?.completed.some((r) => r.id === t.id));
  const others = [...pending, ...inQueue].filter((t) => t.id !== main?.id);

  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setMessage("");
    if (!form.category_id) { setMessage("போட்டியைத் தேர்ந்தெடுக்கவும்."); return; }
    if (!isMobile(form.mobile)) { setMessage(MESSAGES.bad_mobile); return; }
    const t = loadTicket();
    if (!t) { setTicket(null); setMessage(MESSAGES.ticket_expired); setPhase("scan"); return; }
    setSaving(true);
    try {
      const { data } = await api.post("/gate/register", {
        ticket: t.ticket,
        church_name: tidy(form.church_name),
        category_id: form.category_id,
        incharge_name: tidy(form.incharge_name),
        mobile: cleanMobile(form.mobile),
      });
      const mine = { id: data.id, ok: data.confirmed, token: data.token, church_name: data.church_name, category_name: data.category_name };
      try { setState((await api.get("/public/state")).data); } catch { /* useLive tries again */ }
      const next = [...tokens.filter((x) => x.id !== data.id), mine];
      if (!data.confirmed) setAtDesk((old) => ({ ...old, [data.id]: "pending" }));
      localStorage.setItem(TOKENS_KEY, JSON.stringify(next));
      setTokens(next);
      setJustGot({ id: data.id, existing: data.existing });
      // One scan, one registration: the next one starts from the QR again
      sessionStorage.removeItem(TICKET_KEY);
      setTicket(null);
      setPhase("done");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      const c = errorCode(err);
      setMessage(MESSAGES[c] || OFFLINE);
      if (RESCAN.includes(c)) { sessionStorage.removeItem(TICKET_KEY); setTicket(null); setPhase("scan"); }
      if (c === "gate_closed") setPhase("closed");
    } finally { setSaving(false); }
  };

  return (
    <div className="min-h-screen bg-cream flex flex-col">
      <header className="qr-theme-bg qr-theme-header text-cream px-4 pt-10 pb-4 text-center">
        <QrBackdrop hills={false} />
        <img src={themeLogo} alt="" className="relative mx-auto h-28 w-auto" />
        <p className="qr-heading relative mt-2 text-lg text-balance">{title || "கிறிஸ்துமஸ் போட்டிகள்"}</p>
        <p className="relative text-sm text-cream/80">வாசல் பதிவு · Team registration</p>
      </header>

      <main className="w-full max-w-md mx-auto p-4 pb-8 space-y-4 flex-1">
        {justGot && main && atDesk[main.id] !== "gone" && (
          <p className="flex items-center justify-center gap-2 pt-1 text-[#5A0B10] font-semibold" data-testid="join-result">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            {justGot.existing ? "இந்த அணி ஏற்கனவே பதிவு செய்யப்பட்டுள்ளது" : main?.ok ? "உறுதி செய்யப்பட்டது!" : "பதிவு முடிந்தது!"}
          </p>
        )}

        {phase === "checking" && (
          <div className="flex justify-center py-10"><Loader2 className="w-8 h-8 animate-spin text-[#5A0B10]" /></div>
        )}

        {phase !== "checking" && phase !== "form" && main && (main.ok
          ? <MyToken mine={main} state={state} />
          : <AtCounter mine={main} gone={atDesk[main.id] === "gone"} />)}

        {phase !== "checking" && phase !== "form" && others.length > 0 && (
          <Card className="bg-white px-4 py-3 text-[#5A0B10]" data-testid="join-others">
            <p className="text-sm text-[#5A0B10]/75">இந்த phone-ல் முன்பு பதிவு செய்தவை</p>
            <ul className="divide-y divide-[#5A0B10]/10">
              {others.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 py-2">
                  <span className="min-w-0"><b className="tabular-nums">{t.token}</b> <span className="text-sm">{t.category_name}</span></span>
                  <span className="shrink-0 font-semibold">{t.ok ? `வரிசையில் ${queueOf(state).findIndex((r) => r.id === t.id) + 1}-வது` : "Counter-ல் சொல்லுங்கள்"}</span>
                </li>
              ))}
            </ul>
          </Card>
        )}

        {(phase === "done" || (phase === "scan" && main)) && (
          <p className="text-center text-sm text-[#5A0B10]" data-testid="join-again">
            {message || "மீண்டும் பதிவு செய்ய, வாசலில் உள்ள QR code-ஐ scan செய்யவும்."}
          </p>
        )}

        {(phase === "closed" || (phase === "scan" && !main)) && (
          <Card className="p-6 bg-white text-center" data-testid="join-blocked">
            <QrCode className="w-12 h-12 mx-auto text-[#5A0B10]/70" />
            <p className="mt-3 text-[#5A0B10] font-medium">
              {message || "பதிவு செய்ய, போட்டி நடக்கும் இடத்தின் வாசலில் உள்ள QR code-ஐ scan செய்யவும்."}
            </p>
          </Card>
        )}

        {phase === "form" && ticket && (
          <Card className="p-4 bg-white">
            <h2 className="font-serif text-xl font-bold text-[#5A0B10]">அணி விவரங்கள்</h2>
            <form onSubmit={submit} className="mt-3 space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="join-church" className="text-[#5A0B10]">சபையின் பெயர் · Church name</Label>
                <ChurchInput id="join-church" value={form.church_name} onChange={set("church_name")} required placeholder="2 எழுத்து type செய்யவும்" className="bg-white h-11 text-base" data-testid="join-church" />
              </div>
              <fieldset className="space-y-1.5">
                <legend className="text-sm font-medium text-[#5A0B10] mb-1.5">போட்டி · Category</legend>
                <div className="grid grid-cols-1 gap-2">
                  {categories.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => set("category_id")(c.id)}
                      aria-pressed={form.category_id === c.id}
                      className={`text-left rounded-md border px-3 py-3 text-base ${form.category_id === c.id ? "bg-[#5A0B10] text-cream border-[#5A0B10]" : "bg-white text-[#5A0B10] border-[#5A0B10]/20"}`}
                      data-testid={`join-category-${c.prefix}`}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              </fieldset>
              <div className="space-y-1.5">
                <Label htmlFor="join-incharge" className="text-[#5A0B10]">பொறுப்பாளர் பெயர் · Incharge</Label>
                <Input id="join-incharge" value={form.incharge_name} onChange={(e) => set("incharge_name")(e.target.value)} required autoComplete="name" className="bg-white h-11 text-base" data-testid="join-incharge" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="join-mobile" className="text-[#5A0B10]">கைபேசி எண் · Mobile</Label>
                <Input id="join-mobile" type="tel" inputMode="numeric" value={form.mobile} onChange={(e) => set("mobile")(e.target.value)} required autoComplete="tel" placeholder="10 இலக்க எண்" className="bg-white h-11 text-base" data-testid="join-mobile" />
              </div>
              {message && <p role="alert" className="text-sm text-cranberry font-medium" data-testid="join-message">{message}</p>}
              <Button type="submit" disabled={saving || !tidy(form.church_name) || !tidy(form.incharge_name)} className="w-full h-12 text-lg bg-cranberry hover:bg-cranberryDark text-white" data-testid="join-submit">
                {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : "Token பெறுக"}
              </Button>
            </form>
          </Card>
        )}
      </main>
      <footer><QrPoster /></footer>
    </div>
  );
}
