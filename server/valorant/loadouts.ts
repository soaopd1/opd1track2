import axios from "axios";
import { getAuthTokens } from "./auth";
import { getRegionAndShard } from "./region";
import { getClientVersion, getSkinInfo } from "./cache";

export async function getMatchLoadouts(matchId: string) {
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
        const response = await axios.get(
             `https://glz-${region}-1.${shard}.a.pvp.net/core-game/v1/matches/${matchId}/loadouts`,
             { headers }
        );
        
        const loadoutsMap = new Map<string, any>(); // PUUID -> { weaponSkins: { weaponName: skinName } }
        const SKIN_LEVEL_SOCKET_ID = "bcef87d6-209b-4c69-32d8-2763d3be19f1";
        
        if (response.data && response.data.Loadouts) {
            for (const entry of response.data.Loadouts) {
                const puuid = entry.CharacterID;
                const skins: Record<string, string> = {};
                
                const items = entry.Loadout.Items;
                for (const weaponId in items) {
                    const itemData = items[weaponId];
                    if (itemData.Sockets && itemData.Sockets[SKIN_LEVEL_SOCKET_ID]) {
                        const socketItem = itemData.Sockets[SKIN_LEVEL_SOCKET_ID].Item;
                        if (socketItem && socketItem.TypeID) {
                          const skinInfo = await getSkinInfo(socketItem.TypeID);
                          if (skinInfo.displayName !== "Unknown") {
                            skins[weaponId] = skinInfo.displayName;
                          }
                        }
                    }
                }
                loadoutsMap.set(puuid, { weaponSkins: skins });
            }
        }
        
        return loadoutsMap;

    } catch (err: any) {
        return new Map();
    }
}
