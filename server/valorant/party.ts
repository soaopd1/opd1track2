import axios from "axios";
import { getAuthTokens } from "./auth";
import { getRegionAndShard } from "./region";
import { getClientVersion } from "./cache";

export async function getPlayerPartyInfo(puuid: string) {
    const tokens = await getAuthTokens();
    const regionInfo = await getRegionAndShard();
    const clientVersion = await getClientVersion();

    const { accessToken, token } = tokens;
    const { region, shard } = regionInfo;

    const headers = {
      Authorization: `Bearer ${accessToken}`,
      "X-Riot-Entitlements-JWT": token,
      "X-Riot-ClientVersion": clientVersion,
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
        // If 404, player not in party system or offline from party service
        return null;
    }
}
