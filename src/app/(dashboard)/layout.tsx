import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { Toaster } from '@/components/ui/sonner';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { Sidebar, Header } from '@/components/layout';
import { DriverModeProvider } from '@/contexts/driver-mode-context';
import { DashboardContent } from '@/components/dashboard-content';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect('/login');
  }

  const isDriver = session.user.role === 'DRIVER';

  return (
    <DriverModeProvider forceEnabled={isDriver}>
      <SidebarProvider>
        <Sidebar user={session.user} />
        <SidebarInset>
          <Header user={session.user} />
          <main className="flex-1 p-4 md:p-6">
            <DashboardContent>{children}</DashboardContent>
          </main>
        </SidebarInset>
        <Toaster position="top-right" richColors />
      </SidebarProvider>
    </DriverModeProvider>
  );
}
