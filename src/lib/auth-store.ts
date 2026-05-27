import fs from "fs";
import path from "path";
import { hashPassword, generateSalt } from "./crypto";

const filePath = path.join(process.cwd(), "src", "lib", "users.json");

export type UserStats = {
  matchesPlayed: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
};

export type MatchRecord = {
  id: string;
  opponent: string;
  opponentAvatar?: string;
  result: "W" | "D" | "L";
  score: string;
  tournament: string;
  date: string;
};

export type User = {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
  salt: string;
  role: "user" | "organizer" | "admin";
  country: string;
  createdAt: string;
  stats: UserStats;
  tournaments: string[];
  recentMatches: MatchRecord[];
  status?: "Active" | "Banned";
};

function readUsers(): User[] {
  try {
    if (!fs.existsSync(filePath)) {
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      fs.writeFileSync(filePath, JSON.stringify([], null, 2));
      return [];
    }
    const data = fs.readFileSync(filePath, "utf-8");
    return JSON.parse(data);
  } catch (e) {
    return [];
  }
}

function writeUsers(users: User[]) {
  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(users, null, 2));
  } catch (e) {
    console.error("Failed to write users database file:", e);
  }
}

export async function ensureAdminCreated() {
  const users = readUsers();
  if (!users.find((u) => u.role === "admin")) {
    const salt = generateSalt();
    const passwordHash = await hashPassword("AdminPassword123", salt);
    const adminUser: User = {
      id: "admin-uuid-0000-0000-000000000000",
      username: "admin",
      email: "admin@efootball.com",
      passwordHash,
      salt,
      role: "admin",
      country: "Algeria",
      createdAt: new Date().toLocaleDateString("en-US", { year: "numeric", month: "long" }),
      stats: {
        matchesPlayed: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        goalsFor: 0,
        goalsAgainst: 0,
      },
      tournaments: [],
      recentMatches: [],
      status: "Active",
    };
    users.push(adminUser);
    writeUsers(users);
  }
}

export async function createUser(
  username: string,
  email: string,
  password: string,
  role: "user" | "organizer" | "admin" = "user",
  country: string = "United States"
) {
  await ensureAdminCreated();
  const users = readUsers();
  
  if (users.find((u) => u.email.toLowerCase() === email.toLowerCase())) {
    throw new Error("Email already registered");
  }
  if (users.find((u) => u.username.toLowerCase() === username.toLowerCase())) {
    throw new Error("Username already taken");
  }

  const salt = generateSalt();
  const passwordHash = await hashPassword(password, salt);
  const newUser: User = {
    id: crypto.randomUUID(),
    username,
    email,
    passwordHash,
    salt,
    role,
    country,
    createdAt: new Date().toLocaleDateString("en-US", { year: "numeric", month: "long" }),
    stats: {
      matchesPlayed: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      goalsFor: 0,
      goalsAgainst: 0,
    },
    tournaments: [],
    recentMatches: [],
    status: "Active",
  };
  users.push(newUser);
  writeUsers(users);
  return { id: newUser.id, username: newUser.username, email: newUser.email, role: newUser.role };
}

export async function authenticateUser(email: string, password: string) {
  await ensureAdminCreated();
  const users = readUsers();
  const user = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (!user) return null;

  const hash = await hashPassword(password, user.salt);
  if (hash === user.passwordHash) {
    return { id: user.id, username: user.username, email: user.email, role: user.role };
  }
  return null;
}

export async function getUserById(id: string): Promise<User | null> {
  await ensureAdminCreated();
  const users = readUsers();
  return users.find((u) => u.id === id) || null;
}

export async function upgradeToOrganizer(id: string): Promise<User> {
  await ensureAdminCreated();
  const users = readUsers();
  const idx = users.findIndex((u) => u.id === id);
  if (idx === -1) throw new Error("User not found");

  if (users[idx].role === "user") {
    users[idx].role = "organizer";
    writeUsers(users);
  }
  return users[idx];
}

export async function addTournamentToUser(userId: string, tournamentName: string) {
  await ensureAdminCreated();
  const users = readUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) return;

  if (!users[idx].tournaments.includes(tournamentName)) {
    users[idx].tournaments.push(tournamentName);
    writeUsers(users);
  }
}

export function getAllUsers(): User[] {
  const users = readUsers();
  return users;
}

export function deleteUser(id: string): void {
  const users = readUsers();
  const filtered = users.filter((u) => u.id !== id);
  writeUsers(filtered);
}

export function toggleUserBan(id: string): User {
  const users = readUsers();
  const idx = users.findIndex((u) => u.id === id);
  if (idx === -1) throw new Error("User not found");

  // Keep admin unbannable
  if (users[idx].role === "admin") {
    throw new Error("Admin cannot be banned");
  }

  users[idx].status = users[idx].status === "Banned" ? "Active" : "Banned";
  writeUsers(users);
  return users[idx];
}

