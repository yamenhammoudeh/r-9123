import { User, Gift, MessageSquare, Flag, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";

const AdminDashboard = () => {
  const { data: stats } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      const [
        { count: usersCount },
        { count: listingsCount },
        { count: offersCount },
        { count: reportsCount },
      ] = await Promise.all([
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        supabase.from('listings').select('*', { count: 'exact', head: true }).eq('status', 'active'),
        supabase.from('offers').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
        supabase.from('reports').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
      ]);

      return [
        { title: "Total Users", value: usersCount || 0, icon: User },
        { title: "Active Listings", value: listingsCount || 0, icon: Gift },
        { title: "Pending Offers", value: offersCount || 0, icon: TrendingUp },
        { title: "Pending Reports", value: reportsCount || 0, icon: Flag },
      ];
    },
  });

  const { data: recentReports = [] } = useQuery({
    queryKey: ['admin-reports'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('reports')
        .select(`
          *,
          reporter:profiles!reports_reporter_id_fkey(full_name),
          reported_user:profiles!reports_reported_user_id_fkey(full_name),
          reported_listing:listings!reports_reported_listing_id_fkey(title)
        `)
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      return data;
    },
  });

  return (
    <div>
      <h2 className="text-3xl font-display text-estate-800 mb-8">Admin Dashboard</h2>
      
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats?.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.title}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-estate-600">
                  {stat.title}
                </CardTitle>
                <Icon className="h-4 w-4 text-estate-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-estate-800">{stat.value}</div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Reports Management */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Reports</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="pending">
            <TabsList>
              <TabsTrigger value="pending">Pending</TabsTrigger>
              <TabsTrigger value="all">All</TabsTrigger>
            </TabsList>
            
            <TabsContent value="pending" className="space-y-4">
              {recentReports.filter(r => r.status === 'pending').map((report) => (
                <Card key={report.id}>
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Badge variant="destructive">{report.reason}</Badge>
                          <span className="text-sm text-muted-foreground">
                            by {report.reporter?.full_name}
                          </span>
                        </div>
                        {report.reported_listing && (
                          <p className="text-sm">Listing: {report.reported_listing.title}</p>
                        )}
                        {report.reported_user && (
                          <p className="text-sm">User: {report.reported_user.full_name}</p>
                        )}
                        {report.description && (
                          <p className="text-sm text-muted-foreground">{report.description}</p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          {new Date(report.created_at).toLocaleString('nb-NO')}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline">Review</Button>
                        <Button size="sm" variant="destructive">Delete</Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {recentReports.filter(r => r.status === 'pending').length === 0 && (
                <p className="text-center text-muted-foreground py-8">No pending reports</p>
              )}
            </TabsContent>

            <TabsContent value="all" className="space-y-4">
              {recentReports.map((report) => (
                <Card key={report.id}>
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Badge variant={report.status === 'resolved' ? 'default' : 'destructive'}>
                            {report.reason}
                          </Badge>
                          <Badge variant="outline">{report.status}</Badge>
                          <span className="text-sm text-muted-foreground">
                            by {report.reporter?.full_name}
                          </span>
                        </div>
                        {report.reported_listing && (
                          <p className="text-sm">Listing: {report.reported_listing.title}</p>
                        )}
                        {report.reported_user && (
                          <p className="text-sm">User: {report.reported_user.full_name}</p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          {new Date(report.created_at).toLocaleString('nb-NO')}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminDashboard;