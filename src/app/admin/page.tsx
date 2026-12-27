import { redirect } from "next/navigation";
import { getViewer } from "@/lib/session";
import { listUsersForAdmin } from "@/lib/auth-store";
import { getAllTournaments } from "@/lib/tournament-store";
import { getSiteSettings } from "@/lib/settings-store";
import AdminDashboardContent from "@/components/AdminDashboardContent";

export default async function AdminDashboard() {
  const sessionUser = await getViewer();

  // Protect admin panel - only super admins allowed
  if (!sessionUser || sessionUser.role !== "admin") {
    redirect("/");
  }

  const [users, tournaments, settings] = await Promise.all([listUsersForAdmin(), getAllTournaments(), getSiteSettings()]);

  return (
    <AdminDashboardContent 
      initialUsers={users} 
      initialTournaments={tournaments} 
      initialSettings={settings}
    />
  );
}
