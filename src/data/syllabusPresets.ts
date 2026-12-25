// Structured catalog of NTU MATH4008 Calculus 3 (Class 07, Instructor: Kwok-Wing Tsoi)
// Extracted directly from ./course_pdfs (HW1, HW3, HW5, HW7 Bonus, WS1, WS2, WS3).

export type WeekTag =
  | 'Week 1'
  | 'Week 2'
  | 'Week 3'
  | 'Week 4'
  | 'Week 5'
  | 'Week 6'
  | 'Week 7';

/* ==========================================================================
   1. SURFACES, TRACES & TANGENT PLANES (Weeks 1–3)
   ========================================================================== */
export interface SurfacePreset {
  id: string;
  week: WeekTag;
  title: string;
  source: string;
  category: 'Quadric / Graph' | 'Limit / Continuity Trap' | 'Tangent Plane & Gradient';
  expression: string;
  latex: string;
  description: string;
  xRange: [number, number];
  yRange: [number, number];
  zClamp: [number, number];
  defaultPoint: [number, number];
  fn: (x: number, y: number) => number;
}

export const SURFACE_PRESETS: SurfacePreset[] = [
  {
    id: 'hw1-ex7-1',
    week: 'Week 1',
    title: 'Hyperbolic Paraboloid (Saddle)',
    source: 'HW1 Ex. 7(1)',
    category: 'Quadric / Graph',
    expression: 'x^2 - y^2',
    latex: 'f(x,y) = x^2 - y^2',
    description: 'Classic saddle surface from contour matching; hyperbolas form its level curves.',
    xRange: [-2, 2],
    yRange: [-2, 2],
    zClamp: [-4, 4],
    defaultPoint: [0.8, 0.5],
    fn: (x, y) => x * x - y * y,
  },
  {
    id: 'hw1-ex7-2',
    week: 'Week 1',
    title: 'Upper Circular Cone',
    source: 'HW1 Ex. 7(2)',
    category: 'Quadric / Graph',
    expression: 'sqrt(x^2 + y^2)',
    latex: 'f(x,y) = \\sqrt{x^2 + y^2}',
    description: 'Uniformly spaced concentric circle contours; sharp vertex (non-differentiable) at the origin.',
    xRange: [-2.2, 2.2],
    yRange: [-2.2, 2.2],
    zClamp: [0, 3.2],
    defaultPoint: [1, 0.6],
    fn: (x, y) => Math.sqrt(x * x + y * y),
  },
  {
    id: 'hw1-ex7-4',
    week: 'Week 1',
    title: 'Inverted Circular Paraboloid',
    source: 'HW1 Ex. 7(4)',
    category: 'Quadric / Graph',
    expression: '1 - x^2 - y^2',
    latex: 'f(x,y) = 1 - x^2 - y^2',
    description: 'Concentric circular contours that tighten radially outward as slope steepens.',
    xRange: [-2, 2],
    yRange: [-2, 2],
    zClamp: [-3.5, 1.5],
    defaultPoint: [0.7, 0.5],
    fn: (x, y) => 1 - x * x - y * y,
  },
  {
    id: 'hw1-ex7-3',
    week: 'Week 1',
    title: 'Inclined Plane',
    source: 'HW1 Ex. 7(3)',
    category: 'Quadric / Graph',
    expression: '1 - x - y',
    latex: 'f(x,y) = 1 - x - y',
    description: 'Parallel, equally spaced straight-line contours with constant gradient (-1, -1).',
    xRange: [-2, 2],
    yRange: [-2, 2],
    zClamp: [-3, 5],
    defaultPoint: [0.5, 0.5],
    fn: (x, y) => 1 - x - y,
  },
  {
    id: 'hw1-ex1-b',
    week: 'Week 2',
    title: 'Path-Dependent Limit Trap',
    source: 'HW1 Ex. 1(b)',
    category: 'Limit / Continuity Trap',
    expression: '(x^6 * y) / (x^6 + y^4)',
    latex: 'f(x,y) = \\frac{x^6 y}{x^6 + y^4}',
    description: 'Approaches 0 along every straight line y = mx, yet ridges along x^3 = y^2 reveal the true behavior near (0,0).',
    xRange: [-1.8, 1.8],
    yRange: [-1.8, 1.8],
    zClamp: [-1.5, 1.5],
    defaultPoint: [0.7, 0.6],
    fn: (x, y) => {
      const d = Math.pow(x, 6) + Math.pow(y, 4);
      return d < 1e-10 ? 0 : (Math.pow(x, 6) * y) / d;
    },
  },
  {
    id: 'hw1-ex1-c',
    week: 'Week 2',
    title: 'Ray-Dependent Discontinuity',
    source: 'HW1 Ex. 1(c)',
    category: 'Limit / Continuity Trap',
    expression: '(x * y * cos(y)) / (3 * x^2 + y^2)',
    latex: 'f(x,y) = \\frac{xy\\cos y}{3x^2 + y^2}',
    description: 'Limit at (0,0) does not exist: approaching along y = mx yields m / (3 + m^2), creating a twisted pinch at the origin.',
    xRange: [-2, 2],
    yRange: [-2, 2],
    zClamp: [-0.8, 0.8],
    defaultPoint: [0.6, 0.6],
    fn: (x, y) => {
      const d = 3 * x * x + y * y;
      return d < 1e-9 ? 0 : (x * y * Math.cos(y)) / d;
    },
  },
  {
    id: 'hw1-ex3',
    week: 'Week 2',
    title: 'Removable Discontinuity (c = -1)',
    source: 'HW1 Ex. 3(A)',
    category: 'Limit / Continuity Trap',
    expression: '(exp(-x^2 - y^2) - 1) / (x^2 + y^2)',
    latex: 'f(x,y) = \\frac{e^{-x^2-y^2}-1}{x^2+y^2},\\; c = -1',
    description: 'Using polar r^2 = x^2+y^2 and L’Hôpital’s rule, setting f(0,0) = -1 makes the bowl smoothly continuous.',
    xRange: [-2.2, 2.2],
    yRange: [-2.2, 2.2],
    zClamp: [-1.2, 0.2],
    defaultPoint: [0.8, 0.4],
    fn: (x, y) => {
      const r2 = x * x + y * y;
      return r2 < 1e-8 ? -1 : (Math.exp(-r2) - 1) / r2;
    },
  },
  {
    id: 'hw1-ex5-a',
    week: 'Week 2',
    title: 'Damped Oscillating Ripple',
    source: 'HW1 Ex. 5(a)',
    category: 'Limit / Continuity Trap',
    expression: '(x^2 + y^2) * sin(1 / sqrt(x^2 + y^2))',
    latex: 'f(x,y) = (x^2+y^2)\\sin\\!\\left(\\frac{1}{\\sqrt{x^2+y^2}}\\right)',
    description: 'Continuous and differentiable at (0,0) with f_x(0,0)=0, yet f_x is discontinuous at the origin due to wild oscillations.',
    xRange: [-1.2, 1.2],
    yRange: [-1.2, 1.2],
    zClamp: [-1.5, 1.5],
    defaultPoint: [0.5, 0.3],
    fn: (x, y) => {
      const r = Math.sqrt(x * x + y * y);
      return r < 1e-4 ? 0 : r * r * Math.sin(1 / r);
    },
  },
  {
    id: 'hw1-ex5-b',
    week: 'Week 2',
    title: 'Sine Saddle Discontinuity',
    source: 'HW1 Ex. 5(b)',
    category: 'Limit / Continuity Trap',
    expression: 'sin((2 * x * y) / (x^2 + 2 * y^2))',
    latex: 'f(x,y) = \\sin\\!\\left(\\frac{2xy}{x^2 + 2y^2}\\right)',
    description: 'Partial derivatives f_x(0,0) = f_y(0,0) = 0 exist along the axes, yet f is discontinuous at (0,0)!',
    xRange: [-2, 2],
    yRange: [-2, 2],
    zClamp: [-1.2, 1.2],
    defaultPoint: [0.8, 0.6],
    fn: (x, y) => {
      const d = x * x + 2 * y * y;
      return d < 1e-9 ? 0 : Math.sin((2 * x * y) / d);
    },
  },
  {
    id: 'hw3-ex1-c',
    week: 'Week 3',
    title: 'Tangent Plane to x sin(x + y)',
    source: 'HW3 Ex. 1(c)',
    category: 'Tangent Plane & Gradient',
    expression: 'x * sin(x + y)',
    latex: 'f(x,y) = x\\sin(x+y)\\;\\text{at }(-1, 1)',
    description: 'At (-1, 1), f = 0 and ∇f = (-1, -1), giving the tangent plane z = -(x + 1) - (y - 1) = -x - y.',
    xRange: [-2.5, 2.5],
    yRange: [-2.5, 2.5],
    zClamp: [-2.8, 2.8],
    defaultPoint: [-1, 1],
    fn: (x, y) => x * Math.sin(x + y),
  },
  {
    id: 'hw3-ex1-b',
    week: 'Week 3',
    title: 'Power Surface z = x^y',
    source: 'HW3 Ex. 1(b)',
    category: 'Tangent Plane & Gradient',
    expression: 'x^y',
    latex: 'z = x^y\\;\\text{at }(2, 1, 2)',
    description: 'At (2, 1, 2), f_x = 1 and f_y = 2 ln 2 ≈ 1.386, yielding L(x,y) = 2 + (x-2) + 2\\ln(2)(y-1).',
    xRange: [0.4, 3.0],
    yRange: [-0.8, 2.0],
    zClamp: [0, 5.5],
    defaultPoint: [2, 1],
    fn: (x, y) => (x > 0.01 ? Math.pow(x, y) : NaN),
  },
  {
    id: 'hw3-ex8-a',
    week: 'Week 3',
    title: 'Directional Derivative & Steepest Ascent',
    source: 'HW3 Ex. 8(A)',
    category: 'Tangent Plane & Gradient',
    expression: 'x^2 * y - 2 / (x * y)',
    latex: 'f(x,y) = x^2 y - \\frac{2}{xy}\\;\\text{at }P(1,1)',
    description: 'At P(1,1), ∇f = (4, 3) gives steepest ascent rate ‖∇f‖ = 5; directional derivative along ⟨2,1⟩ is 11/√5.',
    xRange: [0.45, 2.2],
    yRange: [0.45, 2.2],
    zClamp: [-4, 5],
    defaultPoint: [1, 1],
    fn: (x, y) => (Math.abs(x * y) < 0.05 ? NaN : x * x * y - 2 / (x * y)),
  },
];

/* ==========================================================================
   2. OPTIMIZATION & LAGRANGE MULTIPLIERS (Week 4)
   ========================================================================== */
export interface LagrangePreset {
  id: string;
  week: WeekTag;
  title: string;
  source: string;
  fLatex: string;
  gLatex: string;
  description: string;
  xRange: [number, number];
  yRange: [number, number];
  zScale: number;
  fn: (x: number, y: number) => number;
  gFn: (x: number, y: number) => number;
  tRange: [number, number];
  /** Parametric curve (x(t), y(t)) tracing g(x, y) = k */
  curve: (t: number) => [number, number];
  defaultT: number;
  extremaT: { t: number; label: string; type: 'max' | 'min' }[];
}

export const LAGRANGE_PRESETS: LagrangePreset[] = [
  {
    id: 'hw5-ex5-lagrange',
    week: 'Week 4',
    title: 'Level Curves & Tangency Condition (HW5 Ex. 5)',
    source: 'HW5 Ex. 5(A)',
    fLatex: 'f(x,y) = \\tfrac{1}{2}x^2 + \\tfrac{3}{2}y^2',
    gLatex: 'g(x,y) = 6x - 2y = 12',
    description:
      'Models HW5 Ex. 5(A): closed elliptic level curves of f(x,y) meet the constraint g(x,y)=k tangentially at the constrained minimum where ∇f and ∇g are parallel.',
    xRange: [-3, 3.5],
    yRange: [-3, 3],
    zScale: 0.35,
    fn: (x, y) => 0.5 * x * x + 1.5 * y * y,
    gFn: (x, y) => 6 * x - 2 * y - 12,
    tRange: [-1.1, 1.3],
    // Parameterize line 6x - 2y = 12 => y = 3x - 6. Minimum of 0.5x^2 + 1.5(3x-6)^2 is at x = 27/14 ≈ 1.9286, y = -3/14 ≈ -0.2143
    curve: (t) => [1.9286 + t * 0.45, -0.2143 + t * 1.35],
    defaultT: 0.0,
    extremaT: [{ t: 0.0, label: 'Min B (∇f ∥ ∇g)', type: 'min' }],
  },
  {
    id: 'hw1-ex7-saddle-circle',
    week: 'Week 4',
    title: 'Saddle Extrema on Unit Circle',
    source: 'HW1 Ex. 7(1) + Lagrange',
    fLatex: 'f(x,y) = x^2 - y^2',
    gLatex: 'g(x,y) = x^2 + y^2 = 2.25',
    description:
      'Watch ∇f = (2x, -2y) rotate opposite to ∇g = (2x, 2y) as you slide around the circle, aligning exactly at the 2 maxima (±1.5, 0) and 2 minima (0, ±1.5).',
    xRange: [-2.2, 2.2],
    yRange: [-2.2, 2.2],
    zScale: 0.6,
    fn: (x, y) => x * x - y * y,
    gFn: (x, y) => x * x + y * y - 2.25,
    tRange: [0, Math.PI * 2],
    curve: (t) => [1.5 * Math.cos(t), 1.5 * Math.sin(t)],
    defaultT: Math.PI / 4,
    extremaT: [
      { t: 0, label: 'Max (1.5, 0)', type: 'max' },
      { t: Math.PI / 2, label: 'Min (0, 1.5)', type: 'min' },
      { t: Math.PI, label: 'Max (-1.5, 0)', type: 'max' },
      { t: (3 * Math.PI) / 2, label: 'Min (0, -1.5)', type: 'min' },
    ],
  },
  {
    id: 'hw3-ex1a-ellipse-opt',
    week: 'Week 4',
    title: 'Linear Objective on HW3 Ellipse',
    source: 'HW3 Ex. 1(a) Cross-Section',
    fLatex: 'f(x,y) = x + y',
    gLatex: 'g(x,y) = \\frac{x^2}{4} + \\frac{y^2}{1.5^2} = 1',
    description:
      'Maximizing and minimizing a tilted plane f(x,y) = x + y over an elliptic constraint inspired by HW3 Ex. 1(a).',
    xRange: [-2.5, 2.5],
    yRange: [-2.2, 2.2],
    zScale: 0.65,
    fn: (x, y) => x + y,
    gFn: (x, y) => (x * x) / 4 + (y * y) / 2.25 - 1,
    tRange: [0, Math.PI * 2],
    curve: (t) => [2 * Math.cos(t), 1.5 * Math.sin(t)],
    defaultT: 0.6435,
    extremaT: [
      { t: Math.atan2(1.5, 2), label: 'Max (1.6, 0.9)', type: 'max' },
      { t: Math.atan2(1.5, 2) + Math.PI, label: 'Min (-1.6, -0.9)', type: 'min' },
    ],
  },
  {
    id: 'ws3-ex3-triangle',
    week: 'Week 4',
    title: 'Closed Triangular Domain Extrema',
    source: 'WS3 Ex. 3',
    fLatex: 'f(x,y) = y e^{x^3}',
    gLatex: '\\partial R:\\; 0 \\le y \\le x \\le 1',
    description:
      'From WS3 Ex. 3: find global max (e at (1,1)), min (0 along y=0), and average value of f(x,y) = y e^{x^3} over the closed triangle.',
    xRange: [-0.2, 1.3],
    yRange: [-0.2, 1.3],
    zScale: 0.75,
    fn: (x, y) => y * Math.exp(x * x * x),
    gFn: (x, y) => y - x,
    tRange: [0, 3],
    // Perimeter of triangle (0,0) -> (1,0) -> (1,1) -> (0,0)
    curve: (t) => {
      if (t <= 1) return [t, 0];
      if (t <= 2) return [1, t - 1];
      const u = t - 2;
      return [1 - u, 1 - u];
    },
    defaultT: 2.0,
    extremaT: [
      { t: 2.0, label: 'Global Max (1, 1, e)', type: 'max' },
      { t: 0.5, label: 'Global Min (y = 0)', type: 'min' },
    ],
  },
];

/* ==========================================================================
   3. DOUBLE INTEGRALS & FUBINI SLICER (Week 5)
   ========================================================================== */
export interface DoubleIntegralPreset {
  id: string;
  week: WeekTag;
  title: string;
  source: string;
  description: string;
  integrandLatex: string;
  typeILatex: string;
  typeIILatex: string;
  typeIEntryLatex: string;
  typeIExitLatex: string;
  typeIIEntryLatex: string;
  typeIIExitLatex: string;
  fn: (x: number, y: number) => number;
  /** Visual Z scaling factor so tall functions like e^{x^2} stay readable */
  zDisplayScale: number;
  xBounds: [number, number];
  yBounds: [number, number];
  /** For Type I (dy dx): given x, return [yLower, yUpper] */
  yGivenX: (x: number) => [number, number];
  /** For Type II (dx dy): given y, return [xLower, xUpper] */
  xGivenY: (y: number) => [number, number];
  defaultOrder: 'dydx' | 'dxdy';
  exactValueLatex: string;
}

export const DOUBLE_INTEGRAL_PRESETS: DoubleIntegralPreset[] = [
  {
    id: 'hw5-ex1a-iii',
    week: 'Week 5',
    title: 'Order Swap: √(x³ + 1)',
    source: 'HW5 Ex. 1(a)(iii)',
    description:
      'Given as Type II (√y ≤ x ≤ 1, 0 ≤ y ≤ 1), swapping to Type I (0 ≤ y ≤ x²) unlocks a clean u-substitution!',
    integrandLatex: '\\sqrt{x^3 + 1}',
    typeILatex: '\\int_{0}^{1} \\int_{0}^{x^2} \\sqrt{x^3 + 1}\\,dy\\,dx',
    typeIILatex: '\\int_{0}^{1} \\int_{\\sqrt{y}}^{1} \\sqrt{x^3 + 1}\\,dx\\,dy',
    typeIEntryLatex: 'y = 0',
    typeIExitLatex: 'y = x^2',
    typeIIEntryLatex: 'x = \\sqrt{y}',
    typeIIExitLatex: 'x = 1',
    fn: (x, _y) => Math.sqrt(Math.max(0, x * x * x + 1)),
    zDisplayScale: 1.2,
    xBounds: [0, 1],
    yBounds: [0, 1],
    yGivenX: (x) => [0, x * x],
    xGivenY: (y) => [Math.sqrt(Math.max(0, y)), 1],
    defaultOrder: 'dydx',
    exactValueLatex: '\\frac{2}{9}(2\\sqrt{2} - 1) \\approx 0.406',
  },
  {
    id: 'hw5-ex2b',
    week: 'Week 5',
    title: 'Merging Two Type I Regions (sin y / y)',
    source: 'HW5 Ex. 2(b)',
    description:
      'Two separate Type I integrals merge into one single Type II integral (y ≤ x ≤ y², 1 ≤ y ≤ 2) whose inner dx integral cancels 1/y!',
    integrandLatex: '\\frac{\\sin y}{y}',
    typeILatex:
      '\\int_{1}^{2}\\!\\int_{\\sqrt{x}}^{x} \\frac{\\sin y}{y}\\,dy\\,dx + \\int_{2}^{4}\\!\\int_{\\sqrt{x}}^{2} \\frac{\\sin y}{y}\\,dy\\,dx',
    typeIILatex: '\\int_{1}^{2} \\int_{y}^{y^2} \\frac{\\sin y}{y}\\,dx\\,dy',
    typeIEntryLatex: 'y = \\sqrt{x}',
    typeIExitLatex: 'y = \\min(x, 2)',
    typeIIEntryLatex: 'x = y',
    typeIIExitLatex: 'x = y^2',
    fn: (_x, y) => (Math.abs(y) < 1e-6 ? 1 : Math.sin(y) / y),
    zDisplayScale: 2.2,
    xBounds: [1, 4],
    yBounds: [1, 2],
    yGivenX: (x) => [Math.sqrt(x), Math.min(x, 2)],
    xGivenY: (y) => [y, y * y],
    defaultOrder: 'dxdy',
    exactValueLatex: '\\sin 2 - \\cos 2 - \\sin 1 + \\cos 1 \\approx 1.024',
  },
  {
    id: 'hw5-ex3a',
    week: 'Week 5',
    title: 'Signed Volume Over Slanted Triangle',
    source: 'HW5 Ex. 3(a)',
    description:
      'Integrates z = x over triangle (0,0), (-2,2), (6,6). Blue region (x > 0) has positive volume; coral-red region (x < 0) contributes negative volume!',
    integrandLatex: 'x',
    typeILatex:
      '\\int_{-2}^{0}\\!\\int_{-x}^{\\frac{x+6}{2}} x\\,dy\\,dx + \\int_{0}^{6}\\!\\int_{x}^{\\frac{x+6}{2}} x\\,dy\\,dx',
    typeIILatex:
      '\\int_{0}^{2}\\!\\int_{-y}^{y} x\\,dx\\,dy + \\int_{2}^{6}\\!\\int_{2y-6}^{y} x\\,dx\\,dy',
    typeIEntryLatex: 'y = |x|',
    typeIExitLatex: 'y = \\tfrac{1}{2}x + 3',
    typeIIEntryLatex: 'x = \\max(-y, 2y-6)',
    typeIIExitLatex: 'x = y',
    fn: (x, _y) => x,
    zDisplayScale: 0.35,
    xBounds: [-2, 6],
    yBounds: [0, 6],
    yGivenX: (x) => [Math.abs(x), 0.5 * x + 3],
    xGivenY: (y) => [y <= 2 ? -y : 2 * y - 6, y],
    defaultOrder: 'dxdy',
    exactValueLatex: '\\frac{64}{3} \\approx 21.33',
  },
  {
    id: 'hw5-ex1a-ii',
    week: 'Week 5',
    title: 'Triangle Region: sin(x²)',
    source: 'HW5 Ex. 1(a)(ii)',
    description:
      'Integrating sin(x²) over the triangle enclosed by y = x, x = 1, and y = 0 requires dy first so a factor of x appears.',
    integrandLatex: '\\sin(x^2)',
    typeILatex: '\\int_{0}^{1} \\int_{0}^{x} \\sin(x^2)\\,dy\\,dx',
    typeIILatex: '\\int_{0}^{1} \\int_{y}^{1} \\sin(x^2)\\,dx\\,dy',
    typeIEntryLatex: 'y = 0',
    typeIExitLatex: 'y = x',
    typeIIEntryLatex: 'x = y',
    typeIIExitLatex: 'x = 1',
    fn: (x, _y) => Math.sin(x * x),
    zDisplayScale: 1.8,
    xBounds: [0, 1],
    yBounds: [0, 1],
    yGivenX: (x) => [0, x],
    xGivenY: (y) => [y, 1],
    defaultOrder: 'dydx',
    exactValueLatex: '\\frac{1 - \\cos 1}{2} \\approx 0.230',
  },
  {
    id: 'hw5-ex1b',
    week: 'Week 5',
    title: 'Volume Under z = xy (a = 2)',
    source: 'HW5 Ex. 1(b)',
    description:
      'Volume lying below z = xy above the triangle with vertices (0,0), (a,0), (0,a), visualized for a = 2.',
    integrandLatex: 'xy',
    typeILatex: '\\int_{0}^{2} \\int_{0}^{2-x} xy\\,dy\\,dx',
    typeIILatex: '\\int_{0}^{2} \\int_{0}^{2-y} xy\\,dx\\,dy',
    typeIEntryLatex: 'y = 0',
    typeIExitLatex: 'y = 2 - x',
    typeIIEntryLatex: 'x = 0',
    typeIIExitLatex: 'x = 2 - y',
    fn: (x, y) => x * y,
    zDisplayScale: 1.2,
    xBounds: [0, 2],
    yBounds: [0, 2],
    yGivenX: (x) => [0, 2 - x],
    xGivenY: (y) => [0, 2 - y],
    defaultOrder: 'dydx',
    exactValueLatex: '\\frac{a^4}{24} = \\frac{2}{3} \\approx 0.667',
  },
  {
    id: 'hw5-ex3b',
    week: 'Week 5',
    title: 'Piecewise Surface min{y, x²}',
    source: 'HW5 Ex. 3(b)',
    description:
      'Over the triangle y = 2x, x = 2, y = 0, the crease y = x² splits the integrand cleanly into two sub-regions.',
    integrandLatex: '\\min\\{y, x^2\\}',
    typeILatex: '\\int_{0}^{2} \\int_{0}^{2x} \\min\\{y, x^2\\}\\,dy\\,dx',
    typeIILatex: '\\int_{0}^{4} \\int_{y/2}^{2} \\min\\{y, x^2\\}\\,dx\\,dy',
    typeIEntryLatex: 'y = 0',
    typeIExitLatex: 'y = 2x',
    typeIIEntryLatex: 'x = y/2',
    typeIIExitLatex: 'x = 2',
    fn: (x, y) => Math.min(y, x * x),
    zDisplayScale: 0.65,
    xBounds: [0, 2],
    yBounds: [0, 4],
    yGivenX: (x) => [0, 2 * x],
    xGivenY: (y) => [y / 2, 2],
    defaultOrder: 'dydx',
    exactValueLatex: '\\frac{44}{15} \\approx 2.933',
  },
  {
    id: 'hw5-ex3c',
    week: 'Week 5',
    title: 'Sign-Changing Wave cos(x + y)',
    source: 'HW5 Ex. 3(c)',
    description:
      'Visualizing z = cos(x + y) on [0, π]² reveals the diagonal nodal lines x + y = π/2 and 3π/2 needed to split |cos(x + y)|.',
    integrandLatex: '\\cos(x + y)',
    typeILatex: '\\int_{0}^{\\pi} \\int_{0}^{\\pi} \\cos(x + y)\\,dy\\,dx',
    typeIILatex: '\\int_{0}^{\\pi} \\int_{0}^{\\pi} \\cos(x + y)\\,dx\\,dy',
    typeIEntryLatex: 'y = 0',
    typeIExitLatex: 'y = \\pi',
    typeIIEntryLatex: 'x = 0',
    typeIIExitLatex: 'x = \\pi',
    fn: (x, y) => Math.cos(x + y),
    zDisplayScale: 1.2,
    xBounds: [0, Math.PI],
    yBounds: [0, Math.PI],
    yGivenX: () => [0, Math.PI],
    xGivenY: () => [0, Math.PI],
    defaultOrder: 'dydx',
    exactValueLatex: '\\iint |\\cos(x+y)|\\,dA = 2\\pi',
  },
  {
    id: 'ws3-ex1',
    week: 'Week 5',
    title: 'Parabolic Lamina Mass',
    source: 'WS3 Ex. 1',
    description:
      'Lamina bounded by y = 1 - x² and y = 0 with density ρ(x, y) = 1 + 2x + y.',
    integrandLatex: '1 + 2x + y',
    typeILatex: '\\int_{-1}^{1} \\int_{0}^{1-x^2} (1 + 2x + y)\\,dy\\,dx',
    typeIILatex: '\\int_{0}^{1} \\int_{-\\sqrt{1-y}}^{\\sqrt{1-y}} (1 + 2x + y)\\,dx\\,dy',
    typeIEntryLatex: 'y = 0',
    typeIExitLatex: 'y = 1 - x^2',
    typeIIEntryLatex: 'x = -\\sqrt{1-y}',
    typeIIExitLatex: 'x = \\sqrt{1-y}',
    fn: (x, y) => 1 + 2 * x + y,
    zDisplayScale: 0.65,
    xBounds: [-1, 1],
    yBounds: [0, 1],
    yGivenX: (x) => [0, Math.max(0, 1 - x * x)],
    xGivenY: (y) => [-Math.sqrt(Math.max(0, 1 - y)), Math.sqrt(Math.max(0, 1 - y))],
    defaultOrder: 'dydx',
    exactValueLatex: '\\text{Mass} = \\frac{28}{15} \\approx 1.867',
  },
];

/* ==========================================================================
   4. CHANGE OF VARIABLES & JACOBIAN WARPER (Week 6)
   ========================================================================== */
export interface JacobianPreset {
  id: string;
  week: WeekTag;
  title: string;
  source: string;
  description: string;
  uLabel: string;
  vLabel: string;
  uRange: [number, number];
  vRange: [number, number];
  transformLatex: string;
  jacobianLatex: string;
  regionLatex: string;
  /** Forward map (u, v) -> (x, y) */
  map: (u: number, v: number) => [number, number];
  /** Exact analytical |det J(u, v)| */
  jacobianDet: (u: number, v: number) => number;
}

export const JACOBIAN_PRESETS: JacobianPreset[] = [
  {
    id: 'ws2-polar-rect',
    week: 'Week 6',
    title: 'Standard Polar Rectangle',
    source: 'WS2 p. 5',
    description:
      'Maps a clean rectangle [1, 2.5] × [π/6, 2π/3] in the rθ-plane into a curved annular sector; cells stretch radially by |det J| = r.',
    uLabel: 'r',
    vLabel: 'θ',
    uRange: [1, 2.5],
    vRange: [Math.PI / 6, (2 * Math.PI) / 3],
    transformLatex: 'x = r\\cos\\theta,\\quad y = r\\sin\\theta',
    jacobianLatex: '\\left|\\det J\\right| = r',
    regionLatex: 'D = \\{(r,\\theta) : 1 \\le r \\le 2.5,\\; \\tfrac{\\pi}{6} \\le \\theta \\le \\tfrac{2\\pi}{3}\\}',
    map: (r, theta) => [r * Math.cos(theta), r * Math.sin(theta)],
    jacobianDet: (r) => Math.abs(r),
  },
  {
    id: 'ws2-ex2-shifted-circle',
    week: 'Week 6',
    title: 'Shifted Polar Circle (x² + y² = 2x)',
    source: 'WS2 Ex. 2',
    description:
      'Parameterizes the disk inside r = 2 cos θ via u ∈ [0, 1], θ ∈ [-π/2, π/2] with r = 2u cos θ.',
    uLabel: 'u',
    vLabel: 'θ',
    uRange: [0.05, 1],
    vRange: [-Math.PI / 2 + 0.05, Math.PI / 2 - 0.05],
    transformLatex: 'x = 2u\\cos^2\\theta,\\quad y = 2u\\cos\\theta\\sin\\theta',
    jacobianLatex: '\\left|\\det J\\right| = 4u\\cos^2\\theta',
    regionLatex: 'x^2 + y^2 \\le 2x \\iff 0 \\le r \\le 2\\cos\\theta',
    map: (u, theta) => {
      const r = 2 * u * Math.cos(theta);
      return [r * Math.cos(theta), r * Math.sin(theta)];
    },
    jacobianDet: (u, theta) => Math.abs(4 * u * Math.cos(theta) * Math.cos(theta)),
  },
  {
    id: 'ws2-ex5a-annular',
    week: 'Week 6',
    title: 'Annular Wedge (2 ≤ x² + y² ≤ 5)',
    source: 'WS2 Ex. 5(a)',
    description:
      'Converts 2 ≤ x² + y² ≤ 5 and -x/√3 ≤ y ≤ x into a simple polar rectangle √2 ≤ r ≤ √5, -π/6 ≤ θ ≤ π/4.',
    uLabel: 'r',
    vLabel: 'θ',
    uRange: [Math.SQRT2, Math.sqrt(5)],
    vRange: [-Math.PI / 6, Math.PI / 4],
    transformLatex: 'x = r\\cos\\theta,\\quad y = r\\sin\\theta',
    jacobianLatex: '\\left|\\det J\\right| = r',
    regionLatex: '\\sqrt{2} \\le r \\le \\sqrt{5},\\quad -\\tfrac{\\pi}{6} \\le \\theta \\le \\tfrac{\\pi}{4}',
    map: (r, theta) => [r * Math.cos(theta), r * Math.sin(theta)],
    jacobianDet: (r) => Math.abs(r),
  },
  {
    id: 'ws3-ex2-cardioid',
    week: 'Week 6',
    title: 'Cardioid Lamina (r = 1 + sin θ)',
    source: 'WS3 Ex. 2',
    description:
      'Maps the rectangle [0, 1] × [0, 2π] onto the interior of the heart-shaped cardioid r = 1 + sin θ.',
    uLabel: 'u',
    vLabel: 'θ',
    uRange: [0.04, 1],
    vRange: [0, Math.PI * 2],
    transformLatex: 'x = u(1+\\sin\\theta)\\cos\\theta,\\quad y = u(1+\\sin\\theta)\\sin\\theta',
    jacobianLatex: '\\left|\\det J\\right| = u(1+\\sin\\theta)^2',
    regionLatex: '0 \\le r \\le 1 + \\sin\\theta,\\quad 0 \\le \\theta \\le 2\\pi',
    map: (u, theta) => {
      const r = u * (1 + Math.sin(theta));
      return [r * Math.cos(theta), r * Math.sin(theta)];
    },
    jacobianDet: (u, theta) => Math.abs(u * Math.pow(1 + Math.sin(theta), 2)),
  },
  {
    id: 'ws3-p3-linear',
    week: 'Week 6',
    title: 'Linear Rotation & Scaling (|det J| = 10)',
    source: 'WS3 p. 3 Example',
    description:
      'Maps the unit square [0, 1]² to a tilted square with uniform area expansion factor |ad - bc| = |9 - (-1)| = 10.',
    uLabel: 'u',
    vLabel: 'v',
    uRange: [0, 1],
    vRange: [0, 1],
    transformLatex: 'x = 3u - v,\\quad y = u + 3v',
    jacobianLatex: '\\left|\\det J\\right| = \\left|\\det\\begin{pmatrix}3 & -1\\\\1 & 3\\end{pmatrix}\\right| = 10',
    regionLatex: 'T([0,1]^2) \\subset \\mathbb{R}^2',
    map: (u, v) => [3 * u - v, u + 3 * v],
    jacobianDet: () => 10,
  },
  {
    id: 'ws3-ex5-parallelogram',
    week: 'Week 6',
    title: 'Straightening a Slanted Parallelogram',
    source: 'WS3 Ex. 5',
    description:
      'Substitution u = 3x + y ∈ [0, 8], v = x - y ∈ [-4, 4] straightens the slanted parallelogram into a rectangle with |det J| = 1/4.',
    uLabel: 'u',
    vLabel: 'v',
    uRange: [0, 8],
    vRange: [-4, 4],
    transformLatex: 'x = \\frac{u + v}{4},\\quad y = \\frac{u - 3v}{4}',
    jacobianLatex: '\\left|\\det J\\right| = \\frac{1}{4} = 0.25',
    regionLatex: '0 \\le 3x + y \\le 8,\\quad -4 \\le x - y \\le 4',
    map: (u, v) => [(u + v) / 4, (u - 3 * v) / 4],
    jacobianDet: () => 0.25,
  },
  {
    id: 'ws3-ex6-ellipse',
    week: 'Week 6',
    title: 'Tilted Ellipse (x² - xy + y² ≤ 2)',
    source: 'WS3 Ex. 6',
    description:
      'Combines the WS3 linear change x = √2 u - √(2/3) v, y = √2 u + √(2/3) v with polar (r, θ) to turn a rotated ellipse into a rectangle!',
    uLabel: 'r',
    vLabel: 'θ',
    uRange: [0.05, 1],
    vRange: [0, Math.PI * 2],
    transformLatex: 'x = r(\\sqrt{2}\\cos\\theta - \\sqrt{\\tfrac{2}{3}}\\sin\\theta),\\; y = r(\\sqrt{2}\\cos\\theta + \\sqrt{\\tfrac{2}{3}}\\sin\\theta)',
    jacobianLatex: '\\left|\\det J\\right| = \\frac{4}{\\sqrt{3}}\\,r \\approx 2.309\\,r',
    regionLatex: 'x^2 - xy + y^2 \\le 2',
    map: (r, theta) => {
      const u = r * Math.cos(theta);
      const v = r * Math.sin(theta);
      const s2 = Math.SQRT2;
      const s23 = Math.sqrt(2 / 3);
      return [s2 * u - s23 * v, s2 * u + s23 * v];
    },
    jacobianDet: (r) => (4 / Math.sqrt(3)) * Math.abs(r),
  },
  {
    id: 'ws3-ex7-trapezoid',
    week: 'Week 6',
    title: 'Trapezoid Non-Linear Straightener',
    source: 'WS3 Ex. 7',
    description:
      'Maps [1, 2] × [0, 1] onto the trapezoid with vertices (1,0), (2,0), (0,2), (0,1) via x = u(1-v), y = uv with |det J| = u.',
    uLabel: 'u',
    vLabel: 'v',
    uRange: [1, 2],
    vRange: [0, 1],
    transformLatex: 'x = u(1 - v),\\quad y = uv',
    jacobianLatex: '\\left|\\det J\\right| = u',
    regionLatex: '1 \\le x + y \\le 2,\\quad x \\ge 0,\\; y \\ge 0',
    map: (u, v) => [u * (1 - v), u * v],
    jacobianDet: (u) => Math.abs(u),
  },
];

/* ==========================================================================
   5. TRIPLE INTEGRALS & 3D SOLID BUILDER (Week 7)
   ========================================================================== */
export type TripleCoordSystem = 'cylindrical' | 'spherical' | 'cartesian';

export interface TripleSolidPreset {
  id: string;
  week: WeekTag;
  title: string;
  source: string;
  coordSystem: TripleCoordSystem;
  description: string;
  integralLatex: string;
  entrySurfaceLabel: string;
  exitSurfaceLabel: string;
  surfaces: {
    id: string;
    name: string;
    color: string;
    defaultOpacity: number;
  }[];
  /** Default ray parameters */
  rayDefaults: {
    /** For cylindrical/cartesian: (r, theta) or (x, y); for spherical: (theta, phi) */
    p1: number;
    p2: number;
    p1Range: [number, number];
    p2Range: [number, number];
    p1Label: string;
    p2Label: string;
  };
  /** Compute entry & exit 3D points along the bounds ray */
  computeRay: (
    p1: number,
    p2: number
  ) => {
    entry: [number, number, number];
    exit: [number, number, number];
    entryValLabel: string;
    exitValLabel: string;
  };
}

export const TRIPLE_SOLID_PRESETS: TripleSolidPreset[] = [
  {
    id: 'hw7-ex1a-half-paraboloid',
    week: 'Week 7',
    title: 'Half-Paraboloid Dome (Cylindrical)',
    source: 'HW7 Ex. 1(a)',
    coordSystem: 'cylindrical',
    description:
      'Enclosed above the right half-disk x ≥ 0, x² + y² ≤ 4 and capped by the paraboloid z = 4 - r².',
    integralLatex:
      '\\int_{-\\pi/2}^{\\pi/2} \\int_{0}^{2} \\int_{0}^{4 - r^2} \\frac{r}{2 + r}\\,dz\\,dr\\,d\\theta',
    entrySurfaceLabel: 'z = 0 (xy-plane)',
    exitSurfaceLabel: 'z = 4 - x² - y² (Paraboloid)',
    surfaces: [
      { id: 'cap', name: 'Paraboloid z = 4 - r²', color: '#2563EB', defaultOpacity: 0.58 },
      { id: 'wall', name: 'Cut Plane x = 0', color: '#64748B', defaultOpacity: 0.35 },
      { id: 'base', name: 'Base Half-Disk z = 0', color: '#10B981', defaultOpacity: 0.45 },
    ],
    rayDefaults: {
      p1: 1.0,
      p2: 0.35,
      p1Range: [0.15, 1.85],
      p2Range: [-Math.PI / 2 + 0.1, Math.PI / 2 - 0.1],
      p1Label: 'Radius r',
      p2Label: 'Angle θ',
    },
    computeRay: (r, theta) => {
      const x = r * Math.cos(theta);
      const y = r * Math.sin(theta);
      const zTop = Math.max(0, 4 - r * r);
      return {
        entry: [x, y, 0],
        exit: [x, y, zTop],
        entryValLabel: `z_in = 0.00`,
        exitValLabel: `z_out = 4 - r² = ${zTop.toFixed(2)}`,
      };
    },
  },
  {
    id: 'hw7-ex2a-icecream',
    week: 'Week 7',
    title: 'First-Octant Ice-Cream Cone (Spherical)',
    source: 'HW7 Ex. 2(a)',
    coordSystem: 'spherical',
    description:
      'Classic spherical solid bounded below by the cone z = √(x² + y²) (φ = π/4) and above by the sphere ρ = √2 in the first octant.',
    integralLatex:
      '\\int_{0}^{\\pi/2} \\int_{0}^{\\pi/4} \\int_{0}^{\\sqrt{2}} (\\rho\\sin\\phi\\cos\\theta)(\\rho\\sin\\phi\\sin\\theta)\\,\\rho^2\\sin\\phi\\,d\\rho\\,d\\phi\\,d\\theta',
    entrySurfaceLabel: 'ρ = 0 (Origin)',
    exitSurfaceLabel: 'ρ = √2 (Sphere Cap)',
    surfaces: [
      { id: 'sphere', name: 'Sphere Cap ρ = √2', color: '#2563EB', defaultOpacity: 0.55 },
      { id: 'cone', name: 'Cone φ = π/4', color: '#F59E0B', defaultOpacity: 0.55 },
    ],
    rayDefaults: {
      p1: Math.PI / 4,
      p2: Math.PI / 8,
      p1Range: [0.05, Math.PI / 2 - 0.05],
      p2Range: [0.05, Math.PI / 4 - 0.02],
      p1Label: 'Azimuth θ',
      p2Label: 'Polar φ',
    },
    computeRay: (theta, phi) => {
      const rho = Math.SQRT2;
      return {
        entry: [0, 0, 0],
        exit: [
          rho * Math.sin(phi) * Math.cos(theta),
          rho * Math.sin(phi) * Math.sin(theta),
          rho * Math.cos(phi),
        ],
        entryValLabel: 'ρ_in = 0.00',
        exitValLabel: `ρ_out = √2 ≈ ${rho.toFixed(2)}`,
      };
    },
  },
  {
    id: 'hw7-ex3c-donut',
    week: 'Week 7',
    title: "Munchlax's Mister Donut (Horn Torus)",
    source: 'HW7 Ex. 3(C)',
    coordSystem: 'spherical',
    description:
      'D = {x² + y² + z² ≤ 2√(x² + y²)} simplifies to ρ ≤ 2 sin φ in spherical coordinates! A pinched horn torus touching the origin.',
    integralLatex:
      '\\int_{0}^{2\\pi} \\int_{0}^{\\pi} \\int_{0}^{2\\sin\\phi} \\frac{1}{\\rho}\\,\\rho^2\\sin\\phi\\,d\\rho\\,d\\phi\\,d\\theta = \\frac{4\\pi^2}{3}',
    entrySurfaceLabel: 'ρ = 0 (Origin)',
    exitSurfaceLabel: 'ρ = 2 sin φ (Horn Torus)',
    surfaces: [
      { id: 'torus', name: 'Horn Torus ρ = 2 sin φ', color: '#E11D48', defaultOpacity: 0.62 },
    ],
    rayDefaults: {
      p1: 0.6,
      p2: Math.PI / 2.6,
      p1Range: [0, Math.PI * 2],
      p2Range: [0.15, Math.PI - 0.15],
      p1Label: 'Azimuth θ',
      p2Label: 'Polar φ',
    },
    computeRay: (theta, phi) => {
      const rho = 2 * Math.sin(phi);
      return {
        entry: [0, 0, 0],
        exit: [
          rho * Math.sin(phi) * Math.cos(theta),
          rho * Math.sin(phi) * Math.sin(theta),
          rho * Math.cos(phi),
        ],
        entryValLabel: 'ρ_in = 0.00',
        exitValLabel: `ρ_out = 2 sin φ = ${rho.toFixed(2)}`,
      };
    },
  },
  {
    id: 'hw7-ex2b-cone-plane',
    week: 'Week 7',
    title: 'Cone Capped by Plane z = 1',
    source: 'HW7 Ex. 2(b)',
    coordSystem: 'spherical',
    description:
      'Solid above the cone z = √(x² + y²) and below the horizontal plane z = 1 (ρ = sec φ for 0 ≤ φ ≤ π/4).',
    integralLatex:
      '\\int_{0}^{2\\pi} \\int_{0}^{\\pi/4} \\int_{0}^{\\sec\\phi} \\frac{1}{\\rho}\\,\\rho^2\\sin\\phi\\,d\\rho\\,d\\phi\\,d\\theta',
    entrySurfaceLabel: 'ρ = 0 (Origin)',
    exitSurfaceLabel: 'ρ = sec φ (Plane z = 1)',
    surfaces: [
      { id: 'plane', name: 'Top Disk z = 1', color: '#2563EB', defaultOpacity: 0.52 },
      { id: 'cone', name: 'Cone z = r (φ = π/4)', color: '#10B981', defaultOpacity: 0.56 },
    ],
    rayDefaults: {
      p1: 0.8,
      p2: 0.45,
      p1Range: [0, Math.PI * 2],
      p2Range: [0.05, Math.PI / 4 - 0.02],
      p1Label: 'Azimuth θ',
      p2Label: 'Polar φ',
    },
    computeRay: (theta, phi) => {
      const rho = 1 / Math.cos(phi);
      return {
        entry: [0, 0, 0],
        exit: [
          rho * Math.sin(phi) * Math.cos(theta),
          rho * Math.sin(phi) * Math.sin(theta),
          rho * Math.cos(phi),
        ],
        entryValLabel: 'ρ_in = 0.00',
        exitValLabel: `ρ_out = sec φ = ${rho.toFixed(2)}`,
      };
    },
  },
  {
    id: 'hw7-ex2c-ellipsoid',
    week: 'Week 7',
    title: 'First-Octant Ellipsoid (Elliptical Spherical)',
    source: 'HW7 Ex. 2(c)',
    coordSystem: 'spherical',
    description:
      'x² + 4y² + 9z² ≤ 16 in the first octant (semi-axes 4, 2, 4/3). Scaling x=4u, y=2v, z=(4/3)w turns it into the unit ball!',
    integralLatex:
      '\\iiint_{U} \\sqrt{x^2 + 4y^2 + 9z^2}\\,dV = \\frac{1}{6}\\int_{0}^{\\pi/2}\\!\\int_{0}^{\\pi/2}\\!\\int_{0}^{4} \\rho^3\\sin\\phi\\,d\\rho\\,d\\phi\\,d\\theta',
    entrySurfaceLabel: 'Origin (0, 0, 0)',
    exitSurfaceLabel: 'x² + 4y² + 9z² = 16',
    surfaces: [
      { id: 'ellipsoid', name: 'Ellipsoid Shell', color: '#7C3AED', defaultOpacity: 0.58 },
      { id: 'planes', name: 'Coordinate Planes', color: '#94A3B8', defaultOpacity: 0.3 },
    ],
    rayDefaults: {
      p1: 0.65,
      p2: 0.85,
      p1Range: [0.05, Math.PI / 2 - 0.05],
      p2Range: [0.05, Math.PI / 2 - 0.05],
      p1Label: 'Azimuth θ',
      p2Label: 'Polar φ',
    },
    computeRay: (theta, phi) => {
      const dx = Math.sin(phi) * Math.cos(theta);
      const dy = Math.sin(phi) * Math.sin(theta);
      const dz = Math.cos(phi);
      const rho = 4 / Math.sqrt(dx * dx + 4 * dy * dy + 9 * dz * dz);
      return {
        entry: [0, 0, 0],
        exit: [rho * dx, rho * dy, rho * dz],
        entryValLabel: 'ρ_in = 0.00',
        exitValLabel: `ρ_out = ${rho.toFixed(2)}`,
      };
    },
  },
  {
    id: 'ws1-ex4c-bamboo',
    week: 'Week 7',
    title: 'Sliced Cylinder ("Bamboo" Solid)',
    source: 'WS1 Ex. 4(c)',
    coordSystem: 'cylindrical',
    description:
      'Cylinder x² + y² = 1 sliced obliquely by the plane z = y (for y ≥ 0, z ≥ 0), creating an elliptical bamboo cut.',
    integralLatex:
      '\\int_{0}^{\\pi} \\int_{0}^{1} \\int_{0}^{r\\sin\\theta} r\\,dz\\,dr\\,d\\theta = \\frac{2}{3}',
    entrySurfaceLabel: 'z = 0 (Base)',
    exitSurfaceLabel: 'z = y = r sin θ (Oblique Plane)',
    surfaces: [
      { id: 'cyl', name: 'Cylinder x² + y² = 1', color: '#059669', defaultOpacity: 0.52 },
      { id: 'plane', name: 'Slanted Cut z = y', color: '#F59E0B', defaultOpacity: 0.58 },
    ],
    rayDefaults: {
      p1: 0.7,
      p2: Math.PI / 2,
      p1Range: [0.1, 0.95],
      p2Range: [0.15, Math.PI - 0.15],
      p1Label: 'Radius r',
      p2Label: 'Angle θ',
    },
    computeRay: (r, theta) => {
      const x = r * Math.cos(theta);
      const y = r * Math.sin(theta);
      return {
        entry: [x, y, 0],
        exit: [x, y, Math.max(0, y)],
        entryValLabel: 'z_in = 0.00',
        exitValLabel: `z_out = r sin θ = ${y.toFixed(2)}`,
      };
    },
  },
  {
    id: 'devils-box',
    week: 'Week 7',
    title: 'The Devil’s Box (Octahedron |x|+|y|+|z| ≤ 1)',
    source: 'Week 7 Classic Solid',
    coordSystem: 'cartesian',
    description:
      'Regular octahedron |x| + |y| + |z| ≤ 1 bounded by 8 triangular planes; vertical rays pierce from z = -(1-|x|-|y|) to z = 1-|x|-|y|.',
    integralLatex:
      '\\int_{-1}^{1} \\int_{-(1-|x|)}^{1-|x|} \\int_{-(1-|x|-|y|)}^{1-|x|-|y|} 1\\,dz\\,dy\\,dx = \\frac{4}{3}',
    entrySurfaceLabel: 'z = -(1 - |x| - |y|)',
    exitSurfaceLabel: 'z = 1 - |x| - |y|',
    surfaces: [
      { id: 'oct', name: 'Octahedron |x|+|y|+|z| = 1', color: '#DC2626', defaultOpacity: 0.52 },
    ],
    rayDefaults: {
      p1: 0.25,
      p2: 0.2,
      p1Range: [-0.75, 0.75],
      p2Range: [-0.75, 0.75],
      p1Label: 'x-coord',
      p2Label: 'y-coord',
    },
    computeRay: (x, y) => {
      // Clamp (x, y) inside |x| + |y| <= 0.95
      const sum = Math.abs(x) + Math.abs(y);
      const scale = sum > 0.95 ? 0.95 / sum : 1;
      const cx = x * scale;
      const cy = y * scale;
      const zLim = Math.max(0.02, 1 - Math.abs(cx) - Math.abs(cy));
      return {
        entry: [cx, cy, -zLim],
        exit: [cx, cy, zLim],
        entryValLabel: `z_in = ${(-zLim).toFixed(2)}`,
        exitValLabel: `z_out = ${zLim.toFixed(2)}`,
      };
    },
  },
];
