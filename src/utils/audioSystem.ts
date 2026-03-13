import * as Tone from 'tone';

// Strings in standard Ukulele re-entrant tuning (G4, C4, E4, A4)
// String 0 = Top string (G4)
// String 1 = C4
// String 2 = E4
// String 3 = A4 (Bottom string)
export const STRING_ROOT_NOTES = ['G4', 'C4', 'E4', 'A4'];

export class AudioSystem {
  private synths: Tone.PolySynth[];
  private initialized = false;

  constructor() {
    // Creating one synth per string to allow realistic strumming
    this.synths = [];
  }

  async initialize() {
    if (this.initialized) return;
    
    await Tone.start();
    
    // Create 4 separate synths for 4 strings
    for (let i = 0; i < 4; i++) {
      // Create a synth that sounds a bit like a plucked string
      const synth = new Tone.PolySynth(Tone.Synth, {
        oscillator: {
          type: "triangle8"
        },
        envelope: {
          attack: 0.005,
          decay: 1.5,
          sustain: 0,
          release: 1.2
        }
      }).toDestination();
      
      // Add some subtle effects
      const reverb = new Tone.Reverb({
        decay: 1.5,
        wet: 0.3
      }).toDestination();
      
      synth.connect(reverb);
      this.synths.push(synth);
    }
    
    this.initialized = true;
  }

  // Calculate note based on root note and fret
  private calculateNote(rootNoteName: string, fret: number): string {
    if (fret === 0) return rootNoteName;
    
    // Simple way to transpose note by semi-tones
    // Tone.js Frequency class can help
    const freq = Tone.Frequency(rootNoteName).transpose(fret);
    return freq.toNote();
  }

  // Play a specific string at a specific fret
  playNote(stringIndex: number, fret: number, velocity: number = 0.8) {
    if (!this.initialized || stringIndex < 0 || stringIndex >= 4) return;
    
    const rootNote = STRING_ROOT_NOTES[stringIndex];
    const targetNote = this.calculateNote(rootNote, fret);
    
    // Play slightly varying velocities and very short attack
    const synth = this.synths[stringIndex];
    if (synth) {
      synth.triggerAttackRelease(targetNote, "2n", undefined, velocity);
    }
  }

  playChord(chordNotes: {stringIndex: number, fret: number}[]) {
    if (!this.initialized) return;
    
    // Play with slight delay to simulate strumming
    chordNotes.forEach((note, idx) => {
      setTimeout(() => {
        this.playNote(note.stringIndex, note.fret, 0.7 + Math.random() * 0.2);
      }, idx * 30); // 30ms between strings
    });
  }
}

export const audioSystem = new AudioSystem();
