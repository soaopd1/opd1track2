import axios from "axios";
import { getAuthTokens } from "./auth";
import { getRegionAndShard } from "./region";
import { getClientVersion } from "./cache";
import { MatchState } from "./types";

export async function getCoreMatchPlayers(puuid: string, state: MatchState): Promise<{ matchId: string; players: any[] }> {
    if (state !== "PRE_GAME" && state !== "IN_GAME") {
        throw new Error("Cannot get match players when not in match");
    }

    const tokens = await getAuthTokens();
    const regionInfo = await getRegionAndShard();
    const clientVersion = await getClientVersion();

    const { accessToken, token } = tokens;
    const { region, shard } = regionInfo;

    const headers = {
      Authorization: `Bearer ${accessToken}`,
      "X-Riot-Entitlements-JWT": token,
      "X-Riot-ClientVersion": clientVersion,
      "X-Riot-ClientPlatform":
        "ew0KCSJwbGF0Zm9ybVR5cGUiOiAiUEMiLA0KCSJwbGF0Zm9ybU9TIjogIldpbmRvd3MiLA0KCSJwbGF0Zm9ybU9TVmVyc2lvbiI6ICIxMC4wLjE5MDQyLjEuMjU2LjY0Yml0IiwNCgkicGxhdGZvcm1DaGlwc2V0IjogIlVua25vd24iDQp9",
    };

    try {
        // 1. Get Match ID
        const type = state === "PRE_GAME" ? "pregame" : "core-game";
        const playerRes = await axios.get(
             `https://glz-${region}-1.${shard}.a.pvp.net/${type}/v1/players/${puuid}`,
             { headers }
        );
        const matchId = playerRes.data.MatchID;

        // 2. Get Match Details
        const matchRes = await axios.get(
            `https://glz-${region}-1.${shard}.a.pvp.net/${type}/v1/matches/${matchId}`,
            { headers }
        );
        
        let players: any[] = [];
        if (state === "PRE_GAME") {
            const allyTeam = matchRes.data.AllyTeam;
            if (allyTeam) {
                 players = players.concat(allyTeam.Players.map((p: any) => ({
                    puuid: p.Subject,
                    team: allyTeam.TeamID,
                    agentID: p.CharacterID,
                    isLocal: p.Subject === puuid
                })));
            }
            
            const enemyTeam = matchRes.data.EnemyTeam;
            if (enemyTeam) {
                 players = players.concat(enemyTeam.Players.map((p: any) => ({
                    puuid: p.Subject,
                    team: enemyTeam.TeamID,
                    agentID: p.CharacterID,
                    isLocal: p.Subject === puuid
                })));
            }

        } else {
            // Core game players list
            players = matchRes.data.Players.map((p: any) => ({
                 puuid: p.Subject,
                 team: p.TeamID,
                 agentID: p.CharacterID,
                 isLocal: p.Subject === puuid
            }));
        }

        return { matchId, players };

    } catch (err: any) {
         if (err.response && err.response.status === 404) {
             throw new Error("NOT_IN_MATCH");
         }
         throw new Error(`API_ERROR: Failed to get match players: ${err.message}`);
    }
}

export async function getPlayerNames(puuids: string[]) {
    const tokens = await getAuthTokens();
    const regionInfo = await getRegionAndShard();
    const clientVersion = await getClientVersion();

    const { accessToken, token } = tokens;
    const { region } = regionInfo; 

    const headers = {
      Authorization: `Bearer ${accessToken}`,
      "X-Riot-Entitlements-JWT": token,
      "X-Riot-ClientVersion": clientVersion,
    };

    try {
        const response = await axios.put(
            `https://pd.${region}.a.pvp.net/name-service/v2/players`,
            puuids,
            { headers }
        );
        
        const nameMap = new Map<string, { name: string; tag: string }>();
        for (const p of response.data) {
            nameMap.set(p.Subject, { name: p.GameName, tag: p.TagLine });
        }
        return nameMap;
    } catch (err: any) {
        console.error("Failed to fetch player names:", err.message);
        return new Map();
    }
}
