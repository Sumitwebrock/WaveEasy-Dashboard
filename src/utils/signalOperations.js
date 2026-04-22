export const applyShift = (signal, shiftAmount) => {
  return signal.map((pt) => ({
    x: pt.x + shiftAmount,
    y: pt.y,
  }));
};

export const applyScaling = (signal, scaleFactor) => {
  return signal.map((pt) => ({
    x: pt.x,
    y: pt.y * scaleFactor,
  }));
};

export const applyReversal = (signal) => {
  const reversed = signal.map((pt) => ({
    x: -pt.x,
    y: pt.y,
  }));
  return reversed.sort((a, b) => a.x - b.x);
};

export const applyTimeScaling = (signal, timeScale) => {
  if (timeScale === 0) return signal;
  const scaled = signal.map((pt) => ({
    x: pt.x / timeScale,
    y: pt.y,
  }));
  return scaled.sort((a, b) => a.x - b.x);
};
