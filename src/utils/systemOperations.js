export const applyMovingAverage = (signal, windowSize = 3) => {
  const result = [];
  for (let i = 0; i < signal.length; i++) {
    let sum = 0;
    let count = 0;
    for (let j = 0; j < windowSize; j++) {
      if (i - j >= 0) {
        sum += signal[i - j].y;
        count++;
      }
    }
    result.push({ x: signal[i].x, y: sum / count });
  }
  return result;
};

export const applyIntegrator = (signal) => {
  const result = [];
  const step = signal.length > 1 ? signal[1].x - signal[0].x : 1;
  let accumulator = 0;
  for (let i = 0; i < signal.length; i++) {
    accumulator += signal[i].y * step;
    result.push({ x: signal[i].x, y: accumulator });
  }
  return result;
};

export const applyDifferentiator = (signal) => {
  const result = [];
  const step = signal.length > 1 ? signal[1].x - signal[0].x : 1;
  for (let i = 0; i < signal.length; i++) {
    const prev = i > 0 ? signal[i - 1].y : 0;
    const diff = (signal[i].y - prev) / step;
    result.push({ x: signal[i].x, y: diff });
  }
  return result;
};
