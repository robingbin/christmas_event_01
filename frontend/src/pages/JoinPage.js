import { useEffect, useState } from "react";
import api from "@/lib/api";
import { useLive } from "@/lib/useLive";
import { cleanMobile, isMobile, tidy } from "@/lib/registration";
import ChurchInput from "@/components/ChurchInput";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Loader2, QrCode, Ticket } from "lucide-react";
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

/** Where a token stands now, from the public queue. */
function placeOf(token, state) {
  if (!state) return null;
  if (state.now?.token === token) return { text: "இப்போது மேடையில்! 🎄", tone: "text-cranberry" };
  if (state.next?.token === token) return { text: "அடுத்தது நீங்கள் — மேடை வாசலில் தயாராக இருங்கள்", tone: "text-cranberry" };
  const i = state.waiting.findIndex((r) => r.token === token);
  if (i >= 0) return { text: `உங்களுக்கு முன் ${i + 2} அணிகள்`, tone: "text-evergreen" };
  if (state.completed.some((r) => r.token === token)) return { text: "நிகழ்ச்சி முடிந்தது. நன்றி!", tone: "text-evergreen/70" };
  return { text: "நீக்கப்பட்டது — பதிவு மேசையை அணுகவும்", tone: "text-evergreen/70" };
}

/** Public page that a team opens by scanning the QR code at the entrance. */
export default function JoinPage() {
  const [phase, setPhase] = useState("checking"); // checking | form | scan | closed
  const [message, setMessage] = useState("");
  const [ticket, setTicket] = useState(loadTicket);
  const [tokens, setTokens] = useState(() => readJson(localStorage, TOKENS_KEY, []));
  const [justGot, setJustGot] = useState(null);
  const [categories, setCategories] = useState([]);
  const [title, setTitle] = useState("");
  const [state, setState] = useState(null);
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

  useLive(async () => {
    try {
      const [cats, s, pub] = await Promise.all([api.get("/categories"), api.get("/settings"), api.get("/public/state")]);
      setCategories(cats.data.filter((c) => c.active));
      setTitle(tidy(s.data.event_title || "").split("\n")[0]);
      setState(pub.data);
    } catch { /* the next update or the 30 s refresh tries again */ }
  });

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
      const mine = { id: data.id, token: data.token, church_name: data.church_name, category_name: data.category_name };
      const next = [...tokens.filter((x) => x.token !== data.token), mine];
      localStorage.setItem(TOKENS_KEY, JSON.stringify(next));
      setTokens(next);
      setJustGot({ ...mine, existing: data.existing });
      setForm((f) => ({ ...f, category_id: "" }));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      const c = errorCode(err);
      setMessage(MESSAGES[c] || OFFLINE);
      if (RESCAN.includes(c)) { sessionStorage.removeItem(TICKET_KEY); setTicket(null); setPhase("scan"); }
      if (c === "gate_closed") setPhase("closed");
    } finally { setSaving(false); }
  };

  return (
    <div className="min-h-screen cream-bg">
      <header className="qr-theme-header text-cream px-4 py-3 text-center">
        <img src={themeLogo} alt="" className="mx-auto h-24 w-auto drop-shadow-lg" />
        <p className="mt-1 font-serif text-base font-bold leading-snug text-[#FFD54F]">{title || "கிறிஸ்துமஸ் போட்டிகள்"}</p>
        <p className="text-sm text-cream/80">வாசல் பதிவு · Team registration</p>
      </header>

      <main className="max-w-md mx-auto p-4 space-y-4">
        {justGot && (
          <Card className="p-5 text-center border-gold bg-white shadow-lg" data-testid="join-result">
            <CheckCircle2 className="w-8 h-8 mx-auto text-evergreen" />
            <p className="mt-1 text-evergreen font-medium">
              {justGot.existing ? "இந்த அணி ஏற்கனவே பதிவு செய்யப்பட்டுள்ளது" : "பதிவு முடிந்தது!"}
            </p>
            <p className="text-xs uppercase tracking-widest text-evergreen/60 mt-3">Token</p>
            <p className="font-serif font-black text-cranberry leading-none text-[clamp(3rem,18vw,5.5rem)]" data-testid="join-result-token">{justGot.token}</p>
            <p className="mt-2 text-evergreen font-semibold">{justGot.church_name}</p>
            <p className="text-sm text-evergreen/70">{justGot.category_name}</p>
            <p className="mt-4 text-sm bg-gold/15 rounded-md p-3 text-evergreen">
              TV-யில் உங்கள் எண் வந்ததும் மேடை வாசலில் இந்த screen-ஐ காட்டவும்.
            </p>
          </Card>
        )}

        {tokens.length > 0 && (
          <Card className="p-4 bg-white" data-testid="join-my-tokens">
            <h2 className="font-serif font-bold text-evergreen flex items-center gap-2"><Ticket className="w-4 h-4" /> உங்கள் token-கள்</h2>
            <ul className="mt-2 divide-y divide-evergreen/10">
              {tokens.map((t) => {
                const place = placeOf(t.token, state);
                return (
                  <li key={t.token} className="py-2 flex items-center gap-3" data-testid={`join-token-${t.token}`}>
                    <span className="font-serif font-black text-cranberry text-2xl w-28 shrink-0">{t.token}</span>
                    <span className="min-w-0">
                      <span className="block text-sm text-evergreen truncate">{t.church_name} · {t.category_name}</span>
                      {place && <span className={`block text-sm font-medium ${place.tone}`}>{place.text}</span>}
                    </span>
                  </li>
                );
              })}
            </ul>
          </Card>
        )}

        {phase === "checking" && (
          <div className="flex justify-center py-10"><Loader2 className="w-8 h-8 animate-spin text-evergreen" /></div>
        )}

        {(phase === "scan" || phase === "closed") && (
          <Card className="p-6 bg-white text-center" data-testid="join-blocked">
            <QrCode className="w-12 h-12 mx-auto text-evergreen/70" />
            <p className="mt-3 text-evergreen font-medium">
              {message || "பதிவு செய்ய, போட்டி நடக்கும் இடத்தின் வாசலில் உள்ள QR code-ஐ scan செய்யவும்."}
            </p>
          </Card>
        )}

        {phase === "form" && ticket && (
          <Card className="p-4 bg-white">
            <h2 className="font-serif text-xl font-bold text-evergreen">{justGot ? "இன்னொரு போட்டிக்கு பதிவு" : "அணி விவரங்கள்"}</h2>
            <form onSubmit={submit} className="mt-3 space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="join-church" className="text-evergreen">சபையின் பெயர் · Church name</Label>
                <ChurchInput id="join-church" value={form.church_name} onChange={set("church_name")} required placeholder="2 எழுத்து type செய்யவும்" className="bg-white h-11 text-base" data-testid="join-church" />
              </div>
              <fieldset className="space-y-1.5">
                <legend className="text-sm font-medium text-evergreen mb-1.5">போட்டி · Category</legend>
                <div className="grid grid-cols-1 gap-2">
                  {categories.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => set("category_id")(c.id)}
                      aria-pressed={form.category_id === c.id}
                      className={`text-left rounded-md border px-3 py-3 text-base ${form.category_id === c.id ? "bg-evergreen text-cream border-evergreen" : "bg-white text-evergreen border-evergreen/20"}`}
                      data-testid={`join-category-${c.prefix}`}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              </fieldset>
              <div className="space-y-1.5">
                <Label htmlFor="join-incharge" className="text-evergreen">பொறுப்பாளர் பெயர் · Incharge</Label>
                <Input id="join-incharge" value={form.incharge_name} onChange={(e) => set("incharge_name")(e.target.value)} required autoComplete="name" className="bg-white h-11 text-base" data-testid="join-incharge" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="join-mobile" className="text-evergreen">கைபேசி எண் · Mobile</Label>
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
    </div>
  );
}
