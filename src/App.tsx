import React from 'react';
import useGameState from './hooks/useGameState';
import useMatchData from './hooks/useMatchData';

function App() {
  const { state, error: stateError } = useGameState();
  const { matchData, error: matchError } = useMatchData(state);

  return (
    <div className="p-4 font-sans h-screen w-screen bg-gray-900 text-white overflow-y-auto">
      <h1 className="text-2xl font-bold mb-4">Valorant Companion</h1>
      <div className="mb-4 flex items-center gap-4">
        <div>
            <span className="font-semibold">Game State:</span> 
            <span className={`ml-2 px-2 py-1 rounded ${state === 'IN_GAME' ? 'bg-green-600' : 'bg-gray-800'}`}>{state}</span>
        </div>
        {matchData?.matchId && (
            <div className="text-sm text-gray-400">Match ID: {matchData.matchId}</div>
        )}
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
          <h2 className="text-xl font-bold mb-2">Match Players ({matchData.players.length})</h2>
          <ul className="space-y-2">
             {matchData.players.map((p: any) => (
                 <li key={p.puuid} 
                     className="bg-gray-800 p-2 rounded flex justify-between items-center border-l-4"
                     style={{ borderLeftColor: p.partyColor || 'transparent' }}
                 >
                     <div className="flex items-center gap-3">
                         {p.agentIcon && <img src={p.agentIcon} alt="Agent" className="w-8 h-8 rounded-full" />}
                         <div>
                             <div className="flex items-center gap-2">
                                 <span className="font-semibold">{p.name || 'Unknown'}</span>
                                 <span className="text-gray-500 text-xs">#{p.tag}</span>
                             </div>
                             <span className={`text-xs px-1 rounded ${p.team === 'Blue' ? 'bg-blue-900/50 text-blue-200' : p.team === 'Red' ? 'bg-red-900/50 text-red-200' : 'bg-gray-700'}`}>
                                 {p.team}
                             </span>
                         </div>
                     </div>
                     <div className="text-right text-sm">
                         <div className="font-medium text-yellow-500">{p.rank || 'Unranked'}</div>
                         <div className="text-gray-400 text-xs">{p.rr} RR</div>
                         {p.loadout && (
                             <div className="text-xs text-gray-500 mt-1">
                                 {Object.keys(p.loadout.weaponSkins).length} Skins
                             </div>
                         )}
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
