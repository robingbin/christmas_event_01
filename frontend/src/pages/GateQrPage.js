import { useCallback, useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import api, { PANELS } from "@/lib/api";
import { useLive } from "@/lib/useLive";
import { useWakeLock } from "@/lib/useWakeLock";
import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { QrBackdrop, QrPoster } from "@/components/QrScene";
import themeLogo from "@/assets/theme-logo.webp";

/**
 * Shown on a phone or tablet at the entrance. The QR code changes every 30 seconds,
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
        setQr(await QRCode.toDataURL(url, { width: 720, margin: 1, errorCorrectionLevel: "M", color: { dark: "#000000", light: "#ffffff" } }));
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

  useWakeLock();

  return (
    <div className="qr-theme-bg qr-gate text-cream text-center" data-testid="gate-qr-page">
      <QrBackdrop />
      <main className="qr-gate-main">
        <img src={themeLogo} alt="5வது ஆண்டு மாபெரும் களியல் கோலாட்டம் மற்றும் வானத்தின் கீதங்கள் 2026" className="qr-badge" />

        <div className="qr-center">
          <p className="qr-heading qr-host">சொத்தவிளை C.S.I. திருச்சபை</p>
          <p className="qr-host-sub">திருச்சபை மக்களும் வாலிபர்களும் இணைந்து நடத்தும்</p>

          <div className="qr-action">
          {gate === null && <Loader2 className="w-10 h-10 animate-spin text-[#FFCF5C]" />}

          {gate && !gate.enabled && (
            <div className="max-w-sm px-4 space-y-3" data-testid="gate-qr-off">
              <p className="qr-heading text-2xl">வாசல் பதிவு மூடப்பட்டுள்ளது</p>
              <p className="text-cream/85">Gate registration is off. An admin can turn it on in Admin → Settings.</p>
              <Link to={PANELS.registration} className="inline-block underline text-[#FFCF5C]">Back to the desk</Link>
            </div>
          )}

          {gate?.enabled && (
            <>
              <h1 className="qr-heading">பதிவுக்கு ஸ்கேன் செய்யவும்</h1>
              <p className="qr-en">Scan to register your team</p>
              {qr && (
                <div className="qr-card">
                  <img src={qr} alt="Registration QR code" data-testid="gate-qr-image" data-code={gate.code} />
                </div>
              )}
              <div className="qr-timer" data-testid="gate-qr-countdown">
                <p className="tabular-nums">புதிய QR இன்னும் <b>{left}</b> வினாடிகளில்</p>
                <div className="qr-bar" aria-hidden="true"><span style={{ transform: `scaleX(${Math.min(1, left / 30)})` }} /></div>
              </div>
            </>
          )}
          </div>
        </div>

        <QrPoster />
      </main>
    </div>
  );
}
