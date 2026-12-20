import { useEffect, useState } from "react";
import api, { apiErrorMessage } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { Plus, Key, Trash2 } from "lucide-react";

export default function UsersTab() {
  const [users, setUsers] = useState([]);
  const [addOpen, setAddOpen] = useState(false);
  const [reset, setReset] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [form, setForm] = useState({ username: "", password: "", role: "registration" });
  const [newPwd, setNewPwd] = useState("");

  const load = async () => {
    const { data } = await api.get("/users");
    setUsers(data);
  };
  useEffect(() => { load(); }, []);

  const onAdd = async () => {
    try {
      await api.post("/users", form);
      toast.success("User created");
      setAddOpen(false);
      setForm({ username: "", password: "", role: "registration" });
      load();
    } catch (e) { toast.error(apiErrorMessage(e)); }
  };

  const toggleActive = async (u) => {
    try {
      await api.patch(`/users/${u.id}`, { active: !u.active });
      load();
    } catch (e) { toast.error(apiErrorMessage(e)); }
  };

  const onReset = async () => {
    try {
      await api.patch(`/users/${reset.id}`, { password: newPwd });
      toast.success("Password reset");
      setReset(null);
      setNewPwd("");
    } catch (e) { toast.error(apiErrorMessage(e)); }
  };

  const onDelete = async () => {
    try {
      await api.delete(`/users/${deleting.id}`);
      toast.success("Deleted");
      setDeleting(null);
      load();
    } catch (e) { toast.error(apiErrorMessage(e)); }
  };

  return (
    <Card className="p-4 sm:p-6 bg-white border-gold/20 shadow-md">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-serif text-2xl text-evergreen font-bold">Users</h2>
        <Button onClick={() => setAddOpen(true)} className="bg-evergreen hover:bg-evergreenDark text-cream" data-testid="user-add-btn">
          <Plus className="w-4 h-4 mr-1" /> Add User
        </Button>
      </div>
      <Table className="compact-table">
        <TableHeader className="bg-evergreen/5">
          <TableRow>
            <TableHead className="text-evergreen font-semibold">Username</TableHead>
            <TableHead className="text-evergreen font-semibold">Role</TableHead>
            <TableHead className="text-evergreen font-semibold">Active</TableHead>
            <TableHead className="text-right text-evergreen font-semibold">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody data-testid="user-table">
          {users.map((u) => (
            <TableRow key={u.id}>
              <TableCell className="font-medium">{u.username}</TableCell>
              <TableCell><span className="capitalize px-2 py-0.5 rounded-full text-xs bg-gold/20 text-gold">{u.role}</span></TableCell>
              <TableCell><Switch checked={u.active} onCheckedChange={() => toggleActive(u)} data-testid={`user-active-switch-${u.username}`} /></TableCell>
              <TableCell className="text-right space-x-1">
                <Button size="icon" variant="ghost" onClick={() => { setReset(u); setNewPwd(""); }} data-testid={`user-reset-btn-${u.username}`}><Key className="w-4 h-4" /></Button>
                <Button size="icon" variant="ghost" onClick={() => setDeleting(u)} className="text-cranberry hover:bg-cranberry/10" data-testid={`user-delete-btn-${u.username}`}><Trash2 className="w-4 h-4" /></Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="bg-cream max-w-md">
          <DialogHeader><DialogTitle className="text-evergreen font-serif">New User</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label className="text-evergreen">Username</Label><Input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} data-testid="user-add-username-input" /></div>
            <div><Label className="text-evergreen">Password</Label><Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} data-testid="user-add-password-input" /></div>
            <div>
              <Label className="text-evergreen">Role</Label>
              <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v })}>
                <SelectTrigger data-testid="user-add-role-select"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="registration">Registration Team</SelectItem>
                  <SelectItem value="judge">Judge</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button onClick={onAdd} disabled={!form.username || !form.password} className="bg-evergreen text-cream hover:bg-evergreenDark" data-testid="user-add-save-btn">Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!reset} onOpenChange={(o) => !o && setReset(null)}>
        <DialogContent className="bg-cream max-w-md">
          <DialogHeader><DialogTitle className="text-evergreen font-serif">Reset password: {reset?.username}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Label className="text-evergreen">New Password</Label>
            <Input type="password" value={newPwd} onChange={(e) => setNewPwd(e.target.value)} data-testid="user-reset-password-input" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReset(null)}>Cancel</Button>
            <Button onClick={onReset} disabled={!newPwd} className="bg-evergreen text-cream hover:bg-evergreenDark" data-testid="user-reset-save-btn">Reset</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent className="bg-cream">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete user &quot;{deleting?.username}&quot;?</AlertDialogTitle>
            <AlertDialogDescription>The user will no longer be able to sign in.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={onDelete} className="bg-cranberry text-cream hover:bg-cranberryDark" data-testid="user-delete-confirm-btn">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
