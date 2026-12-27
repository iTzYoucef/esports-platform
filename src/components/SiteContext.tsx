"use client";
import { createContext, useContext } from "react";
import type { SiteSettings } from "@/lib/settings-store";

export type SiteInfo = {
  siteName: string;
  logoUrl: string | null;
  footer: Pick<SiteSettings, "footerText" | "contactEmail" | "contactSupportInfo" | "socials">;
  user: { id: string; username: string; role: "user" | "organizer" | "admin" } | null;
};

const SiteContext = createContext<SiteInfo>({ siteName: "Esports DZ", logoUrl: null, user: null, footer: { footerText: "", contactEmail: "", socials: {} } });

export function SiteProvider({ value, children }: { value: SiteInfo; children: React.ReactNode }) {
  return <SiteContext value={value}>{children}</SiteContext>;
}

export const useSite = () => useContext(SiteContext);
