import { useState } from 'react';
import { CameraTracker } from './components/CameraTracker';
import type { TrackedHands } from './components/CameraTracker';
import { Fretboard } from './components/Fretboard';
import { ChordDiagram } from './components/ChordDiagram';
import { CHORDS } from './utils/chords';
import { audioSystem } from './utils/audioSystem';
import { ChevronLeft, ChevronRight, Music } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import './index.css';

export default function App() {
  const [currentChordIndex, setCurrentChordIndex] = useState(0);
  const [trackedHands, setTrackedHands] = useState<TrackedHands | null>(null);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [showCorrectAnim, setShowCorrectAnim] = useState(false);
  
  const currentChord = CHORDS[currentChordIndex];

  const handleNextChord = () => {
    setCurrentChordIndex((prev) => (prev + 1) % CHORDS.length);
  };

  const handlePrevChord = () => {
    setCurrentChordIndex((prev) => (prev - 1 + CHORDS.length) % CHORDS.length);
  };

  const handleStrum = async () => {
    await audioSystem.initialize(); // Ensure AudioContext is started on user gesture
    audioSystem.playChord(currentChord.positions);
  };

  const handleChordCorrect = () => {
    setShowCorrectAnim(true);
    setTimeout(() => {
      setShowCorrectAnim(false);
    }, 2000);
  };

  return (
    <div className="app-container">
      {/* Top Section */}
      <div className="top-section">
        <button className="btn-icon" onClick={handlePrevChord}>
          <ChevronLeft size={24} />
        </button>
        
        <div className="chord-display glass-panel glow-blue" style={{ padding: '24px' }}>
          <div className="text-secondary uppercase font-semibold" style={{ fontSize: '0.875rem', letterSpacing: '0.1em', marginBottom: '8px', color: 'var(--text-secondary)' }}>Current Chord</div>
          <div className="chord-name">{currentChord.name}</div>
        </div>

        <button className="btn-icon" onClick={handleNextChord}>
          <ChevronRight size={24} />
        </button>

        <ChordDiagram chord={currentChord} />
      </div>

      {/* Camera & Tracking Section */}
      <CameraTracker 
        onHandsDetected={setTrackedHands} 
        setReady={setIsCameraReady}
      />

      {/* Start Audio System overlay if needed (browsers require gesture) */}
      {!isCameraReady && (
         <div className="absolute inset-0 z-50 flex" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(10px)' }}>
            <button 
              className="btn-primary"
              style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
              onClick={async () => {
                await audioSystem.initialize();
                setIsCameraReady(true); // temporary bypass, camera will override
              }}
            >
              <Music size={20} /> Enable Audio & Camera
            </button>
         </div>
      )}

      {/* Status Indicators */}
      <div className={`status-indicator glass-panel ${isCameraReady ? 'status-active text-white' : 'status-inactive text-gray-400'}`}>
        <div className="status-dot"></div>
        {isCameraReady ? 'Tracking Active' : 'Waiting for Camera...'}
      </div>

      {/* Chord Correct Animation */}
      <AnimatePresence>
        {showCorrectAnim && (
          <motion.div 
            className="chord-correct-overlay"
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.5 }}
            transition={{ duration: 0.5, type: 'spring' }}
          >
            Perfect!
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Section - Fretboard */}
      <div style={{ position: 'absolute', bottom: 0, width: '100%', zIndex: 20, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
        <div className="strum-btn-container" style={{ marginBottom: '1rem' }}>
          <button className="btn-primary" onClick={handleStrum}>
            Strum {currentChord.name}
          </button>
        </div>
        
        <Fretboard 
          currentChord={currentChord} 
          trackedHands={trackedHands} 
          onChordCorrect={handleChordCorrect} 
        />
      </div>
    </div>
  );
}
