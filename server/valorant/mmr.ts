import axios from "axios";
import { getAuthTokens } from "./auth";
import { getRegionAndShard } from "./region";
import { getClientVersion } from "./cache";

export async function getPlayerMMR(puuid: string) {
    const tokens = await getAuthTokens();
    const regionInfo = await getRegionAndShard();
    const clientVersion = await getClientVersion();

    const { accessToken, token } = tokens;
    const { region } = regionInfo; // pd endpoints use just region usually, not shard, e.g. pd.na.a.pvp.net

    const headers = {
      Authorization: `Bearer ${accessToken}`,
      "X-Riot-Entitlements-JWT": token,
      "X-Riot-ClientVersion": clientVersion,
    };

    try {
        const response = await axios.get(
            `https://pd.${region}.a.pvp.net/mmr/v1/players/${puuid}`,
             { headers }
        );

        const data = response.data;
        const queueData = data.QueueSkills?.competitive?.SeasonalInfoBySeasonID;
        
        // Find latest season data if available
        let latestSeasonData = null;
        if (queueData) {
            const seasons = Object.keys(queueData);
            if (seasons.length > 0) {
                 // The last one is usually the most recent but we should probably look for the one with highest Wins or just the CurrentSeason if known.
                 // For now, take the last key.
                 latestSeasonData = queueData[seasons[seasons.length - 1]];
            }
        }
        
        return {
             currentTier: latestSeasonData?.CompetitiveTier || 0,
             rankingInTier: latestSeasonData?.RankedRating || 0,
             numberOfWins: latestSeasonData?.NumberOfWins || 0,
             // ... can extract patched tier string if we map it
        }

    } catch (err: any) {
        // If 404 or something, they might be unranked
        console.error(`Error fetching MMR for ${puuid}:`, err.message);
        return { currentTier: 0, rankingInTier: 0, numberOfWins: 0 };
    }
}
