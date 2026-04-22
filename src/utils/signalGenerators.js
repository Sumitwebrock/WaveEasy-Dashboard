export const getDomain = (min = -10, max = 10, step = 1) => {
  const points = [];
  for (let x = min; x <= max; x += step) {
    points.push(x);
  }
  return points;
};

export const generateSine = (domain, frequency, amplitude) => {
  return domain.map((x) => ({
    x,
    y: amplitude * Math.sin(2 * Math.PI * frequency * x),
  }));
};

export const generateSquare = (domain, frequency, amplitude) => {
  return domain.map((x) => ({
    x,
    y: amplitude * Math.sign(Math.sin(2 * Math.PI * frequency * x)),
  }));
};

export const generateStep = (domain, delay = 0, amplitude = 1) => {
  return domain.map((x) => ({
    x,
    y: x >= delay ? amplitude : 0,
  }));
};

export const generateImpulse = (domain, delay = 0, amplitude = 1) => {
  return domain.map((x) => ({
    x,
    y: Math.abs(x - delay) < 1e-6 ? amplitude : 0,
  }));
};

export const generateRamp = (domain, delay = 0, slope = 1) => {
  return domain.map((x) => ({
    x,
    y: x >= delay ? slope * (x - delay) : 0,
  }));
};

export const generateExponential = (domain, rate = -1, amplitude = 1) => {
  return domain.map((x) => ({
    x,
    y: x >= 0 ? amplitude * Math.exp(rate * x) : 0,
  }));
};

export const generateSinc = (domain, frequency = 1, amplitude = 1) => {
  return domain.map((x) => ({
    x,
    y: Math.abs(x) < 1e-6 ? amplitude : amplitude * Math.sin(Math.PI * frequency * x) / (Math.PI * frequency * x),
  }));
};
