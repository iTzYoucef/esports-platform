export interface SiteSettings {
  siteName: string;
  siteLogo?: string; // base64 image data or URL
  favicon?: string; // base64 or URL
  primaryColor: string; // Hex color
  accentColor: string; // Hex color
  heroBanner?: string; // base64 or URL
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
  siteName: "eFootball Platform",
  siteLogo: "",
  favicon: "",
  primaryColor: "#00f0ff", // cyan
  accentColor: "#9d4edd", // purple
  heroBanner: "/images/hero-bg.jpg",
  heroTitle: "The Ultimate Esports Arena",
  heroSubtitle: "Join elite tournaments, compete in leagues, and conquer the leaderboard.",
  footerText: "© 2026 eFootball Platform. All rights reserved. Powering competitive gaming.",
  contactEmail: "support@efootball.com",
  contactSupportInfo: "Available 24/7 for tournament dispute resolution.",
  socials: {
    twitter: "https://twitter.com/efootball",
    discord: "https://discord.gg/efootball",
    youtube: "https://youtube.com/efootball",
    instagram: "https://instagram.com/efootball",
  },
  announcement: {
    enabled: false,
    text: "🔥 Season 6 Registration is now LIVE! Sign up now and claim your spot.",
    backgroundColor: "#9d4edd",
    textColor: "#ffffff",
  },
  maintenanceMode: false,
  features: {
    registrationsEnabled: true,
    tournamentsEnabled: true,
    organizerCreationEnabled: true,
  },
};

// Conditional dynamic require to prevent Next.js bundling fs/path in client components
let fs: any = null;
let path: any = null;
let filePath = "";

if (typeof window === "undefined") {
  try {
    fs = require("fs");
    path = require("path");
    filePath = path.join(process.cwd(), "src", "lib", "settings.json");
  } catch (e) {
    console.error("Failed to load server environment modules:", e);
  }
}

export function getSiteSettings(): SiteSettings {
  if (typeof window !== "undefined" || !fs) {
    return DEFAULT_SETTINGS;
  }

  try {
    if (!fs.existsSync(filePath)) {
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      fs.writeFileSync(filePath, JSON.stringify(DEFAULT_SETTINGS, null, 2));
      return DEFAULT_SETTINGS;
    }
    const data = fs.readFileSync(filePath, "utf-8");
    return { ...DEFAULT_SETTINGS, ...JSON.parse(data) };
  } catch (e) {
    return DEFAULT_SETTINGS;
  }
}

export function updateSiteSettings(updates: Partial<SiteSettings>): SiteSettings {
  if (typeof window !== "undefined" || !fs) {
    throw new Error("Update settings can only be called on the server side");
  }

  try {
    const current = getSiteSettings();
    const updated = {
      ...current,
      ...updates,
      socials: {
        ...current.socials,
        ...updates.socials,
      },
      announcement: {
        ...current.announcement,
        ...updates.announcement,
      },
      features: {
        ...current.features,
        ...updates.features,
      },
    };
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(updated, null, 2));
    return updated;
  } catch (e) {
    console.error("Failed to update site settings:", e);
    throw new Error("Failed to save site settings");
  }
}
