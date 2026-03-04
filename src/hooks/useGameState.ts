import { useState, useEffect } from 'react';
import type { MatchState } from '../../server/valorant/matchState';

export default function useGameState() {
  const [state, setState] = useState<MatchState>('OFFLINE');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    let isMounted = true;

    const poll = async () => {
      try {
        const res = await fetch('/api/status');
        if (!res.ok) throw new Error('Failed to fetch status');
        const data = await res.json();
        
        if (isMounted) {
            if (data.success === false) {
                setError(data.message);
                // Even if there's an error (e.g., game not running), we might get a state back if it's structured that way
                // For VALORANT_NOT_RUNNING, state should probably be OFFLINE
                if (data.error === 'VALORANT_NOT_RUNNING') setState('OFFLINE');
            } else {
                setState(data.state);
                setError(null);
            }
        }
      } catch (err: any) {
        if (isMounted) {
            setError(err.message);
            setState('OFFLINE'); // Fallback if server is completely unreachable
        }
      }

      if (isMounted) {
        timeoutId = setTimeout(poll, 5000); // Poll every 5s
      }
    };

    poll();

    // Pause polling when tab is hidden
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
  }, []);

  return { state, error };
}
