import { useEffect, useState } from "react";
import api, { apiErrorMessage } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2 } from "lucide-react";

/** Connects the Google Form's answers sheet to the registration desk. */
export default function FormLinkCard() {
  const [link, setLink] = useState({ url: "", count: 0, error: "" });
  const [url, setUrl] = useState("");
  const [saving, setSaving] = useState(false);

  const show = (data) => { setLink(data); setUrl(data.url); };
  useEffect(() => { api.get("/form-link").then(({ data }) => show(data)).catch((e) => toast.error(apiErrorMessage(e))); }, []);

  const save = async (value) => {
    setSaving(true);
    try {
      const { data } = await api.put("/form-link", { url: value.trim() });
      show(data);
      toast.success(data.url ? `Connected: ${data.count} sign-ups found` : "Google Form disconnected");
    } catch (e) { toast.error(apiErrorMessage(e)); }
    finally { setSaving(false); }
  };

  return (
    <Card className="p-4 sm:p-6 bg-white border-gold/20 shadow-md lg:col-span-2">
      <h2 className="font-serif text-2xl text-evergreen font-bold mb-1">Google Form List</h2>
      <p className="text-sm text-evergreen/60 mb-4">
        Paste the link of the form's answers sheet (Google Sheets), shared as "Anyone with the link – Viewer". Its sign-ups then appear at the registration desk and stay up to date.
      </p>
      <form className="flex flex-col sm:flex-row gap-2" onSubmit={(e) => { e.preventDefault(); save(url); }}>
        <Input value={url} onChange={(e) => setUrl(e.target.value)} aria-label="Google Sheets link" placeholder="https://docs.google.com/spreadsheets/d/…" autoComplete="off" className="bg-white border-evergreen/20" data-testid="form-link-input" />
        <Button type="submit" disabled={saving || !url.trim() || url.trim() === link.url} className="bg-evergreen hover:bg-evergreenDark text-cream" data-testid="form-link-save-btn">{saving ? "Checking…" : "Connect"}</Button>
        {link.url && <Button type="button" variant="outline" disabled={saving} onClick={() => save("")} data-testid="form-link-remove-btn">Disconnect</Button>}
      </form>
      {link.url && (
        <p className="mt-3 text-sm text-evergreen flex items-start gap-2" data-testid="form-link-status">
          {link.error
            ? <><AlertTriangle className="w-4 h-4 mt-0.5 text-goldDark shrink-0" /> {link.error}</>
            : <><CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" /> Connected: {link.count} sign-ups</>}
        </p>
      )}
    </Card>
  );
}
