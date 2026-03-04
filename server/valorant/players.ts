import { getAuthTokens } from "./auth";
import { getRegionAndShard } from "./region";
import { getClientVersion } from "./cache";
import axios from "axios";

export async function getCurrentMatchPlayers(puuid: string, state: "PRE_GAME" | "IN_GAME") {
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

    let matchId = "";
    
    // 1. Get Match ID
    try {
        const type = state === "PRE_GAME" ? "pregame" : "core-game";
        const playerRes = await axios.get(
             `https://glz-${region}-1.${shard}.a.pvp.net/${type}/v1/players/${puuid}`,
             { headers }
        );
        matchId = state === "PRE_GAME" ? playerRes.data.MatchID : playerRes.data.MatchID;
    } catch (err: any) {
         if (err.response && err.response.status === 404) {
             throw new Error("NOT_IN_MATCH");
         }
         throw new Error(`API_ERROR: Failed to get match ID: ${err.message}`);
    }

    // 2. Get Match Details
    try {
        const type = state === "PRE_GAME" ? "pregame" : "core-game";
        const matchRes = await axios.get(
            `https://glz-${region}-1.${shard}.a.pvp.net/${type}/v1/matches/${matchId}`,
            { headers }
        );
        
        let players = [];
        if (state === "PRE_GAME") {
            // Pregame teams structure
            players = matchRes.data.AllyTeam.Players.map((p: any) => ({
                puuid: p.Subject,
                team: matchRes.data.AllyTeam.TeamID,
                agentID: p.CharacterID,
                isLocal: p.Subject === puuid
            }));
            
            if (matchRes.data.EnemyTeam) {
                 players = players.concat(matchRes.data.EnemyTeam.Players.map((p: any) => ({
                    puuid: p.Subject,
                    team: matchRes.data.EnemyTeam.TeamID,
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
        throw new Error(`API_ERROR: Failed to get match details: ${err.message}`);
    }
}
