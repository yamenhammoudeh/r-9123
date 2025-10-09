import { User, Gift, MessageSquare, TrendingUp, Ban, Ticket } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

const AdminDashboard = () => {
  const { data: stats } = useQuery({
    queryKey: ['admin-dashboard-stats'],
    queryFn: async () => {
      const [
        { count: usersCount },
        { count: activeListingsCount },
        { count: pendingOffersCount },
        { count: activeBansCount },
        { count: openTicketsCount },
        { data: recentTransactions },
      ] = await Promise.all([
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        supabase
          .from('listings')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'active'),
        supabase
          .from('offers')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'pending'),
        supabase
          .from('user_bans' as any)
          .select('*', { count: 'exact', head: true })
          .eq('is_active', true),
        supabase
          .from('support_tickets' as any)
          .select('*', { count: 'exact', head: true })
          .eq('status', 'open'),
        supabase
          .from('payment_transactions' as any)
          .select('amount_paid')
          .eq('payment_status', 'completed')
          .order('created_at', { ascending: false })
          .limit(30),
      ]);

      const totalRevenue = recentTransactions?.reduce(
        (sum, t: any) => sum + Number(t.amount_paid),
        0
      ) || 0;

      return {
        usersCount: usersCount || 0,
        activeListingsCount: activeListingsCount || 0,
        pendingOffersCount: pendingOffersCount || 0,
        activeBansCount: activeBansCount || 0,
        openTicketsCount: openTicketsCount || 0,
        totalRevenue,
      };
    },
  });

  const { data: activityData } = useQuery({
    queryKey: ['admin-activity-chart'],
    queryFn: async () => {
      const { data } = await supabase
        .from('listings')
        .select('created_at')
        .order('created_at', { ascending: false })
        .limit(30);

      const grouped = data?.reduce((acc: any, item) => {
        const date = new Date(item.created_at).toLocaleDateString('no-NO');
        acc[date] = (acc[date] || 0) + 1;
        return acc;
      }, {});

      return Object.entries(grouped || {}).map(([date, count]) => ({
        date,
        annonser: count,
      }));
    },
  });

  const statCards = [
    {
      title: 'Totalt Brukere',
      value: stats?.usersCount || 0,
      icon: User,
      color: 'text-blue-600',
    },
    {
      title: 'Aktive Annonser',
      value: stats?.activeListingsCount || 0,
      icon: Gift,
      color: 'text-green-600',
    },
    {
      title: 'Ventende Tilbud',
      value: stats?.pendingOffersCount || 0,
      icon: TrendingUp,
      color: 'text-yellow-600',
    },
    {
      title: 'Aktive Utestengelser',
      value: stats?.activeBansCount || 0,
      icon: Ban,
      color: 'text-red-600',
    },
    {
      title: 'Åpne Support-saker',
      value: stats?.openTicketsCount || 0,
      icon: Ticket,
      color: 'text-purple-600',
    },
    {
      title: 'Totalt Inntekt (30d)',
      value: `${stats?.totalRevenue.toFixed(0) || 0} kr`,
      icon: MessageSquare,
      color: 'text-cyan-600',
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Dashboard Oversikt</h1>
        <p className="text-muted-foreground mt-2">
          Velkommen til admin-panelet. Her er en oversikt over systemet.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.title}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <Icon className={`h-5 w-5 ${stat.color}`} />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{stat.value}</div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Activity Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Aktivitet siste 30 dager</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={activityData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="annonser" stroke="#06b6d4" />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Hurtighandlinger</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Button variant="outline" className="h-24 flex flex-col gap-2">
            <User className="h-6 w-6" />
            <span>Ny Bruker</span>
          </Button>
          <Button variant="outline" className="h-24 flex flex-col gap-2">
            <Gift className="h-6 w-6" />
            <span>Godkjenn Annonser</span>
          </Button>
          <Button variant="outline" className="h-24 flex flex-col gap-2">
            <Ticket className="h-6 w-6" />
            <span>Se Support-saker</span>
          </Button>
          <Button variant="outline" className="h-24 flex flex-col gap-2">
            <Gift className="h-6 w-6" />
            <span>Ta Backup</span>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminDashboard;
