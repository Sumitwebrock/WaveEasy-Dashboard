export const getBotResponse = async (message) => {
  return new Promise((resolve) => {
    const latency = Math.floor(Math.random() * 800) + 600;

    setTimeout(() => {
      const lower = message.toLowerCase();

      if (lower.includes('convolution')) {
        resolve("Convolution represents the mathematical operation of 'sliding' one function over another to determine how their shapes overlap! In LTI systems, we convolve an input signal with the system's impulse response to find the exact output.");
      } 
      else if (lower.includes('fourier')) {
        resolve("The Fourier Transform decomposes a complex signal into a sum of simple underlying sine and cosine waves. Think of it like un-mixing a smoothie into its core ingredients! It allows us to view signals in the Frequency Domain instead of Time Domain.");
      } 
      else if (lower.includes('lti') || lower.includes('system')) {
        resolve("An LTI (Linear Time-Invariant) System is characterized by two rules: \n1. Linearity: Superposition applies (if inputs add up, outputs add up).\n2. Time-Invariance: Shifting the input simply shifts the output by the same amount. They are the essential building blocks of Digital Signal Processing!");
      } 
      else if (lower.includes('impulse') || lower.includes('delta')) {
        resolve("The Dirac Delta (Impulse) function is a theoretical, infinitely narrow spike at t=0 with an area of exactly 1. When an impulse passes through an LTI system, the direct output is called the 'Impulse Response', which completely defines the system's DNA!");
      } 
      else if (lower.includes('z-transform') || lower.includes('z transform')) {
        resolve("The Z-Transform is the discrete-time equivalent of the Laplace Transform. It converts a sequence of numbers into a complex frequency-domain representation, which helps engineers identify system stability using 'Poles' and 'Zeros'.");
      } 
      else if (lower.includes('nyquist') || lower.includes('alias') || lower.includes('sample')) {
        resolve("The Nyquist-Shannon sampling theorem states that to perfectly capture a signal, your sampling rate must be at least TWICE the highest frequency in that signal. If you sample too slowly, high frequencies get disguised as low frequencies—this is called Aliasing!");
      } 
      else if (lower.includes('filter')) {
        resolve("Filters shape signals by letting specific frequencies pass while blocking others. Low-Pass filters let bass through (smoothing), High-Pass filters let treble through (edge detection), and Band-Pass filters isolate specific ranges like radio stations.");
      } 
      else if (lower.includes('hello') || lower.includes('hi') || lower.includes('hey')) {
        resolve("Hello there! I am currently running in Offline Educational Mode. You can ask me to explain topics like Convolution, Fourier Series, LTI Systems, Aliasing, or Digital Filters.");
      } 
      else {
        resolve("That's an interesting question! I am running on an offline preset dictionary right now. Try asking me specifically about 'Convolution', 'Fourier transforms', 'LTI systems', 'Impulse response', 'Nyquist sampling', or 'Filters'!");
      }
    }, latency);
  });
};
