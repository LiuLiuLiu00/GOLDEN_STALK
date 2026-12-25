import React, { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Archive,
  BarChart3,
  Bot,
  ChevronDown,
  FileCheck2,
  LayoutDashboard,
  Loader2,
  LogOut,
  Mail,
  Package,
  ShoppingBag,
  Store,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { logger } from '@lark-apaas/client-toolkit/logger';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAdminLogout, useAdminMe } from '@/hooks/use-admin';
import { clearAdminToken, getAdminToken } from '@/lib/admin-auth';
import { useAgentDemo } from '@/lib/agent-demo-store';
import { cn } from '@/lib/utils';
import AdminContentSkeleton from '../components/AdminContentSkeleton';

interface AdminNavChild {
  to: string;
  label: string;
  end: boolean;
}

interface AdminNavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end: boolean;
  children?: AdminNavChild[];
}

const NAV_ITEMS: AdminNavItem[] = [
  { to: '/admin', label: '概览', icon: LayoutDashboard, end: true },
  { to: '/admin/analytics', label: '流量看板', icon: BarChart3, end: false },
  {
    to: '/admin/agent-tasks',
    label: '获客任务',
    icon: Bot,
    end: false,
    children: [
      { to: '/admin/agent-tasks', label: '被动获客', end: true },
      { to: '/admin/agent-tasks/outbound', label: '主动获客', end: false },
    ],
  },
  { to: '/admin/review', label: '内容审核', icon: FileCheck2, end: false },
  { to: '/admin/orders', label: '订单', icon: ShoppingBag, end: false },
  { to: '/admin/products', label: '商品', icon: Package, end: false },
  { to: '/admin/messages', label: '留言', icon: Mail, end: false },
  { to: '/admin/export', label: '数据导出', icon: Archive, end: false },
];

const MOBILE_NAV_ITEMS: Array<AdminNavChild & { icon: LucideIcon }> = NAV_ITEMS.flatMap((item) =>
  item.children
    ? item.children.map((child) => ({ ...child, icon: item.icon }))
    : [{ to: item.to, label: item.label, end: item.end, icon: item.icon }],
);

const AdminLayout: React.FC = () => {
  const [token] = useState<string>(() => getAdminToken() ?? '');
  const navigate = useNavigate();
  const location = useLocation();
  const [agentNavOpen, setAgentNavOpen] = useState<boolean>(() =>
    location.pathname.startsWith('/admin/agent-tasks/'),
  );

  useEffect(() => {
    if (location.pathname.startsWith('/admin/agent-tasks/')) {
      setAgentNavOpen(true);
    }
  }, [location.pathname]);
  const meQuery = useAdminMe(token);
  const logout = useAdminLogout();
  const { drafts } = useAgentDemo();
  const pendingReviewCount = drafts.filter((draft) => draft.status === 'pending').length;
  const isUnauthorized = token === '' || meQuery.isError;

  useEffect(() => {
    if (token !== '' && meQuery.isError) {
      clearAdminToken();
    }
  }, [token, meQuery.isError]);

  const handleLogout = async () => {
    if (logout.isPending) return;
    try {
      if (token !== '') {
        await logout.mutateAsync(token);
      }
    } catch (error) {
      logger.warn('管理员退出登录请求失败', error);
    } finally {
      clearAdminToken();
      toast.success('已退出登录');
      navigate('/admin/login', { replace: true });
    }
  };

  if (isUnauthorized) {
    return <Navigate to="/admin/login" replace />;
  }

  const admin = meQuery.data;
  const isLoading = meQuery.isPending;

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col bg-sidebar text-sidebar-foreground lg:flex">
        <div className="px-5 pb-5 pt-6">
          <p className="tnum text-[10px] uppercase tracking-[0.24em] text-wheat">
            Atelier Console
          </p>
          <p className="font-display mt-1 text-xl font-medium tracking-wide">GOLDEN STALK</p>
          <div className="straw-rule mt-4 rounded-full" />
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2" aria-label="后台导航">
          {NAV_ITEMS.map((item) => {
            if (item.children) {
              const groupActive =
                location.pathname === item.to || location.pathname.startsWith(item.to + '/');
              return (
                <div key={item.label} className="space-y-0.5">
                  <button
                    type="button"
                    aria-expanded={agentNavOpen}
                    onClick={() => setAgentNavOpen((open) => !open)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-md border-l-2 px-3 py-2.5 text-left text-sm transition-colors',
                      groupActive
                        ? 'border-wheat bg-sidebar-accent/70 font-medium text-wheat'
                        : 'border-transparent text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground',
                    )}
                  >
                    <item.icon className="size-4" />
                    {item.label}
                    <ChevronDown
                      className={cn(
                        'ml-auto size-3.5 transition-transform duration-200',
                        agentNavOpen ? 'rotate-180' : '',
                      )}
                    />
                  </button>
                  {agentNavOpen ? (
                  <div className="space-y-0.5 pl-5">
                    {item.children.map((child) => (
                      <NavLink
                        key={child.to}
                        to={child.to}
                        end={child.end}
                        className={({ isActive }) =>
                          cn(
                            'flex items-center gap-2 rounded-md px-3 py-2 text-[13px] transition-colors',
                            isActive
                              ? 'bg-sidebar-accent font-medium text-wheat'
                              : 'text-sidebar-foreground/65 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground',
                          )
                        }
                      >
                        <span className="size-1 rounded-full bg-current opacity-60" aria-hidden="true" />
                        {child.label}
                      </NavLink>
                    ))}
                  </div>
                  ) : null}
                </div>
              );
            }
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-md border-l-2 px-3 py-2.5 text-sm transition-colors',
                    isActive
                      ? 'border-wheat bg-sidebar-accent font-medium text-wheat'
                      : 'border-transparent text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground',
                  )
                }
              >
                <item.icon className="size-4" />
                {item.label}
                {item.to === '/admin/review' && pendingReviewCount > 0 ? (
                  <span className="tnum ml-auto rounded-full bg-wheat/25 px-1.5 text-[11px] font-medium leading-4 text-wheat">
                    {pendingReviewCount}
                  </span>
                ) : null}
              </NavLink>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-sidebar-border px-3 py-4">
          {isLoading ? (
            <div className="flex items-center gap-3 px-3 py-2" aria-hidden="true">
              <Skeleton className="size-8 rounded-full bg-sidebar-accent" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3 w-20 bg-sidebar-accent" />
                <Skeleton className="h-2.5 w-28 bg-sidebar-accent" />
              </div>
            </div>
          ) : admin ? (
            <div className="flex items-center gap-3 px-3 py-2">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-sidebar-accent text-wheat">
                <UserRound className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium text-sidebar-foreground">
                  {admin.name}
                </p>
                <p className="truncate text-[11px] text-sidebar-foreground/60">{admin.email}</p>
              </div>
            </div>
          ) : null}

          <Link
            to="/"
            className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
          >
            <Store className="size-4" />
            返回店铺
          </Link>
          <Button
            type="button"
            variant="ghost"
            className="w-full justify-start gap-3 px-3 text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
            disabled={logout.isPending}
            onClick={() => void handleLogout()}
          >
            {logout.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <LogOut className="size-4" />
            )}
            {logout.isPending ? '退出中…' : '退出登录'}
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 bg-sidebar text-sidebar-foreground lg:hidden">
          <div className="flex items-center justify-between gap-3 px-5 pt-4">
            <div className="min-w-0">
              <p className="tnum text-[9px] uppercase tracking-[0.22em] text-wheat">
                Atelier Console
              </p>
              <p className="font-display text-base font-medium leading-tight tracking-wide">
                GOLDEN STALK
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="shrink-0 gap-1.5 text-sidebar-foreground/85 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
              disabled={logout.isPending}
              onClick={() => void handleLogout()}
            >
              {logout.isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <LogOut className="size-3.5" />
              )}
              退出
            </Button>
          </div>
          <nav
            className="mt-3 flex items-center gap-1 overflow-x-auto px-4 pb-2"
            aria-label="后台导航"
          >
            {MOBILE_NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md border-b-2 px-3 py-2 text-sm transition-colors',
                    isActive
                      ? 'border-wheat bg-sidebar-accent font-medium text-wheat'
                      : 'border-transparent text-sidebar-foreground/70 hover:bg-sidebar-accent/60',
                  )
                }
              >
                <item.icon className="size-4" />
                {item.label}
                {item.to === '/admin/review' && pendingReviewCount > 0 ? (
                  <span className="tnum rounded-full bg-wheat/25 px-1.5 text-[11px] font-medium leading-4 text-wheat">
                    {pendingReviewCount}
                  </span>
                ) : null}
              </NavLink>
            ))}
            <Link
              to="/"
              className="ml-auto flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-2 text-sm text-sidebar-foreground/70 hover:text-sidebar-foreground"
            >
              <Store className="size-4" />
              返回店铺
            </Link>
          </nav>
        </header>

        <main className="min-w-0 flex-1 px-5 py-6 lg:px-8">
          {isLoading ? <AdminContentSkeleton /> : <Outlet />}
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
