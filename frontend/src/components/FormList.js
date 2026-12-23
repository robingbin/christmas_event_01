import { useMemo, useState } from "react";
import api, { apiErrorMessage } from "@/lib/api";
import { tidy, cleanMobile, isMobile, findDuplicate, churchNames } from "@/lib/registration";
import ChurchInput from "@/components/ChurchInput";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { AlertTriangle, Check, ChevronDown, ClipboardList, Phone, RefreshCw, Search } from "lucide-react";

const same = (a, b) => !!tidy(a) && tidy(a).toLowerCase() === tidy(b).toLowerCase();
/** Two answers for the same event with the same phone number or the same team name */
const isRepeat = (a, b) => a.event === b.event && ((cleanMobile(a.mobile) && cleanMobile(a.mobile) === cleanMobile(b.mobile)) || same(a.team, b.team));

/**
 * One row per team: repeat sign-ups are folded into one. A sign-up that got a token keeps its own row;
 * otherwise the latest answer is shown, since people usually sign up again to correct something.
 */
function foldRepeats(rows) {
  const group = rows.map((_, i) => i);
  const root = (i) => (group[i] === i ? i : (group[i] = root(group[i])));
  rows.forEach((a, i) => rows.forEach((b, j) => { if (j > i && isRepeat(a, b)) group[root(j)] = root(i); }));
  const groups = new Map();
  rows.forEach((row, i) => groups.set(root(i), [...(groups.get(root(i)) || []), row]));
  const shown = [];
  groups.forEach((members) => {
    const holders = members.filter((m) => m.reg);
    const waiting = members.filter((m) => !m.reg);
    const main = holders.length ? holders : [waiting.pop()];
    main.forEach((m, k) => shown.push({ ...m, hidden: k === 0 ? waiting : [] }));
  });
  return shown.sort((a, b) => a.no - b.no);
}

const clock = (iso) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });

/** Google Form sign-ups. A team gets its token, and joins the queue, only when it arrives. */
export default function FormList({ list, setList, registrations, gateRequests = [], categories, onRegistered }) {
  const [view, setView] = useState("expected");
  const [search, setSearch] = useState("");
  const [arriving, setArriving] = useState(null); // the answer, with details the desk may correct
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [open, setOpen] = useState({}); // rows whose repeat sign-ups are shown

  const rows = useMemo(() => {
    const given = new Map(registrations.filter((r) => r.form_key).map((r) => [r.form_key, r]));
    return list.entries.map((e, i) => ({
      ...e,
      no: i + 1,
      reg: given.get(e.key) || null,
      repeats: list.entries.map((o, j) => ({ no: j + 1, reg: given.get(o.key), o })).filter(({ o }) => o.key !== e.key && isRepeat(o, e)),
    }));
  }, [list.entries, registrations]);
  const teams = useMemo(() => foldRepeats(rows), [rows]);
  const repeatCount = rows.length - teams.length;

  const counts = { expected: teams.filter((r) => !r.reg).length, given: teams.filter((r) => r.reg).length, all: teams.length };
  const q = tidy(search).toLowerCase();
  const matches = (r) => [r.team, r.pastorate, r.incharge_name, r.mobile, r.event, r.reg?.token, r.reg?.church_name].some((v) => (v || "").toLowerCase().includes(q));
  const shown = teams.filter((r) =>
    (view === "all" || (view === "given") === !!r.reg) &&
    (!q || matches(r) || r.hidden.some(matches))
  );

  const refresh = async () => {
    setRefreshing(true);
    try {
      const { data } = await api.post("/form-list/refresh");
      setList(data);
      if (data.error) toast.error(data.error); else toast.success(`List is up to date: ${data.entries.length} sign-ups`);
    } catch (e) { toast.error(apiErrorMessage(e)); }
    finally { setRefreshing(false); }
  };

  const arrive = (r) => setArriving({
    ...r,
    church_name: r.team || r.pastorate,
    mobile: cleanMobile(r.mobile),
    category_id: r.category_ids.length === 1 ? r.category_ids[0] : "",
  });

  const giveToken = async (e) => {
    e.preventDefault();
    if (!isMobile(arriving.mobile)) { toast.error("Enter a 10-digit mobile number"); return; }
    setSaving(true);
    try {
      const { data } = await api.post("/registrations", {
        church_name: tidy(arriving.church_name),
        category_id: arriving.category_id,
        incharge_name: tidy(arriving.incharge_name),
        mobile: cleanMobile(arriving.mobile),
        form_key: arriving.key,
      });
      setArriving(null);
      onRegistered(data);
    } catch (err) { toast.error(apiErrorMessage(err)); }
    finally { setSaving(false); }
  };

  const suggested = arriving ? categories.filter((c) => arriving.category_ids.includes(c.id)) : [];
  const others = arriving ? categories.filter((c) => !arriving.category_ids.includes(c.id)) : [];
  const taken = arriving && (arriving.repeats.find((r) => r.reg)?.reg || findDuplicate(registrations, arriving));
  const toConfirm = arriving && !taken && findDuplicate(gateRequests, arriving);

  // `of` is the team row a repeat sign-up belongs to
  const renderRow = (r, of = null) => (
    <li key={r.key} className={`flex items-center gap-3 p-3 ${of ? "bg-evergreen/[0.03] pl-6 sm:pl-10" : "hover:bg-gold/5"}`} data-testid={`form-row-${r.no}`}>
      <span className="shrink-0 w-7 text-center text-sm text-evergreen/50 tabular-nums">{r.no}</span>
      <div className="flex-1 min-w-0 md:grid md:grid-cols-[1.4fr_1fr] md:gap-4 md:items-center">
        <div className="min-w-0">
          <div className="font-semibold text-evergreen break-words">{r.team || r.pastorate}</div>
          {r.team && r.pastorate && !same(r.team, r.pastorate) && <div className="text-sm text-evergreen/60 break-words">{r.pastorate}</div>}
          {of && <div className="mt-1 text-xs text-evergreen/60">Repeat sign-up of no. {of.no}</div>}
          {!of && r.hidden.length > 0 && (
            <button type="button" onClick={() => setOpen((o) => ({ ...o, [r.key]: !o[r.key] }))} aria-expanded={!!open[r.key]}
              className="mt-1 inline-flex items-center gap-1 rounded-full bg-gold/15 px-2 py-0.5 text-xs text-evergreen hover:bg-gold/25" data-testid={`form-repeat-${r.no}`}>
              <AlertTriangle className="w-3.5 h-3.5 text-goldDark" /> Signed up {r.hidden.length + 1} times
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open[r.key] ? "rotate-180" : ""}`} />
            </button>
          )}
        </div>
        <div className="min-w-0 text-sm text-evergreen/80">
          <div className="font-medium text-cranberry">{r.event}</div>
          <div className="flex flex-wrap gap-x-3">
            <span className="break-words">{r.incharge_name}</span>
            {r.mobile && <a href={`tel:${cleanMobile(r.mobile)}`} className="inline-flex items-center gap-1 whitespace-nowrap underline-offset-2 hover:underline"><Phone className="w-3 h-3" />{r.mobile}</a>}
          </div>
        </div>
      </div>
      {r.reg ? (
        <span className="shrink-0 whitespace-nowrap font-serif font-bold text-cranberry text-lg inline-flex items-center gap-1" data-testid={`form-token-${r.no}`}>
          <Check className="w-4 h-4 text-evergreen" /> {r.reg.token}
        </span>
      ) : (
        <Button onClick={() => arrive(r)} className="shrink-0 bg-cranberry hover:bg-cranberryDark text-cream px-3 sm:px-4" aria-label={`Arrived: ${r.team || r.pastorate}`} data-testid={`form-arrived-${r.no}`}>
          வந்தாச்சு
        </Button>
      )}
    </li>
  );

  return (
    <Card className="p-4 sm:p-6 bg-white/95 border-gold/20 shadow-md" data-testid="form-list">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
        <div>
          <h2 className="font-serif text-2xl text-evergreen font-bold flex items-center gap-2">
            <ClipboardList className="w-6 h-6 text-cranberry" /> Google Form List
          </h2>
          <p className="text-sm text-evergreen/60">
            When a team arrives, press <b>வந்தாச்சு</b> to give its token. New sign-ups appear by themselves.
          </p>
          {repeatCount > 0 && (
            <p className="text-sm text-evergreen/60" data-testid="form-repeat-summary">
              {repeatCount} repeat {repeatCount === 1 ? "sign-up is" : "sign-ups are"} folded into one row per team.
            </p>
          )}
        </div>
        <Button variant="outline" size="sm" onClick={refresh} disabled={refreshing} className="border-evergreen/30 text-evergreen" data-testid="form-refresh-btn">
          <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? "animate-spin" : ""}`} />
          {list.last_ok ? `Updated ${clock(list.last_ok)}` : "Update now"}
        </Button>
      </div>

      {list.error && (
        <div className="flex gap-2 rounded-lg border border-gold bg-gold/10 p-3 mb-3 text-sm text-evergreen" role="alert" data-testid="form-error">
          <AlertTriangle className="w-5 h-5 text-goldDark flex-shrink-0" />
          <span>New sign-ups are not coming in; the list below may be old. {list.error}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3 mb-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Show">
          {[["expected", "Not arrived"], ["given", "Token given"], ["all", "All"]].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setView(id)}
              aria-pressed={view === id}
              data-testid={`form-view-${id}`}
              className={`flex-1 sm:flex-none whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium border ${view === id ? "bg-evergreen text-cream border-evergreen" : "bg-white text-evergreen border-evergreen/20 hover:bg-evergreen/5"}`}
            >
              {label} ({counts[id]})
            </button>
          ))}
        </div>
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-evergreen/40" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search church, name or phone…" aria-label="Search the form list" className="pl-8 h-9 bg-white border-evergreen/20" data-testid="form-search-input" />
        </div>
      </div>

      <ul className="max-h-[440px] overflow-y-auto border border-evergreen/10 rounded-xl divide-y divide-evergreen/10" data-testid="form-rows">
        {shown.map((r) => [
          renderRow(r),
          ...(open[r.key] || (q && r.hidden.some(matches)) ? r.hidden.map((h) => renderRow(h, r)) : []),
        ])}
        {shown.length === 0 && (
          <li className="text-center text-evergreen/50 py-8 px-3">
            {q ? "No sign-up matches the search" : counts.all === 0 ? "No sign-ups yet" : view === "expected" ? "Every team has its token" : "No tokens given yet"}
          </li>
        )}
      </ul>

      <Dialog open={!!arriving} onOpenChange={(o) => !o && !saving && setArriving(null)}>
        <DialogContent onOpenAutoFocus={(e) => e.preventDefault()} className="bg-cream border-gold/40 max-w-md max-h-[95vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-evergreen font-serif text-xl">Team has arrived</DialogTitle>
            <DialogDescription>Check the details, then give the token.</DialogDescription>
          </DialogHeader>
          {arriving && (
            <form onSubmit={giveToken} className="space-y-3">
              <div>
                <Label htmlFor="fa-church" className="text-evergreen">Church / team name (shown on the display)</Label>
                <ChurchInput id="fa-church" value={arriving.church_name} onChange={(church_name) => setArriving({ ...arriving, church_name })} extraNames={churchNames(registrations)} required className="bg-white" data-testid="form-arrive-church" />
              </div>
              <div>
                <Label className="text-evergreen">Category</Label>
                <div className="text-sm text-evergreen/60 mb-1">In the form: {arriving.event || "–"}</div>
                {suggested.length > 1 ? (
                  <div className="grid grid-cols-2 gap-2" role="group" aria-label="Category">
                    {suggested.map((c) => (
                      <Button key={c.id} type="button" variant="outline" aria-pressed={arriving.category_id === c.id} onClick={() => setArriving({ ...arriving, category_id: c.id })}
                        className={`h-auto min-h-11 whitespace-normal ${arriving.category_id === c.id ? "bg-evergreen text-cream border-evergreen hover:bg-evergreenDark hover:text-cream" : "bg-white text-evergreen border-evergreen/30"}`}
                        data-testid={`form-arrive-category-${c.prefix}`}>
                        {c.name}
                      </Button>
                    ))}
                  </div>
                ) : (
                  <Select value={arriving.category_id} onValueChange={(v) => setArriving({ ...arriving, category_id: v })}>
                    <SelectTrigger className="bg-white" aria-label="Category" data-testid="form-arrive-category"><SelectValue placeholder="Select category" /></SelectTrigger>
                    <SelectContent>
                      {[...suggested, ...others].map((c) => <SelectItem key={c.id} value={c.id}>{c.name} ({c.prefix})</SelectItem>)}
                    </SelectContent>
                  </Select>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="fa-incharge" className="text-evergreen">Incharge</Label>
                  <Input id="fa-incharge" value={arriving.incharge_name} onChange={(e) => setArriving({ ...arriving, incharge_name: e.target.value })} required className="bg-white" data-testid="form-arrive-incharge" />
                </div>
                <div>
                  <Label htmlFor="fa-mobile" className="text-evergreen">Mobile</Label>
                  <Input id="fa-mobile" type="tel" value={arriving.mobile} onChange={(e) => setArriving({ ...arriving, mobile: e.target.value })} required className="bg-white" data-testid="form-arrive-mobile" />
                </div>
              </div>
              {taken && (
                <div className="flex gap-2 rounded-lg border border-gold bg-gold/10 p-3 text-sm text-evergreen" role="alert" data-testid="form-arrive-warning">
                  <AlertTriangle className="w-5 h-5 text-goldDark flex-shrink-0" />
                  <span>This looks like the same team as <b>{taken.token}</b> ({taken.church_name}). Give another token only if it is a second team.</span>
                </div>
              )}
              {toConfirm && (
                <div className="flex gap-2 rounded-lg border border-gold bg-gold/10 p-3 text-sm text-evergreen" role="alert" data-testid="form-arrive-to-confirm">
                  <AlertTriangle className="w-5 h-5 text-goldDark flex-shrink-0" />
                  <span>This team already has <b>{toConfirm.token}</b> ({toConfirm.church_name}) from the QR. Press Cancel, then வந்தாச்சு in the QR list instead.</span>
                </div>
              )}
              <DialogFooter className="gap-2 sm:space-x-0">
                <Button type="button" variant="outline" onClick={() => setArriving(null)} disabled={saving}>Cancel</Button>
                <Button type="submit" disabled={saving || !arriving.category_id} className="bg-cranberry hover:bg-cranberryDark text-cream" data-testid="form-arrive-submit">
                  {saving ? "Saving…" : "Give Token"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
