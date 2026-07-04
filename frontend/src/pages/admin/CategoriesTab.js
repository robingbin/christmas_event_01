import { useEffect, useState } from "react";
import api, { apiErrorMessage } from "@/lib/api";
import { getSocket } from "@/lib/socket";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { Plus, Pencil, Trash2 } from "lucide-react";

const empty = { name: "", prefix: "", display_order: 1, active: true };

export default function CategoriesTab() {
  const [cats, setCats] = useState([]);
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [form, setForm] = useState(empty);

  const load = async () => {
    const { data } = await api.get("/categories");
    setCats(data);
  };

  useEffect(() => {
    load();
    const sock = getSocket();
    const h = () => load();
    sock.on("update", h);
    return () => sock.off("update", h);
  }, []);

  const onAdd = async () => {
    try {
      await api.post("/categories", form);
      toast.success("Category added");
      setAddOpen(false);
      setForm(empty);
    } catch (e) { toast.error(apiErrorMessage(e)); }
  };

  const onUpdate = async () => {
    try {
      await api.patch(`/categories/${editing.id}`, {
        name: editing.name,
        prefix: editing.prefix,
        display_order: Number(editing.display_order),
        active: editing.active,
      });
      toast.success("Updated");
      setEditing(null);
    } catch (e) { toast.error(apiErrorMessage(e)); }
  };

  const toggleActive = async (c) => {
    try {
      await api.patch(`/categories/${c.id}`, { active: !c.active });
    } catch (e) { toast.error(apiErrorMessage(e)); }
  };

  const onDelete = async () => {
    try {
      await api.delete(`/categories/${deleting.id}`);
      toast.success("Deleted");
      setDeleting(null);
    } catch (e) { toast.error(apiErrorMessage(e)); }
  };

  return (
    <Card className="p-6 bg-white border-gold/20 shadow-md">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-serif text-2xl text-evergreen font-bold">Categories</h2>
        <Button onClick={() => { setForm(empty); setAddOpen(true); }} className="bg-evergreen hover:bg-evergreenDark text-cream" data-testid="cat-add-btn">
          <Plus className="w-4 h-4 mr-1" /> Add Category
        </Button>
      </div>
      <Table>
        <TableHeader className="bg-evergreen/5">
          <TableRow>
            <TableHead className="text-evergreen font-semibold">Name</TableHead>
            <TableHead className="text-evergreen font-semibold">Prefix</TableHead>
            <TableHead className="text-evergreen font-semibold">Order</TableHead>
            <TableHead className="text-evergreen font-semibold">Active</TableHead>
            <TableHead className="text-right text-evergreen font-semibold">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody data-testid="cat-table">
          {cats.map((c) => (
            <TableRow key={c.id}>
              <TableCell className="font-medium">{c.name}</TableCell>
              <TableCell className="font-serif font-bold text-cranberry">{c.prefix}</TableCell>
              <TableCell>{c.display_order}</TableCell>
              <TableCell>
                <Switch checked={c.active} onCheckedChange={() => toggleActive(c)} data-testid={`cat-active-switch-${c.prefix}`} />
              </TableCell>
              <TableCell className="text-right space-x-1">
                <Button size="icon" variant="ghost" onClick={() => setEditing({ ...c })} data-testid={`cat-edit-btn-${c.prefix}`}><Pencil className="w-4 h-4" /></Button>
                <Button size="icon" variant="ghost" onClick={() => setDeleting(c)} className="text-cranberry hover:bg-cranberry/10" data-testid={`cat-delete-btn-${c.prefix}`}><Trash2 className="w-4 h-4" /></Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="bg-cream max-w-md">
          <DialogHeader><DialogTitle className="text-evergreen font-serif">New Category</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label className="text-evergreen">Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} data-testid="cat-add-name-input" /></div>
            <div><Label className="text-evergreen">Prefix (uppercase, e.g., KAS)</Label><Input value={form.prefix} onChange={(e) => setForm({ ...form, prefix: e.target.value.toUpperCase() })} data-testid="cat-add-prefix-input" /></div>
            <div><Label className="text-evergreen">Display Order</Label><Input type="number" value={form.display_order} onChange={(e) => setForm({ ...form, display_order: Number(e.target.value) })} data-testid="cat-add-order-input" /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button onClick={onAdd} disabled={!form.name || !form.prefix} className="bg-evergreen text-cream hover:bg-evergreenDark" data-testid="cat-add-save-btn">Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="bg-cream max-w-md">
          <DialogHeader><DialogTitle className="text-evergreen font-serif">Edit Category</DialogTitle></DialogHeader>
          {editing && (
            <div className="space-y-3">
              <div><Label className="text-evergreen">Name</Label><Input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></div>
              <div><Label className="text-evergreen">Prefix</Label><Input value={editing.prefix} onChange={(e) => setEditing({ ...editing, prefix: e.target.value.toUpperCase() })} /></div>
              <div><Label className="text-evergreen">Display Order</Label><Input type="number" value={editing.display_order} onChange={(e) => setEditing({ ...editing, display_order: Number(e.target.value) })} /></div>
              <div className="flex items-center gap-2"><Switch checked={editing.active} onCheckedChange={(v) => setEditing({ ...editing, active: v })} /><Label className="text-evergreen">Active</Label></div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={onUpdate} className="bg-evergreen text-cream hover:bg-evergreenDark" data-testid="cat-edit-save-btn">Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent className="bg-cream">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete category &quot;{deleting?.name}&quot;?</AlertDialogTitle>
            <AlertDialogDescription>This cannot be undone. Categories in use cannot be deleted.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={onDelete} className="bg-cranberry text-cream hover:bg-cranberryDark" data-testid="cat-delete-confirm-btn">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
