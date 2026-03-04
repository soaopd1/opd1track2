import axios from "axios";
import { getAuthTokens } from "./auth";
import { getRegionAndShard } from "./region";
import { getClientVersion } from "./cache";

export type MatchState = "OFFLINE" | "MENU" | "PRE_GAME" | "IN_GAME";

export async function getMatchState(): Promise<MatchState> {
  try {
    const tokens = await getAuthTokens();
    const regionInfo = await getRegionAndShard();
    const clientVersion = await getClientVersion();

    const { subject, accessToken, token } = tokens;
    const { region, shard } = regionInfo;

    const baseHeaders = {
      Authorization: `Bearer ${accessToken}`,
      "X-Riot-Entitlements-JWT": token,
      "X-Riot-ClientVersion": clientVersion,
      "X-Riot-ClientPlatform":
        "ew0KCSJwbGF0Zm9ybVR5cGUiOiAiUEMiLA0KCSJwbGF0Zm9ybU9TIjogIldpbmRvd3MiLA0KCSJwbGF0Zm9ybU9TVmVyc2lvbiI6ICIxMC4wLjE5MDQyLjEuMjU2LjY0Yml0IiwNCgkicGxhdGZvcm1DaGlwc2V0IjogIlVua25vd24iDQp9",
    };

    // Try Core Game
    try {
      const coreGameResponse = await axios.get(
        `https://glz-${region}-1.${shard}.a.pvp.net/core-game/v1/players/${subject}`,
        { headers: baseHeaders }
      );
      if (coreGameResponse.status === 200) {
        return "IN_GAME";
      }
    } catch (coreGameErr: any) {
      if (coreGameErr.response && coreGameErr.response.status === 404) {
        // Not in core game, try pre-game
      } else {
        throw coreGameErr; // Other error (auth, network)
      }
    }

    // Try Pre Game
    try {
      const preGameResponse = await axios.get(
        `https://glz-${region}-1.${shard}.a.pvp.net/pregame/v1/players/${subject}`,
        { headers: baseHeaders }
      );
      if (preGameResponse.status === 200) {
        return "PRE_GAME";
      }
    } catch (preGameErr: any) {
      if (preGameErr.response && preGameErr.response.status === 404) {
        // Not in pre game, must be in menu
        return "MENU";
      } else {
        throw preGameErr; // Other error
      }
    }

    return "MENU"; // Fallback if neither 200 nor 404, though unlikely
  } catch (err: any) {
    if (err.message === "VALORANT_NOT_RUNNING" || err.message === "LOCALAPPDATA environment variable not set.") {
        return "OFFLINE";
    }
    console.error("Error detecting match state:", err.message);
    // If we fail due to API error during check but VALORANT is running, assume MENU for now to prevent app crash
    return "MENU"; 
  }
}
