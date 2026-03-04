import express from "express";
import { getMatchState } from "../valorant/matchState";
import { getCoreMatchPlayers, getPlayerNames } from "../valorant/players";
import { getPlayerMMR } from "../valorant/mmr";
import { getPlayerPartyInfo } from "../valorant/party";
import { getMatchLoadouts } from "../valorant/loadouts";
import { getAgentInfo } from "../valorant/cache";
import { MatchState } from "../valorant/types";

const router = express.Router();

router.get("/health", (req, res) => {
  res.json({ ok: true });
});

router.get("/status", async (req, res) => {
  try {
    const state = await getMatchState();
    res.json({ success: true, state });
  } catch (err: any) {
    // If lockfile missing, it's OFFLINE, which getMatchState handles gracefully usually.
    // But if getMatchState throws unexpected error, we catch it here.
    if (err.message === "VALORANT_NOT_RUNNING") {
        res.json({ success: true, state: "OFFLINE" });
    } else {
        res.status(500).json({ success: false, message: err.message, error: "API_ERROR" });
    }
  }
});

router.get("/match/current", async (req, res) => {
  try {
    const state = await getMatchState();
    if (state === "OFFLINE" || state === "MENU") {
      return res.json({ success: true, state, players: [] });
    }

    // Get local player PUUID (from auth)
    // We can re-fetch auth or pass it down. getMatchState uses it internally.
    // Let's get it again quickly or cache it. `getAuthTokens` is fast (cached lockfile read).
    const { getAuthTokens } = await import("../valorant/auth");
    const { subject: localPuuid } = await getAuthTokens();

    // 1. Get basic player list from match/pregame
    const { matchId, players } = await getCoreMatchPlayers(localPuuid, state);
    
    // 2. Enhance players with parallel data fetching
    const puuids = players.map((p: any) => p.puuid);

    // Fetch Names (bulk)
    const namesPromise = getPlayerNames(puuids);

    // Fetch MMR (individual)
    const mmrPromises = puuids.map((puuid: string) => getPlayerMMR(puuid));

    // Fetch Party Info (individual)
    const partyPromises = puuids.map((puuid: string) => getPlayerPartyInfo(puuid));

    // Fetch Loadouts (only if IN_GAME)
    let loadoutsPromise: Promise<Map<string, any>> = Promise.resolve(new Map());
    if (state === "IN_GAME") {
        loadoutsPromise = getMatchLoadouts(matchId);
    }

    const [namesMap, mmrs, parties, loadoutsMap] = await Promise.all([
        namesPromise,
        Promise.all(mmrPromises),
        Promise.all(partyPromises),
        loadoutsPromise
    ]);

    // 3. Merge data
    const enhancedPlayers = await Promise.all(players.map(async (p: any, index: number) => {
        const nameInfo = namesMap.get(p.puuid) || { name: "Unknown", tag: "" };
        const mmr = mmrs[index];
        const partyID = parties[index];
        const loadout = loadoutsMap.get(p.puuid);
        
        // Enhance Agent Info
        const agentInfo = await getAgentInfo(p.agentID);

        return {
            ...p,
            name: nameInfo.name,
            tag: nameInfo.tag,
            rank: mmr.rankName,
            rankTier: mmr.currentTier,
            rr: mmr.rankingInTier,
            leaderboardRank: 0, // Not fetching leaderboard for now
            level: 0, // Not fetching account level for now
            partyID,
            agentName: agentInfo.displayName,
            agentIcon: agentInfo.displayIcon,
            loadout
        };
    }));
    
    // 4. Assign colors to parties
    const partyColors = new Map<string, string>();
    const colors = ["#ff5733", "#33ff57", "#3357ff", "#f3ff33", "#ff33f3", "#33fff3"];
    let colorIndex = 0;
    
    enhancedPlayers.forEach((p: any) => {
        if (p.partyID && !partyColors.has(p.partyID)) {
            // Check if multiple players share this partyID
            const count = enhancedPlayers.filter((ep: any) => ep.partyID === p.partyID).length;
            if (count > 1) {
                partyColors.set(p.partyID, colors[colorIndex % colors.length]);
                colorIndex++;
            }
        }
    });

    const finalPlayers = enhancedPlayers.map((p: any) => ({
        ...p,
        partyColor: p.partyID ? partyColors.get(p.partyID) : undefined
    }));

    res.json({
        success: true,
        state,
        matchId,
        players: finalPlayers
    });

  } catch (err: any) {
    if (err.message === "VALORANT_NOT_RUNNING") {
        return res.json({ success: true, state: "OFFLINE", players: [] });
    }
    console.error("Error in /match/current:", err.message);
    res.status(500).json({ 
        success: false, 
        error: "API_ERROR", 
        message: err.message 
    });
  }
});

export default router;
