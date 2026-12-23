import { useState } from "react";
import api, { apiErrorMessage } from "@/lib/api";
import { useLive } from "@/lib/useLive";
import { tidy, cleanMobile, isMobile, findDuplicate, churchNames } from "@/lib/registration";
import ChurchInput from "@/components/ChurchInput";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { Pencil, Trash2, Plus, CheckCircle2, Search, Undo2 } from "lucide-react";

export default function RegistrationsTab() {
  const [regs, setRegs] = useState([]);
  const [cats, setCats] = useState([]);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [completing, setCompleting] = useState(null);
  const [form, setForm] = useState({ church_name: "", category_id: "", incharge_name: "", mobile: "" });

  const load = async () => {
    try {
      const [r, c] = await Promise.all([api.get("/registrations"), api.get("/categories")]);
      setRegs(r.data);
      setCats(c.data);
    } catch (e) { console.error(e); }
  };

  useLive(load);

  const activeCats = cats.filter((c) => c.active);

  const onAdd = async () => {
    if (!isMobile(form.mobile)) {
      toast.error("Enter a 10-digit mobile number");
      return;
    }
    try {
      await api.post("/registrations", { ...form, church_name: tidy(form.church_name), mobile: cleanMobile(form.mobile) });
      toast.success("Registration added");
      setAddOpen(false);
      setForm({ church_name: "", category_id: "", incharge_name: "", mobile: "" });
    } catch (e) { toast.error(apiErrorMessage(e)); }
  };

  const onUpdate = async () => {
    try {
      await api.patch(`/registrations/${editing.id}`, {
        church_name: editing.church_name,
        category_id: editing.category_id,
        incharge_name: editing.incharge_name,
        mobile: editing.mobile,
      });
      toast.success("Updated");
      setEditing(null);
    } catch (e) { toast.error(apiErrorMessage(e)); }
  };

  const onDelete = async () => {
    try {
      await api.delete(`/registrations/${deleting.id}`);
      toast.success("Deleted");
      setDeleting(null);
    } catch (e) { toast.error(apiErrorMessage(e)); }
  };

  const onComplete = async () => {
    try {
      await api.post(`/registrations/${completing.id}/complete`);
      toast.success(`${completing.token} marked completed`);
      setCompleting(null);
    } catch (e) { toast.error(apiErrorMessage(e)); }
  };

  const onRestore = async (r) => {
    try {
      await api.post(`/registrations/${r.id}/restore`);
      toast.success(`${r.token} is back on stage`);
    } catch (e) { toast.error(apiErrorMessage(e)); }
  };

  const duplicate = findDuplicate(regs, form);

  const filtered = regs.filter((r) => {
    if (catFilter !== "all" && r.category_id !== catFilter) return false;
    if (statusFilter !== "all" && r.status !== statusFilter) return false;
    const q = search.toLowerCase();
    return !q ||
      r.token.toLowerCase().includes(q) ||
      r.church_name.toLowerCase().includes(q) ||
      r.category_name?.toLowerCase().includes(q) ||
      r.mobile?.includes(q) ||
      r.incharge_name?.toLowerCase().includes(q);
  });

  return (
    <Card className="p-4 sm:p-6 bg-white border-gold/20 shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 className="font-serif text-2xl text-evergreen font-bold">Registrations <span className="text-base text-evergreen/60">({filtered.length})</span></h2>
        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          <Select value={catFilter} onValueChange={setCatFilter}>
            <SelectTrigger className="h-9 w-[170px] bg-white border-evergreen/20" aria-label="Category" data-testid="admin-reg-category-filter"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {cats.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-9 w-[130px] bg-white border-evergreen/20" aria-label="Status" data-testid="admin-reg-status-filter"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All status</SelectItem>
              <SelectItem value="waiting">Waiting</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
          <div className="relative flex-1 min-w-[180px] lg:w-64 lg:flex-none">
            <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-evergreen/40" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search token, church, category…"
              className="pl-8 h-9 bg-white border-evergreen/20"
              data-testid="admin-reg-search-input"
            />
          </div>
          <Button onClick={() => setAddOpen(true)} className="bg-evergreen hover:bg-evergreenDark text-cream" data-testid="admin-reg-add-btn">
            <Plus className="w-4 h-4 mr-1" /> Add
          </Button>
        </div>
      </div>
      <div className="border border-evergreen/10 rounded-xl overflow-hidden">
        <div className="max-h-[600px] overflow-y-auto">
          <Table className="stack-table">
            <TableHeader className="bg-evergreen/5 sticky top-0">
              <TableRow>
                <TableHead className="text-evergreen font-semibold">Token</TableHead>
                <TableHead className="text-evergreen font-semibold">Church</TableHead>
                <TableHead className="text-evergreen font-semibold">Category</TableHead>
                <TableHead className="text-evergreen font-semibold">Incharge</TableHead>
                <TableHead className="text-evergreen font-semibold">Mobile</TableHead>
                <TableHead className="text-evergreen font-semibold">Status</TableHead>
                <TableHead className="text-right text-evergreen font-semibold">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody data-testid="admin-reg-table">
              {filtered.map((r) => (
                <TableRow key={r.id} className="hover:bg-gold/5">
                  <TableCell className="font-serif font-bold text-cranberry whitespace-nowrap">{r.token}</TableCell>
                  <TableCell className="cell-wide">{r.church_name}{r.source === "gate" && <span className="ml-2 text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-evergreen/10 text-evergreen align-middle" title="Registered by the team at the gate QR">Gate</span>}</TableCell>
                  <TableCell className="text-sm">{r.category_name}</TableCell>
                  <TableCell className="text-sm">{r.incharge_name}</TableCell>
                  <TableCell className="text-sm">{r.mobile}</TableCell>
                  <TableCell className="cell-status">
                    <span className={`text-xs px-2 py-1 rounded-full ${r.status === "completed" ? "bg-evergreen/10 text-evergreen" : "bg-gold/20 text-gold"}`}>
                      {r.status === "completed" ? "Completed" : "Waiting"}
                    </span>
                  </TableCell>
                  <TableCell className="text-right space-x-1 whitespace-nowrap">
                    {r.status === "waiting" && (
                      <Button size="icon" variant="ghost" onClick={() => setCompleting(r)} title="Mark completed" data-testid={`admin-reg-complete-btn-${r.token}`} className="text-evergreen hover:bg-evergreen/10">
                        <CheckCircle2 className="w-4 h-4" />
                      </Button>
                    )}
                    {r.status === "completed" && (
                      <Button size="icon" variant="ghost" onClick={() => onRestore(r)} title="Undo: put back on stage" aria-label={`Undo completion of ${r.token}`} data-testid={`admin-reg-restore-btn-${r.token}`}>
                        <Undo2 className="w-4 h-4" />
                      </Button>
                    )}
                    <Button size="icon" variant="ghost" onClick={() => setEditing({ ...r })} data-testid={`admin-reg-edit-btn-${r.token}`}>
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => setDeleting(r)} className="text-cranberry hover:bg-cranberry/10" data-testid={`admin-reg-delete-btn-${r.token}`}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {filtered.length === 0 && (
                <TableRow><TableCell colSpan={7} className="text-center text-evergreen/50 py-8">No registrations</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Add dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="bg-cream border-gold/40 max-w-md">
          <DialogHeader><DialogTitle className="text-evergreen font-serif">New Registration</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label className="text-evergreen">Church Name</Label>
              <ChurchInput value={form.church_name} onChange={(church_name) => setForm({ ...form, church_name })} extraNames={churchNames(regs)} data-testid="admin-reg-add-church-input" />
            </div>
            <div>
              <Label className="text-evergreen">Category</Label>
              <Select value={form.category_id} onValueChange={(v) => setForm({ ...form, category_id: v })}>
                <SelectTrigger data-testid="admin-reg-add-category-select"><SelectValue placeholder="Select category" /></SelectTrigger>
                <SelectContent>
                  {activeCats.map((c) => <SelectItem key={c.id} value={c.id}>{c.name} ({c.prefix})</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-evergreen">Incharge</Label>
              <Input value={form.incharge_name} onChange={(e) => setForm({ ...form, incharge_name: e.target.value })} data-testid="admin-reg-add-incharge-input" />
            </div>
            <div>
              <Label className="text-evergreen">Mobile</Label>
              <Input value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} data-testid="admin-reg-add-mobile-input" type="tel" />
            </div>
            {duplicate && <p className="text-sm text-cranberry" role="alert">This church or phone number already has {duplicate.token} ({duplicate.church_name}) in this category.</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button onClick={onAdd} disabled={!form.church_name || !form.category_id || !form.incharge_name || !form.mobile} className="bg-evergreen hover:bg-evergreenDark text-cream" data-testid="admin-reg-add-save-btn">
              Register
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit */}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="bg-cream border-gold/40 max-w-md">
          <DialogHeader><DialogTitle className="text-evergreen font-serif">Edit Registration</DialogTitle></DialogHeader>
          {editing && (
            <div className="space-y-3">
              <div><Label className="text-evergreen">Church</Label><ChurchInput value={editing.church_name} onChange={(church_name) => setEditing({ ...editing, church_name })} extraNames={churchNames(regs)} data-testid="admin-reg-edit-church-input" /></div>
              <div>
                <Label className="text-evergreen">Category</Label>
                <Select value={editing.category_id} onValueChange={(v) => setEditing({ ...editing, category_id: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{cats.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label className="text-evergreen">Incharge</Label><Input value={editing.incharge_name} onChange={(e) => setEditing({ ...editing, incharge_name: e.target.value })} /></div>
              <div><Label className="text-evergreen">Mobile</Label><Input value={editing.mobile} onChange={(e) => setEditing({ ...editing, mobile: e.target.value })} /></div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={onUpdate} className="bg-evergreen hover:bg-evergreenDark text-cream" data-testid="admin-reg-edit-save-btn">Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent className="bg-cream">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleting?.token}?</AlertDialogTitle>
            <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={onDelete} className="bg-cranberry text-cream hover:bg-cranberryDark" data-testid="admin-reg-delete-confirm-btn">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!completing} onOpenChange={(o) => !o && setCompleting(null)}>
        <AlertDialogContent className="bg-cream">
          <AlertDialogHeader>
            <AlertDialogTitle>Mark {completing?.token} as completed?</AlertDialogTitle>
            <AlertDialogDescription>The next participant will move up in the queue.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={onComplete} className="bg-evergreen text-cream hover:bg-evergreenDark" data-testid="admin-reg-complete-confirm-btn">Confirm</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
