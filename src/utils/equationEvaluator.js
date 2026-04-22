const allowedIdentifiers = new Set([
  't',
  'x',
  'n',
  'k',
  'PI',
  'E',
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'sinh',
  'cosh',
  'tanh',
  'sqrt',
  'abs',
  'exp',
  'log',
  'pow',
  'min',
  'max',
  'floor',
  'ceil',
  'round',
  'sinc',
]);

const baseContext = {
  PI: Math.PI,
  E: Math.E,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  sinh: Math.sinh,
  cosh: Math.cosh,
  tanh: Math.tanh,
  sqrt: Math.sqrt,
  abs: Math.abs,
  exp: Math.exp,
  log: Math.log,
  pow: Math.pow,
  min: Math.min,
  max: Math.max,
  floor: Math.floor,
  ceil: Math.ceil,
  round: Math.round,
  sinc: (v) => (Math.abs(v) < 1e-8 ? 1 : Math.sin(Math.PI * v) / (Math.PI * v)),
};

const normalizeExpression = (equation) => {
  let expression = `${equation || ''}`.trim();

  if (!expression) {
    return '';
  }

  if (expression.includes('=')) {
    const parts = expression.split('=');
    expression = parts[parts.length - 1].trim();
  }

  expression = expression.replace(/π/g, 'PI');
  expression = expression.replace(/\bpi\b/gi, 'PI');
  expression = expression.replace(/\^/g, '**');

  expression = expression.replace(/(\d)(PI|t|x|n|k|\()/g, '$1*$2');
  expression = expression.replace(/(PI|t|x|n|k|\))(\d)/g, '$1*$2');
  expression = expression.replace(/(PI|t|x|n|k|\))(\()/g, '$1*$2');
  expression = expression.replace(/(\))(PI|t|x|n|k)/g, '$1*$2');

  return expression;
};

const validateExpression = (expression) => {
  if (!expression) {
    return 'Equation is empty.';
  }

  if (!/^[0-9+\-*/%^().,\sA-Za-z_]*$/.test(expression)) {
    return 'Only standard math symbols, letters, and numbers are supported.';
  }

  const identifiers = expression.match(/\b[A-Za-z_][A-Za-z0-9_]*\b/g) || [];
  const unknown = identifiers.find((name) => !allowedIdentifiers.has(name));
  if (unknown) {
    return `Unsupported symbol: ${unknown}`;
  }

  return null;
};

const compileExpression = (expression) => {
  return new Function('ctx', `with (ctx) { return ${expression}; }`);
};

export const evaluateEquationOnDomain = (equation, domain) => {
  const normalizedExpression = normalizeExpression(equation);

  if (!normalizedExpression) {
    return {
      data: null,
      expression: '',
      error: null,
    };
  }

  const validationError = validateExpression(normalizedExpression);
  if (validationError) {
    return {
      data: null,
      expression: normalizedExpression,
      error: validationError,
    };
  }

  let evaluator;
  try {
    evaluator = compileExpression(normalizedExpression);
  } catch (error) {
    return {
      data: null,
      expression: normalizedExpression,
      error: 'Could not parse the equation syntax.',
    };
  }

  try {
    const data = domain.map((value) => {
      const context = {
        ...baseContext,
        t: value,
        x: value,
        n: value,
        k: value,
      };

      const y = evaluator(context);
      return {
        x: value,
        y: Number.isFinite(y) ? y : 0,
      };
    });

    return {
      data,
      expression: normalizedExpression,
      error: null,
    };
  } catch (error) {
    return {
      data: null,
      expression: normalizedExpression,
      error: 'Evaluation failed. Check function names and parentheses.',
    };
  }
};
