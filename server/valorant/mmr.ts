import axios from "axios";
import { getAuthTokens } from "./auth";
import { getRegionAndShard } from "./region";
import { getClientVersion } from "./cache";

export async function getPlayerMMR(puuid: string) {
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
        const response = await axios.get(
            `https://pd.${region}.a.pvp.net/mmr/v1/players/${puuid}`,
             { headers }
        );

        const data = response.data;
        
        const latestUpdate = data.LatestCompetitiveUpdate;
  
        if (latestUpdate && latestUpdate.TierAfterUpdate > 0) {
          return {
            currentTier: latestUpdate.TierAfterUpdate,
            rankingInTier: latestUpdate.RankedRatingAfterUpdate,
            numberOfWins: 0,
            rankName: getRankName(latestUpdate.TierAfterUpdate)
          };
        }
        
        // Fallback to seasonal data if LatestCompetitiveUpdate is missing
        const queueData = data.QueueSkills?.competitive?.SeasonalInfoBySeasonID;
        if (queueData) {
          // Find season with highest CompetitiveTier (most recent active season)
          let best: any = null;
          for (const key of Object.keys(queueData)) {
            const s = queueData[key];
            if (!best || s.CompetitiveTier > best.CompetitiveTier) {
              best = s;
            }
          }
          if (best) {
            return {
              currentTier: best.CompetitiveTier,
              rankingInTier: best.RankedRating,
              numberOfWins: best.NumberOfWins,
              rankName: getRankName(best.CompetitiveTier)
            };
          }
        }
        
        return { currentTier: 0, rankingInTier: 0, numberOfWins: 0, rankName: "Unranked" };

    } catch (err: any) {
        // Unranked or error
        return { currentTier: 0, rankingInTier: 0, numberOfWins: 0, rankName: "Unranked" };
    }
}

function getRankName(tier: number): string {
    if (tier === 0) return "Unranked";
    if (tier < 3) return "Unranked";
    if (tier < 6) return `Iron ${tier - 2}`;
    if (tier < 9) return `Bronze ${tier - 5}`;
    if (tier < 12) return `Silver ${tier - 8}`;
    if (tier < 15) return `Gold ${tier - 11}`;
    if (tier < 18) return `Platinum ${tier - 14}`;
    if (tier < 21) return `Diamond ${tier - 17}`;
    if (tier < 24) return `Ascendant ${tier - 20}`;
    if (tier < 27) return `Immortal ${tier - 23}`;
    return "Radiant";
}
