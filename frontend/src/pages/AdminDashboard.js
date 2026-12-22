import { useState } from "react";
import api, { apiErrorMessage } from "@/lib/api";
import { useLive } from "@/lib/useLive";
import TopBar from "@/components/TopBar";
import SnowLayer from "@/components/SnowLayer";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import RegistrationsTab from "./admin/RegistrationsTab";
import QueueTab from "./admin/QueueTab";
import CategoriesTab from "./admin/CategoriesTab";
import TokenCardsTab from "./admin/TokenCardsTab";
import UsersTab from "./admin/UsersTab";
import SettingsTab from "./admin/SettingsTab";
import { Users, ListOrdered, FolderKanban, UserCog, Settings2, LayoutDashboard, Ticket } from "lucide-react";
import { toast } from "sonner";

function StatCard({ label, value, color, testId }) {
  return (
    <Card className={`p-3 sm:p-6 bg-white border-l-4 shadow-md hover:shadow-lg transition-shadow`} style={{ borderLeftColor: color }} data-testid={testId}>
      <div className="text-[10px] sm:text-xs uppercase tracking-wide sm:tracking-widest text-evergreen/60 mb-1">{label}</div>
      <div className="text-3xl sm:text-4xl font-serif font-bold" style={{ color }}>{value}</div>
    </Card>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState({ total: 0, waiting: 0, completed: 0 });
  const [tab, setTab] = useState("overview");

  const load = async () => {
    try {
      const { data } = await api.get("/stats");
      setStats(data);
    } catch (e) { console.error(e); }
  };

  useLive(load);

  return (
    <div className="min-h-screen cream-bg relative">
      <SnowLayer count={15} color="#0B3B24" />
      <div className="relative z-10">
        <TopBar title="Admin Dashboard" subtitle="Full event control" />
        <main className="max-w-7xl mx-auto p-4 md:p-8 space-y-6">
          {/* Stats */}
          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            <StatCard label="Total" value={stats.total} color="#0B3B24" testId="stat-total" />
            <StatCard label="Waiting" value={stats.waiting} color="#D4AF37" testId="stat-waiting" />
            <StatCard label="Completed" value={stats.completed} color="#9E1B22" testId="stat-completed" />
          </div>

          {/* Tabs */}
          <Tabs value={tab} onValueChange={setTab} className="space-y-4">
            <TabsList className="bg-white border border-evergreen/10 p-1 h-auto flex flex-wrap gap-1">
              <TabsTrigger value="overview" data-testid="tab-overview" className="data-[state=active]:bg-evergreen data-[state=active]:text-cream gap-2">
                <LayoutDashboard className="w-4 h-4" /> Registrations
              </TabsTrigger>
              <TabsTrigger value="queue" data-testid="tab-queue" className="data-[state=active]:bg-evergreen data-[state=active]:text-cream gap-2">
                <ListOrdered className="w-4 h-4" /> Queue
              </TabsTrigger>
              <TabsTrigger value="categories" data-testid="tab-categories" className="data-[state=active]:bg-evergreen data-[state=active]:text-cream gap-2">
                <FolderKanban className="w-4 h-4" /> Categories
              </TabsTrigger>
              <TabsTrigger value="cards" data-testid="tab-cards" className="data-[state=active]:bg-evergreen data-[state=active]:text-cream gap-2">
                <Ticket className="w-4 h-4" /> Token Cards
              </TabsTrigger>
              <TabsTrigger value="users" data-testid="tab-users" className="data-[state=active]:bg-evergreen data-[state=active]:text-cream gap-2">
                <UserCog className="w-4 h-4" /> Users
              </TabsTrigger>
              <TabsTrigger value="settings" data-testid="tab-settings" className="data-[state=active]:bg-evergreen data-[state=active]:text-cream gap-2">
                <Settings2 className="w-4 h-4" /> Settings
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview"><RegistrationsTab /></TabsContent>
            <TabsContent value="queue"><QueueTab /></TabsContent>
            <TabsContent value="categories"><CategoriesTab /></TabsContent>
            <TabsContent value="cards"><TokenCardsTab /></TabsContent>
            <TabsContent value="users"><UsersTab /></TabsContent>
            <TabsContent value="settings"><SettingsTab onReset={load} /></TabsContent>
          </Tabs>
        </main>
      </div>
    </div>
  );
}
