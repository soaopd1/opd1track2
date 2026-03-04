import { useState, useEffect } from 'react';
import type { MatchState } from '../../server/valorant/matchState';

export default function useMatchData(gameState: MatchState) {
  const [matchData, setMatchData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (gameState === 'OFFLINE' || gameState === 'MENU') {
      setMatchData(null);
      setError(null);
      return;
    }

    let timeoutId: NodeJS.Timeout;
    let isMounted = true;

    const poll = async () => {
      try {
        const res = await fetch('/api/match/current');
        if (!res.ok) throw new Error('Failed to fetch match data');
        const data = await res.json();

        if (isMounted) {
            if (data.success === false) {
                 setError(data.message);
            } else {
                 setMatchData(data);
                 setError(null);
            }
        }
      } catch (err: any) {
        if (isMounted) setError(err.message);
      }

      if (isMounted) {
        timeoutId = setTimeout(poll, 10000); // Poll every 10s when in match
      }
    };

    poll();

    const handleVisibilityChange = () => {
        if (document.hidden) {
            clearTimeout(timeoutId);
        } else {
            poll();
        }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      isMounted = false;
      clearTimeout(timeoutId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [gameState]);

  return { matchData, error };
}
