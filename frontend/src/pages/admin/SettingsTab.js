import { useEffect, useState } from "react";
import api, { getToken, apiErrorMessage, API_BASE } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import FormLinkCard from "./FormLinkCard";
import GateCard from "./GateCard";
import { toast } from "sonner";
import { Save, Download, RotateCcw, Image as ImageIcon } from "lucide-react";

export default function SettingsTab({ onReset }) {
  const [settings, setSettings] = useState({ event_title: "", logo_url: "", banner_url: "" });
  const [announcement, setAnnouncement] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const load = async () => {
    const { data } = await api.get("/settings");
    setSettings({
      event_title: data.event_title || "",
      logo_url: data.logo_url || "",
      banner_url: data.banner_url || "",
    });
    setAnnouncement(data.announcement || "");
  };
  useEffect(() => { load(); }, []);

  const onSave = async () => {
    setSaving(true);
    try {
      await api.patch("/settings", settings);
      toast.success("Settings updated");
    } catch (e) { toast.error(apiErrorMessage(e)); }
    finally { setSaving(false); }
  };

  const saveAnnouncement = async (text) => {
    try {
      await api.patch("/settings", { announcement: text.trim() });
      setAnnouncement(text.trim());
      toast.success(text.trim() ? "Announcement is on the display" : "Announcement removed");
    } catch (e) { toast.error(apiErrorMessage(e)); }
  };

  const onExport = async () => {
    try {
      const token = getToken("admin");
      const res = await fetch(`${API_BASE}/export/csv`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `registrations_${new Date().toISOString().slice(0, 19)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success("CSV downloaded");
    } catch (e) { toast.error(e.message); }
  };

  const doReset = async () => {
    try {
      await api.post("/reset-event");
      toast.success("Event reset — token counters restart from 001");
      setConfirmReset(false);
      onReset?.();
    } catch (e) { toast.error(apiErrorMessage(e)); }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Announcement */}
      <Card className="p-4 sm:p-6 bg-white border-gold/20 shadow-md lg:col-span-2">
        <h2 className="font-serif text-2xl text-evergreen font-bold mb-1">Announcement</h2>
        <p className="text-sm text-evergreen/60 mb-4">Shows a message on the public display straight away, for example a lunch break.</p>
        <form className="flex flex-col sm:flex-row gap-2" onSubmit={(e) => { e.preventDefault(); saveAnnouncement(announcement); }}>
          <Input
            value={announcement}
            onChange={(e) => setAnnouncement(e.target.value)}
            maxLength={200}
            aria-label="Announcement"
            placeholder="e.g., மதிய உணவு இடைவேளை – 2:00 மணிக்கு தொடரும்"
            className="bg-white border-evergreen/20"
            data-testid="settings-announcement-input"
          />
          <Button type="submit" disabled={!announcement.trim()} className="bg-evergreen hover:bg-evergreenDark text-cream" data-testid="settings-announcement-show-btn">Show</Button>
          <Button type="button" variant="outline" onClick={() => saveAnnouncement("")} data-testid="settings-announcement-clear-btn">Remove</Button>
        </form>
      </Card>

      <FormLinkCard />

      <GateCard />

      {/* Event title & branding */}
      <Card className="p-4 sm:p-6 bg-white border-gold/20 shadow-md">
        <h2 className="font-serif text-2xl text-evergreen font-bold mb-4">Event Branding</h2>
        <div className="space-y-4">
          <div>
            <Label className="text-evergreen">Event Title (first line large, other lines smaller in red)</Label>
            <Textarea
              value={settings.event_title}
              onChange={(e) => setSettings({ ...settings, event_title: e.target.value })}
              rows={4}
              className="bg-white border-evergreen/20"
              data-testid="settings-title-input"
              style={{ fontFamily: '"Noto Sans Tamil", "Playfair Display", serif' }}
            />
          </div>
          <div>
            <Label className="text-evergreen">Church Logo URL (shown beside the title)</Label>
            <Input value={settings.logo_url} onChange={(e) => setSettings({ ...settings, logo_url: e.target.value })} placeholder="https://…" data-testid="settings-logo-input" />
            {settings.logo_url && (
              <div className="mt-2 flex items-center gap-2 text-xs text-evergreen/60">
                <ImageIcon className="w-4 h-4" />
                <img src={settings.logo_url} alt="logo preview" className="w-16 h-16 rounded-full object-cover border border-gold/40" onError={(e) => (e.target.style.display = 'none')} />
              </div>
            )}
          </div>
          <div>
            <Label className="text-evergreen">Background Image URL (replaces the Christmas background)</Label>
            <Input value={settings.banner_url} onChange={(e) => setSettings({ ...settings, banner_url: e.target.value })} placeholder="https://…" data-testid="settings-banner-input" />
          </div>
          <Button onClick={onSave} disabled={saving} className="w-full bg-evergreen hover:bg-evergreenDark text-cream" data-testid="settings-save-btn">
            <Save className="w-4 h-4 mr-2" /> {saving ? "Saving…" : "Save Settings"}
          </Button>
        </div>
      </Card>

      {/* Export & Reset */}
      <Card className="p-4 sm:p-6 bg-white border-gold/20 shadow-md space-y-6">
        <div>
          <h2 className="font-serif text-2xl text-evergreen font-bold mb-2">Data Export</h2>
          <p className="text-sm text-evergreen/60 mb-4">Download the complete registration list as a CSV file.</p>
          <Button onClick={onExport} variant="outline" className="w-full border-evergreen text-evergreen hover:bg-evergreen/5" data-testid="settings-export-btn">
            <Download className="w-4 h-4 mr-2" /> Export CSV
          </Button>
        </div>

        <div className="pt-6 border-t border-cranberry/20">
          <h2 className="font-serif text-2xl text-cranberry font-bold mb-2">Danger Zone</h2>
          <p className="text-sm text-evergreen/60 mb-4">
            Starts a new event. All registrations, waiting list, and completed list will be cleared. Token numbers reset to 001. Users, categories, settings and the Google Form list are kept.
          </p>
          <Button onClick={() => setConfirmReset(true)} variant="outline" className="w-full border-cranberry text-cranberry hover:bg-cranberry/10" data-testid="settings-reset-btn">
            <RotateCcw className="w-4 h-4 mr-2" /> Start New Event
          </Button>
        </div>
      </Card>

      <AlertDialog open={confirmReset} onOpenChange={setConfirmReset}>
        <AlertDialogContent className="bg-cream">
          <AlertDialogHeader>
            <AlertDialogTitle>Start New Event?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete all registrations (waiting + completed). Categories, users and settings will remain. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={doReset} className="bg-cranberry text-cream hover:bg-cranberryDark" data-testid="settings-reset-confirm-btn">Yes, Reset Event</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
