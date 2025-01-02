import { User, Gift, MessageSquare, Settings } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";

const AdminDashboard = () => {
  const stats = [
    { title: "Total Users", value: "1,234", icon: User },
    { title: "Active Trades", value: "56", icon: Gift },
    { title: "Messages Today", value: "89", icon: MessageSquare },
    { title: "System Status", value: "Healthy", icon: Settings },
  ];

  return (
    <div>
      <h2 className="text-3xl font-display text-estate-800 mb-8">Admin Dashboard</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => {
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
    </div>
  );
};

export default AdminDashboard;