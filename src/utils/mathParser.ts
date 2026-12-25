// Safe, fast math expression parser and evaluator for z = f(x, y)
// Supports +, -, *, /, ^, parentheses, implicit multiplication, and standard math functions.

export type SurfaceFn = (x: number, y: number) => number;

type Token =
  | { type: 'num'; value: number }
  | { type: 'id'; value: string }
  | { type: 'op'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'comma' };

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  e: Math.E,
};

const FUNCTIONS: Record<string, (...args: number[]) => number> = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  atan2: Math.atan2,
  sinh: Math.sinh,
  cosh: Math.cosh,
  tanh: Math.tanh,
  exp: Math.exp,
  ln: Math.log,
  log: Math.log,
  log10: Math.log10,
  sqrt: Math.sqrt,
  abs: Math.abs,
  min: Math.min,
  max: Math.max,
  floor: Math.floor,
  ceil: Math.ceil,
  sign: Math.sign,
};

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const s = input.trim();

  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      while (i < s.length && /[0-9.]/.test(s[i])) {
        numStr += s[i++];
      }
      const val = Number(numStr);
      if (Number.isNaN(val)) throw new Error(`Invalid number: ${numStr}`);
      tokens.push({ type: 'num', value: val });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let id = '';
      while (i < s.length && /[a-zA-Z0-9_]/.test(s[i])) {
        id += s[i++];
      }
      tokens.push({ type: 'id', value: id.toLowerCase() });
      continue;
    }
    if ('+-*/^'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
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
    if (ch === ',') {
      tokens.push({ type: 'comma' });
      i++;
      continue;
    }
    throw new Error(`Unexpected character: '${ch}'`);
  }

  // Insert implicit multiplication tokens: e.g., 2x, 2(x+1), (x)(y), x sin(y)
  const out: Token[] = [];
  for (let idx = 0; idx < tokens.length; idx++) {
    const cur = tokens[idx];
    if (out.length > 0) {
      const prev = out[out.length - 1];
      const prevIsVal =
        prev.type === 'num' ||
        prev.type === 'rparen' ||
        (prev.type === 'id' && !(prev.value in FUNCTIONS));
      const curStartsVal =
        cur.type === 'num' || cur.type === 'lparen' || cur.type === 'id';
      if (prevIsVal && curStartsVal) {
        out.push({ type: 'op', value: '*' });
      }
    }
    out.push(cur);
  }
  return out;
}

type AstNode =
  | { kind: 'num'; value: number }
  | { kind: 'var'; name: 'x' | 'y' }
  | { kind: 'unary'; op: string; arg: AstNode }
  | { kind: 'binary'; op: string; left: AstNode; right: AstNode }
  | { kind: 'call'; fn: (...args: number[]) => number; args: AstNode[] };

export function parseMathExpression(expr: string): {
  fn: SurfaceFn | null;
  error: string | null;
} {
  try {
    const tokens = tokenize(expr);
    if (tokens.length === 0) {
      return { fn: null, error: 'Expression is empty' };
    }
    let pos = 0;

    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    function parseAddSub(): AstNode {
      let node = parseMulDiv();
      while (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value.match(/^[+-]$/)) {
        const op = (consume() as { type: 'op'; value: string }).value;
        const right = parseMulDiv();
        node = { kind: 'binary', op, left: node, right };
      }
      return node;
    }

    function parseMulDiv(): AstNode {
      let node = parseUnary();
      while (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value.match(/^[*/]$/)) {
        const op = (consume() as { type: 'op'; value: string }).value;
        const right = parseUnary();
        node = { kind: 'binary', op, left: node, right };
      }
      return node;
    }

    function parseUnary(): AstNode {
      if (peek()?.type === 'op' && ((peek() as { value: string }).value === '-' || (peek() as { value: string }).value === '+')) {
        const op = (consume() as { type: 'op'; value: string }).value;
        const arg = parseUnary();
        return { kind: 'unary', op, arg };
      }
      return parsePow();
    }

    function parsePow(): AstNode {
      let node = parsePrimary();
      if (peek()?.type === 'op' && (peek() as { value: string }).value === '^') {
        consume();
        const right = parseUnary(); // right-associative, handles x^-2
        node = { kind: 'binary', op: '^', left: node, right };
      }
      return node;
    }

    function parsePrimary(): AstNode {
      const tok = peek();
      if (!tok) throw new Error('Unexpected end of expression');
      if (tok.type === 'num') {
        consume();
        return { kind: 'num', value: tok.value };
      }
      if (tok.type === 'lparen') {
        consume();
        const inner = parseAddSub();
        if (peek()?.type !== 'rparen') throw new Error('Missing closing parenthesis');
        consume();
        return inner;
      }
      if (tok.type === 'id') {
        consume();
        if (tok.value === 'x' || tok.value === 'y') {
          return { kind: 'var', name: tok.value };
        }
        if (tok.value in CONSTANTS) {
          return { kind: 'num', value: CONSTANTS[tok.value] };
        }
        if (tok.value in FUNCTIONS) {
          if (peek()?.type !== 'lparen') {
            throw new Error(`Expected '(' after function '${tok.value}'`);
          }
          consume();
          const args: AstNode[] = [];
          if (peek()?.type !== 'rparen') {
            args.push(parseAddSub());
            while (peek()?.type === 'comma') {
              consume();
              args.push(parseAddSub());
            }
          }
          if (peek()?.type !== 'rparen') throw new Error(`Missing ')' for '${tok.value}'`);
          consume();
          return { kind: 'call', fn: FUNCTIONS[tok.value], args };
        }
        throw new Error(`Unknown identifier: '${tok.value}'`);
      }
      throw new Error('Unexpected token');
    }

    const ast = parseAddSub();
    if (pos < tokens.length) {
      throw new Error('Unexpected trailing tokens');
    }

    const evalNode = (node: AstNode, x: number, y: number): number => {
      switch (node.kind) {
        case 'num':
          return node.value;
        case 'var':
          return node.name === 'x' ? x : y;
        case 'unary':
          return node.op === '-' ? -evalNode(node.arg, x, y) : evalNode(node.arg, x, y);
        case 'binary': {
          const l = evalNode(node.left, x, y);
          const r = evalNode(node.right, x, y);
          switch (node.op) {
            case '+': return l + r;
            case '-': return l - r;
            case '*': return l * r;
            case '/': return l / r;
            case '^': return Math.pow(l, r);
            default: return NaN;
          }
        }
        case 'call':
          return node.fn(...node.args.map((a) => evalNode(a, x, y)));
      }
    };

    const fn: SurfaceFn = (x, y) => {
      const val = evalNode(ast, x, y);
      return Number.isFinite(val) ? val : NaN;
    };

    return { fn, error: null };
  } catch (err) {
    return { fn: null, error: err instanceof Error ? err.message : 'Invalid expression' };
  }
}

/** Central-difference partial derivatives for any surface f(x, y) */
export function numericalGradient(
  fn: SurfaceFn,
  x: number,
  y: number,
  h = 1e-4
): { fx: number; fy: number; z: number } {
  const z = fn(x, y);
  const fx = (fn(x + h, y) - fn(x - h, y)) / (2 * h);
  const fy = (fn(x, y + h) - fn(x, y - h)) / (2 * h);
  return {
    fx: Number.isFinite(fx) ? fx : 0,
    fy: Number.isFinite(fy) ? fy : 0,
    z: Number.isFinite(z) ? z : 0,
  };
}

/** Smooth academic cool-to-warm elevation color map (slate-indigo -> teal -> amber) */
export function heightToColor(t: number): [number, number, number] {
  const u = Math.max(0, Math.min(1, t));
  // 4-stop refined academic palette: royal blue -> cyan-teal -> emerald -> warm amber
  const stops: [number, [number, number, number]][] = [
    [0.0, [0.16, 0.31, 0.68]],
    [0.35, [0.12, 0.58, 0.72]],
    [0.68, [0.22, 0.74, 0.56]],
    [1.0, [0.94, 0.62, 0.22]],
  ];
  for (let i = 0; i < stops.length - 1; i++) {
    const [t0, c0] = stops[i];
    const [t1, c1] = stops[i + 1];
    if (u >= t0 && u <= t1) {
      const f = (u - t0) / (t1 - t0);
      return [
        c0[0] + (c1[0] - c0[0]) * f,
        c0[1] + (c1[1] - c0[1]) * f,
        c0[2] + (c1[2] - c0[2]) * f,
      ];
    }
  }
  return stops[stops.length - 1][1];
}
