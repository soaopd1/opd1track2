import https from "https";
import axios from "axios";
import { getLockfileData } from "./lockfile";
import { AuthTokens } from "./types";

let authCache: { data: AuthTokens; expiresAt: number } | null = null;

export function clearAuthCache() {
  authCache = null;
}

export async function getAuthTokens() {
  if (authCache && Date.now() < authCache.expiresAt) {
    return authCache.data;
  }

  const { port, password } = await getLockfileData();

  const base64Password = Buffer.from(`riot:${password}`).toString("base64");

  const agent = new https.Agent({
    rejectUnauthorized: false,
  });

  try {
    const response = await axios.get(
      `https://127.0.0.1:${port}/entitlements/v1/token`,
      {
        headers: {
          Authorization: `Basic ${base64Password}`,
        },
        httpsAgent: agent,
      }
    );

    const { accessToken, token, subject } = response.data;
    
    if (!accessToken || !token || !subject) {
      throw new Error("Failed to parse auth tokens: Missing required fields");
    }

    const data = {
      accessToken,
      token,
      subject, // PUUID
      port,
      password,
    };

    authCache = { data, expiresAt: Date.now() + 30000 };
    return data;

  } catch (err: any) {
    if (err.message === "VALORANT_NOT_RUNNING") {
        throw err;
    }
    // Handle Axios errors
    if (err.response) {
      throw new Error(`API_ERROR: Failed to get auth tokens (${err.response.status})`);
    }
    throw new Error(`API_ERROR: ${err.message}`);
  }
}
