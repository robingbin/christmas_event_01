import { useState } from "react";
import api, { apiErrorMessage } from "@/lib/api";
import { findDuplicate } from "@/lib/registration";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { AlertTriangle, Phone, QrCode, Trash2 } from "lucide-react";

/** Teams that signed up with the gate QR. The desk confirms each one is here; only then does it get a token. */
export default function GateRequests({ requests, registrations, onApproved, onGone }) {
  const [busy, setBusy] = useState(null);
  const [removing, setRemoving] = useState(null);

  const approve = async (r) => {
    setBusy(r.id);
    try {
      const { data } = await api.post(`/gate/requests/${r.id}/approve`);
      onApproved(data);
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
      <p className="text-sm text-evergreen/70 mt-1">When the team is at the counter, press வந்தாச்சு. It then gets its token and joins the queue.</p>
      <ul className="mt-4 divide-y divide-evergreen/10 border border-evergreen/10 rounded-lg max-h-[26rem] overflow-y-auto">
        {requests.map((r) => {
          const taken = findDuplicate(registrations, r);
          return (
            <li key={r.id} className="flex items-center gap-3 p-3" data-testid={`gate-request-${r.id}`}>
              <div className="flex-1 min-w-0 md:grid md:grid-cols-[1.4fr_1fr] md:gap-4 md:items-center">
                <div>
                  <div className="font-semibold text-evergreen break-words">{r.church_name}</div>
                  <div className="text-sm text-cranberry">{r.category_name}</div>
                </div>
                <div className="text-sm text-evergreen/80 break-words">
                  {r.incharge_name} <a href={`tel:${r.mobile}`} className="ml-1 whitespace-nowrap"><Phone className="inline w-3.5 h-3.5" /> {r.mobile}</a>
                </div>
                {taken && (
                  <p className="md:col-span-2 mt-1 flex gap-1.5 text-sm text-cranberry" role="alert" data-testid="gate-request-duplicate">
                    <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>Already has <b>{taken.token}</b> ({taken.church_name}). Give another token only if it is a second team.</span>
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
            <AlertDialogDescription><b>{removing?.church_name}</b> ({removing?.category_name}) will not get a token. The team can scan the QR again.</AlertDialogDescription>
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
