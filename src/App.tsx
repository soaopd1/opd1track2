import React from 'react';
import useGameState from './hooks/useGameState';
import useMatchData from './hooks/useMatchData';

function App() {
  const { state, error: stateError } = useGameState();
  const { matchData, error: matchError } = useMatchData(state);

  return (
    <div className="p-4 font-sans h-screen w-screen bg-gray-900 text-white">
      <h1 className="text-2xl font-bold mb-4">Valorant Companion</h1>
      <div className="mb-4">
        <span className="font-semibold">Game State:</span> 
        <span className="ml-2 px-2 py-1 bg-gray-800 rounded">{state}</span>
      </div>
      
      {stateError && (
        <div className="text-red-500 mb-4 p-2 bg-red-900/50 rounded">
          Status Error: {stateError}
        </div>
      )}

      {matchError && (
        <div className="text-red-500 mb-4 p-2 bg-red-900/50 rounded">
          Match Data Error: {matchError}
        </div>
      )}

      {state === 'OFFLINE' && (
        <p className="text-gray-400">Waiting for VALORANT to start...</p>
      )}

      {state === 'MENU' && (
        <p className="text-gray-400">In Menu. Waiting for match to start...</p>
      )}

      {(state === 'PRE_GAME' || state === 'IN_GAME') && matchData && (
        <div>
          <h2 className="text-xl font-bold mb-2">Match Players</h2>
          <ul className="space-y-2">
             {matchData.players.map((p: any) => (
                 <li key={p.puuid} className="bg-gray-800 p-2 rounded flex justify-between items-center">
                     <div>
                         <span className="font-semibold">{p.name || 'Unknown'}</span>
                         <span className="text-gray-400 text-sm ml-2">({p.team})</span>
                     </div>
                     <div className="text-sm">
                         {p.agent && <span className="mr-2">Agent: {p.agent}</span>}
                         <span className="bg-blue-900 px-2 py-1 rounded">Rank: {p.rank}</span>
                     </div>
                 </li>
             ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default App;
