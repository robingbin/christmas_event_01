import { useState } from "react";
import api, { apiErrorMessage } from "@/lib/api";
import { useLive } from "@/lib/useLive";
import TopBar from "@/components/TopBar";
import SnowLayer from "@/components/SnowLayer";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { CheckCircle2, Music, ChevronRight, Gift, Bell, UserX, Undo2 } from "lucide-react";

export default function JudgePage() {
  const [state, setState] = useState({ now: null, next: null, completed: [] });
  const [confirming, setConfirming] = useState(null); // { type, reg }
  const [processing, setProcessing] = useState(false);

  const load = async () => {
    try {
      const { data } = await api.get("/public/state");
      setState({ now: data.now, next: data.next, completed: data.completed || [] });
    } catch (e) { console.error(e); }
  };

  useLive(load);

  const lastCompleted = state.completed[state.completed.length - 1] || null;

  const ACTIONS = {
    complete: {
      path: "complete",
      title: (t) => `Mark ${t} as completed?`,
      text: "The next participant will automatically move to \"Now Performing\".",
      done: (t) => `${t} marked completed`,
    },
    defer: {
      path: "defer",
      title: (t) => `${t} is not here?`,
      text: "The next participant is called now, and this one comes straight after them.",
      done: (t) => `${t} moved to next`,
    },
    undo: {
      path: "restore",
      title: (t) => `Undo ${t}?`,
      text: "This participant goes back to \"Now Performing\". Everyone else moves down one place.",
      done: (t) => `${t} is back on stage`,
    },
  };

  // The participant is fixed when the dialog opens, so a live update cannot change who is affected
  const ask = (type, reg) => setConfirming({ type, reg });

  const onConfirm = async (e) => {
    e.preventDefault(); // keep the dialog open until the server answers
    const { type, reg } = confirming;
    setProcessing(true);
    try {
      await api.post(`/registrations/${reg.id}/${ACTIONS[type].path}`);
      toast.success(ACTIONS[type].done(reg.token));
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      await load();
      setConfirming(null);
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
            <Card className="px-4 py-8 md:p-12 bg-gradient-to-br from-evergreen to-evergreenDark border-2 border-gold shadow-2xl text-center relative overflow-hidden animate-fade-in-up christmas-lights">
              <div className="flex items-center justify-center gap-2 text-gold uppercase tracking-[0.3em] text-sm mb-3">
                <Music className="w-5 h-5 animate-pulse" />
                Now Performing
              </div>
              {state.now ? (
                <>
                  <div className="text-[min(15vw,8.5rem)] whitespace-nowrap font-serif font-black text-gold token-glow leading-none" data-testid="judge-now-token">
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
                  <div className="text-5xl md:text-6xl whitespace-nowrap font-serif font-black text-cranberry" data-testid="judge-next-token">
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
              onClick={() => ask("complete", state.now)}
              disabled={!state.now || processing}
              data-testid="judge-mark-completed-btn"
              className="w-full h-24 md:h-28 text-2xl md:text-3xl font-serif bg-cranberry hover:bg-cranberryDark text-cream rounded-2xl shadow-xl border-2 border-gold/60 hover:border-gold transition-all disabled:opacity-40"
            >
              <CheckCircle2 className="w-8 h-8 md:w-10 md:h-10 mr-3" />
              Mark Completed
            </Button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Button
                variant="outline"
                onClick={() => ask("defer", state.now)}
                disabled={!state.now || !state.next || processing}
                data-testid="judge-defer-btn"
                className="h-16 text-lg bg-white border-2 border-evergreen/30 text-evergreen hover:bg-evergreen/5 rounded-2xl"
              >
                <UserX className="w-6 h-6 mr-2" /> Not here – call next
              </Button>
              <Button
                variant="outline"
                onClick={() => ask("undo", lastCompleted)}
                disabled={!lastCompleted || processing}
                data-testid="judge-undo-btn"
                className="h-16 text-lg bg-white border-2 border-cranberry/30 text-cranberry hover:bg-cranberry/5 rounded-2xl"
              >
                <Undo2 className="w-6 h-6 mr-2" /> Undo {lastCompleted?.token || "last"}
              </Button>
            </div>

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

      <AlertDialog open={!!confirming} onOpenChange={(o) => !o && !processing && setConfirming(null)}>
        <AlertDialogContent className="bg-cream">
          <AlertDialogHeader>
            <AlertDialogTitle>{confirming && ACTIONS[confirming.type].title(confirming.reg.token)}</AlertDialogTitle>
            <AlertDialogDescription>
              {confirming && ACTIONS[confirming.type].text}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={processing}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={onConfirm} disabled={processing} className="bg-evergreen text-cream hover:bg-evergreenDark" data-testid="judge-confirm-complete-btn">
              {processing ? "Processing…" : "Confirm"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
