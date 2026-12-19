import { useConnected } from "@/lib/useLive";

export default function LiveBadge({ dark = false }) {
  const connected = useConnected();
  return (
    <span
      role="status"
      data-testid="live-badge"
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
        connected ? (dark ? "bg-black/40 text-white" : "bg-evergreen/10 text-evergreen") : "bg-cranberry text-white"
      }`}
    >
      <span className={`w-2 h-2 rounded-full ${connected ? "bg-green-500" : "bg-white animate-pulse"}`} />
      {connected ? "Live" : "Reconnecting…"}
    </span>
  );
}
