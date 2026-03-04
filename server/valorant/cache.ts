import axios from "axios";

let cachedVersion = "";
const agentCache = new Map<string, { displayName: string; displayIcon: string }>();
const skinCache = new Map<string, { displayName: string; displayIcon: string }>();

export async function getClientVersion(): Promise<string> {
  if (cachedVersion) return cachedVersion;

  try {
    const response = await axios.get("https://valorant-api.com/v1/version");
    if (response.data && response.data.data) {
      cachedVersion = response.data.data.riotClientVersion;
      return cachedVersion;
    }
    throw new Error("Invalid version data format");
  } catch (err: any) {
    console.error("Failed to fetch client version:", err.message);
    // Fallback or retry logic could be added here, but for now throwing is safer
    throw new Error("API_ERROR: Failed to fetch client version");
  }
}

export async function getAgentInfo(uuid: string) {
  if (agentCache.size === 0) {
    await fetchAgents();
  }
  return agentCache.get(uuid) || { displayName: "Unknown", displayIcon: "" };
}

export async function getSkinInfo(uuid: string) {
  if (skinCache.size === 0) {
    await fetchSkins();
  }
  return skinCache.get(uuid) || { displayName: "Unknown", displayIcon: "" };
}

async function fetchAgents() {
  try {
    const response = await axios.get("https://valorant-api.com/v1/agents?isPlayableCharacter=true");
    if (response.data && response.data.data) {
      for (const agent of response.data.data) {
        agentCache.set(agent.uuid, {
          displayName: agent.displayName,
          displayIcon: agent.displayIcon,
        });
      }
    }
  } catch (err: any) {
    console.error("Failed to fetch agents:", err.message);
  }
}

async function fetchSkins() {
  try {
    const response = await axios.get("https://valorant-api.com/v1/weapons/skins");
    if (response.data && response.data.data) {
      for (const skin of response.data.data) {
        skinCache.set(skin.uuid, {
          displayName: skin.displayName,
          displayIcon: skin.displayIcon,
        });
      }
    }
  } catch (err: any) {
    console.error("Failed to fetch skins:", err.message);
  }
}
