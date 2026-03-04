import axios from "axios";
import { getAuthTokens } from "./auth";
import { getRegionAndShard } from "./region";

export async function getPlayerPartyInfo(puuid: string) {
    const tokens = await getAuthTokens();
    const regionInfo = await getRegionAndShard();

    const { accessToken, token } = tokens;
    const { region, shard } = regionInfo;

    const headers = {
      Authorization: `Bearer ${accessToken}`,
      "X-Riot-Entitlements-JWT": token,
    };

    try {
        const response = await axios.get(
             `https://glz-${region}-1.${shard}.a.pvp.net/parties/v1/players/${puuid}`,
             { headers }
        );
        
        if (response.data && response.data.CurrentPartyID) {
             return response.data.CurrentPartyID;
        }
        return null;
    } catch (err: any) {
        console.error(`Failed to get party info for ${puuid}:`, err.message);
        return null; // Might not be in a party or private
    }
}
