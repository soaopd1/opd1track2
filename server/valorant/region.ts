import https from "https";
import axios from "axios";
import { getAuthTokens } from "./auth";

export async function getRegionAndShard() {
  const { port, password } = await getAuthTokens();

  const base64Password = Buffer.from(`riot:${password}`).toString("base64");

  const agent = new https.Agent({
    rejectUnauthorized: false,
  });

  try {
    const response = await axios.get(
      `https://127.0.0.1:${port}/product-session/v1/external-sessions`,
      {
        headers: {
          Authorization: `Basic ${base64Password}`,
        },
        httpsAgent: agent,
      }
    );

    // Look for a session with a launchConfiguration
    let sessionKeys = Object.keys(response.data);
    if (sessionKeys.length === 0) {
        throw new Error("No sessions found");
    }

    // In most cases, there's only one key. We assume the first one has the arguments we need.
    const session = response.data[sessionKeys[0]];
    const launchConfiguration = session.launchConfiguration;
    
    if (!launchConfiguration || !launchConfiguration.arguments) {
        throw new Error("Invalid session data: launchConfiguration.arguments not found");
    }

    const args = launchConfiguration.arguments;
    
    let region = "";
    let shard = "";

    for (const arg of args) {
        if (arg.startsWith("-ares-deployment=")) {
            region = arg.split("=")[1]; // e.g., "na"
        }
        if (arg.startsWith("-config-endpoint=")) {
             const url = arg.split("=")[1];
             const urlParts = new URL(url);
             // example: https://shared.na.a.pvp.net
             // The shard can usually be inferred from the url or the deployment.
             // Usually region is na, shard is na1. 
             // We'll extract shard from the URL if possible, otherwise map it.
             const hostParts = urlParts.host.split(".");
             if (hostParts.length >= 2) {
                 shard = hostParts[1];
             }
        }
    }

    if (!region) {
         throw new Error("Region not found in session args");
    }
    
    // Fallback if shard couldn't be parsed from config-endpoint
    if (!shard) {
        // Simple mapping, might need more robust logic for all regions
        const regionToShardMap: Record<string, string> = {
            "na": "na1",
            "eu": "eu1",
            "ap": "ap1",
            "ko": "kr1", // Note: KR is usually kr1
            "latam": "latam1",
            "br": "br1"
        };
        shard = regionToShardMap[region] || `${region}1`;
    }

    return { region, shard };

  } catch (err: any) {
     if (err.message === "VALORANT_NOT_RUNNING" || err.message.startsWith("API_ERROR")) {
        throw err;
    }
    throw new Error(`API_ERROR: ${err.message}`);
  }
}
