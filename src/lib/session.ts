import { cache } from "react";
import { db } from "./supabase";

export type Role = "user" | "organizer" | "admin";
export type Viewer = { id: string; username: string; email: string; country: string; role: Role; createdAt: string };

/** The signed-in member, or null for visitors and banned accounts. The role always comes from the database. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const client = await db();
  const { data } = await client.auth.getClaims();
  const id = data?.claims.sub;
  if (!id) return null;

  const { data: p } = await client.from("profiles").select("username, country, role, status, created_at").eq("id", id).maybeSingle();
  if (!p || p.status !== "Active") return null;
  return { id, username: p.username, email: String(data.claims.email ?? ""), country: p.country, role: p.role, createdAt: p.created_at };
});
