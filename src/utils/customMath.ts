import { parse, MathNode } from 'mathjs';

export type CompiledSurface =
  | {
      ok: true;
      kind: 'explicit';
      latex: string;
      /** z = f(x, y) */
      evalExplicit: (x: number, y: number) => number;
      /** F(x, y, z) = z - f(x, y) = 0 */
      evalImplicit: (x: number, y: number, z: number) => number;
    }
  | {
      ok: true;
      kind: 'implicit';
      latex: string;
      /** F(x, y, z) = LHS - RHS = 0 */
      evalImplicit: (x: number, y: number, z: number) => number;
    }
  | {
      ok: false;
      error: string;
      latex: string;
    };

function nodeContainsSymbol(node: MathNode, name: string): boolean {
  let found = false;
  node.traverse((n) => {
    if (n.type === 'SymbolNode' && (n as unknown as { name: string }).name === name) {
      found = true;
    }
  });
  return found;
}

function validateAllowedSymbols(node: MathNode): string | null {
  const allowed = new Set([
    'x', 'y', 'z', 'pi', 'e', 'tau',
    'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2',
    'sinh', 'cosh', 'tanh', 'exp', 'log', 'log10', 'log2', 'ln',
    'sqrt', 'cbrt', 'abs', 'sign', 'min', 'max', 'floor', 'ceil', 'pow', 'mod',
  ]);
  let bad: string | null = null;
  node.traverse((n) => {
    if (bad) return;
    if (n.type === 'SymbolNode') {
      const sym = (n as unknown as { name: string }).name;
      if (!allowed.has(sym)) {
        bad = `Unknown variable or function '${sym}' (use x, y, z)`;
      }
    }
  });
  return bad;
}

/** Preprocess friendly shorthand like `ln(` -> `log(` */
function normalizeExpr(raw: string): string {
  return raw.replace(/\bln\s*\(/g, 'log(').trim();
}

export function compileSurfaceEquation(rawInput: string): CompiledSurface {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, error: 'Enter an equation (e.g. z = x^2 + y^2)', latex: '' };
  }

  try {
    // Reject inequality operators inside surface equations
    if (/[<>]/.test(trimmed)) {
      return {
        ok: false,
        error: 'Use "=" for surfaces; put inequalities in Domain & Restrictions',
        latex: '',
      };
    }

    const parts = trimmed.split('=');
    if (parts.length > 2) {
      return { ok: false, error: 'Only one "=" sign is allowed in a surface equation', latex: '' };
    }

    const scope = { x: 0, y: 0, z: 0 };

    if (parts.length === 1) {
      const norm = normalizeExpr(parts[0]);
      const node = parse(norm);
      const symErr = validateAllowedSymbols(node);
      if (symErr) return { ok: false, error: symErr, latex: '' };
      const compiled = node.compile();
      const hasZ = nodeContainsSymbol(node, 'z');

      if (!hasZ) {
        const evalExplicit = (x: number, y: number): number => {
          scope.x = x;
          scope.y = y;
          scope.z = 0;
          const v = Number(compiled.evaluate(scope));
          return Number.isFinite(v) ? v : NaN;
        };
        return {
          ok: true,
          kind: 'explicit',
          latex: `z = ${node.toTex()}`,
          evalExplicit,
          evalImplicit: (x, y, z) => z - evalExplicit(x, y),
        };
      }

      const evalImplicit = (x: number, y: number, z: number): number => {
        scope.x = x;
        scope.y = y;
        scope.z = z;
        const v = Number(compiled.evaluate(scope));
        return Number.isFinite(v) ? v : NaN;
      };
      return {
        ok: true,
        kind: 'implicit',
        latex: `${node.toTex()} = 0`,
        evalImplicit,
      };
    }

    // Two sides: LHS = RHS
    const lhsRaw = normalizeExpr(parts[0]);
    const rhsRaw = normalizeExpr(parts[1]);
    if (!lhsRaw || !rhsRaw) {
      return { ok: false, error: 'Both sides of "=" must be non-empty', latex: '' };
    }

    const lhsNode = parse(lhsRaw);
    const rhsNode = parse(rhsRaw);
    const lhsErr = validateAllowedSymbols(lhsNode);
    if (lhsErr) return { ok: false, error: lhsErr, latex: '' };
    const rhsErr = validateAllowedSymbols(rhsNode);
    if (rhsErr) return { ok: false, error: rhsErr, latex: '' };

    const latex = `${lhsNode.toTex()} = ${rhsNode.toTex()}`;

    // Explicit z = f(x, y)
    if (lhsRaw === 'z' && !nodeContainsSymbol(rhsNode, 'z')) {
      const compiledRhs = rhsNode.compile();
      const evalExplicit = (x: number, y: number): number => {
        scope.x = x;
        scope.y = y;
        scope.z = 0;
        const v = Number(compiledRhs.evaluate(scope));
        return Number.isFinite(v) ? v : NaN;
      };
      return {
        ok: true,
        kind: 'explicit',
        latex,
        evalExplicit,
        evalImplicit: (x, y, z) => z - evalExplicit(x, y),
      };
    }

    // Explicit f(x, y) = z
    if (rhsRaw === 'z' && !nodeContainsSymbol(lhsNode, 'z')) {
      const compiledLhs = lhsNode.compile();
      const evalExplicit = (x: number, y: number): number => {
        scope.x = x;
        scope.y = y;
        scope.z = 0;
        const v = Number(compiledLhs.evaluate(scope));
        return Number.isFinite(v) ? v : NaN;
      };
      return {
        ok: true,
        kind: 'explicit',
        latex,
        evalExplicit,
        evalImplicit: (x, y, z) => z - evalExplicit(x, y),
      };
    }

    // General implicit: (LHS) - (RHS) = 0
    const diffNode = parse(`(${lhsRaw}) - (${rhsRaw})`);
    const compiledDiff = diffNode.compile();
    const evalImplicit = (x: number, y: number, z: number): number => {
      scope.x = x;
      scope.y = y;
      scope.z = z;
      const v = Number(compiledDiff.evaluate(scope));
      return Number.isFinite(v) ? v : NaN;
    };

    return {
      ok: true,
      kind: 'implicit',
      latex,
      evalImplicit,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Invalid equation syntax',
      latex: '',
    };
  }
}

export interface CompiledRestrictions {
  predicate: (x: number, y: number, z: number) => boolean;
  count: number;
  errors: string[];
}

type Op = '<=' | '>=' | '<' | '>';

interface SingleIneq {
  evalLeft: (x: number, y: number, z: number) => number;
  evalRight: (x: number, y: number, z: number) => number;
  op: Op;
}

export function compileRestrictions(rawInput: string): CompiledRestrictions {
  const entries = rawInput
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  if (entries.length === 0) {
    return { predicate: () => true, count: 0, errors: [] };
  }

  const ineqs: SingleIneq[] = [];
  const errors: string[] = [];

  for (const entry of entries) {
    // Tokenize chained inequalities like `0 <= x <= 2` or `x^2 + y^2 <= 4`
    const tokens = entry.split(/(<=|>=|<|>)/).map((s) => s.trim());
    if (tokens.length < 3 || tokens.length % 2 === 0) {
      errors.push(`Invalid inequality: "${entry}"`);
      continue;
    }

    const compiledExprs: ((x: number, y: number, z: number) => number)[] = [];
    let entryOk = true;
    for (let i = 0; i < tokens.length; i += 2) {
      try {
        const node = parse(normalizeExpr(tokens[i]));
        const symErr = validateAllowedSymbols(node);
        if (symErr) {
          errors.push(`"${entry}": ${symErr}`);
          entryOk = false;
          break;
        }
        const comp = node.compile();
        const scope = { x: 0, y: 0, z: 0 };
        compiledExprs.push((x, y, z) => {
          scope.x = x;
          scope.y = y;
          scope.z = z;
          return Number(comp.evaluate(scope));
        });
      } catch (err) {
        errors.push(`"${entry}": ${err instanceof Error ? err.message : 'syntax error'}`);
        entryOk = false;
        break;
      }
    }

    if (!entryOk) continue;

    for (let i = 1; i < tokens.length; i += 2) {
      const op = tokens[i] as Op;
      const leftIdx = (i - 1) / 2;
      ineqs.push({
        evalLeft: compiledExprs[leftIdx],
        evalRight: compiledExprs[leftIdx + 1],
        op,
      });
    }
  }

  const eps = 1e-7;
  const predicate = (x: number, y: number, z: number): boolean => {
    for (let i = 0; i < ineqs.length; i++) {
      const q = ineqs[i];
      const l = q.evalLeft(x, y, z);
      const r = q.evalRight(x, y, z);
      if (!Number.isFinite(l) || !Number.isFinite(r)) return false;
      if (q.op === '<=' && !(l <= r + eps)) return false;
      if (q.op === '<' && !(l < r)) return false;
      if (q.op === '>=' && !(l >= r - eps)) return false;
      if (q.op === '>' && !(l > r)) return false;
    }
    return true;
  };

  return { predicate, count: ineqs.length, errors };
}
