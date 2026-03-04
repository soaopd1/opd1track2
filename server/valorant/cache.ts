import axios from "axios";

let cachedVersion = "";

export async function getClientVersion(): Promise<string> {
    if (cachedVersion) {
        return cachedVersion;
    }

    try {
        const response = await axios.get("https://valorant-api.com/v1/version");
        cachedVersion = response.data.data.riotClientVersion;
        return cachedVersion;
    } catch (err: any) {
        throw new Error(`API_ERROR: Failed to fetch client version: ${err.message}`);
    }
}
