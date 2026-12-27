import { cache } from "react";
import { db } from "./supabase";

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
  /** Missing on tournaments made before the site covered more than one game. */
  game?: string;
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

type Row = { id: string; creator_id: string | null; version: number; data: Omit<Tournament, "id" | "creatorId"> };

const toTournament = (r: Row): Tournament => ({ ...r.data, id: r.id, creatorId: r.creator_id ?? "" });
const isId = (id: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);

export const getAllTournaments = cache(async (): Promise<Tournament[]> => {
  const { data, error } = await (await db()).from("tournaments").select("id, creator_id, version, data").order("created_at");
  if (error) throw new Error(error.message);
  return (data as Row[]).map(toTournament);
});

async function readRow(id: string): Promise<Row | null> {
  if (!isId(id)) return null;
  const { data, error } = await (await db()).from("tournaments").select("id, creator_id, version, data").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data as Row | null;
}

export const getTournamentById = cache(async (id: string): Promise<Tournament | null> => {
  const row = await readRow(id);
  return row && toTournament(row);
});

export async function createTournament(input: Omit<Tournament, "id" | "status" | "participants">): Promise<Tournament> {
  const { creatorId, ...rest } = input;
  const { data, error } = await (await db())
    .from("tournaments")
    .insert({ creator_id: creatorId, data: { ...rest, status: "registration", participants: [], drawStatus: "none" } })
    .select("id, creator_id, version, data")
    .single();
  if (error) throw new Error(error.message);
  return toTournament(data as Row);
}

/** Applies a change to the latest copy. If someone else saved in between, starts again from theirs. */
async function change(id: string, apply: (t: Tournament) => void): Promise<Tournament> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const row = await readRow(id);
    if (!row) throw new Error("Tournament not found");
    const t = toTournament(row);
    apply(t);
    const { id: _id, creatorId: _creator, ...data } = t;
    const { data: saved, error } = await (await db())
      .from("tournaments")
      .update({ data, version: row.version + 1 })
      .eq("id", id)
      .eq("version", row.version)
      .select("id");
    if (error) throw new Error(error.message);
    if (saved.length > 0) return t;
  }
  throw new Error("The tournament could not be saved. Reload the page and try again.");
}

export async function updateTournament(
  id: string,
  updates: Partial<Pick<Tournament, "name" | "game" | "description" | "rules" | "status" | "coverImage" | "branding">>
): Promise<Tournament> {
  return change(id, (t) => void Object.assign(t, updates));
}

export async function deleteTournament(id: string): Promise<void> {
  const { error } = await (await db()).from("tournaments").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

/** Checked and written inside the database, so the last place cannot be given out twice. */
export async function joinTournament(id: string): Promise<void> {
  if (!isId(id)) throw new Error("Tournament not found");
  const { error } = await (await db()).rpc("join_tournament", { tournament_id: id });
  if (error) throw new Error(error.message);
}

export async function manageParticipantStatus(id: string, userId: string, status: ParticipantStatus): Promise<Tournament> {
  return change(id, (t) => {
    const participant = t.participants.find((p) => p.userId === userId);
    if (!participant) throw new Error("Participant not found");
    participant.status = status;
  });
}

// ── Draw & Schedule Generation Helpers ── //

function getRoundName(totalPlayers: number, roundNum: number): string {
  const roundsRemaining = Math.log2(totalPlayers) - roundNum + 1;
  if (roundsRemaining === 1) return "Final";
  if (roundsRemaining === 2) return "Semifinals";
  if (roundsRemaining === 3) return "Quarterfinals";
  return `Round of ${Math.pow(2, roundsRemaining)}`;
}

export async function generateTournamentDraw(tournamentId: string, drawType: "random" | "manual"): Promise<Tournament> {
  return change(tournamentId, (t) => {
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

    advanceByes(t.matches, 1);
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

  });
}

/** Puts a decided match's winner into their slot in the next round. */
function advanceWinner(matches: Match[], m: Match) {
  if (!m.winnerId) return;
  const next = matches.find(x => x.round === m.round + 1 && x.matchIndex === Math.floor(m.matchIndex / 2));
  if (!next) return;

  const name = m.winnerId === m.player1Id ? m.player1Name : m.player2Name;
  if (m.matchIndex % 2 === 0) {
    next.player1Id = m.winnerId;
    next.player1Name = name;
  } else {
    next.player2Id = m.winnerId;
    next.player2Name = name;
  }

  // An empty half of the draw meets a real player: nobody will report that match, so decide it here.
  const ids = [next.player1Id, next.player2Id];
  if (next.status === "pending" && ids.includes("BYE") && !ids.includes("TBD")) {
    next.status = "played";
    next.player1Score = 0;
    next.player2Score = 0;
    next.winnerId = next.player1Id === "BYE" ? next.player2Id : next.player1Id;
    advanceWinner(matches, next);
  }
}

/** First-round byes are decided at the draw; move those players on straight away. */
function advanceByes(matches: Match[], round: number) {
  matches.filter(m => m.round === round && m.status === "played").forEach(m => advanceWinner(matches, m));
}

export async function reportMatchResult(
  tournamentId: string,
  matchId: string,
  score1: number,
  score2: number,
  winnerId: string
): Promise<Tournament> {
  return change(tournamentId, (t) => {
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
    advanceWinner(t.matches, m);
  }

  });
}

// ── Advance Group Stage to Knockout Bracket ── //

export async function advanceGroupStageToKnockout(tournamentId: string): Promise<Tournament> {
  return change(tournamentId, (t) => {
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

  advanceByes(t.matches, 2);
  t.drawStatus = "knockout";
  });
}
