import { ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import {
  LayoutDashboard,
  Users,
  Gift,
  CreditCard,
  FileText,
  HelpCircle,
  Headphones,
  Palette,
  Mail,
  Brain,
  Languages,
  Database,
  LogOut,
  Menu,
  X,
  FolderTree,
  Shield,
  MessageSquare,
  Coins,
  Home,
  Bell,
  Wand2
} from 'lucide-react';
import { useState } from 'react';

interface AdminLayoutProps {
  children: ReactNode;
}

const AdminLayout = ({ children }: AdminLayoutProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const navItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/admin/dashboard' },
    { icon: Users, label: 'Brukere', path: '/admin/users' },
    { icon: Gift, label: 'Annonser', path: '/admin/listings' },
    { icon: FolderTree, label: 'Kategorier', path: '/admin/categories' },
    { icon: Bell, label: 'Varsler', path: '/admin/notifications' },
    { icon: Coins, label: 'Valutaer', path: '/admin/currencies' },
    { icon: CreditCard, label: 'Betalinger', path: '/admin/payments' },
    { icon: FileText, label: 'Sider', path: '/admin/cms/pages' },
    { icon: HelpCircle, label: 'FAQ', path: '/admin/cms/faq' },
    { icon: Headphones, label: 'Support', path: '/admin/support' },
    { icon: Shield, label: 'Autentisering', path: '/admin/settings/authentication' },
    { icon: Palette, label: 'Utseende', path: '/admin/settings/appearance' },
    { icon: Home, label: 'Velkomstside', path: '/admin/settings/welcome' },
    { icon: Mail, label: 'E-post', path: '/admin/settings/email' },
    { icon: MessageSquare, label: 'SMS', path: '/admin/settings/sms' },
    { icon: Brain, label: 'AI Tjenester', path: '/admin/settings/ai' },
    { icon: Wand2, label: 'Prompt-maler', path: '/admin/settings/prompts' },
    { icon: Languages, label: 'Språk', path: '/admin/settings/languages' },
    { icon: Database, label: 'Backup', path: '/admin/backup' },
    { icon: FileText, label: 'Onboarding', path: '/admin/onboarding' },
  ];

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? 'w-64' : 'w-20'
        } border-r bg-card transition-all duration-300 flex flex-col`}
      >
        <div className="p-4 flex items-center justify-between">
          {sidebarOpen && (
            <h1 className="text-xl font-bold text-primary">Admin Panel</h1>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>

        <Separator />

        <ScrollArea className="flex-1 px-3 py-4">
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              
              return (
                <Link key={item.path} to={item.path}>
                  <Button
                    variant={isActive ? 'secondary' : 'ghost'}
                    className={`w-full justify-start ${!sidebarOpen && 'justify-center'}`}
                  >
                    <Icon className={`h-5 w-5 ${sidebarOpen && 'mr-3'}`} />
                    {sidebarOpen && <span>{item.label}</span>}
                  </Button>
                </Link>
              );
            })}
          </nav>
        </ScrollArea>

        <Separator />

        <div className="p-4">
          <Button
            variant="ghost"
            className={`w-full justify-start text-destructive hover:text-destructive ${
              !sidebarOpen && 'justify-center'
            }`}
            onClick={handleSignOut}
          >
            <LogOut className={`h-5 w-5 ${sidebarOpen && 'mr-3'}`} />
            {sidebarOpen && <span>Logg ut</span>}
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <div className="border-b bg-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-foreground">
                {navItems.find((item) => item.path === location.pathname)?.label || 'Admin'}
              </h2>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm text-muted-foreground">
                Logget inn som: <strong>{user?.email}</strong>
              </span>
            </div>
          </div>
        </div>

        <div className="p-6">{children}</div>
      </main>
    </div>
  );
};

export default AdminLayout;
