import { cache } from "react";
import type { Role } from "./session";
import { db } from "./supabase";

/** What anyone may know about a member. */
export type User = {
  id: string;
  username: string;
  country: string;
  role: Role;
  status: "Active" | "Banned";
  createdAt: string;
};

/** Adds the address, which only admins can read. */
export type AdminUser = User & { email: string };

type Row = { id: string; username: string; country: string; role: Role; status: User["status"]; created_at: string };
const toUser = (r: Row): User => ({ id: r.id, username: r.username, country: r.country, role: r.role, status: r.status, createdAt: r.created_at });

export const getAllUsers = cache(async (): Promise<User[]> => {
  const { data, error } = await (await db()).from("profiles").select("*").order("created_at");
  if (error) throw new Error(error.message);
  return (data as Row[]).map(toUser);
});

export async function listUsersForAdmin(): Promise<AdminUser[]> {
  const { data, error } = await (await db()).rpc("admin_list_users");
  if (error) throw new Error(error.message);
  return (data as (Row & { email: string })[]).map((r) => ({ ...toUser(r), email: r.email }));
}

export async function deleteUser(id: string): Promise<void> {
  const { error } = await (await db()).rpc("admin_delete_user", { user_id: id });
  if (error) throw new Error(error.message);
}

export async function toggleUserBan(id: string): Promise<User["status"]> {
  const { data, error } = await (await db()).rpc("admin_toggle_ban", { user_id: id });
  if (error) throw new Error(error.message);
  return data;
}
