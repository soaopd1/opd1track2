export interface LockfileData {
  port: string;
  password: string;
  protocol: string;
}

export interface AuthTokens {
  accessToken: string;
  token: string; // X-Riot-Entitlements-JWT
  subject: string; // PUUID
}

export interface RegionData {
  region: string;
  shard: string;
}

import { MatchState } from "../../shared/types";
export { MatchState };

export interface Player {
  puuid: string;
  name: string;
  tag: string;
  team: string; // "Blue", "Red", or ID
  agentID: string;
  agentName?: string;
  agentIcon?: string;
  rank: string; // "Diamond 2"
  rankTier: number; // 0-27
  rr: number; // 0-100
  leaderboardRank: number;
  level: number;
  partyID?: string;
  partyColor?: string; // Hex code or generic "party-1"
  loadout?: {
      weaponSkins: Record<string, string>; // weaponID -> skinName
  }
}

export interface MatchData {
  state: MatchState;
  matchID: string;
  players: Player[];
}
