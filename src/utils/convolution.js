export const computeConvolution = (xSignal, hSignal) => {
  if (!xSignal.length || !hSignal.length) return [];

  const sortedX = [...xSignal].sort((a, b) => a.x - b.x);
  const sortedH = [...hSignal].sort((a, b) => a.x - b.x);

  const stepX = sortedX.length > 1 ? sortedX[1].x - sortedX[0].x : 1;
  const stepH = sortedH.length > 1 ? sortedH[1].x - sortedH[0].x : stepX;
  const step = (stepX + stepH) / 2;
  const precision = 1e-6;

  if (Math.abs(stepX - stepH) > precision) {
    const hMap = new Map();
    sortedH.forEach((pt) => hMap.set(Math.round(pt.x * 1000) / 1000, pt.y));

    const yStart = sortedX[0].x + sortedH[0].x;
    const yEnd = sortedX[sortedX.length - 1].x + sortedH[sortedH.length - 1].x;
    const result = [];

    for (let n = yStart; n <= yEnd + precision; n += stepX) {
      let sum = 0;
      sortedX.forEach((xPt) => {
        const key = Math.round((n - xPt.x) * 1000) / 1000;
        const hVal = hMap.get(key);
        if (hVal !== undefined) {
          sum += xPt.y * hVal;
        }
      });

      result.push({
        x: Math.round(n * 100) / 100,
        y: sum,
      });
    }

    return result;
  }

  const xMin = sortedX[0].x;
  const xMax = sortedX[sortedX.length - 1].x;
  const hMin = sortedH[0].x;
  const hMax = sortedH[sortedH.length - 1].x;

  const xCount = Math.round((xMax - xMin) / step) + 1;
  const hCount = Math.round((hMax - hMin) / step) + 1;

  const xValues = new Array(xCount).fill(0);
  const hValues = new Array(hCount).fill(0);

  sortedX.forEach((pt) => {
    const idx = Math.round((pt.x - xMin) / step);
    if (idx >= 0 && idx < xValues.length) {
      xValues[idx] = pt.y;
    }
  });

  sortedH.forEach((pt) => {
    const idx = Math.round((pt.x - hMin) / step);
    if (idx >= 0 && idx < hValues.length) {
      hValues[idx] = pt.y;
    }
  });

  const yValues = new Array(xValues.length + hValues.length - 1).fill(0);
  for (let i = 0; i < xValues.length; i += 1) {
    for (let j = 0; j < hValues.length; j += 1) {
      yValues[i + j] += xValues[i] * hValues[j];
    }
  }

  const yStart = xMin + hMin;
  return yValues.map((value, idx) => ({
    x: Math.round((yStart + idx * step) * 100) / 100,
    y: value,
  }));
};
