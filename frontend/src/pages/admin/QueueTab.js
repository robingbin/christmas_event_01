import { useState } from "react";
import api, { apiErrorMessage } from "@/lib/api";
import { useLive } from "@/lib/useLive";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import ArrangeDialog from "./ArrangeDialog";
import { toast } from "sonner";
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Crown, ChevronRight, ChevronsUp, Undo2, FolderKanban } from "lucide-react";

function SortableRow({ id, position, item, disabled, action, done = false }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id, disabled });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 };
  const label = done ? `#${position + 1}` : position === 0 ? "NOW" : position === 1 ? "NEXT" : `#${position + 1}`;
  const badgeColor = done ? "bg-evergreen/10 text-evergreen" : position === 0 ? "bg-gold text-evergreenDark" : position === 1 ? "bg-cranberry text-cream" : "bg-evergreen/10 text-evergreen";
  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex flex-wrap sm:flex-nowrap items-center gap-x-2 sm:gap-x-3 gap-y-1 bg-white border border-evergreen/10 rounded-xl p-3 hover:border-gold/40 transition-colors"
      data-testid={`queue-row-${item.token}`}
    >
      <button
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing touch-none text-evergreen/40 hover:text-evergreen p-1"
        disabled={disabled}
        aria-label="Drag"
      >
        <GripVertical className="w-5 h-5" />
      </button>
      <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${badgeColor}`}>{label}</span>
      <div className="font-serif font-bold text-cranberry text-lg whitespace-nowrap sm:min-w-[90px]">{item.token}</div>
      <div className="order-last basis-full pl-9 sm:order-none sm:basis-0 sm:pl-0 flex-1 min-w-0">
        <div className="font-medium text-evergreen break-words sm:truncate">{item.church_name}</div>
        <div className="text-xs text-evergreen/60">{item.category_name}</div>
      </div>
      {action && <div className="ml-auto flex-shrink-0">{action}</div>}
    </div>
  );
}

export default function QueueTab() {
  const [waiting, setWaiting] = useState([]);
  const [completed, setCompleted] = useState([]);
  const [saving, setSaving] = useState(false);
  const [arranging, setArranging] = useState(false);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  const load = async () => {
    try {
      const { data } = await api.get("/registrations");
      const w = data.filter((r) => r.status === "waiting").sort((a, b) => a.queue_position - b.queue_position);
      const c = data.filter((r) => r.status === "completed").sort((a, b) => a.completed_position - b.completed_position);
      setWaiting(w);
      setCompleted(c);
    } catch (e) { console.error(e); }
  };

  useLive(load);

  // Puts someone straight after the team on stage
  const makeNext = async (r) => {
    const rest = waiting.filter((x) => x.id !== r.id);
    const reordered = [rest[0], r, ...rest.slice(1)];
    setWaiting(reordered);
    setSaving(true);
    try {
      await api.post("/registrations/reorder/waiting", { ids: reordered.map((x) => x.id) });
      toast.success(`${r.token} is next`);
    } catch (err) {
      toast.error(apiErrorMessage(err));
      load();
    } finally {
      setSaving(false);
    }
  };

  const restore = async (r) => {
    setSaving(true);
    try {
      await api.post(`/registrations/${r.id}/restore`);
      toast.success(`${r.token} is back on stage`);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const onDragEnd = async (type, e) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const list = type === "waiting" ? waiting : completed;
    const oldIdx = list.findIndex((x) => x.id === active.id);
    const newIdx = list.findIndex((x) => x.id === over.id);
    const reordered = arrayMove(list, oldIdx, newIdx);
    if (type === "waiting") setWaiting(reordered); else setCompleted(reordered);
    setSaving(true);
    try {
      await api.post(`/registrations/reorder/${type}`, { ids: reordered.map((x) => x.id) });
      toast.success("Order updated");
    } catch (err) {
      toast.error(apiErrorMessage(err));
      load();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Waiting */}
      <Card className="p-4 sm:p-6 bg-white border-gold/20 shadow-md">
        <div className="flex items-center gap-2 mb-3">
          <Crown className="w-5 h-5 text-gold" />
          <h2 className="font-serif text-2xl text-evergreen font-bold">Queue (Waiting)</h2>
          <span className="ml-auto text-sm text-evergreen/60">Drag to reorder</span>
        </div>
        <p className="text-xs text-evergreen/60 mb-4">Position 1 → Now Performing, Position 2 → Next</p>
        {waiting.length > 1 && (
          <Button variant="outline" disabled={saving} onClick={() => setArranging(true)} className="w-full mb-4 border-evergreen text-evergreen" data-testid="queue-arrange-btn">
            <FolderKanban className="w-4 h-4 mr-2" /> Arrange by category
          </Button>
        )}
        {arranging && <ArrangeDialog waiting={waiting} started={completed.length > 0} onClose={() => setArranging(false)} />}
        {waiting.length === 0 ? (
          <div className="text-evergreen/50 italic text-center py-12">Queue is empty</div>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={(e) => onDragEnd("waiting", e)}>
            <SortableContext items={waiting.map((x) => x.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-2" data-testid="queue-waiting-list">
                {waiting.map((r, idx) => (
                  <SortableRow
                    key={r.id}
                    id={r.id}
                    position={idx}
                    item={r}
                    disabled={saving}
                    action={idx > 1 && (
                      <Button size="sm" variant="ghost" disabled={saving} onClick={() => makeNext(r)} className="text-evergreen hover:bg-evergreen/10" data-testid={`queue-next-btn-${r.token}`}>
                        <ChevronsUp className="w-4 h-4 mr-1" /> Make next
                      </Button>
                    )}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </Card>

      {/* Completed */}
      <Card className="p-4 sm:p-6 bg-white border-gold/20 shadow-md">
        <div className="flex items-center gap-2 mb-3">
          <ChevronRight className="w-5 h-5 text-cranberry" />
          <h2 className="font-serif text-2xl text-evergreen font-bold">Completed</h2>
          <span className="ml-auto text-sm text-evergreen/60">Drag to reorder</span>
        </div>
        {completed.length === 0 ? (
          <div className="text-evergreen/50 italic text-center py-12">No completed performances</div>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={(e) => onDragEnd("completed", e)}>
            <SortableContext items={completed.map((x) => x.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-2" data-testid="queue-completed-list">
                {completed.map((r, idx) => (
                  <SortableRow
                    key={r.id}
                    id={r.id}
                    position={idx}
                    done
                    item={r}
                    disabled={saving}
                    action={
                      <Button size="sm" variant="ghost" disabled={saving} onClick={() => restore(r)} className="text-cranberry hover:bg-cranberry/10" data-testid={`queue-restore-btn-${r.token}`}>
                        <Undo2 className="w-4 h-4 mr-1" /> Undo
                      </Button>
                    }
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </Card>
    </div>
  );
}
