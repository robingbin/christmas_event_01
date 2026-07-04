import { useEffect, useState } from "react";
import api, { apiErrorMessage } from "@/lib/api";
import { getSocket } from "@/lib/socket";
import TopBar from "@/components/TopBar";
import SnowLayer from "@/components/SnowLayer";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { CheckCircle2, Music, ChevronRight, Gift, Bell } from "lucide-react";

export default function JudgePage() {
  const [state, setState] = useState({ now: null, next: null, completed: [] });
  const [confirming, setConfirming] = useState(false);
  const [processing, setProcessing] = useState(false);

  const load = async () => {
    try {
      const { data } = await api.get("/public/state");
      setState({ now: data.now, next: data.next, completed: data.completed || [] });
    } catch (e) { console.error(e); }
  };

  useEffect(() => {
    load();
    const sock = getSocket();
    const h = () => load();
    sock.on("update", h);
    return () => sock.off("update", h);
  }, []);

  const onComplete = async () => {
    if (!state.now) return;
    setProcessing(true);
    try {
      await api.post(`/registrations/${state.now.id}/complete`);
      toast.success(`${state.now.token} marked completed`);
      setConfirming(false);
    } catch (e) {
      toast.error(apiErrorMessage(e));
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="min-h-screen cream-bg relative">
      <SnowLayer count={15} color="#0B3B24" />
      <div className="relative z-10">
        <TopBar title="Judge Panel" subtitle="Mark performances complete" showDisplayLink={false} />
        <main className="max-w-4xl mx-auto p-4 md:p-8">
          <div className="grid gap-6">
            {/* NOW */}
            <Card className="p-8 md:p-12 bg-gradient-to-br from-evergreen to-evergreenDark border-2 border-gold shadow-2xl text-center relative overflow-hidden animate-fade-in-up christmas-lights">
              <div className="flex items-center justify-center gap-2 text-gold uppercase tracking-[0.3em] text-sm mb-3">
                <Music className="w-5 h-5 animate-pulse" />
                Now Performing
              </div>
              {state.now ? (
                <>
                  <div className="text-[18vw] md:text-[10rem] font-serif font-black text-gold token-glow leading-none" data-testid="judge-now-token">
                    {state.now.token}
                  </div>
                  <div className="mt-4 text-cream text-xl md:text-2xl font-sans" data-testid="judge-now-category">
                    {state.now.category_name}
                  </div>
                </>
              ) : (
                <div className="py-16 text-cream/60 italic text-xl">No participant currently performing</div>
              )}
            </Card>

            {/* NEXT */}
            <Card className="p-6 md:p-8 bg-white border border-cranberry/30 shadow-md text-center">
              <div className="flex items-center justify-center gap-2 text-cranberry uppercase tracking-[0.3em] text-xs mb-2">
                <ChevronRight className="w-4 h-4" />
                Next
              </div>
              {state.next ? (
                <>
                  <div className="text-5xl md:text-6xl font-serif font-black text-cranberry" data-testid="judge-next-token">
                    {state.next.token}
                  </div>
                  <div className="mt-2 text-evergreen/80 text-base md:text-lg" data-testid="judge-next-category">
                    {state.next.category_name}
                  </div>
                </>
              ) : (
                <div className="py-6 text-evergreen/50 italic">No next participant</div>
              )}
            </Card>

            {/* Complete button */}
            <Button
              onClick={() => setConfirming(true)}
              disabled={!state.now || processing}
              data-testid="judge-mark-completed-btn"
              className="w-full h-24 md:h-28 text-2xl md:text-3xl font-serif bg-cranberry hover:bg-cranberryDark text-cream rounded-2xl shadow-xl border-2 border-gold/60 hover:border-gold transition-all disabled:opacity-40"
            >
              <CheckCircle2 className="w-8 h-8 md:w-10 md:h-10 mr-3" />
              Mark Completed
            </Button>

            {/* Completed list — token + category only */}
            <Card className="p-6 md:p-8 bg-gradient-to-br from-white via-cream to-gold/5 border-2 border-gold/30 shadow-md relative overflow-hidden">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Gift className="w-6 h-6 text-cranberry fill-cranberry/30" />
                  <h3 className="font-serif font-bold text-2xl md:text-3xl text-evergreen">Completed</h3>
                  <Bell className="w-5 h-5 text-gold animate-twinkle ml-1" />
                </div>
                <Badge className="bg-evergreen text-cream hover:bg-evergreen font-bold px-3" data-testid="judge-completed-count">
                  {state.completed.length}
                </Badge>
              </div>
              {state.completed.length === 0 ? (
                <div className="text-evergreen/50 italic text-center py-6">No completed performances yet</div>
              ) : (
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" data-testid="judge-completed-list">
                  {state.completed.map((r) => (
                    <li
                      key={r.id}
                      className="flex items-center justify-between bg-white border-2 border-gold/25 rounded-xl px-4 py-3 hover:border-gold/60 transition-colors"
                    >
                      <span className="font-serif font-black text-cranberry text-2xl md:text-3xl tracking-tight" data-testid={`judge-completed-token-${r.token}`}>
                        {r.token}
                      </span>
                      <span className="text-evergreen/70 text-sm md:text-base font-medium text-right ml-3">
                        {r.category_name}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </main>
      </div>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent className="bg-cream">
          <AlertDialogHeader>
            <AlertDialogTitle>Mark {state.now?.token} as completed?</AlertDialogTitle>
            <AlertDialogDescription>
              The next participant will automatically move to &quot;Now Performing&quot;.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={onComplete} disabled={processing} className="bg-evergreen text-cream hover:bg-evergreenDark" data-testid="judge-confirm-complete-btn">
              {processing ? "Processing…" : "Confirm"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
