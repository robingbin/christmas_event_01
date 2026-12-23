import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { apiErrorMessage, PANELS } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { QrCode } from "lucide-react";

/** Turns self-registration at the entrance on or off. */
export default function GateCard() {
  const [enabled, setEnabled] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => { api.get("/gate").then(({ data }) => setEnabled(data.enabled)).catch((e) => toast.error(apiErrorMessage(e))); }, []);

  const change = async (on) => {
    setSaving(true);
    try {
      const { data } = await api.put("/gate", { enabled: on });
      setEnabled(data.enabled);
      toast.success(data.enabled ? "Gate registration is on" : "Gate registration is off");
    } catch (e) { toast.error(apiErrorMessage(e)); }
    finally { setSaving(false); }
  };

  return (
    <Card className="p-4 sm:p-6 bg-white border-gold/20 shadow-md lg:col-span-2" data-testid="gate-card">
      <h2 className="font-serif text-2xl text-evergreen font-bold mb-1">Gate Registration (QR)</h2>
      <p className="text-sm text-evergreen/60 mb-4">
        Teams scan a QR code at the entrance and get their token on their own phone. The code changes every minute, so it only works for someone standing there.
        One team gets one token per category. Turn it off when registration closes.
      </p>
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-center gap-3">
          <Switch id="gate-switch" checked={!!enabled} disabled={enabled === null || saving} onCheckedChange={change} data-testid="gate-switch" />
          <Label htmlFor="gate-switch" className="text-evergreen font-medium">{enabled ? "On – teams can register at the gate" : "Off"}</Label>
        </div>
        <Link to={`${PANELS.registration}/gate`} target="_blank" className="sm:ml-auto">
          <Button variant="outline" className="border-evergreen/20 text-evergreen" data-testid="gate-open-screen">
            <QrCode className="w-4 h-4 mr-1" /> Open the gate QR screen
          </Button>
        </Link>
      </div>
      <p className="text-xs text-evergreen/60 mt-3">
        Open the gate QR screen on a phone or tablet at the entrance (logged in as registration or admin) and keep it on charge.
        Each team gets its token at once, and joins the queue when the desk presses வந்தாச்சு in the Registration panel.
        Turning the switch off and on again makes every older QR and half-filled form stop working.
      </p>
    </Card>
  );
}
