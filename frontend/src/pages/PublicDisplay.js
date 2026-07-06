import { useEffect, useState, useRef } from "react";
import api from "@/lib/api";
import { getSocket } from "@/lib/socket";
import SnowLayer from "@/components/SnowLayer";
import { Users, Hourglass, CheckCircle2, Clock, Star, PartyPopper, Sparkles } from "lucide-react";

/* ================= Palette ================= */
const C = {
  primaryGreen: "#0B2E1A",
  secondaryGreen: "#14532D",
  red: "#B71C1C",
  darkRed: "#8E1414",
  royalBlue: "#0D47A1",
  gold: "#D4AF37",
  warmGold: "#FFD54F",
  white: "#FFFFFF",
  text: "#F8F8F8",
  border: "rgba(255,215,0,0.4)",
};

/* ================= Live Clock ================= */
function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

/* ================= Title Banner ================= */
function TitleBanner({ title }) {
  // Split so first line = dark green, remaining lines = red subtitle
  const lines = (title || "").split("\n").filter(Boolean);
  const primary = lines[0] || title || "";
  const subtitle = lines.slice(1).join(" ");

  return (
    <div className="flex justify-center px-4">
      <div
        className="title-banner rounded-[30px] px-8 md:px-14 py-4 md:py-6 text-center max-w-5xl"
      >
        <h1
          className="font-poppins font-black leading-snug text-xl md:text-3xl lg:text-4xl xl:text-5xl"
          style={{
            fontFamily: '"Noto Sans Tamil", "Poppins", sans-serif',
            color: C.primaryGreen,
          }}
          data-testid="public-event-title"
        >
          {primary}
        </h1>
        {subtitle && (
          <p
            className="font-poppins font-bold mt-2 text-base md:text-xl lg:text-2xl leading-snug"
            style={{
              fontFamily: '"Noto Sans Tamil", "Poppins", sans-serif',
              color: C.red,
            }}
          >
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}

/* ================= Now Performing (big, white, red glow) ================= */
function NowCard({ reg }) {
  return (
    <div
      className="rounded-[18px] overflow-hidden card-red-glow animate-slide-in bg-white flex-shrink-0"
      style={{ border: `3px solid ${C.red}` }}
      data-testid="public-now-performing-card"
    >
      {/* Dark red header */}
      <div
        className="py-3 md:py-4 text-center"
        style={{ background: `linear-gradient(180deg, ${C.red} 0%, ${C.darkRed} 100%)` }}
      >
        <h2
          className="font-poppins font-black uppercase tracking-[0.25em] text-white text-xl md:text-2xl lg:text-3xl"
          style={{ textShadow: "0 2px 4px rgba(0,0,0,0.4)" }}
        >
          Now Performing
        </h2>
      </div>
      {/* Body */}
      <div className="bg-white px-4 md:px-8 lg:px-10 py-6 md:py-9 text-center min-h-[320px] flex flex-col justify-center overflow-hidden">
        {reg ? (
          <>
            <div
              className="font-poppins leading-[0.9] tracking-tight whitespace-nowrap mx-auto max-w-full"
              style={{
                fontSize: "clamp(2.75rem, 8.5vw, 7.5rem)",
                fontWeight: 900,
                color: C.red,
                textShadow: `2px 2px 0 rgba(212,175,55,0.18)`,
              }}
              data-testid="public-now-performing-token"
            >
              {reg.token}
            </div>
            <div
              className="font-poppins font-extrabold leading-tight mt-4 md:mt-6 truncate px-2"
              style={{ fontSize: "clamp(1.4rem, 2.6vw, 2.75rem)", color: C.primaryGreen }}
              data-testid="public-now-performing-church"
              title={reg.church_name}
            >
              {reg.church_name}
            </div>
            <div
              className="font-poppins font-semibold mt-2 truncate px-2"
              style={{ fontSize: "clamp(1.05rem, 1.8vw, 1.85rem)", color: C.secondaryGreen }}
              data-testid="public-now-performing-category"
              title={reg.category_name}
            >
              {reg.category_name}
            </div>
          </>
        ) : (
          <div className="text-neutral-500 italic text-2xl py-8">— Waiting for participant —</div>
        )}
      </div>
    </div>
  );
}

/* ================= Next + Upcoming Card ================= */
function NextUpcomingCard({ next, upcoming }) {
  const Row = ({ reg, label, primary }) => (
    <div className="flex-1 flex flex-col justify-center text-center py-4 md:py-5 px-3 md:px-4 overflow-hidden">
      <div
        className="font-poppins font-black uppercase tracking-[0.28em] text-xs md:text-sm mb-2"
        style={{ color: primary ? C.red : C.royalBlue, letterSpacing: "0.28em" }}
      >
        {label}
      </div>
      {reg ? (
        <>
          <div
            className="font-poppins leading-[0.9] tracking-tight whitespace-nowrap mx-auto max-w-full"
            style={{
              fontSize: primary
                ? "clamp(2rem, 5.5vw, 4.5rem)"
                : "clamp(1.75rem, 4.5vw, 3.5rem)",
              fontWeight: 900,
              color: C.secondaryGreen,
            }}
            data-testid={primary ? "public-next-token" : "public-upcoming-token"}
          >
            {reg.token}
          </div>
          <div
            className="font-poppins font-extrabold leading-tight mt-2 md:mt-3 truncate px-2"
            style={{
              fontSize: primary ? "clamp(1.05rem, 1.9vw, 1.85rem)" : "clamp(0.95rem, 1.6vw, 1.5rem)",
              color: C.primaryGreen,
            }}
            data-testid={primary ? "public-next-church" : "public-upcoming-church"}
            title={reg.church_name}
          >
            {reg.church_name}
          </div>
          <div
            className="font-poppins font-semibold mt-1 truncate px-2"
            style={{
              fontSize: primary ? "clamp(0.9rem, 1.4vw, 1.3rem)" : "clamp(0.85rem, 1.2vw, 1.15rem)",
              color: C.secondaryGreen,
            }}
            data-testid={primary ? "public-next-category" : "public-upcoming-category"}
            title={reg.category_name}
          >
            {reg.category_name}
          </div>
        </>
      ) : (
        <div className="text-neutral-500 italic text-base md:text-lg py-3">— No participant —</div>
      )}
    </div>
  );

  return (
    <div
      className="rounded-[18px] overflow-hidden card-green-soft animate-slide-in bg-white flex-1 flex flex-col"
      style={{ border: `3px solid ${C.secondaryGreen}` }}
      data-testid="public-next-card"
    >
      {/* Header */}
      <div
        className="py-3 text-center flex-shrink-0"
        style={{ background: `linear-gradient(180deg, ${C.secondaryGreen} 0%, ${C.primaryGreen} 100%)` }}
      >
        <h2
          className="font-poppins font-black uppercase tracking-[0.25em] text-white text-lg md:text-xl lg:text-2xl"
          style={{ textShadow: "0 2px 4px rgba(0,0,0,0.4)" }}
        >
          Next &amp; Upcoming
        </h2>
      </div>
      {/* Two rows */}
      <div className="bg-white flex-1 flex flex-col">
        <Row reg={next} label="Next" primary />
        <div className="mx-4 md:mx-6" style={{ height: "1px", background: "linear-gradient(90deg, transparent, rgba(212,175,55,0.5), transparent)" }} />
        <Row reg={upcoming} label="Upcoming" primary={false} />
      </div>
    </div>
  );
}

/* ================= Waiting Panel (blue header, table) ================= */
function WaitingPanel({ items }) {
  return (
    <div
      className="rounded-[18px] overflow-hidden card-blue-soft bg-white flex-1 flex flex-col animate-slide-in w-full"
      style={{ border: `2px solid ${C.border}` }}
      data-testid="public-waiting-card"
    >
      {/* Blue header */}
      <div
        className="py-3 md:py-4 text-center"
        style={{ background: `linear-gradient(180deg, ${C.royalBlue} 0%, #0A3980 100%)` }}
      >
        <h2
          className="font-poppins font-black uppercase tracking-[0.3em] text-white text-xl md:text-2xl lg:text-3xl"
          style={{ textShadow: "0 2px 4px rgba(0,0,0,0.4)" }}
        >
          Waiting List
        </h2>
      </div>

      {/* Column headers */}
      <div
        className="grid grid-cols-[minmax(80px,0.8fr)_minmax(0,2.2fr)_minmax(0,1.6fr)] gap-4 md:gap-6 py-3 px-5 md:px-6 text-white text-xs md:text-sm lg:text-base font-poppins font-bold uppercase tracking-wider"
        style={{ background: C.royalBlue }}
      >
        <div className="text-center">Token</div>
        <div className="text-left">Church Name</div>
        <div className="text-left">Category</div>
      </div>

      {/* Rows */}
      <div className="flex-1 bg-white overflow-hidden">
        {items.length === 0 ? (
          <div className="p-10 text-center italic text-lg" style={{ color: "#6B7280" }}>
            No one in queue
          </div>
        ) : (
          <ul data-testid="public-waiting-list">
            {items.map((r, idx) => (
              <li
                key={r.id}
                className="grid grid-cols-[minmax(80px,0.8fr)_minmax(0,2.2fr)_minmax(0,1.6fr)] gap-4 md:gap-6 items-center px-5 md:px-6 animate-slide-in"
                style={{
                  minHeight: "60px",
                  background: idx % 2 === 0 ? "#FFFFFF" : "#F3F4F6",
                  fontSize: "clamp(0.95rem, 1.15vw, 1.2rem)",
                }}
              >
                <div className="font-poppins font-extrabold text-center" style={{ color: C.primaryGreen }}>{r.token}</div>
                <div className="font-poppins font-semibold truncate" style={{ color: "#1F2937" }} title={r.church_name}>{r.church_name}</div>
                <div className="font-poppins truncate" style={{ color: "#374151" }} title={r.category_name}>{r.category_name}</div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/* ================= Statistics Bar ================= */
function StatsBar({ total, waiting, completed }) {
  const now = useNow();
  const time = now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
  const date = now.toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });

  const Divider = () => (
    <div className="hidden md:block h-14 w-px" style={{ background: "linear-gradient(180deg, transparent 0%, rgba(212,175,55,0.7) 50%, transparent 100%)" }} />
  );

  const Item = ({ icon: Icon, iconBg, label, value, testId, isTime = false }) => (
    <div className="flex items-center gap-3 md:gap-4 justify-center" data-testid={testId}>
      <div
        className="w-12 h-12 md:w-14 md:h-14 rounded-full flex items-center justify-center flex-shrink-0"
        style={{
          background: iconBg,
          boxShadow: `0 0 15px ${iconBg.split(",")[0].replace("linear-gradient(135deg", "")}55`,
        }}
      >
        <Icon className="w-6 h-6 md:w-7 md:h-7 text-white" strokeWidth={2.5} />
      </div>
      <div className="leading-tight text-left">
        <div className="font-poppins font-bold text-white uppercase text-[10px] md:text-xs tracking-widest" style={{ color: C.text }}>
          {label}
        </div>
        {isTime ? (
          <>
            <div className="font-poppins font-black text-white text-2xl md:text-3xl" style={{ color: C.warmGold }}>{time}</div>
            <div className="font-poppins text-xs md:text-sm" style={{ color: C.text }}>{date}</div>
          </>
        ) : (
          <div className="font-poppins font-black text-white text-3xl md:text-4xl">{value}</div>
        )}
      </div>
    </div>
  );

  return (
    <div
      className="rounded-[18px] p-4 md:p-5"
      style={{
        background: "linear-gradient(180deg, rgba(11,46,26,0.85) 0%, rgba(0,0,0,0.85) 100%)",
        border: `2px solid ${C.border}`,
        boxShadow: `0 0 30px rgba(212,175,55,0.35), 0 15px 40px rgba(0,0,0,0.6)`,
        backdropFilter: "blur(8px)",
      }}
    >
      <div className="grid grid-cols-2 md:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1.3fr] gap-4 md:gap-5 items-center">
        <Item icon={Users} iconBg={`linear-gradient(135deg, ${C.red}, ${C.darkRed})`} label="Total" value={total} testId="stat-total-live" />
        <Divider />
        <Item icon={Hourglass} iconBg={`linear-gradient(135deg, #3B82F6, ${C.royalBlue})`} label="Waiting" value={waiting} testId="stat-waiting-live" />
        <Divider />
        <Item icon={CheckCircle2} iconBg={`linear-gradient(135deg, #22C55E, ${C.secondaryGreen})`} label="Completed" value={completed} testId="stat-completed-live" />
        <Divider />
        <Item icon={Clock} iconBg={`linear-gradient(135deg, ${C.warmGold}, ${C.gold})`} label="Live Time" value="" testId="stat-time-live" isTime />
      </div>
    </div>
  );
}

/* ================= Celebration Overlay (fires when Now Performing changes) ================= */
function CelebrationOverlay({ token }) {
  const colors = ["#B71C1C", "#D4AF37", "#FFD54F", "#FFFFFF", "#14532D", "#0D47A1", "#8E1414"];
  // Generate confetti pieces once
  const pieces = Array.from({ length: 90 }, (_, i) => {
    const left = Math.random() * 100;
    const delay = Math.random() * 0.6;
    const dur = 2.2 + Math.random() * 1.6;
    const drift = (Math.random() - 0.5) * 300;
    const color = colors[i % colors.length];
    const w = 8 + Math.random() * 8;
    const h = 12 + Math.random() * 10;
    const rot = Math.random() * 360;
    return { left, delay, dur, drift, color, w, h, rot, i };
  });

  return (
    <div className="pointer-events-none fixed inset-0 z-[60] overflow-hidden" data-testid="celebration-overlay">
      {/* Dimmed radial glow behind */}
      <div className="absolute inset-0" style={{ background: "radial-gradient(circle at 50% 45%, rgba(212,175,55,0.25) 0%, rgba(0,0,0,0.35) 55%, transparent 100%)" }} />

      {/* Confetti pieces */}
      {pieces.map((p) => (
        <div
          key={p.i}
          className="confetti-piece"
          style={{
            left: `${p.left}%`,
            width: `${p.w}px`,
            height: `${p.h}px`,
            background: p.color,
            transform: `rotate(${p.rot}deg)`,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.dur}s`,
            "--confetti-x": `${p.drift}px`,
          }}
        />
      ))}

      {/* Pulsing rings */}
      <div className="absolute left-1/2 top-[42%] -translate-x-1/2 -translate-y-1/2">
        <div className="celebration-ring rounded-full border-4" style={{ width: 220, height: 220, borderColor: "#D4AF37", boxShadow: "0 0 40px rgba(212,175,55,0.6)" }} />
      </div>
      <div className="absolute left-1/2 top-[42%] -translate-x-1/2 -translate-y-1/2" style={{ animationDelay: "0.3s" }}>
        <div className="celebration-ring rounded-full border-4" style={{ width: 220, height: 220, borderColor: "#B71C1C", boxShadow: "0 0 30px rgba(183,28,28,0.5)", animationDelay: "0.3s" }} />
      </div>

      {/* Central burst text */}
      <div className="absolute left-1/2 top-[42%] -translate-x-1/2 -translate-y-1/2 text-center celebration-burst">
        <div className="flex items-center justify-center gap-3 md:gap-4 mb-2">
          <PartyPopper className="w-12 h-12 md:w-16 md:h-16 text-gold" fill="#FFD54F" />
          <Sparkles className="w-10 h-10 md:w-14 md:h-14 text-white" />
          <PartyPopper className="w-12 h-12 md:w-16 md:h-16 text-cranberry" fill="#B71C1C" />
        </div>
        <div
          className="font-poppins font-black uppercase tracking-[0.25em] text-white"
          style={{
            fontSize: "clamp(2rem, 5vw, 4rem)",
            textShadow: "0 0 30px rgba(212,175,55,0.9), 0 4px 12px rgba(0,0,0,0.6)",
          }}
        >
          Now Performing
        </div>
        {token && (
          <div
            className="font-poppins font-black mt-2"
            style={{
              fontSize: "clamp(3rem, 8vw, 7rem)",
              color: "#FFD54F",
              textShadow: "0 0 40px rgba(255,213,79,1), 0 4px 20px rgba(0,0,0,0.6)",
            }}
          >
            {token}
          </div>
        )}
      </div>
    </div>
  );
}
export default function PublicDisplay() {
  const [state, setState] = useState({ settings: {}, now: null, next: null, waiting: [], completed: [] });

  const loadState = async () => {
    try {
      const { data } = await api.get("/public/state");
      setState(data);
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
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
  // upcoming = first item in state.waiting; remaining waiting list = rest
  const upcoming = state.waiting[0] || null;
  const waitingList = state.waiting.slice(1);
  const total = (state.now ? 1 : 0) + (state.next ? 1 : 0) + state.waiting.length + state.completed.length;
  const waitingCount = (state.now ? 1 : 0) + (state.next ? 1 : 0) + state.waiting.length;

  // Sync right column height to left column height (equal-column trick)
  const leftRef = useRef(null);
  const [colHeight, setColHeight] = useState(null);

  // Celebration trigger — fires when Now Performing token changes to a new value
  const [celebration, setCelebration] = useState(null); // { token: string } | null
  const prevNowIdRef = useRef(null);
  const isFirstRenderRef = useRef(true);
  useEffect(() => {
    const currentId = state.now?.id || null;
    if (isFirstRenderRef.current) {
      // Skip the very first load — don't celebrate the initial data fetch
      if (currentId) isFirstRenderRef.current = false;
      prevNowIdRef.current = currentId;
      return;
    }
    if (currentId && currentId !== prevNowIdRef.current) {
      setCelebration({ token: state.now.token });
      const t = setTimeout(() => setCelebration(null), 3800);
      prevNowIdRef.current = currentId;
      return () => clearTimeout(t);
    }
    prevNowIdRef.current = currentId;
  }, [state.now?.id, state.now?.token]);
  useEffect(() => {
    if (!leftRef.current) return;
    const el = leftRef.current;
    const mq = window.matchMedia("(min-width: 1024px)");
    const measure = () => {
      if (mq.matches) setColHeight(el.offsetHeight);
      else setColHeight(null);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    mq.addEventListener?.("change", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
      mq.removeEventListener?.("change", measure);
    };
  }, [state.now, state.next, upcoming]);

  return (
    <div className="min-h-screen festive-bg text-white relative overflow-x-hidden">
      <SnowLayer count={110} color="#FFFFFF" />

      {/* Celebration overlay — renders when Now Performing changes */}
      {celebration && <CelebrationOverlay token={celebration.token} />}

      {/* Twinkling background stars */}
      <Star className="bg-star w-4 h-4" style={{ top: "18%", left: "38%", animationDelay: "0s" }} fill="currentColor" />
      <Star className="bg-star w-3 h-3" style={{ top: "24%", left: "62%", animationDelay: "0.8s" }} fill="currentColor" />
      <Star className="bg-star w-4 h-4" style={{ top: "45%", left: "48%", animationDelay: "1.6s" }} fill="currentColor" />
      <Star className="bg-star w-3 h-3" style={{ top: "62%", left: "55%", animationDelay: "2.2s" }} fill="currentColor" />
      <Star className="bg-star w-3 h-3" style={{ top: "35%", left: "72%", animationDelay: "1.2s" }} fill="currentColor" />
      <Star className="bg-star w-4 h-4" style={{ top: "70%", left: "40%", animationDelay: "0.4s" }} fill="currentColor" />

      {/* Shooting stars — periodic crossing */}
      <div className="shooting-star" style={{ top: "8%",  right: "-10%", animationDuration: "5s",  animationDelay: "0s" }} />
      <div className="shooting-star" style={{ top: "22%", right: "-10%", animationDuration: "6s",  animationDelay: "3s" }} />
      <div className="shooting-star" style={{ top: "38%", right: "-10%", animationDuration: "7s",  animationDelay: "6s" }} />
      <div className="shooting-star" style={{ top: "15%", right: "-10%", animationDuration: "5.5s", animationDelay: "9s" }} />

      <div className="relative z-10 pt-6 md:pt-8 pb-6 px-4 md:px-6 lg:px-10 xl:px-16 max-w-[1920px] mx-auto min-h-screen flex flex-col">
        {/* Title */}
        <div className="mb-6 md:mb-8">
          <TitleBanner title={title} />
        </div>

        {/* Main 2-column layout — flex for guaranteed equal-height columns */}
        <div className="flex flex-col lg:flex-row gap-5 md:gap-6 lg:gap-8 flex-1 lg:mx-auto lg:max-w-[1600px] w-full items-stretch">
          {/* Left column: Now + Next/Upcoming */}
          <div className="flex flex-col gap-5 md:gap-6 min-w-0 lg:flex-[1.2]">
            <NowCard reg={state.now} />
            <NextUpcomingCard next={state.next} upcoming={upcoming} />
          </div>

          {/* Right column: Waiting */}
          <div className="min-w-0 flex flex-col lg:flex-[1.05]" style={{ minHeight: "820px" }}>
            <WaitingPanel items={waitingList} />
          </div>
        </div>

        {/* Stats bar */}
        <div className="mt-6 md:mt-8 lg:mx-auto lg:max-w-[1500px] w-full">
          <StatsBar total={total} waiting={waitingCount} completed={state.completed.length} />
        </div>

        {/* Merry Christmas footer */}
        <div className="mt-5 md:mt-6 text-center">
          <div
            className="font-script text-3xl md:text-4xl lg:text-5xl"
            style={{
              color: C.warmGold,
              textShadow: `0 0 20px rgba(255,213,79,0.7), 0 2px 4px rgba(0,0,0,0.5)`,
            }}
          >
            Merry Christmas &amp; Happy New Year
          </div>
        </div>
      </div>
    </div>
  );
}
