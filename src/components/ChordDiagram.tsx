import React from 'react';
import type { ChordDefinition } from '../utils/chords';

interface ChordDiagramProps {
  chord: ChordDefinition;
}

export const ChordDiagram: React.FC<ChordDiagramProps> = ({ chord }) => {
  // 4 strings (vertical), 4 frets (horizontal rows)
  const strings = [0, 1, 2, 3];
  const frets = [1, 2, 3, 4];

  // Map to easily check if there's a finger
  const fingerPositions = new Map();
  chord.positions.forEach(pos => {
    fingerPositions.set(`${pos.stringIndex}-${pos.fret}`, pos.finger);
  });

  return (
    <div className="chord-diagram p-4 glass-panel glow-blue" style={{ width: '120px' }}>
      <div className="text-center font-bold text-lg mb-2">{chord.name}</div>
      <div className="relative w-full" style={{ height: '140px' }}>
        {/* Nut (thick top border) */}
        <div className="absolute top-0 left-0 w-full h-1 bg-white" />
        
        {/* Frets (horizontal lines) */}
        {frets.map(fret => (
          <div 
            key={`fret-${fret}`} 
            className="absolute left-0 w-full h-px bg-gray-500" 
            style={{ top: `${(fret / 4) * 100}%` }}
          />
        ))}

        {/* Strings (vertical lines) */}
        {strings.map(str => (
          <div 
            key={`str-${str}`} 
            className="absolute top-0 h-full w-px bg-white" 
            style={{ left: `${(str / 3) * 100}%` }}
          >
            {/* Find dot for this string */}
            {frets.map(fret => {
              const finger = fingerPositions.get(`${str}-${fret}`);
              if (finger) {
                return (
                  <div 
                    key={`dot-${str}-${fret}`} 
                    className="absolute rounded-full glow-green"
                    style={{
                      width: '16px',
                      height: '16px',
                      backgroundColor: 'var(--neon-green)',
                      top: `${((fret - 0.5) / 4) * 100}%`,
                      left: '50%',
                      transform: 'translate(-50%, -50%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'black',
                      fontSize: '10px',
                      fontWeight: 'bold'
                    }}
                  >
                    {finger}
                  </div>
                );
              }
              return null;
            })}
          </div>
        ))}
      </div>
    </div>
  );
};
