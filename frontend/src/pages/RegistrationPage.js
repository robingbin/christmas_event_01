import { useState } from "react";
import api, { apiErrorMessage, PANELS } from "@/lib/api";
import { useLive } from "@/lib/useLive";
import { printSlip } from "@/lib/printSlip";
import { tidy, cleanMobile, isMobile, findDuplicate, churchNames } from "@/lib/registration";
import ChurchInput from "@/components/ChurchInput";
import FormList from "@/components/FormList";
import GateRequests from "@/components/GateRequests";
import TopBar from "@/components/TopBar";
import SnowLayer from "@/components/SnowLayer";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { Sparkles, Pencil, Trash2, Search, Printer, AlertTriangle, QrCode } from "lucide-react";
import { Link } from "react-router-dom";

export default function RegistrationPage() {
  const [categories, setCategories] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [formList, setFormList] = useState({ connected: false, entries: [] });
  const [gateRequests, setGateRequests] = useState([]);
  const [form, setForm] = useState({ church_name: "", category_id: "", incharge_name: "", mobile: "" });
  const [submitting, setSubmitting] = useState(false);
  const [successToken, setSuccessToken] = useState(null);
  const [search, setSearch] = useState("");
  const [eventTitle, setEventTitle] = useState("");
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const load = async () => {
    try {
      const [cats, regs, settings, signUps, waitingOk] = await Promise.all([
        api.get("/categories"),
        api.get("/registrations"),
        api.get("/settings"),
        api.get("/form-list"),
        api.get("/gate/requests"),
      ]);
      setEventTitle(settings.data.event_title || "");
      setCategories(cats.data.filter((c) => c.active));
      setRegistrations(regs.data);
      setFormList(signUps.data);
      setGateRequests(waitingOk.data);
      toast.dismiss("load-error"); // the connection is back: clear the old warning
    } catch (e) { toast.error(apiErrorMessage(e), { id: "load-error" }); }
  };

  useLive(load);

  const addRegistration = (reg) => {
    setRegistrations((all) => [...all.filter((r) => r.id !== reg.id), reg]);
    setGateRequests((all) => all.filter((r) => r.id !== reg.id));
  };
  const onRegistered = (reg) => { addRegistration(reg); setSuccessToken(reg); };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!isMobile(form.mobile)) {
      toast.error("Enter a 10-digit mobile number");
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post("/registrations", {
        ...form,
        church_name: tidy(form.church_name),
        incharge_name: tidy(form.incharge_name),
        mobile: cleanMobile(form.mobile),
      });
      setSuccessToken(data);
      setForm({ church_name: "", category_id: "", incharge_name: "", mobile: "" });
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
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

  const duplicate = findDuplicate(registrations, form);
  const toConfirm = !duplicate && findDuplicate(gateRequests, form);

  const filtered = registrations.filter((r) => {
    const q = search.toLowerCase();
    return !q ||
      r.token.toLowerCase().includes(q) ||
      r.church_name.toLowerCase().includes(q) ||
      r.mobile?.includes(q) ||
      r.category_name?.toLowerCase().includes(q);
  });

  return (
    <div className="min-h-screen cream-bg relative">
      <SnowLayer count={20} color="#0B3B24" />
      <div className="relative z-10">
        <TopBar title="Registration Desk" subtitle="Add & manage participants" />
        <main className="max-w-6xl mx-auto p-4 md:p-8 space-y-6">
          {gateRequests.length > 0 && (
            <GateRequests
              requests={gateRequests}
              registrations={registrations}
              onApproved={(reg) => { addRegistration(reg); toast.success(`${reg.token} joined the queue`); }}
              onGone={(id) => setGateRequests((all) => all.filter((r) => r.id !== id))}
            />
          )}
          {formList.connected && (
            <FormList
              list={formList}
              setList={setFormList}
              registrations={registrations}
              categories={categories}
              gateRequests={gateRequests}
              onRegistered={onRegistered}
            />
          )}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* Form */}
            <Card className="lg:col-span-2 p-4 sm:p-6 bg-white/95 border-gold/20 shadow-md">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-serif text-2xl text-evergreen font-bold mb-1">New Registration</h2>
                <Link to={`${PANELS.registration}/gate`} target="_blank" title="Open the QR screen for the entrance">
                  <Button type="button" variant="outline" size="sm" className="border-evergreen/20 text-evergreen" data-testid="reg-gate-qr-link"><QrCode className="w-4 h-4 mr-1" /> Gate QR</Button>
                </Link>
              </div>
              <p className="text-sm text-evergreen/60 mb-5">Fill the form to generate a token.</p>
              <form onSubmit={onSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-evergreen">Church Name</Label>
                  <ChurchInput
                    data-testid="reg-church-input"
                    value={form.church_name}
                    onChange={(church_name) => setForm({ ...form, church_name })}
                    extraNames={churchNames(registrations)}
                    required
                    placeholder="Type 2 letters, e.g. Chotha"
                    className="bg-white border-evergreen/20"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-evergreen">Category</Label>
                  <Select
                    value={form.category_id}
                    onValueChange={(v) => setForm({ ...form, category_id: v })}
                    required
                  >
                    <SelectTrigger data-testid="reg-category-select" className="bg-white border-evergreen/20">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((c) => (
                        <SelectItem key={c.id} value={c.id}>{c.name} ({c.prefix})</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-evergreen">Incharge Name</Label>
                  <Input
                    data-testid="reg-incharge-input"
                    value={form.incharge_name}
                    onChange={(e) => setForm({ ...form, incharge_name: e.target.value })}
                    required
                    placeholder="Team leader name"
                    className="bg-white border-evergreen/20"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-evergreen">Mobile Number</Label>
                  <Input
                    data-testid="reg-mobile-input"
                    type="tel"
                    value={form.mobile}
                    onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                    required
                    placeholder="10-digit mobile"
                    className="bg-white border-evergreen/20"
                  />
                </div>
                {toConfirm && (
                  <div className="flex gap-2 rounded-lg border border-gold bg-gold/10 p-3 text-sm text-evergreen" role="alert" data-testid="reg-to-confirm-warning">
                    <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>This team already has <b>{toConfirm.token}</b> ({toConfirm.church_name}) from the QR. Press வந்தாச்சு in the QR list instead.</span>
                  </div>
                )}
                {duplicate && (
                  <div className="flex gap-2 rounded-lg border border-gold bg-gold/10 p-3 text-sm text-evergreen" role="alert" data-testid="reg-duplicate-warning">
                    <AlertTriangle className="w-5 h-5 text-goldDark flex-shrink-0" />
                    <span>This church or phone number already has <b>{duplicate.token}</b> ({duplicate.church_name}) in this category. Register again only if it is a second team.</span>
                  </div>
                )}
                <Button
                  type="submit"
                  disabled={submitting || !form.category_id}
                  data-testid="reg-submit-btn"
                  className="w-full h-12 bg-cranberry hover:bg-cranberryDark text-cream font-medium rounded-xl shadow-md text-base"
                >
                  {submitting ? "Registering…" : "Register Participant"}
                </Button>
              </form>
            </Card>

            {/* List */}
            <Card className="lg:col-span-3 p-4 sm:p-6 bg-white/95 border-gold/20 shadow-md">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h2 className="font-serif text-2xl text-evergreen font-bold">All Registrations ({registrations.length})</h2>
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-evergreen/40" />
                  <Input
                    data-testid="reg-search-input"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search…"
                    className="pl-8 h-9 bg-white border-evergreen/20"
                  />
                </div>
              </div>
              <div className="border border-evergreen/10 rounded-xl overflow-hidden">
                <div className="max-h-[560px] overflow-y-auto">
                  <Table className="stack-table">
                    <TableHeader className="bg-evergreen/5 sticky top-0">
                      <TableRow>
                        <TableHead className="text-evergreen font-semibold">Token</TableHead>
                        <TableHead className="text-evergreen font-semibold">Church</TableHead>
                        <TableHead className="text-evergreen font-semibold">Category</TableHead>
                        <TableHead className="text-evergreen font-semibold">Status</TableHead>
                        <TableHead className="text-right text-evergreen font-semibold">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody data-testid="reg-list-table">
                      {filtered.map((r) => (
                        <TableRow key={r.id} className="hover:bg-gold/5">
                          <TableCell className="font-serif font-bold text-cranberry whitespace-nowrap">{r.token}</TableCell>
                          <TableCell className="cell-wide">{r.church_name}{r.source === "gate" && <span className="ml-2 text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-evergreen/10 text-evergreen align-middle" title="Registered by the team at the gate QR">Gate</span>}</TableCell>
                          <TableCell className="text-sm">{r.category_name}</TableCell>
                          <TableCell className="cell-status">
                            <span className={`text-xs px-2 py-1 rounded-full ${r.status === "completed" ? "bg-evergreen/10 text-evergreen" : "bg-gold/20 text-gold"}`}>
                              {r.status === "completed" ? "Completed" : "Waiting"}
                            </span>
                          </TableCell>
                          <TableCell className="text-right space-x-1 whitespace-nowrap">
                            <Button size="icon" variant="ghost" onClick={() => printSlip(r, eventTitle)} title="Print slip" aria-label={`Print slip for ${r.token}`} data-testid={`reg-print-btn-${r.token}`}>
                              <Printer className="w-4 h-4" />
                            </Button>
                            <Button size="icon" variant="ghost" onClick={() => setEditing({ ...r })} data-testid={`reg-edit-btn-${r.token}`}>
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <Button size="icon" variant="ghost" onClick={() => setDeleting(r)} data-testid={`reg-delete-btn-${r.token}`} className="text-cranberry hover:text-cranberry hover:bg-cranberry/10">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                      {filtered.length === 0 && (
                        <TableRow><TableCell colSpan={5} className="text-center text-evergreen/50 py-8">No registrations yet</TableCell></TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </Card>
          </div>
        </main>
      </div>

      {/* Success dialog */}
      <Dialog open={!!successToken} onOpenChange={(o) => !o && setSuccessToken(null)}>
        <DialogContent className="bg-cream border-gold/40 max-w-md christmas-lights">
          <DialogHeader>
            <DialogTitle className="text-evergreen text-2xl font-serif flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-gold" />
              Registration Successful
            </DialogTitle>
          </DialogHeader>
          {successToken && (
            <div className="py-6 text-center">
              <div className="text-sm text-evergreen/60 uppercase tracking-widest mb-2">Token Number</div>
              <div className="text-[min(3.75rem,15vw)] md:text-7xl whitespace-nowrap font-serif font-black text-cranberry token-glow" data-testid="reg-success-token">
                {successToken.token}
              </div>
              <div className="mt-4 text-lg text-evergreen">{successToken.church_name}</div>
              <div className="text-sm text-evergreen/60">{successToken.category_name}</div>
            </div>
          )}
          <DialogFooter className="gap-2 sm:space-x-0">
            <Button onClick={() => printSlip(successToken, eventTitle)} variant="outline" className="w-full border-evergreen text-evergreen" data-testid="reg-success-print-btn">
              <Printer className="w-4 h-4 mr-2" /> Print Slip
            </Button>
            <Button onClick={() => setSuccessToken(null)} className="w-full bg-evergreen hover:bg-evergreenDark text-cream" data-testid="reg-success-close-btn">
              Register Another
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="bg-cream border-gold/40 max-w-md">
          <DialogHeader>
            <DialogTitle className="text-evergreen font-serif">Edit Registration</DialogTitle>
          </DialogHeader>
          {editing && (
            <div className="space-y-3">
              <div>
                <Label className="text-evergreen">Church Name</Label>
                <ChurchInput value={editing.church_name} onChange={(church_name) => setEditing({ ...editing, church_name })} extraNames={churchNames(registrations)} data-testid="reg-edit-church-input" />
              </div>
              <div>
                <Label className="text-evergreen">Category</Label>
                <Select value={editing.category_id} onValueChange={(v) => setEditing({ ...editing, category_id: v })}>
                  <SelectTrigger data-testid="reg-edit-category-select"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-evergreen">Incharge</Label>
                <Input value={editing.incharge_name} onChange={(e) => setEditing({ ...editing, incharge_name: e.target.value })} data-testid="reg-edit-incharge-input" />
              </div>
              <div>
                <Label className="text-evergreen">Mobile</Label>
                <Input value={editing.mobile} onChange={(e) => setEditing({ ...editing, mobile: e.target.value })} data-testid="reg-edit-mobile-input" />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={onUpdate} className="bg-evergreen hover:bg-evergreenDark text-cream" data-testid="reg-edit-save-btn">Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent className="bg-cream">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete registration?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove <b>{deleting?.token}</b> ({deleting?.church_name}). This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={onDelete} className="bg-cranberry text-cream hover:bg-cranberryDark" data-testid="reg-delete-confirm-btn">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
