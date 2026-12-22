import { useCallback, useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import api, { PANELS } from "@/lib/api";
import { useLive } from "@/lib/useLive";
import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";
import themeLogo from "@/assets/theme-logo.webp";

/**
 * Shown on a phone or tablet at the entrance. The QR code changes every minute,
 * so only someone standing here can scan a working one.
 */
export default function GateQrPage() {
  const [gate, setGate] = useState(null); // { enabled, code, next_in }
  const [qr, setQr] = useState("");
  const [left, setLeft] = useState(0);
  const timer = useRef(null);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get("/gate/code");
      setGate(data);
      if (data.enabled) {
        const url = `${window.location.origin}/join?c=${encodeURIComponent(data.code)}`;
        setQr(await QRCode.toDataURL(url, { width: 720, margin: 1, errorCorrectionLevel: "M", color: { dark: "#3D0505", light: "#ffffff" } }));
        setLeft(Math.ceil(data.next_in));
        clearTimeout(timer.current);
        timer.current = setTimeout(load, (data.next_in + 0.5) * 1000); // the next code
      }
    } catch { /* useLive tries again */ }
  }, []);

  useLive(load);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Seconds until the code changes
  useEffect(() => {
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, []);

  // Keep the screen awake where the browser allows it
  useEffect(() => {
    let lock = null;
    const ask = async () => {
      try { if (document.visibilityState === "visible" && navigator.wakeLock) lock = await navigator.wakeLock.request("screen"); } catch { /* not allowed */ }
    };
    ask();
    document.addEventListener("visibilitychange", ask);
    return () => { document.removeEventListener("visibilitychange", ask); lock?.release?.(); };
  }, []);

  return (
    <div className="min-h-screen qr-theme-bg text-cream flex flex-col items-center justify-center p-4 gap-4 text-center" data-testid="gate-qr-page">
      {gate === null && <Loader2 className="w-10 h-10 animate-spin text-gold" />}

      {gate && !gate.enabled && (
        <div className="relative max-w-sm space-y-3" data-testid="gate-qr-off">
          <p className="font-serif text-2xl font-bold">வாசல் பதிவு மூடப்பட்டுள்ளது</p>
          <p className="text-cream/80">Gate registration is off. An admin can turn it on in Admin → Settings.</p>
          <Link to={PANELS.registration} className="inline-block underline text-gold">Back to the desk</Link>
        </div>
      )}

      {gate?.enabled && (
        <>
          <img src={themeLogo} alt="" className="relative h-[min(18vw,11vh)] w-auto drop-shadow-lg" />
          <p className="relative font-serif font-bold text-gold text-[clamp(1.6rem,6vw,3rem)] leading-tight">பதிவு செய்ய scan செய்யவும்</p>
          <p className="relative text-cream/85 text-[clamp(1rem,3vw,1.4rem)]">Scan to register your team</p>
          {qr && (
            <img
              src={qr}
              alt="Registration QR code"
              className="relative bg-white rounded-xl p-3 ring-4 ring-[#E8B43A] w-[min(82vw,calc(100dvh-15rem-11vh))] h-auto"
              data-testid="gate-qr-image"
              data-code={gate.code}
            />
          )}
          <p className="relative text-cream/80 text-sm" data-testid="gate-qr-countdown">
            QR மாறும் நேரம்: {left} வினாடி · This code changes every minute
          </p>
        </>
      )}
    </div>
  );
}
