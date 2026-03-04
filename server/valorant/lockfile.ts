import { promises as fs } from "fs";
import path from "path";

export async function getLockfileData() {
  const localAppData = process.env.LOCALAPPDATA;
  if (!localAppData) {
    throw new Error("LOCALAPPDATA environment variable not set.");
  }

  const lockfilePath = path.join(
    localAppData,
    "Riot Games",
    "Riot Client",
    "Config",
    "lockfile"
  );

  try {
    const data = await fs.readFile(lockfilePath, "utf-8");
    const parts = data.split(":");
    if (parts.length < 5) {
      throw new Error("Invalid lockfile format");
    }
    
    // name:pid:port:password:protocol
    const port = parts[2];
    const password = parts[3];

    return { port, password };
  } catch (err: any) {
    if (err.code === "ENOENT") {
      throw new Error("VALORANT_NOT_RUNNING");
    }
    throw err;
  }
}
