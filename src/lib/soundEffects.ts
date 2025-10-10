// Retro arcade sound effects using Web Audio API

interface ToyCardSoundOptions {
  listing_type: string;
  price?: number;
}

// Sound mute state management
const MUTE_KEY = 'byttebazaar_sound_muted';

export const isSoundMuted = (): boolean => {
  try {
    return localStorage.getItem(MUTE_KEY) === 'true';
  } catch {
    return false;
  }
};

export const setSoundMuted = (muted: boolean): void => {
  try {
    localStorage.setItem(MUTE_KEY, muted.toString());
  } catch {
    // Ignore errors
  }
};

export const playRetroClickSound = (options?: ToyCardSoundOptions) => {
  if (isSoundMuted()) return;
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    
    // Create oscillator for the main beep
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    // Connect nodes
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    // Calculate frequency based on price/type
    let baseFrequency = 600; // Default mid-range
    
    if (options) {
      if (options.listing_type === 'giveaway') {
        // Gratis - friendly mid-low tone
        baseFrequency = 523; // C5
      } else if (options.listing_type === 'swap') {
        // Bytte - neutral friendly tone
        baseFrequency = 659; // E5
      } else if (options.listing_type === 'sell' && options.price) {
        // Sell - tone based on price (higher price = higher pitch)
        // Map price to frequency range: 0-1000 kr -> 400-1200 Hz
        const minFreq = 400;
        const maxFreq = 1200;
        const normalizedPrice = Math.min(options.price, 1000) / 1000;
        baseFrequency = minFreq + (normalizedPrice * (maxFreq - minFreq));
      }
    }
    
    // Configure the retro arcade sound
    oscillator.type = 'square'; // Square wave for retro sound
    oscillator.frequency.setValueAtTime(baseFrequency, audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(baseFrequency * 0.7, audioContext.currentTime + 0.1);
    
    // Volume envelope for a punchy sound
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.15);
    
    // Play the sound
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.15);
    
    // Cleanup
    setTimeout(() => {
      audioContext.close();
    }, 200);
  } catch (error) {
    console.error('Error playing sound:', error);
  }
};

export const playRetroSuccessSound = () => {
  if (isSoundMuted()) return;
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    // Success sound: quick ascending notes
    oscillator.type = 'square';
    oscillator.frequency.setValueAtTime(523, audioContext.currentTime); // C5
    oscillator.frequency.setValueAtTime(659, audioContext.currentTime + 0.05); // E5
    oscillator.frequency.setValueAtTime(784, audioContext.currentTime + 0.1); // G5
    
    gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
    gainNode.gain.setValueAtTime(0.2, audioContext.currentTime + 0.15);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.25);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.25);
    
    setTimeout(() => {
      audioContext.close();
    }, 300);
  } catch (error) {
    console.error('Error playing sound:', error);
  }
};

export const playRetroHappySound = () => {
  if (isSoundMuted()) return;
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    
    // Create a happy bouncy melody with multiple notes
    const notes = [
      { freq: 523, time: 0 },      // C5
      { freq: 659, time: 0.08 },   // E5
      { freq: 784, time: 0.16 },   // G5
      { freq: 1047, time: 0.24 },  // C6 - high cheerful note
    ];
    
    notes.forEach(note => {
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      // Use triangle wave for a softer, friendlier sound
      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(note.freq, audioContext.currentTime + note.time);
      
      // Quick attack and decay for bouncy feel
      gainNode.gain.setValueAtTime(0, audioContext.currentTime + note.time);
      gainNode.gain.linearRampToValueAtTime(0.25, audioContext.currentTime + note.time + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + note.time + 0.1);
      
      oscillator.start(audioContext.currentTime + note.time);
      oscillator.stop(audioContext.currentTime + note.time + 0.1);
    });
    
    // Cleanup
    setTimeout(() => {
      audioContext.close();
    }, 400);
  } catch (error) {
    console.error('Error playing sound:', error);
  }
};

// Arcade game start sound - energetic and exciting
export const playArcadeStartSound = () => {
  if (isSoundMuted()) return;
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    
    // Create an energetic ascending melody
    const notes = [
      { freq: 262, time: 0 },      // C4
      { freq: 330, time: 0.15 },   // E4
      { freq: 392, time: 0.3 },    // G4
      { freq: 523, time: 0.45 },   // C5 - triumphant high note
    ];
    
    notes.forEach(note => {
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      // Use square wave for arcade feel
      oscillator.type = 'square';
      oscillator.frequency.setValueAtTime(note.freq, audioContext.currentTime + note.time);
      
      // Punchy envelope for arcade excitement
      gainNode.gain.setValueAtTime(0, audioContext.currentTime + note.time);
      gainNode.gain.linearRampToValueAtTime(0.4, audioContext.currentTime + note.time + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + note.time + 0.15);
      
      oscillator.start(audioContext.currentTime + note.time);
      oscillator.stop(audioContext.currentTime + note.time + 0.15);
    });
    
    // Cleanup
    setTimeout(() => {
      audioContext.close();
    }, 700);
  } catch (error) {
    console.error('Error playing sound:', error);
  }
};

// Arcade back/exit sound - descending "woop" sound
export const playArcadeBackSound = () => {
  if (isSoundMuted()) return;
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    // Use square wave for retro arcade feel
    oscillator.type = 'square';
    
    // Quick descending pitch - classic arcade "back" sound
    oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(400, audioContext.currentTime + 0.12);
    
    // Sharp attack and quick decay for punchy arcade feel
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.12);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.12);
    
    // Cleanup
    setTimeout(() => {
      audioContext.close();
    }, 200);
  } catch (error) {
    console.error('Error playing sound:', error);
  }
};
