import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { Toaster } from '@/components/ui/sonner';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { Sidebar, Header, DriverBottomNav, type SidebarBadges } from '@/components/layout';
import { DriverModeProvider } from '@/contexts/driver-mode-context';
import { DashboardContent } from '@/components/dashboard-content';
import { prisma } from '@/lib/prisma';
import { can, type UserRole } from '@/lib/permissions';

async function getSidebarBadges(role: UserRole): Promise<SidebarBadges> {
  if (!can.viewMainMenu(role)) {
    return {};
  }

  try {
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

    const [perizinan, pengajuan, tax] = await Promise.all([
      prisma.perizinan.count({ where: { status: 'PENDING' } }),
      prisma.pengajuan.count({ where: { status: 'PENDING' } }),
      prisma.tax.count({
        where: {
          isPaid: false,
          dueDate: { lte: thirtyDaysFromNow },
        },
      }),
    ]);

    return { perizinan, pengajuan, tax };
  } catch {
    return {};
  }
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  const role = (session.user.role as UserRole) ?? 'USER';
  const isDriver = role === 'DRIVER';
  const badges = isDriver ? {} : await getSidebarBadges(role);

  return (
    <DriverModeProvider forceEnabled={isDriver}>
      <SidebarProvider>
        <Sidebar user={session.user} badges={badges} />
        <SidebarInset className="min-w-0 overflow-x-hidden">
          <Header user={session.user} />
          <main className="min-w-0 flex-1 p-4 md:p-6">
            <DashboardContent>{children}</DashboardContent>
          </main>
          <DriverBottomNav />
        </SidebarInset>
        <Toaster position="top-right" richColors />
      </SidebarProvider>
    </DriverModeProvider>
  );
}
