const TWO_PI = 2 * Math.PI;

export const getHarmonicCoefficient = (type, n) => {
  switch (type) {
    case 'square':
      if (n % 2 === 0) return 0;
      return 4 / (n * Math.PI);
    case 'triangle': {
      if (n % 2 === 0) return 0;
      const sign = ((n - 1) / 2) % 2 === 0 ? 1 : -1;
      return sign * (8 / (Math.pow(n, 2) * Math.pow(Math.PI, 2)));
    }
    case 'sawtooth': {
      const sawSign = n % 2 === 0 ? -1 : 1;
      return sawSign * (2 / (n * Math.PI));
    }
    default:
      return 0;
  }
};

export const getIdealSignalValue = (type, t) => {
  const tMod = ((t % 1) + 1) % 1;

  switch (type) {
    case 'square':
      return tMod < 0.5 ? 1 : -1;
    case 'sawtooth':
      return 2 * (tMod - 0.5);
    case 'triangle':
      if (tMod < 0.25) return 4 * tMod;
      if (tMod < 0.75) return 2 - 4 * tMod;
      return 4 * tMod - 4;
    default:
      return 0;
  }
};

export const computeFourierTimeDomain = (type, N, numPoints = 500, periods = 2) => {
  const data = [];
  const dt = periods / numPoints;

  for (let i = 0; i < numPoints; i++) {
    const t = i * dt;
    let approxY = 0;
    for (let currentN = 1; currentN <= N; currentN++) {
      const coeff = getHarmonicCoefficient(type, currentN);
      if (coeff !== 0) {
        approxY += coeff * Math.sin(currentN * TWO_PI * t);
      }
    }

    data.push({
      x: t,
      ideal: getIdealSignalValue(type, t),
      approx: approxY,
    });
  }
  return data;
};

export const computeFourierSpectrum = (type, N) => {
  const spectrum = [];
  for (let n = 1; n <= N; n++) {
    const coeff = getHarmonicCoefficient(type, n);
    spectrum.push({
      frequency: n,
      magnitude: Math.abs(coeff)
    });
  }
  return spectrum;
};
