import https from "https";
import axios from "axios";
import { getAuthTokens } from "./auth";

export async function getRegionAndShard() {
  const { port, password } = await getAuthTokens();

  const base64Password = Buffer.from(`riot:${password}`).toString("base64");
  const agent = new https.Agent({ rejectUnauthorized: false });

  try {
    const response = await axios.get(
      `https://127.0.0.1:${port}/product-session/v1/external-sessions`,
      {
        headers: { Authorization: `Basic ${base64Password}` },
        httpsAgent: agent,
      }
    );

    const sessionKeys = Object.keys(response.data);
    if (sessionKeys.length === 0) throw new Error("No active sessions found");

    // Check all sessions for valid args
    let region = "";
    let shard = "";

    for (const key of sessionKeys) {
        const session = response.data[key];
        const args = session.launchConfiguration?.arguments || [];

        for (const arg of args) {
            if (arg.startsWith("-ares-deployment=")) {
                region = arg.split("=")[1];
            } else if (arg.startsWith("-config-endpoint=")) {
                const url = arg.split("=")[1];
                // Extract shard from URL, e.g., https://shared.na.a.pvp.net
                try {
                    const hostname = new URL(url).hostname;
                    // Usually shared.na.a.pvp.net or similar.
                    // But we want glz shard which is usually na1 for na.
                    // Shard logic:
                    // na -> na1
                    // eu -> eu1
                    // ap -> ap1
                    // ko -> kr1 (korea uses kr1)
                    // latam -> latam1
                    // br -> br1
                } catch (e) {
                    // Ignore URL parse error
                }
            }
        }
        if (region) break;
    }

    if (!region) {
        throw new Error("Could not determine region from session arguments");
    }

    // Map region to shard if not explicitly found (standard mapping)
    const regionToShardMap: Record<string, string> = {
        "na": "na1",
        "eu": "eu1",
        "ap": "ap1",
        "ko": "kr1",
        "latam": "latam1",
        "br": "br1",
        "kr": "kr1" // Just in case
    };
    
    shard = regionToShardMap[region] || `${region}1`;

    return { region, shard };

  } catch (err: any) {
    if (err.message === "VALORANT_NOT_RUNNING") throw err;
    throw new Error(`API_ERROR: Failed to get region info: ${err.message}`);
  }
}
