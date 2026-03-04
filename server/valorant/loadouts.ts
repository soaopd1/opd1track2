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
        
        // Response format: { Loadouts: [{ CharacterID, Loadout: { Items: { [weaponID]: { TypeID, Sockets: { [skinSocketID]: { Item: { TypeID } } } } } } }] }
        // Or simpler: Loadouts array of objects.
        // Actually, core-game loadouts endpoint returns `Loadouts` array.
        // Each element has `CharacterID` (Subject PUUID?) No, usually `Subject` or implicitly matched by index? 
        // Usually `Loadouts` is array of { CharacterID: "...", Loadout: ... }
        
        const loadoutsMap = new Map<string, any>(); // PUUID -> { weaponSkins: { weaponName: skinName } }
        
        if (response.data && response.data.Loadouts) {
            for (const entry of response.data.Loadouts) {
                const puuid = entry.CharacterID; // Check if CharacterID is PUUID. Usually yes in core-game.
                const skins: Record<string, string> = {};
                
                // entry.Loadout.Items is map of weaponID -> data
                const items = entry.Loadout.Items;
                for (const weaponId in items) {
                    const itemData = items[weaponId];
                    // The skin is in Sockets. 
                    // Sockets is map of socketID -> item
                    // We need to find the skin socket.
                    // Usually the socket with the skin has `Item.TypeID` pointing to a skin UUID.
                    // But iterating sockets is complex.
                    // A shortcut: checks sockets for `bcef87d6-209b-4c69-32d8-2763d3be19f1` (skin level) or similar?
                    // Actually, simpler: The skin UUID is often the `TypeID` of the item in the socket.
                    
                    // Let's iterate sockets and look up in cache.
                    if (itemData.Sockets) {
                        for (const socketId in itemData.Sockets) {
                            const socketItem = itemData.Sockets[socketId].Item;
                            if (socketItem) {
                                const skinInfo = await getSkinInfo(socketItem.TypeID);
                                if (skinInfo.displayName !== "Unknown") {
                                    skins[weaponId] = skinInfo.displayName; 
                                    // We might want weapon name too, but let's just store skin name for now.
                                    // Or better: map weaponID -> skinName.
                                }
                            }
                        }
                    }
                }
                loadoutsMap.set(puuid, { weaponSkins: skins });
            }
        }
        
        return loadoutsMap;

    } catch (err: any) {
        console.error("Failed to fetch loadouts:", err.message);
        return new Map();
    }
}
