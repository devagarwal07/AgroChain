import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RealTimeMap } from "../components/real-time-map";
import { BiddingTable } from "../components/bidding-table";
import { ChatInterface } from "../components/chat-interface";
import { AiAnalytics } from "../components/ai-analytics";
import { ProduceRegistry } from "../components/produce-registry";
import { useAuth } from "@/hooks/use-auth";
import { ProduceLot, Delivery } from "@shared/schema";
import { 
  BarChart3, 
  Map, 
  Gavel, 
  Leaf, 
  Brain, 
  MessageSquare, 
  Users,
  Truck,
  Tractor
} from "lucide-react";
import { apiRequest, queryClient } from '@/lib/queryClient';
import { ScrollArea } from '@/components/ui/scroll-area';

export default function OpsConsole() {
  // Auth currently not used directly in this page; remove unused user variable
  useAuth();
  const [activeTab, setActiveTab] = useState("dashboard");

  const { data: produceLots = [] } = useQuery<ProduceLot[]>({
    queryKey: ["/api/produce-lots"],
  });

  const { data: deliveries = [] } = useQuery<Delivery[]>({
    queryKey: ["/api/deliveries"],
  });

  const stats = {
    activeShipments: deliveries.filter(d => d.status === "in_transit").length,
    liveBids: 89, // This would come from actual bidding data
    registeredLots: produceLots.length,
    qualityScore: 94.2,
  };

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <div className="w-64 bg-card border-r border-border">
        <div className="p-6">
          <div className="flex items-center space-x-3 mb-8">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <Tractor className="h-5 w-5 text-primary-foreground" />
            </div>
            <h1 className="text-xl font-bold">AgroChain Ops</h1>
          </div>
          
          <nav className="space-y-2">
            <Button
              variant={activeTab === "dashboard" ? "secondary" : "ghost"}
              className="w-full justify-start"
              onClick={() => setActiveTab("dashboard")}
              data-testid="nav-dashboard"
            >
              <BarChart3 className="mr-3 h-4 w-4" />
              Dashboard
            </Button>
            <Button
              variant={activeTab === "tracking" ? "secondary" : "ghost"}
              className="w-full justify-start"
              onClick={() => setActiveTab("tracking")}
              data-testid="nav-tracking"
            >
              <Map className="mr-3 h-4 w-4" />
              Live Tracking
            </Button>
            <Button
              variant={activeTab === "bidding" ? "secondary" : "ghost"}
              className="w-full justify-start"
              onClick={() => setActiveTab("bidding")}
              data-testid="nav-bidding"
            >
              <Gavel className="mr-3 h-4 w-4" />
              Bidding System
            </Button>
            <Button
              variant={activeTab === "registry" ? "secondary" : "ghost"}
              className="w-full justify-start"
              onClick={() => setActiveTab("registry")}
              data-testid="nav-registry"
            >
              <Leaf className="mr-3 h-4 w-4" />
              Produce Registry
            </Button>
            <Button
              variant={activeTab === "analytics" ? "secondary" : "ghost"}
              className="w-full justify-start"
              onClick={() => setActiveTab("analytics")}
              data-testid="nav-analytics"
            >
              <Brain className="mr-3 h-4 w-4" />
              AI Analytics
            </Button>
            <Button
              variant={activeTab === "chat" ? "secondary" : "ghost"}
              className="w-full justify-start"
              onClick={() => setActiveTab("chat")}
              data-testid="nav-chat"
            >
              <MessageSquare className="mr-3 h-4 w-4" />
              Chat Management
            </Button>
            <Button
              variant={activeTab === "users" ? "secondary" : "ghost"}
              className="w-full justify-start"
              onClick={() => setActiveTab("users")}
              data-testid="nav-users"
            >
              <Users className="mr-3 h-4 w-4" />
              User Management
            </Button>
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto">
        {/* Top Bar */}
        <header className="bg-card border-b border-border px-6 py-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-semibold">
              {activeTab === "dashboard" && "Operations Dashboard"}
              {activeTab === "tracking" && "Live GPS Tracking"}
              {activeTab === "bidding" && "Bidding System"}
              {activeTab === "registry" && "Produce Registry"}
              {activeTab === "analytics" && "AI Analytics"}
              {activeTab === "chat" && "Chat Management"}
              {activeTab === "users" && "User Management"}
            </h2>
            {/* User controls moved to unified PortalSelector component */}
          </div>
        </header>

        {/* Dashboard Content */}
        <div className="p-6">
          {activeTab === "dashboard" && (
            <div className="space-y-6">
              {/* Stats Grid */}
              <div className="grid md:grid-cols-4 gap-6">
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-medium text-muted-foreground">Active Shipments</h3>
                      <Truck className="h-4 w-4 text-primary" />
                    </div>
                    <div className="text-2xl font-bold" data-testid="stat-active-shipments">
                      {stats.activeShipments}
                    </div>
                    <p className="text-xs text-muted-foreground">+12% from last week</p>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-medium text-muted-foreground">Live Bids</h3>
                      <Gavel className="h-4 w-4 text-secondary" />
                    </div>
                    <div className="text-2xl font-bold" data-testid="stat-live-bids">
                      {stats.liveBids}
                    </div>
                    <p className="text-xs text-muted-foreground">15 ending soon</p>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-medium text-muted-foreground">Registered Lots</h3>
                      <Leaf className="h-4 w-4 text-chart-1" />
                    </div>
                    <div className="text-2xl font-bold" data-testid="stat-registered-lots">
                      {stats.registeredLots}
                    </div>
                    <p className="text-xs text-muted-foreground">this week</p>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-medium text-muted-foreground">Quality Score</h3>
                      <BarChart3 className="h-4 w-4 text-chart-2" />
                    </div>
                    <div className="text-2xl font-bold" data-testid="stat-quality-score">
                      {stats.qualityScore}%
                    </div>
                    <p className="text-xs text-muted-foreground">Average this month</p>
                  </CardContent>
                </Card>
              </div>

              {/* Real-Time Tracking Overview */}
              <RealTimeMap deliveries={deliveries} />
            </div>
          )}

          {activeTab === "tracking" && (
            <RealTimeMap deliveries={deliveries} />
          )}

          {activeTab === "bidding" && (
            <BiddingTable />
          )}

          {activeTab === "registry" && (
            <ProduceRegistry lots={produceLots} />
          )}

          {activeTab === "analytics" && (
            <AiAnalytics />
          )}

          {activeTab === "chat" && (
            <ChatInterface />
          )}

          {activeTab === "users" && (
            <Card>
              <CardHeader>
                <CardTitle>User Management</CardTitle>
                <p className="text-sm text-muted-foreground">Manage farmers, buyers, and admin accounts</p>
              </CardHeader>
              <CardContent>
                {/* User Management Table */}
                <UserManagement />
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

// (imports consolidated at top)

function UserManagement() {
  const { data: users = [], isLoading } = useQuery<any[]>({
    queryKey: ['/api/users']
  });

  const updateRole = useMutation({
    mutationFn: async ({ id, role }: { id: string; role: string }) => {
      const tokenRes = await apiRequest('GET', '/api/csrf-token');
      const { csrfToken } = await tokenRes.json();
      const res = await fetch(`/api/users/${id}/role`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
        body: JSON.stringify({ role })
      });
      if (!res.ok) throw new Error('Failed to update role');
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['/api/users'] })
  });

  const deleteUser = useMutation({
    mutationFn: async (id: string) => {
      const tokenRes = await apiRequest('GET', '/api/csrf-token');
      const { csrfToken } = await tokenRes.json();
      const res = await fetch(`/api/users/${id}`, {
        method: 'DELETE',
        headers: { 'x-csrf-token': csrfToken }
      });
      if (res.status === 204) return { id };
      throw new Error('Delete failed');
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['/api/users'] })
  });

  if (isLoading) return <div className="text-sm text-muted-foreground">Loading users...</div>;

  return (
    <ScrollArea className="max-h-96">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left border-b">
            <th className="py-2 pr-4">Username</th>
            <th className="py-2 pr-4">Role</th>
            <th className="py-2 pr-4">Created</th>
            <th className="py-2 pr-4" aria-label="actions" />
          </tr>
        </thead>
        <tbody>
          {users.map(u => (
            <tr key={u.id} className="border-b last:border-none">
              <td className="py-2 pr-4 font-medium">{u.username}</td>
              <td className="py-2 pr-4">
                <select
                  className="border rounded px-2 py-1 bg-background"
                  value={u.role}
                  onChange={e => updateRole.mutate({ id: u.id, role: e.target.value })}
                  disabled={updateRole.isPending}
                >
                  <option value="farmer">farmer</option>
                  <option value="buyer">buyer</option>
                  <option value="admin">admin</option>
                </select>
              </td>
              <td className="py-2 pr-4 text-muted-foreground">
                {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : ''}
              </td>
              <td className="py-2 pr-4">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={deleteUser.isPending}
                  onClick={() => deleteUser.mutate(u.id)}
                >
                  Delete
                </Button>
              </td>
            </tr>
          ))}
          {users.length === 0 && (
            <tr><td colSpan={4} className="py-4 text-center text-muted-foreground">No users found</td></tr>
          )}
        </tbody>
      </table>
    </ScrollArea>
  );
}
