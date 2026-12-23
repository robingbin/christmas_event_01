import { useEffect } from "react";

/** Keeps the screen awake where the browser allows it. */
export function useWakeLock() {
  useEffect(() => {
    let lock = null;
    const ask = async () => {
      try { if (document.visibilityState === "visible" && navigator.wakeLock) lock = await navigator.wakeLock.request("screen"); } catch { /* not allowed */ }
    };
    ask();
    document.addEventListener("visibilitychange", ask);
    return () => { document.removeEventListener("visibilitychange", ask); lock?.release?.(); };
  }, []);
}
