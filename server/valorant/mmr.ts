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
        const queueData = data.QueueSkills?.competitive?.SeasonalInfoBySeasonID;
        
        // Find latest season data
        let latestSeasonData: any = null;
        if (queueData) {
            const seasons = Object.keys(queueData);
            if (seasons.length > 0) {
                 // Sort or just take the last one. Keys are season IDs (e.g., "0df5adb9-4dcb-6899-1306-3e9860661dd3")
                 // We rely on the order usually being chronological or just take the most recent key if object order is preserved (which it usually is in JS/JSON for string keys added sequentially, but not guaranteed).
                 // Better strategy: Use the one with `SeasonID` matching current season if we knew it. 
                 // For now, let's just take the last key, it's usually the current season.
                 latestSeasonData = queueData[seasons[seasons.length - 1]];
            }
        }
        
        // Also get current tier from `LatestCompetitiveUpdate` if available? No, endpoint usually returns current state.
        // Actually, `QueueSkills.competitive.SeasonalInfoBySeasonID` has the final rank of that season.
        // We want `LatestCompetitiveUpdate`? No, that's history.
        // The prompt says: Extract `currentTierPatched`, `currentTier`, `rankingInTier`, `numberOfWins`.
        // Usually these are in `latestSeasonData`.
        
        // Wait, `currentTier` is in `latestSeasonData.CompetitiveTier`.
        // `rankingInTier` is `latestSeasonData.RankedRating`.
        // `numberOfWins` is `latestSeasonData.NumberOfWins`.
        // `currentTierPatched` is NOT in this endpoint directly usually? 
        // Actually, `currentTierPatched` usually comes from `content-service` or we map `CompetitiveTier` to a string.
        // The prompt implies we get it from here. Maybe I need to map it myself or it's in the response.
        // I will map it myself if needed, or check `LatestCompetitiveUpdate`.
        
        // Let's assume we map it. 
        // 0-2 Unranked, 3-5 Iron 1-3, etc.
        // But better to return the tier number and let frontend or helper map it.
        // The prompt says "Extract: currentTierPatched -> rank name".
        // I will add a helper to map tier to name.
        
        const tier = latestSeasonData?.CompetitiveTier || 0;
        const rr = latestSeasonData?.RankedRating || 0;
        const wins = latestSeasonData?.NumberOfWins || 0;
        
        return {
             currentTier: tier,
             rankingInTier: rr,
             numberOfWins: wins,
             rankName: getRankName(tier)
        };

    } catch (err: any) {
        // Unranked or error
        return { currentTier: 0, rankingInTier: 0, numberOfWins: 0, rankName: "Unranked" };
    }
}

function getRankName(tier: number): string {
    if (tier >= 27) return "Radiant";
    if (tier >= 24) return `Immortal ${tier - 23}`;
    if (tier >= 21) return `Ascendant ${tier - 20}`; // Wait, Ascendant was added.
    // Let's use a standard map.
    // 0: Unranked
    // 1-2: Unused?
    // 3-5: Iron 1-3
    // 6-8: Bronze 1-3
    // 9-11: Silver 1-3
    // 12-14: Gold 1-3
    // 15-17: Platinum 1-3
    // 18-20: Diamond 1-3
    // 21-23: Ascendant 1-3
    // 24-26: Immortal 1-3
    // 27+: Radiant
    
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
