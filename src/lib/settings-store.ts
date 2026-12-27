import { cache } from "react";
import { db } from "./supabase";

export interface SiteSettings {
  siteName: string;
  siteLogo?: string;
  favicon?: string;
  primaryColor: string; // Hex color
  accentColor: string; // Hex color
  /** Still picture behind the headline, used until a hero video is switched on. */
  heroBanner?: string;
  heroTitle?: string;
  heroSubtitle?: string;
  footerText: string;
  contactEmail: string;
  contactSupportInfo?: string;
  socials: {
    twitter?: string;
    discord?: string;
    youtube?: string;
    instagram?: string;
  };
  announcement: {
    enabled: boolean;
    text: string;
    backgroundColor: string;
    textColor: string;
  };
  maintenanceMode: boolean;
  features: {
    registrationsEnabled: boolean;
    tournamentsEnabled: boolean;
    organizerCreationEnabled: boolean;
  };
}

const DEFAULT_SETTINGS: SiteSettings = {
  siteName: "Esports DZ",
  siteLogo: "/media/logo.png",
  favicon: "",
  primaryColor: "#0077c8",
  accentColor: "#12a5df",
  heroBanner: "",
  heroTitle: "Pick your game.<br />Take the title.",
  heroSubtitle: "Cups and leagues for every game. Enter, play your matches, and climb a ranking built only on real results.",
  footerText: "© 2026 Esports DZ. All rights reserved.",
  contactEmail: "support@efootball.com",
  contactSupportInfo: "Available 24/7 for tournament dispute resolution.",
  socials: {
    twitter: "https://twitter.com/efootball",
    discord: "https://discord.gg/efootball",
    youtube: "https://youtube.com/efootball",
    instagram: "https://instagram.com/efootball",
  },
  announcement: {
    enabled: true,
    text: "Season 6 registration is open. Claim your spot.",
    backgroundColor: "#0077c8",
    textColor: "#ffffff",
  },
  maintenanceMode: false,
  features: {
    registrationsEnabled: true,
    tournamentsEnabled: true,
    organizerCreationEnabled: true,
  },
};

export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  const { data, error } = await (await db()).from("site_settings").select("data").maybeSingle();
  if (error) throw new Error(error.message);
  const settings: SiteSettings = { ...DEFAULT_SETTINGS, ...data?.data };
  // Colours saved for the old black theme cannot be read on white.
  if (settings.primaryColor === "#fff100") settings.primaryColor = DEFAULT_SETTINGS.primaryColor;
  if (settings.accentColor === "#ffd21f") settings.accentColor = DEFAULT_SETTINGS.accentColor;
  if (settings.announcement.backgroundColor === "#d21034") {
    settings.announcement = { ...settings.announcement, backgroundColor: DEFAULT_SETTINGS.announcement.backgroundColor };
  }
  return settings;
});

export async function updateSiteSettings(updates: Partial<SiteSettings>): Promise<SiteSettings> {
  const current = await getSiteSettings();
  const updated: SiteSettings = {
    ...current,
    ...updates,
    socials: { ...current.socials, ...updates.socials },
    announcement: { ...current.announcement, ...updates.announcement },
    features: { ...current.features, ...updates.features },
  };
  const { error } = await (await db()).from("site_settings").upsert({ id: true, data: updated });
  if (error) throw new Error(error.message);
  return updated;
}
