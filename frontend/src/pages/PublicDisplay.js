import { useEffect, useState } from "react";
import api from "@/lib/api";
import { getSocket } from "@/lib/socket";
import SnowLayer from "@/components/SnowLayer";
import { Sparkles, Star, Bell, Gift, Users, Hourglass, CheckCircle2, Clock, TreePine, Church } from "lucide-react";

/* ================= Live Clock ================= */
function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

function LiveClock() {
  const now = useNow();
  const time = now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
  const date = now.toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });
  return (
    <div className="flex items-center gap-3">
      <div className="w-14 h-14 md:w-16 md:h-16 rounded-full bg-gradient-to-br from-[#F5D678] to-[#B8860B] flex items-center justify-center shadow-lg border-2 border-gold/60 flex-shrink-0">
        <Clock className="w-7 h-7 md:w-8 md:h-8 text-evergreenDark" strokeWidth={2.5} />
      </div>
      <div className="leading-tight">
        <div className="text-gold text-3xl md:text-4xl font-serif font-black tracking-wide" data-testid="public-live-time">{time}</div>
        <div className="text-cream/90 text-sm md:text-base font-semibold" data-testid="public-live-date">{date}</div>
      </div>
    </div>
  );
}

/* ================= Garland (top decoration) ================= */
function Garland() {
  const items = Array.from({ length: 24 });
  return (
    <div className="pointer-events-none absolute top-0 left-0 right-0 h-16 md:h-20 overflow-hidden z-[5]">
      <div className="flex items-center justify-between px-2 md:px-6 pt-1">
        {items.map((_, i) => {
          const kind = i % 4;
          return (
            <div key={i} className="flex flex-col items-center">
              <div
                className="w-4 h-4 md:w-5 md:h-5 rounded-full animate-twinkle"
                style={{
                  background: kind === 0 ? "#D4AF37" : kind === 1 ? "#9E1B22" : kind === 2 ? "#FDFBF7" : "#0B3B24",
                  boxShadow: `0 0 12px ${kind === 0 ? "#D4AF37" : kind === 1 ? "#9E1B22" : kind === 2 ? "#FDFBF7" : "#0B3B24"}aa`,
                  animationDelay: `${i * 0.1}s`,
                }}
              />
              <div className="w-[2px] h-2 md:h-3 bg-evergreen/60" />
            </div>
          );
        })}
      </div>
      {/* Garland rope */}
      <div className="absolute top-6 md:top-8 left-0 right-0 h-1 bg-gradient-to-r from-evergreen via-gold/40 to-evergreen opacity-70" />
    </div>
  );
}

/* ================= Now Performing Card ================= */
function NowCard({ reg }) {
  return (
    <div className="rounded-3xl overflow-hidden shadow-2xl relative animate-fade-in-up" data-testid="public-now-performing-card">
      {/* Red banner header */}
      <div
        className="relative py-3 md:py-4 text-center"
        style={{
          background: "linear-gradient(180deg, #C41E28 0%, #9E1B22 50%, #7A151A 100%)",
          boxShadow: "inset 0 -3px 0 #D4AF37, 0 4px 12px rgba(0,0,0,0.35)",
        }}
      >
        <Sparkles className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gold animate-twinkle" />
        <Sparkles className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gold animate-twinkle" style={{ animationDelay: "0.4s" }} />
        <h2 className="font-serif font-black text-white text-2xl md:text-3xl lg:text-4xl uppercase tracking-widest" style={{ textShadow: "0 2px 6px rgba(0,0,0,0.5)" }}>
          Now Performing
        </h2>
      </div>
      {/* White body */}
      <div className="bg-white p-6 md:p-8 text-center min-h-[300px] flex flex-col justify-center">
        {reg ? (
          <>
            <div
              className="font-serif font-black leading-[0.9] tracking-tight whitespace-nowrap text-[15vw] md:text-[7rem] lg:text-[9rem]"
              style={{ color: "#9E1B22", textShadow: "3px 3px 0 rgba(212,175,55,0.25)" }}
              data-testid="public-now-performing-token"
            >
              {reg.token}
            </div>
            <div className="flex items-center justify-center gap-2 my-3">
              <Star className="w-4 h-4 fill-gold text-gold" />
              <Star className="w-5 h-5 fill-gold text-gold" />
              <Star className="w-4 h-4 fill-gold text-gold" />
            </div>
            <div
              className="font-serif font-black text-3xl md:text-4xl lg:text-5xl leading-tight px-2"
              style={{ color: "#0B3B24" }}
              data-testid="public-now-performing-church"
            >
              {reg.church_name}
            </div>
            <div className="font-sans font-semibold text-xl md:text-2xl lg:text-3xl mt-2" style={{ color: "#0B3B24" }} data-testid="public-now-performing-category">
              {reg.category_name}
            </div>
          </>
        ) : (
          <div className="text-evergreen/60 italic text-2xl py-8">— Waiting for participant —</div>
        )}
      </div>
    </div>
  );
}

/* ================= Next Card ================= */
function NextCard({ reg }) {
  return (
    <div className="rounded-3xl overflow-hidden shadow-2xl relative animate-fade-in-up" data-testid="public-next-card">
      <div
        className="relative py-2.5 md:py-3 text-center"
        style={{
          background: "linear-gradient(180deg, #135A3A 0%, #0B3B24 50%, #072818 100%)",
          boxShadow: "inset 0 -3px 0 #D4AF37, 0 4px 12px rgba(0,0,0,0.35)",
        }}
      >
        <Sparkles className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gold animate-twinkle" />
        <Sparkles className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gold animate-twinkle" style={{ animationDelay: "0.4s" }} />
        <h2 className="font-serif font-black text-white text-xl md:text-2xl lg:text-3xl uppercase tracking-widest" style={{ textShadow: "0 2px 6px rgba(0,0,0,0.5)" }}>
          Next
        </h2>
      </div>
      <div className="bg-cream/95 p-5 md:p-6 text-center min-h-[220px] flex flex-col justify-center">
        {reg ? (
          <>
            <div
              className="font-serif font-black leading-[0.9] tracking-tight whitespace-nowrap text-[12vw] md:text-[5.5rem] lg:text-[7rem]"
              style={{ color: "#0B3B24", textShadow: "3px 3px 0 rgba(212,175,55,0.25)" }}
              data-testid="public-next-token"
            >
              {reg.token}
            </div>
            <div className="flex items-center justify-center gap-1.5 my-2">
              <Star className="w-3 h-3 fill-gold text-gold" />
              <Star className="w-4 h-4 fill-gold text-gold" />
              <Star className="w-3 h-3 fill-gold text-gold" />
            </div>
            <div className="font-serif font-black text-2xl md:text-3xl lg:text-4xl" style={{ color: "#0B3B24" }} data-testid="public-next-church">
              {reg.church_name}
            </div>
            <div className="font-sans font-semibold text-lg md:text-xl lg:text-2xl mt-1" style={{ color: "#0B3B24" }} data-testid="public-next-category">
              {reg.category_name}
            </div>
          </>
        ) : (
          <div className="text-evergreen/60 italic text-xl py-4">— No next participant —</div>
        )}
      </div>
    </div>
  );
}

/* ================= Waiting Table ================= */
function WaitingTable({ waiting }) {
  return (
    <div className="rounded-3xl overflow-hidden shadow-2xl relative flex flex-col animate-fade-in-up h-full" data-testid="public-waiting-card">
      <div
        className="relative py-3 md:py-4 text-center"
        style={{
          background: "linear-gradient(180deg, #135A3A 0%, #0B3B24 55%, #072818 100%)",
          boxShadow: "inset 0 -3px 0 #D4AF37, 0 4px 12px rgba(0,0,0,0.35)",
        }}
      >
        <Sparkles className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-gold animate-twinkle" />
        <Sparkles className="absolute left-16 top-1/2 -translate-y-1/2 w-4 h-4 text-gold animate-twinkle" style={{ animationDelay: "0.3s" }} />
        <Sparkles className="absolute right-6 top-1/2 -translate-y-1/2 w-5 h-5 text-gold animate-twinkle" style={{ animationDelay: "0.6s" }} />
        <Sparkles className="absolute right-16 top-1/2 -translate-y-1/2 w-4 h-4 text-gold animate-twinkle" style={{ animationDelay: "0.9s" }} />
        <h2 className="font-serif font-black text-white text-2xl md:text-3xl lg:text-4xl uppercase tracking-[0.3em]" style={{ textShadow: "0 2px 6px rgba(0,0,0,0.5)" }}>
          Waiting
        </h2>
      </div>
      {/* Table header row */}
      <div
        className="grid grid-cols-[1fr_1.6fr_1.4fr_0.9fr] gap-2 py-3 px-4 text-white uppercase text-xs md:text-sm font-bold tracking-wider"
        style={{ background: "linear-gradient(180deg, #1D3D82 0%, #0F2560 100%)" }}
      >
        <div>Token No</div>
        <div>Church Name</div>
        <div>Category</div>
        <div className="text-center">Status</div>
      </div>
      {/* Body */}
      <div className="flex-1 bg-white overflow-hidden">
        {waiting.length === 0 ? (
          <div className="p-10 text-center text-evergreen/50 italic text-lg">No one in queue</div>
        ) : (
          <ul className="divide-y divide-evergreen/10" data-testid="public-waiting-list">
            {waiting.map((r) => (
              <li
                key={r.id}
                className="grid grid-cols-[1fr_1.6fr_1.4fr_0.9fr] gap-2 items-center py-3 md:py-4 px-4 hover:bg-gold/5 transition-colors"
              >
                <div className="font-serif font-bold text-lg md:text-2xl" style={{ color: "#0B3B24" }}>{r.token}</div>
                <div className="text-base md:text-xl font-semibold" style={{ color: "#1A2B22" }}>{r.church_name}</div>
                <div className="text-sm md:text-lg" style={{ color: "#1A2B22" }}>{r.category_name}</div>
                <div className="flex justify-center">
                  <span className="inline-block rounded-full px-3 py-1 text-xs md:text-sm font-semibold" style={{ background: "#DBEAFE", color: "#1E40AF", border: "1px solid #93C5FD" }}>
                    Waiting
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/* ================= Stats Bar ================= */
function StatsBar({ total, waiting, completed }) {
  const Stat = ({ icon: Icon, label, value, color, testId }) => (
    <div className="flex items-center gap-3" data-testid={testId}>
      <div className="w-14 h-14 md:w-16 md:h-16 rounded-full flex items-center justify-center shadow-lg border-2 border-white/20 flex-shrink-0" style={{ background: color }}>
        <Icon className="w-7 h-7 md:w-8 md:h-8 text-white" strokeWidth={2.5} />
      </div>
      <div className="leading-tight">
        <div className="text-cream/80 uppercase text-xs md:text-sm font-bold tracking-widest">{label}</div>
        <div className="text-white text-3xl md:text-4xl font-serif font-black">{value}</div>
      </div>
    </div>
  );

  return (
    <div
      className="rounded-2xl p-4 md:p-5 border-2 border-gold shadow-2xl backdrop-blur-md"
      style={{
        background: "linear-gradient(180deg, rgba(11,59,36,0.85) 0%, rgba(7,40,24,0.9) 100%)",
        boxShadow: "0 0 30px rgba(212,175,55,0.35), 0 12px 40px rgba(0,0,0,0.5)",
      }}
    >
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 items-center">
        <Stat icon={Users} label="Total" value={total} color="linear-gradient(135deg,#E85D5D,#9E1B22)" testId="stat-total-live" />
        <Stat icon={Hourglass} label="Waiting" value={waiting} color="linear-gradient(135deg,#3B82F6,#1E40AF)" testId="stat-waiting-live" />
        <Stat icon={CheckCircle2} label="Completed" value={completed} color="linear-gradient(135deg,#22C55E,#15803D)" testId="stat-completed-live" />
        <LiveClock />
      </div>
    </div>
  );
}

/* ================= Public Display Page ================= */
export default function PublicDisplay() {
  const [state, setState] = useState({ settings: {}, now: null, next: null, waiting: [], completed: [] });

  const loadState = async () => {
    try {
      const { data } = await api.get("/public/state");
      setState(data);
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    // Add class + hide the platform badge on the public display
    document.body.classList.add("public-display");
    const badge = document.getElementById("emergent-badge");
    if (badge) badge.style.setProperty("display", "none", "important");
    loadState();
    const sock = getSocket();
    const handler = () => loadState();
    sock.on("update", handler);
    sock.on("connect", handler);
    return () => {
      document.body.classList.remove("public-display");
      const b = document.getElementById("emergent-badge");
      if (b) b.style.removeProperty("display");
      sock.off("update", handler);
      sock.off("connect", handler);
    };
  }, []);

  const title = state.settings?.event_title || "";
  const allWaiting = [
    ...(state.next ? [state.next] : []),
    ...state.waiting,
  ];

  return (
    <div className="min-h-screen festive-bg text-cream relative overflow-x-hidden">
      <SnowLayer count={50} color="#FDFBF7" />
      <Garland />

      {/* Left decorative — Christmas Tree */}
      <div className="pointer-events-none hidden lg:block absolute left-2 top-24 z-[3] opacity-70">
        <TreePine className="w-40 xl:w-56 h-auto text-evergreen" style={{ filter: "drop-shadow(0 0 20px rgba(212,175,55,0.3))" }} />
      </div>
      {/* Right decorative — Church */}
      <div className="pointer-events-none hidden lg:block absolute right-2 top-32 z-[3] opacity-60">
        <Church className="w-32 xl:w-44 h-auto text-cream/80" style={{ filter: "drop-shadow(0 0 20px rgba(212,175,55,0.35))" }} />
      </div>
      {/* Bottom-left gifts */}
      <div className="pointer-events-none hidden md:block absolute left-3 bottom-16 z-[3] flex gap-2">
        <Gift className="w-16 h-16 text-cranberry fill-cranberry/70" style={{ filter: "drop-shadow(0 0 12px rgba(158,27,34,0.6))" }} />
        <Gift className="w-14 h-14 text-gold fill-gold/60 ml-1 -mt-2" style={{ filter: "drop-shadow(0 0 12px rgba(212,175,55,0.6))" }} />
      </div>
      <div className="pointer-events-none hidden md:block absolute right-3 bottom-16 z-[3] flex gap-2">
        <Gift className="w-14 h-14 text-gold fill-gold/60" style={{ filter: "drop-shadow(0 0 12px rgba(212,175,55,0.6))" }} />
        <Gift className="w-16 h-16 text-cranberry fill-cranberry/70 ml-1 -mt-2" style={{ filter: "drop-shadow(0 0 12px rgba(158,27,34,0.6))" }} />
      </div>

      <div className="relative z-10 pt-16 md:pt-20 pb-6 px-4 md:px-10 lg:px-16 max-w-[1800px] mx-auto">
        {/* Title Banner (editable in Admin → Settings) */}
        <div className="flex justify-center mb-6 md:mb-8">
          <div className="title-banner rounded-3xl px-6 md:px-14 py-4 md:py-6 text-center max-w-4xl relative">
            <h1
              className="font-serif font-black leading-snug text-2xl md:text-3xl lg:text-4xl xl:text-5xl"
              style={{
                fontFamily: '"Noto Sans Tamil", "Playfair Display", serif',
                color: "#7A151A",
                textShadow: "0 1px 2px rgba(255,255,255,0.5)",
              }}
              data-testid="public-event-title"
            >
              {title}
            </h1>
            {/* Bottom ornament */}
            <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-gradient-to-br from-gold to-goldDark border-2 border-cream flex items-center justify-center shadow-md">
              <Star className="w-4 h-4 fill-white text-white" />
            </div>
          </div>
        </div>

        {/* Main grid */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.35fr)] gap-6 md:gap-8">
          {/* Left column: Now + Next */}
          <div className="flex flex-col gap-6">
            <NowCard reg={state.now} />
            <NextCard reg={state.next} />
          </div>

          {/* Right column: Waiting */}
          <div>
            <WaitingTable waiting={allWaiting} />
          </div>
        </div>

        {/* Stats + Live Clock */}
        <div className="mt-6 md:mt-8">
          <StatsBar
            total={(state.now ? 1 : 0) + (state.next ? 1 : 0) + state.waiting.length + state.completed.length}
            waiting={(state.now ? 1 : 0) + (state.next ? 1 : 0) + state.waiting.length}
            completed={state.completed.length}
          />
        </div>

        {/* Footer message */}
        <div className="mt-5 text-center">
          <div className="inline-flex items-center gap-3 text-cream">
            <Bell className="w-5 h-5 text-cranberry" />
            <span className="font-serif italic font-semibold text-xl md:text-2xl" style={{ textShadow: "0 0 12px rgba(212,175,55,0.5)" }}>
              Merry Christmas &amp; Happy New Year
            </span>
            <Bell className="w-5 h-5 text-cranberry" style={{ animationDelay: "0.4s" }} />
          </div>
        </div>
      </div>
    </div>
  );
}
