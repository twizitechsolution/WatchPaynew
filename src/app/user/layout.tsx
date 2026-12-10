import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/AppShell";

export default async function UserLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const unreadNotifications = await prisma.notification.count({
    where: { userId: user.id, isRead: false },
  });

  return (
    <AppShell
      user={{
        id: user.id,
        uid: user.uid,
        name: user.name,
        mobile: user.mobile,
        role: user.role,
        accountStatus: user.accountStatus,
        unreadNotifications,
      }}
    >
      {children}
    </AppShell>
  );
}
