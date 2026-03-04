import express from "express";
import { getMatchState } from "../valorant/matchState";
import { getCoreMatchPlayers, getPlayerNames } from "../valorant/players";
import { getPlayerMMR } from "../valorant/mmr";
import { getPlayerPartyInfo } from "../valorant/party";
import { getMatchLoadouts } from "../valorant/loadouts";
import { getAgentInfo } from "../valorant/cache";
import { MatchState } from "../../shared/types";
import { getAuthTokens, clearAuthCache } from "../valorant/auth";

const router = express.Router();

router.get("/health", (req, res) => {
  res.json({ ok: true });
});

router.get("/status", async (req, res) => {
  try {
    const state = await getMatchState();
    if (state === "OFFLINE") {
        clearAuthCache(); // Force re-auth next time VALORANT starts
    }
    res.json({ success: true, state });
  } catch (err: any) {
    if (err.message === "VALORANT_NOT_RUNNING") {
        clearAuthCache();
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

    const { subject: localPuuid } = await getAuthTokens();

    const { matchId, players } = await getCoreMatchPlayers(localPuuid, state);
    
    const puuids = players.map((p: any) => p.puuid);

    const namesPromise = getPlayerNames(puuids);
    const mmrPromises = puuids.map((puuid: string) => getPlayerMMR(puuid));
    const partyPromises = puuids.map((puuid: string) => getPlayerPartyInfo(puuid));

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

    const enhancedPlayers = await Promise.all(players.map(async (p: any, index: number) => {
        const nameInfo = namesMap.get(p.puuid) || { name: "Unknown", tag: "" };
        const mmr = mmrs[index];
        const partyID = parties[index];
        const loadout = loadoutsMap.get(p.puuid);
        
        const agentInfo = await getAgentInfo(p.agentID);

        return {
            ...p,
            name: nameInfo.name,
            tag: nameInfo.tag,
            rank: mmr.rankName,
            rankTier: mmr.currentTier,
            rr: mmr.rankingInTier,
            leaderboardRank: 0,
            level: 0,
            partyID,
            agentName: agentInfo.displayName,
            agentIcon: agentInfo.displayIcon,
            loadout
        };
    }));
    
    const partyColors = new Map<string, string>();
    const colors = ["#ff5733", "#33ff57", "#3357ff", "#f3ff33", "#ff33f3", "#33fff3"];
    let colorIndex = 0;
    
    enhancedPlayers.forEach((p: any) => {
        if (p.partyID && !partyColors.has(p.partyID)) {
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
    // Silent fail in production/console
    res.status(500).json({ 
        success: false, 
        error: "API_ERROR", 
        message: err.message 
    });
  }
});

router.get("/player/:puuid/mmr", async (req, res) => {
  try {
    const { puuid } = req.params;
    if (!puuid) {
      return res.status(400).json({ success: false, error: "PARSE_ERROR", message: "Missing PUUID" });
    }
    const mmr = await getPlayerMMR(puuid);
    res.json({ success: true, ...mmr });
  } catch (err: any) {
    res.status(500).json({ success: false, error: "API_ERROR", message: err.message });
  }
});

export default router;
