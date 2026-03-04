import https from "https";
import axios from "axios";
import { getLockfileData } from "./lockfile";

export async function getAuthTokens() {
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

    return {
      accessToken,
      token,
      subject, // PUUID
      port,
      password,
    };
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
