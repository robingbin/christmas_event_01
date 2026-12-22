import { useEffect, useState } from "react";
import api, { apiErrorMessage } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { ArrowDown, ArrowUp } from "lucide-react";

/** Groups the waiting queue by category, in an order the admin picks. */
export default function ArrangeDialog({ waiting, started, onClose }) {
  const [cats, setCats] = useState(null);
  const [keepFirst, setKeepFirst] = useState(started);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get("/categories").then(({ data }) => setCats(data)).catch((e) => { toast.error(apiErrorMessage(e)); onClose(); });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const count = (c) => waiting.filter((r) => r.category_id === c.id).length;
  // Only categories turned on in the Categories tab; teams of a turned-off category go last
  const shown = (cats || []).filter((c) => c.active);
  const offTeams = cats ? waiting.filter((r) => !shown.some((c) => c.id === r.category_id)).length : 0;

  const move = (i, by) => {
    const next = [...shown];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    setCats([...next, ...cats.filter((c) => !shown.includes(c))]);
  };

  const undo = async (ids) => {
    try {
      await api.post("/registrations/reorder/waiting", { ids });
      toast.success("Old order is back");
    } catch (e) { toast.error(apiErrorMessage(e)); }
  };

  const save = async () => {
    const before = waiting.map((r) => r.id);
    setSaving(true);
    try {
      const order = [...shown, ...cats.filter((c) => !shown.includes(c))];
      await api.post("/registrations/reorder/by-category", { category_ids: order.map((c) => c.id), keep_first: keepFirst });
      toast.success("Queue arranged by category", { duration: 10000, action: { label: "Undo", onClick: () => undo(before) } });
      onClose();
    } catch (e) {
      toast.error(apiErrorMessage(e));
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="bg-cream max-w-md max-h-[95dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-evergreen font-serif">Arrange by category</DialogTitle>
          <DialogDescription>The category at the top performs first. Teams keep their order inside each category.</DialogDescription>
        </DialogHeader>
        <ol className="space-y-1.5" data-testid="arrange-list">
          {shown.map((c, i) => (
            <li key={c.id} className="flex items-center gap-2 bg-white border border-evergreen/10 rounded-lg pl-3 pr-1 py-1" data-testid={`arrange-row-${c.prefix}`}>
              <span className="text-sm text-evergreen/60 w-4">{i + 1}</span>
              <span className="flex-1 min-w-0 text-sm font-medium text-evergreen">{c.name}</span>
              <span className="text-xs text-evergreen/60 whitespace-nowrap">{count(c)} waiting</span>
              <Button size="icon" variant="ghost" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${c.name} up`} data-testid={`arrange-up-${c.prefix}`}><ArrowUp className="w-4 h-4" /></Button>
              <Button size="icon" variant="ghost" disabled={i === shown.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${c.name} down`} data-testid={`arrange-down-${c.prefix}`}><ArrowDown className="w-4 h-4" /></Button>
            </li>
          ))}
        </ol>
        {offTeams > 0 && (
          <p className="text-xs text-cranberry" data-testid="arrange-off-note">
            {offTeams} waiting {offTeams === 1 ? "team is" : "teams are"} in a category that is turned off. They will go last.
          </p>
        )}
        {waiting[0] && (
          <div className="flex items-start gap-3">
            <Switch id="arrange-keep" checked={keepFirst} onCheckedChange={setKeepFirst} data-testid="arrange-keep-switch" />
            <Label htmlFor="arrange-keep" className="text-evergreen leading-snug">
              Keep {waiting[0].token} on stage
              <span className="block text-xs font-normal text-evergreen/60 mt-1">Turn on if this team is performing now. Turn off if the event has not started.</span>
            </Label>
          </div>
        )}
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={save} disabled={!cats || saving} className="bg-evergreen text-cream hover:bg-evergreenDark" data-testid="arrange-save-btn">Arrange queue</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
