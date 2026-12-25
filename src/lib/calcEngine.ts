// Deterministic scientific expression evaluator (no eval / new Function)

type Token =
  | { type: 'num'; value: number }
  | { type: 'op'; value: string }
  | { type: 'fn'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' };

const FUNCTIONS = new Set(['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'sqrt', 'log', 'ln', 'abs']);
const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  π: Math.PI,
  e: Math.E,
};

function tokenize(expr: string): Token[] {
  const cleaned = expr
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/√/g, 'sqrt')
    .replace(/\s+/g, '')
    .toLowerCase();

  const tokens: Token[] = [];
  let i = 0;

  while (i < cleaned.length) {
    const ch = cleaned[i];
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      while (i < cleaned.length && /[0-9.]/.test(cleaned[i])) {
        numStr += cleaned[i++];
      }
      const val = Number(numStr);
      if (!Number.isFinite(val)) throw new Error('Nombor tidak sah');
      tokens.push({ type: 'num', value: val });
      continue;
    }
    if (ch === 'π') {
      tokens.push({ type: 'num', value: CONSTANTS.pi });
      i++;
      continue;
    }
    if (/[a-z]/.test(ch)) {
      let word = '';
      while (i < cleaned.length && /[a-z]/.test(cleaned[i])) {
        word += cleaned[i++];
      }
      if (FUNCTIONS.has(word)) {
        tokens.push({ type: 'fn', value: word });
      } else if (word in CONSTANTS) {
        tokens.push({ type: 'num', value: CONSTANTS[word] });
      } else {
        throw new Error(`Simbol tidak dikenali: ${word}`);
      }
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }
    if ('+-*/^%'.includes(ch)) {
      if (ch === '%') {
        // Postfix percentage: divide previous value by 100
        tokens.push({ type: 'op', value: '/' });
        tokens.push({ type: 'num', value: 100 });
      } else {
        tokens.push({ type: 'op', value: ch });
      }
      i++;
      continue;
    }
    throw new Error(`Aksara tidak sah: ${ch}`);
  }
  return tokens;
}

export function evaluateScientific(expression: string, useDegrees = true): number {
  const tokens = tokenize(expression);
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseExpression(): number {
    let left = parseTerm();
    while (peek()?.type === 'op' && ((peek() as { value: string }).value === '+' || (peek() as { value: string }).value === '-')) {
      const op = (consume() as { value: string }).value;
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (peek()?.type === 'op' && ((peek() as { value: string }).value === '*' || (peek() as { value: string }).value === '/')) {
      const op = (consume() as { value: string }).value;
      const right = parsePower();
      if (op === '/' && right === 0) throw new Error('Pembahagian dengan sifar tidak dibenarkan');
      left = op === '*' ? left * right : left / right;
    }
    return left;
  }

  function parsePower(): number {
    let base = parseUnary();
    if (peek()?.type === 'op' && (peek() as { value: string }).value === '^') {
      consume();
      const exponent = parsePower();
      base = Math.pow(base, exponent);
    }
    return base;
  }

  function parseUnary(): number {
    if (peek()?.type === 'op' && (peek() as { value: string }).value === '-') {
      consume();
      return -parseUnary();
    }
    if (peek()?.type === 'op' && (peek() as { value: string }).value === '+') {
      consume();
      return parseUnary();
    }
    return parsePrimary();
  }

  function parsePrimary(): number {
    const tok = peek();
    if (!tok) throw new Error('Ungkapan tidak lengkap');

    if (tok.type === 'num') {
      consume();
      return tok.value;
    }

    if (tok.type === 'fn') {
      consume();
      if (peek()?.type !== 'lparen') {
        const arg = parseUnary();
        return applyFn(tok.value, arg, useDegrees);
      }
      consume(); // (
      const arg = parseExpression();
      if (peek()?.type !== 'rparen') throw new Error('Kurungan penutup hilang');
      consume(); // )
      return applyFn(tok.value, arg, useDegrees);
    }

    if (tok.type === 'lparen') {
      consume();
      const val = parseExpression();
      if (peek()?.type !== 'rparen') throw new Error('Kurungan penutup hilang');
      consume();
      return val;
    }

    throw new Error('Ungkapan tidak sah');
  }

  const result = parseExpression();
  if (pos < tokens.length) throw new Error('Terdapat aksara tambahan yang tidak sah');
  if (!Number.isFinite(result)) throw new Error('Keputusan pengiraan tidak terhingga');
  return Math.round(result * 1e10) / 1e10;
}

function applyFn(name: string, x: number, deg: boolean): number {
  const rad = deg ? (x * Math.PI) / 180 : x;
  switch (name) {
    case 'sin':
      return Math.sin(rad);
    case 'cos':
      return Math.cos(rad);
    case 'tan':
      return Math.tan(rad);
    case 'asin': {
      const r = Math.asin(x);
      return deg ? (r * 180) / Math.PI : r;
    }
    case 'acos': {
      const r = Math.acos(x);
      return deg ? (r * 180) / Math.PI : r;
    }
    case 'atan': {
      const r = Math.atan(x);
      return deg ? (r * 180) / Math.PI : r;
    }
    case 'sqrt':
      if (x < 0) throw new Error('Punca kuasa dua negatif tidak sah');
      return Math.sqrt(x);
    case 'log':
      if (x <= 0) throw new Error('Logaritma memerlukan nombor positif');
      return Math.log10(x);
    case 'ln':
      if (x <= 0) throw new Error('Ln memerlukan nombor positif');
      return Math.log(x);
    case 'abs':
      return Math.abs(x);
    default:
      throw new Error(`Fungsi tidak disokong: ${name}`);
  }
}
