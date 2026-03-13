import React, { useState, useEffect, useRef } from 'react';
import { audioSystem } from '../utils/audioSystem';
import type { ChordDefinition } from '../utils/chords';
import type { TrackedHands } from './CameraTracker';

interface FretboardProps {
  currentChord: ChordDefinition;
  trackedHands: TrackedHands | null;
  onChordCorrect: () => void;
}

const strings = [0, 1, 2, 3]; // G, C, E, A
const numFrets = 15;
const frets = Array.from({ length: numFrets }, (_, i) => i);

export const Fretboard: React.FC<FretboardProps> = ({ currentChord, trackedHands, onChordCorrect }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Keep track of which (string, fret) is currently active / sounding
  const [activeNotes, setActiveNotes] = useState<Set<string>>(new Set());
  
  // Track previous right hand y-position to detect strum
  const [lastStrumY, setLastStrumY] = useState<number | null>(null);
  
  // Hitbox refs to calculate screen positions easily
  const lastUpdate = useRef(0);

  // Play note on click
  const handleStringClick = (stringIndex: number, fret: number) => {
    audioSystem.playNote(stringIndex, fret);
    const id = `${stringIndex}-${fret}`;
    
    setActiveNotes(prev => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
    
    setTimeout(() => {
      setActiveNotes(prev => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }, 1000);
  };

  // Convert tracked hand normalized coordinates to hit testing
  useEffect(() => {
    if (!trackedHands || !containerRef.current) return;
    
    const now = Date.now();
    if (now - lastUpdate.current < 50) return; // Throttle to 20fps hit detection
    lastUpdate.current = now;

    const rect = containerRef.current.getBoundingClientRect();
    
    // Check left hand for fingering / playing individual notes
    const leftFingertips = trackedHands.leftHandFingertips || [];
    leftFingertips.forEach(ft => {
      // ft.x and ft.y are normalized 0-1
      const x = ft.x * window.innerWidth;
      const y = ft.y * window.innerHeight;
      
      // Check if it falls within the fretboard bounding rect
      if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
        // Map to string and fret
        const relX = x - rect.left;
        const relY = y - rect.top;
        
        const stringSpacing = rect.height / 4;
        const stringIndex = Math.floor(relY / stringSpacing);
        
        const fretSpacing = rect.width / numFrets;
        const fretIndex = Math.floor(relX / fretSpacing);
        
        if (stringIndex >= 0 && stringIndex < 4 && fretIndex >= 0 && fretIndex < numFrets) {
           const id = `${stringIndex}-${fretIndex}`;
           if (!activeNotes.has(id)) {
              handleStringClick(stringIndex, fretIndex);
           }
        }
      }
    });

    // Right hand strumming
    const rhCenter = trackedHands.rightHandCenter;
    if (rhCenter) {
      const y = rhCenter.y * window.innerHeight;
      const x = rhCenter.x * window.innerWidth;
      
      if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
         if (lastStrumY !== null) {
            const dy = y - lastStrumY;
            // Down strum (Top to bottom on screen)
            if (dy > 30) {
              audioSystem.playChord(currentChord.positions); // Trigger strum
              setLastStrumY(y); // Update immediately
            }
            // Up strum (Bottom to top)
            else if (dy < -30) {
              // Strum up
              audioSystem.playChord(currentChord.positions.slice().reverse()); // Reverse string order for up-strum
              setLastStrumY(y);
            }
         } else {
           setLastStrumY(y);
         }
      } else {
        setLastStrumY(null);
      }
    }
  }, [trackedHands, currentChord, lastStrumY]);


  const checkChordCorrectness = () => {
    // Basic logic: if the currently active notes match the current chord's positions
    let isCorrect = true;
    for (const pos of currentChord.positions) {
      if (!activeNotes.has(`${pos.stringIndex}-${pos.fret}`)) {
        isCorrect = false;
        break;
      }
    }
    
    if (isCorrect && currentChord.positions.length > 0) {
      onChordCorrect();
    }
  };

  useEffect(() => {
    checkChordCorrectness();
  }, [activeNotes]);

  return (
    <div className="bottom-section" ref={containerRef}>
      <div className="fretboard-container">
        {/* Frets Layer */}
        <div className="frets-layer">
          {frets.map(fret => (
            <div key={`bg-fret-${fret}`} className="fret relative">
              {[3, 5, 7, 9, 12, 15].includes(fret) && (
                <div className="fret-marker" />
              )}
            </div>
          ))}
        </div>

        {/* Strings Layer */}
        <div className="strings-layer">
          {strings.map(stringIndex => (
            <div key={`string-${stringIndex}`} className="string-container">
              <div className="string glow-orange" />
              
              <div className="string-hitbox">
                {frets.map(fret => {
                  const id = `${stringIndex}-${fret}`;
                  const isActive = activeNotes.has(id);
                  const isChordPos = currentChord.positions.some(p => p.stringIndex === stringIndex && p.fret === fret);
                  
                  return (
                    <div 
                      key={id} 
                      className="fret-hitbox"
                      onClick={() => handleStringClick(stringIndex, fret)}
                    >
                      {isActive && <div className="hit-ripple" />}
                      {isChordPos && <div className="chord-hit-glow" />}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
