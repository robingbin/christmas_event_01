import { useState } from "react";
import api, { apiErrorMessage } from "@/lib/api";
import { findDuplicate } from "@/lib/registration";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { AlertTriangle, Phone, QrCode, Search, Trash2 } from "lucide-react";

/** Teams that signed up with the gate QR. The team tells the desk its token; once confirmed, it joins the queue. */
export default function GateRequests({ requests, registrations, onApproved, onGone }) {
  const [busy, setBusy] = useState(null);
  const [removing, setRemoving] = useState(null);
  const [search, setSearch] = useState("");

  // "kas 3", "KAS-003" and "3" all find KAS-003
  const plain = (s) => s.toLowerCase().replace(/[\s-]/g, "").replace(/^([a-z]*)0+(?=\d)/, "$1");
  const q = search.trim();
  const shown = requests.filter((r) => !q
    || plain(r.token) === plain(q) || plain(r.token).replace(/^[a-z]+/, "") === plain(q)
    || [r.token, r.church_name, r.incharge_name].some((v) => v.toLowerCase().includes(q.toLowerCase()))
    || (/^\d{4,}$/.test(q) && r.mobile.includes(q)));

  const approve = async (r) => {
    setBusy(r.id);
    try {
      const { data } = await api.post(`/gate/requests/${r.id}/approve`);
      onApproved(data);
      setSearch("");
    } catch (e) {
      toast.error(apiErrorMessage(e));
      if (e?.response?.status === 404) onGone(r.id);
    } finally { setBusy(null); }
  };

  const remove = async () => {
    const { id } = removing;
    setRemoving(null);
    try {
      await api.delete(`/gate/requests/${id}`);
      onGone(id);
      toast.success("Removed");
    } catch (e) { toast.error(apiErrorMessage(e)); }
  };

  return (
    <Card className="p-4 sm:p-6 bg-white border-2 border-gold shadow-md" data-testid="gate-requests">
      <h2 className="font-serif text-2xl text-evergreen font-bold flex items-center gap-2">
        <QrCode className="w-6 h-6 text-cranberry shrink-0" /> QR Sign-ups to confirm ({requests.length})
      </h2>
      <p className="text-sm text-evergreen/70 mt-1">Ask the team for its token number and press வந்தாச்சு. It then joins the queue.</p>
      <div className="relative mt-3">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-evergreen/50" />
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Token number, church, name or phone…" aria-label="Search QR sign-ups" className="pl-9 bg-white border-evergreen/20" data-testid="gate-request-search" />
      </div>
      <ul className="mt-4 divide-y divide-evergreen/10 border border-evergreen/10 rounded-lg max-h-[26rem] overflow-y-auto">
        {shown.length === 0 && <li className="p-4 text-center text-sm text-evergreen/60">Not found here</li>}
        {shown.map((r) => {
          const taken = findDuplicate(registrations, r);
          return (
            <li key={r.id} className="flex flex-wrap items-center gap-3 p-3" data-testid={`gate-request-${r.id}`}>
              <span className="basis-full sm:basis-28 shrink-0 font-serif font-bold text-xl text-cranberry whitespace-nowrap">{r.token}</span>
              <div className="flex-1 min-w-0 md:grid md:grid-cols-[1.4fr_1fr] md:gap-4 md:items-center">
                <div>
                  <div className="font-semibold text-evergreen break-words">{r.church_name}</div>
                  <div className="text-sm text-evergreen/70">{r.category_name}</div>
                </div>
                <div className="text-sm text-evergreen/80 break-words">
                  {r.incharge_name} <a href={`tel:${r.mobile}`} className="ml-1 whitespace-nowrap"><Phone className="inline w-3.5 h-3.5" /> {r.mobile}</a>
                </div>
                {taken && (
                  <p className="md:col-span-2 mt-1 flex gap-1.5 text-sm text-cranberry" role="alert" data-testid="gate-request-duplicate">
                    <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>Already has <b>{taken.token}</b> ({taken.church_name}). Confirm only if it is a second team.</span>
                  </p>
                )}
              </div>
              <Button size="icon" variant="ghost" onClick={() => setRemoving(r)} aria-label={`Remove ${r.church_name}`} className="shrink-0 text-cranberry hover:text-cranberry hover:bg-cranberry/10" data-testid="gate-request-remove">
                <Trash2 className="w-4 h-4" />
              </Button>
              <Button disabled={!!busy} onClick={() => approve(r)} className="shrink-0 bg-cranberry hover:bg-cranberryDark text-cream" data-testid="gate-request-approve">வந்தாச்சு</Button>
            </li>
          );
        })}
      </ul>

      <AlertDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
        <AlertDialogContent className="bg-cream">
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this sign-up?</AlertDialogTitle>
            <AlertDialogDescription><b>{removing?.token}</b> ({removing?.church_name}) will not join the queue. The team can scan the QR again.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={remove} className="bg-cranberry text-cream hover:bg-cranberryDark" data-testid="gate-request-remove-confirm">Remove</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
