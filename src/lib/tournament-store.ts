import fs from "fs";
import path from "path";

const filePath = path.join(process.cwd(), "src", "lib", "tournaments.json");

export type ParticipantStatus = "pending" | "approved" | "rejected";

export type TournamentParticipant = {
  userId: string;
  username: string;
  avatar?: string;
  status: ParticipantStatus;
};

export type TournamentType = "Cup" | "League" | "Group Stage + Knockout";
export type MatchFormat = "Single Match" | "Best of 3" | "Home and Away";
export type TournamentStatus = "registration" | "active" | "completed";

export type TournamentBranding = {
  primaryColor?: string;
  accentColor?: string;
  titleStyle?: "standard" | "neon" | "metallic" | "cyberpunk";
  sponsorLogos?: string[]; // Array of base64 images
};

export type Match = {
  id: string;
  round: number; // 1 = R1, 2 = R2, etc.
  roundName: string; // e.g. "Round of 16", "Quarterfinals", "Group Stage"
  group?: string; // Group name if group match
  player1Id: string;
  player1Name: string;
  player2Id: string;
  player2Name: string;
  player1Score?: number;
  player2Score?: number;
  winnerId?: string;
  status: "pending" | "played";
  matchIndex: number; // position within round for bracket logic
};

export type TournamentGroup = {
  name: string; // "Group A", "Group B", etc.
  playerIds: string[];
};

export type Tournament = {
  id: string;
  name: string;
  description: string;
  coverImage?: string;
  maxPlayers: number;
  registrationDeadline: string;
  startDate: string;
  type: TournamentType;
  matchFormat: MatchFormat;
  rules: string;
  creatorId: string; // User ID of organizer
  status: TournamentStatus;
  participants: TournamentParticipant[];
  branding?: TournamentBranding;
  groups?: TournamentGroup[];
  matches?: Match[];
  drawStatus?: "none" | "generated" | "knockout";
};

const DEFAULT_TOURNAMENTS: Tournament[] = [
  {
    id: "default-cup-1",
    name: "eFootball Champions Cup 2026",
    description: "The premium knockout tournament for the best eFootball players globally. Prove your skills in single elimination matches.",
    coverImage: "/images/cup-banner.jpg",
    maxPlayers: 16,
    registrationDeadline: "2026-06-10",
    startDate: "2026-06-12",
    type: "Cup",
    matchFormat: "Best of 3",
    rules: "1. Respect all competitors.\n2. Matches must be played on standard network settings.\n3. Disconnections must be reported with proof.",
    creatorId: "admin-uuid-0000-0000-000000000000",
    status: "registration",
    participants: [],
  },
  {
    id: "default-league-1",
    name: "eFootball Elite League Season 6",
    description: "A continuous league mode where consistency is key. Face every opponent home and away to claim the top spot.",
    coverImage: "/images/league-banner.jpg",
    maxPlayers: 10,
    registrationDeadline: "2026-06-08",
    startDate: "2026-06-15",
    type: "League",
    matchFormat: "Home and Away",
    rules: "1. Standard 3 points for win, 1 for draw, 0 for loss.\n2. Goal difference determines ties.\n3. Matches must be scheduled in coordination with admins.",
    creatorId: "admin-uuid-0000-0000-000000000000",
    status: "registration",
    participants: [],
  }
];

function readTournaments(): Tournament[] {
  try {
    if (!fs.existsSync(filePath)) {
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      fs.writeFileSync(filePath, JSON.stringify(DEFAULT_TOURNAMENTS, null, 2));
      return DEFAULT_TOURNAMENTS;
    }
    const data = fs.readFileSync(filePath, "utf-8");
    return JSON.parse(data);
  } catch (e) {
    return DEFAULT_TOURNAMENTS;
  }
}

function writeTournaments(tournaments: Tournament[]) {
  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(tournaments, null, 2));
  } catch (e) {
    console.error("Failed to write tournaments data file:", e);
  }
}

export function getAllTournaments(): Tournament[] {
  return readTournaments();
}

export function getTournamentById(id: string): Tournament | null {
  const list = readTournaments();
  return list.find((t) => t.id === id) || null;
}

export function createTournament(data: Omit<Tournament, "id" | "status" | "participants">): Tournament {
  const tournaments = readTournaments();
  const newTournament: Tournament = {
    ...data,
    id: crypto.randomUUID(),
    status: "registration",
    participants: [],
    drawStatus: "none",
  };
  tournaments.push(newTournament);
  writeTournaments(tournaments);
  return newTournament;
}

export function updateTournament(id: string, updates: Partial<Omit<Tournament, "id" | "creatorId">>): Tournament {
  const tournaments = readTournaments();
  const idx = tournaments.findIndex((t) => t.id === id);
  if (idx === -1) throw new Error("Tournament not found");

  tournaments[idx] = {
    ...tournaments[idx],
    ...updates,
  };
  writeTournaments(tournaments);
  return tournaments[idx];
}

export function deleteTournament(id: string) {
  const tournaments = readTournaments();
  const filtered = tournaments.filter((t) => t.id !== id);
  writeTournaments(filtered);
}

export function joinTournament(tournamentId: string, participant: TournamentParticipant): Tournament {
  const tournaments = readTournaments();
  const idx = tournaments.findIndex((t) => t.id === tournamentId);
  if (idx === -1) throw new Error("Tournament not found");

  const t = tournaments[idx];
  if (t.participants.some((p) => p.userId === participant.userId)) {
    throw new Error("Already joined this tournament");
  }
  if (t.participants.length >= t.maxPlayers) {
    throw new Error("Tournament is full");
  }

  t.participants.push(participant);
  writeTournaments(tournaments);
  return t;
}

export function manageParticipantStatus(
  tournamentId: string,
  userId: string,
  status: ParticipantStatus
): Tournament {
  const tournaments = readTournaments();
  const idx = tournaments.findIndex((t) => t.id === tournamentId);
  if (idx === -1) throw new Error("Tournament not found");

  const t = tournaments[idx];
  const pIdx = t.participants.findIndex((p) => p.userId === userId);
  if (pIdx === -1) throw new Error("Participant not found");

  t.participants[pIdx].status = status;
  writeTournaments(tournaments);
  return t;
}

// ── Draw & Schedule Generation Helpers ── //

function getRoundName(totalPlayers: number, roundNum: number): string {
  const roundsRemaining = Math.log2(totalPlayers) - roundNum + 1;
  if (roundsRemaining === 1) return "Final";
  if (roundsRemaining === 2) return "Semifinals";
  if (roundsRemaining === 3) return "Quarterfinals";
  return `Round of ${Math.pow(2, roundsRemaining)}`;
}

export function generateTournamentDraw(tournamentId: string, drawType: "random" | "manual"): Tournament {
  const tournaments = readTournaments();
  const idx = tournaments.findIndex((t) => t.id === tournamentId);
  if (idx === -1) throw new Error("Tournament not found");

  const t = tournaments[idx];
  const players = t.participants.filter(p => p.status === "approved");

  if (players.length < 2) {
    throw new Error("Cannot generate draw with less than 2 approved players");
  }

  // Shuffle players if random
  if (drawType === "random") {
    players.sort(() => Math.random() - 0.5);
  }

  t.matches = [];
  t.groups = [];

  if (t.type === "Cup") {
    // Determine closest power of 2 size
    const totalSize = Math.pow(2, Math.ceil(Math.log2(players.length)));
    
    // Fill first round with players and BYEs
    const firstRoundMatches: Match[] = [];
    const numMatches = totalSize / 2;

    for (let i = 0; i < numMatches; i++) {
      const p1 = players[i * 2] || null;
      const p2 = players[i * 2 + 1] || null;

      firstRoundMatches.push({
        id: crypto.randomUUID(),
        round: 1,
        roundName: getRoundName(totalSize, 1),
        player1Id: p1 ? p1.userId : "BYE",
        player1Name: p1 ? p1.username : "BYE",
        player2Id: p2 ? p2.userId : "BYE",
        player2Name: p2 ? p2.username : "BYE",
        status: (p1 && p2) ? "pending" : "played",
        player1Score: (!p1 || !p2) ? 0 : undefined,
        player2Score: (!p1 || !p2) ? 0 : undefined,
        winnerId: !p1 ? (p2 ? p2.userId : "BYE") : (!p2 ? p1.userId : undefined),
        matchIndex: i,
      });
    }

    t.matches.push(...firstRoundMatches);

    // Pre-create upper rounds with placeholder TBDs
    let currentRoundSize = totalSize / 2;
    let roundNum = 2;

    while (currentRoundSize > 1) {
      currentRoundSize = currentRoundSize / 2;
      const roundName = getRoundName(totalSize, roundNum);
      
      for (let i = 0; i < currentRoundSize; i++) {
        t.matches.push({
          id: crypto.randomUUID(),
          round: roundNum,
          roundName,
          player1Id: "TBD",
          player1Name: "TBD",
          player2Id: "TBD",
          player2Name: "TBD",
          status: "pending",
          matchIndex: i,
        });
      }
      roundNum++;
    }

    t.drawStatus = "generated";
    t.status = "active";
  } 
  
  else if (t.type === "League") {
    // Generate Round Robin
    const n = players.length;
    const list = [...players];
    if (n % 2 !== 0) {
      list.push({ userId: "BYE", username: "BYE", status: "approved" });
    }

    const totalRounds = list.length - 1;
    const matchesPerRound = list.length / 2;

    // Home and Away multiplier
    const scheduleRounds = t.matchFormat === "Home and Away" ? totalRounds * 2 : totalRounds;

    for (let r = 0; r < scheduleRounds; r++) {
      const isAway = r >= totalRounds;
      const actualRound = r % totalRounds;

      for (let i = 0; i < matchesPerRound; i++) {
        const homeIdx = (actualRound + i) % (list.length - 1);
        let awayIdx = (list.length - 1 - i + actualRound) % (list.length - 1);
        if (i === 0) {
          awayIdx = list.length - 1;
        }

        const p1 = isAway ? list[awayIdx] : list[homeIdx];
        const p2 = isAway ? list[homeIdx] : list[awayIdx];

        if (p1.userId === "BYE" || p2.userId === "BYE") {
          continue; // skip BYE matches in fixtures
        }

        t.matches.push({
          id: crypto.randomUUID(),
          round: r + 1,
          roundName: `Round ${r + 1}`,
          player1Id: p1.userId,
          player1Name: p1.username,
          player2Id: p2.userId,
          player2Name: p2.username,
          status: "pending",
          matchIndex: i,
        });
      }
    }

    t.drawStatus = "generated";
    t.status = "active";
  } 
  
  else if (t.type === "Group Stage + Knockout") {
    // Split into groups of 4 players
    const groupCount = Math.ceil(players.length / 4);
    
    // Generate empty groups
    for (let g = 0; g < groupCount; g++) {
      const groupName = `Group ${String.fromCharCode(65 + g)}`; // Group A, Group B...
      t.groups.push({
        name: groupName,
        playerIds: []
      });
    }

    // Populate groups
    players.forEach((p, idx) => {
      const groupIdx = idx % groupCount;
      t.groups![groupIdx].playerIds.push(p.userId);
    });

    // Generate round robin matches for each group
    t.groups.forEach(g => {
      const groupPlayers = players.filter(p => g.playerIds.includes(p.userId));
      const n = groupPlayers.length;

      // Group stage matches
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          t.matches!.push({
            id: crypto.randomUUID(),
            round: 1,
            roundName: "Group Stage",
            group: g.name,
            player1Id: groupPlayers[i].userId,
            player1Name: groupPlayers[i].username,
            player2Id: groupPlayers[j].userId,
            player2Name: groupPlayers[j].username,
            status: "pending",
            matchIndex: 0,
          });
        }
      }
    });

    t.drawStatus = "generated";
    t.status = "active";
  }

  writeTournaments(tournaments);
  return t;
}

export function reportMatchResult(
  tournamentId: string,
  matchId: string,
  score1: number,
  score2: number,
  winnerId: string
): Tournament {
  const tournaments = readTournaments();
  const idx = tournaments.findIndex((t) => t.id === tournamentId);
  if (idx === -1) throw new Error("Tournament not found");

  const t = tournaments[idx];
  if (!t.matches) throw new Error("Draw matches not generated yet");

  const mIdx = t.matches.findIndex(m => m.id === matchId);
  if (mIdx === -1) throw new Error("Match not found");

  const m = t.matches[mIdx];
  m.player1Score = score1;
  m.player2Score = score2;
  m.winnerId = winnerId;
  m.status = "played";

  // Cup Mode Bracket Progression
  if (t.type === "Cup" || t.drawStatus === "knockout") {
    const nextRound = m.round + 1;
    const nextMatchIdx = Math.floor(m.matchIndex / 2);
    const isPlayer1 = m.matchIndex % 2 === 0;

    const nextMatch = t.matches.find(x => x.round === nextRound && x.matchIndex === nextMatchIdx);
    
    if (nextMatch) {
      if (isPlayer1) {
        nextMatch.player1Id = winnerId;
        nextMatch.player1Name = winnerId === m.player1Id ? m.player1Name : m.player2Name;
      } else {
        nextMatch.player2Id = winnerId;
        nextMatch.player2Name = winnerId === m.player1Id ? m.player1Name : m.player2Name;
      }
    }
  }

  writeTournaments(tournaments);
  return t;
}

// ── Advance Group Stage to Knockout Bracket ── //

export function advanceGroupStageToKnockout(tournamentId: string): Tournament {
  const tournaments = readTournaments();
  const idx = tournaments.findIndex((t) => t.id === tournamentId);
  if (idx === -1) throw new Error("Tournament not found");

  const t = tournaments[idx];
  if (t.type !== "Group Stage + Knockout") throw new Error("Tournament is not in Group Stage mode");
  if (!t.groups || !t.matches) throw new Error("Group stage not initialized");

  // Verify all group matches are played
  const unplayedGroup = t.matches.filter(m => m.round === 1 && m.status === "pending");
  if (unplayedGroup.length > 0) {
    throw new Error("Cannot advance yet. There are unplayed group stage matches.");
  }

  // Calculate standings for each group
  const groupStandings = t.groups.map(g => {
    const table = g.playerIds.map(pid => {
      const pMatches = t.matches!.filter(m => m.round === 1 && m.group === g.name && (m.player1Id === pid || m.player2Id === pid));
      
      let wins = 0, draws = 0, losses = 0, gf = 0, ga = 0;
      
      pMatches.forEach(m => {
        if (m.status === "played") {
          const isP1 = m.player1Id === pid;
          const selfScore = isP1 ? m.player1Score! : m.player2Score!;
          const oppScore = isP1 ? m.player2Score! : m.player1Score!;
          gf += selfScore;
          ga += oppScore;
          if (m.winnerId === pid) wins++;
          else if (m.winnerId === "draw") draws++;
          else losses++;
        }
      });

      return {
        playerId: pid,
        username: t.participants.find(p => p.userId === pid)?.username || "Unknown",
        wins,
        draws,
        losses,
        goalsFor: gf,
        goalsAgainst: ga,
        gd: gf - ga,
        points: wins * 3 + draws * 1
      };
    });

    // Sort by points desc, gd desc, gf desc
    table.sort((a, b) => b.points - a.points || b.gd - a.gd || b.goalsFor - a.goalsFor);
    return {
      groupName: g.name,
      standings: table
    };
  });

  const qualified: string[] = [];

  // Determine qualified players based on player capacity sizes (8, 16, 24, 32)
  if (t.maxPlayers === 8) {
    // 2 groups of 4. Top 2 qualified from each (4 players total). Starts Semifinals.
    groupStandings.forEach(gs => {
      qualified.push(gs.standings[0].playerId, gs.standings[1].playerId);
    });
  } else if (t.maxPlayers === 16) {
    // 4 groups of 4. Top 2 qualified from each (8 players total). Starts Quarterfinals.
    groupStandings.forEach(gs => {
      qualified.push(gs.standings[0].playerId, gs.standings[1].playerId);
    });
  } else if (t.maxPlayers === 24) {
    // 6 groups of 4. Top 2 from each group (12 players) + 4 best 3rd place players. Starts Round of 16.
    groupStandings.forEach(gs => {
      qualified.push(gs.standings[0].playerId, gs.standings[1].playerId);
    });

    // Gather all 3rd places
    const thirdPlaces = groupStandings.map(gs => gs.standings[2]);
    // Sort 3rd places by points desc, gd desc, gf desc
    thirdPlaces.sort((a, b) => b.points - a.points || b.gd - a.gd || b.goalsFor - a.goalsFor);
    // Add top 4
    thirdPlaces.slice(0, 4).forEach(tp => qualified.push(tp.playerId));
  } else if (t.maxPlayers === 32) {
    // 8 groups of 4. Top 2 from each (16 players total). Starts Round of 16.
    groupStandings.forEach(gs => {
      qualified.push(gs.standings[0].playerId, gs.standings[1].playerId);
    });
  } else {
    // Fallback: take top 2 from each group
    groupStandings.forEach(gs => {
      if (gs.standings[0]) qualified.push(gs.standings[0].playerId);
      if (gs.standings[1]) qualified.push(gs.standings[1].playerId);
    });
  }

  // Generate Knockout matches starting from round 2 (round 1 was group stage)
  const totalSize = Math.pow(2, Math.ceil(Math.log2(qualified.length)));
  let currentRoundSize = totalSize / 2;
  let roundNum = 2; // R2 = Knockout round 1

  // First Knockout round matching
  for (let i = 0; i < currentRoundSize; i++) {
    const p1Id = qualified[i * 2] || "BYE";
    const p2Id = qualified[i * 2 + 1] || "BYE";

    t.matches.push({
      id: crypto.randomUUID(),
      round: roundNum,
      roundName: getRoundName(totalSize, 1),
      player1Id: p1Id,
      player1Name: t.participants.find(p => p.userId === p1Id)?.username || "BYE",
      player2Id: p2Id,
      player2Name: t.participants.find(p => p.userId === p2Id)?.username || "BYE",
      status: (p1Id !== "BYE" && p2Id !== "BYE") ? "pending" : "played",
      player1Score: (p1Id === "BYE" || p2Id === "BYE") ? 0 : undefined,
      player2Score: (p1Id === "BYE" || p2Id === "BYE") ? 0 : undefined,
      winnerId: p1Id === "BYE" ? p2Id : (p2Id === "BYE" ? p1Id : undefined),
      matchIndex: i,
    });
  }

  // Pre-create next knockout rounds
  while (currentRoundSize > 1) {
    currentRoundSize = currentRoundSize / 2;
    const roundName = getRoundName(totalSize, roundNum - 1 + 2 - 1); // fix offset
    roundNum++;

    for (let i = 0; i < currentRoundSize; i++) {
      t.matches.push({
        id: crypto.randomUUID(),
        round: roundNum,
        roundName: getRoundName(totalSize * 2, roundNum), // display names correctly
        player1Id: "TBD",
        player1Name: "TBD",
        player2Id: "TBD",
        player2Name: "TBD",
        status: "pending",
        matchIndex: i,
      });
    }
  }

  t.drawStatus = "knockout";
  writeTournaments(tournaments);
  return t;
}
