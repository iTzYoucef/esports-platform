import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifySession } from "@/lib/session";
import { getAllUsers } from "@/lib/auth-store";
import { getAllTournaments } from "@/lib/tournament-store";
import { getSiteSettings } from "@/lib/settings-store";
import AdminDashboardContent from "@/components/AdminDashboardContent";

export default async function AdminDashboard() {
  const cookieStore = await cookies();
  const token = cookieStore.get("session")?.value;
  const sessionUser = token ? await verifySession(token) : null;

  // Protect admin panel - only super admins allowed
  if (!sessionUser || sessionUser.role !== "admin") {
    redirect("/");
  }

  const users = getAllUsers();
  const tournaments = getAllTournaments();
  const settings = getSiteSettings();

  return (
    <AdminDashboardContent 
      initialUsers={users} 
      initialTournaments={tournaments} 
      initialSettings={settings}
    />
  );
}
