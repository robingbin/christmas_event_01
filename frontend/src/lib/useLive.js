import { useEffect, useRef, useState } from "react";
import { getSocket } from "@/lib/socket";

/**
 * Loads data now, on every server update, after a reconnect (updates may have been missed),
 * and every 30 seconds as a safety net.
 */
export function useLive(load) {
  const latest = useRef(load);
  latest.current = load;

  useEffect(() => {
    const run = () => latest.current();
    run();
    const sock = getSocket();
    sock.on("update", run);
    sock.on("connect", run);
    const timer = setInterval(run, 30000);
    return () => {
      sock.off("update", run);
      sock.off("connect", run);
      clearInterval(timer);
    };
  }, []);
}

/** False once the live connection has been lost for 2 seconds. */
export function useConnected() {
  const [connected, setConnected] = useState(true);

  useEffect(() => {
    const sock = getSocket();
    let timer = null;
    const up = () => { clearTimeout(timer); timer = null; setConnected(true); };
    const down = () => { if (!timer) timer = setTimeout(() => setConnected(false), 2000); };
    sock.on("connect", up);
    sock.on("disconnect", down);
    sock.on("connect_error", down);
    if (!sock.connected) down();
    return () => {
      clearTimeout(timer);
      sock.off("connect", up);
      sock.off("disconnect", down);
      sock.off("connect_error", down);
    };
  }, []);

  return connected;
}
