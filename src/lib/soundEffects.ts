// Retro arcade sound effects using Web Audio API

export const playRetroClickSound = () => {
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    
    // Create oscillator for the main beep
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    // Connect nodes
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    // Configure the retro arcade sound
    oscillator.type = 'square'; // Square wave for retro sound
    oscillator.frequency.setValueAtTime(800, audioContext.currentTime); // Start frequency
    oscillator.frequency.exponentialRampToValueAtTime(400, audioContext.currentTime + 0.1); // Pitch down
    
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
