import { Mesh, Program, Renderer, Texture, Transform, Triangle, type OGLRenderingContext } from 'ogl';

const vertex = /* glsl */ `
attribute vec2 position; attribute vec2 uv; varying vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position, 0., 1.); }`;

/**
 * A program that compiles in the background. OGL asks for the result at once,
 * which freezes the page the first time a device meets a shader: for a tenth
 * of a second on a fast desk, and several times that on a phone.
 */
export class PatientProgram extends Program {
  /** Called by OGL's constructor. */
  setShaders({ vertex, fragment }: { vertex: string; fragment: string }) {
    const { gl } = this;
    const { program, vertexShader, fragmentShader } = this as unknown as { program: WebGLProgram; vertexShader: WebGLShader; fragmentShader: WebGLShader };
    for (const [shader, source] of [[vertexShader, vertex], [fragmentShader, fragment]] as const) { gl.shaderSource(shader, source); gl.compileShader(shader); }
    gl.linkProgram(program);
  }
  get settled(): boolean {
    const later = this.gl.getExtension('KHR_parallel_shader_compile');
    return !later || this.gl.isContextLost() || !!this.gl.getProgramParameter((this as unknown as { program: WebGLProgram }).program, later.COMPLETION_STATUS_KHR);
  }
  /** Lets OGL read what it needs from the linked program, without linking it again. */
  finish() {
    const { gl } = this;
    gl.linkProgram = () => {};
    try { super.setShaders({ vertex: '', fragment: '' }); } finally { delete (gl as Partial<WebGLRenderingContext>).linkProgram; }
  }
}

export type Uniforms = Record<string, { value: unknown }>;

const known: Record<string, boolean> = {};
/** `swift`: only where a real graphics chip does the drawing, not the processor. */
function hasWebGL(swift: boolean) {
  return (known[String(swift)] ??= (() => {
    const gl = document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: swift });
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return !!gl;
  })());
}

/** Whether motion that never stops is worth drawing here. */
export const swift = () => hasWebGL(true);

interface Options {
  /** Fill the parent instead of keeping a square. */
  fill?: boolean;
  /** Nothing shows through. */
  solid?: boolean;
  /** Canvas pixels per CSS pixel. */
  density?: number;
  /** Needs a real graphics chip; throws otherwise. */
  swift?: boolean;
  /** More to draw over the picture. */
  over?: (gl: OGLRenderingContext) => Mesh[];
}

/**
 * Throws without WebGL; callers then keep their still picture.
 * One full-canvas shader that sleeps whenever `step` reports nothing left to
 * move, the tab is hidden or the canvas is off screen.
 */
export function createStage(
  canvas: HTMLCanvasElement,
  fragment: string,
  uniforms: Uniforms,
  /** true: keep going; false: draw once and sleep; null: nothing to draw this frame; 'skip': not yet, ask again */
  step: (dt: number, time: number) => boolean | null | 'skip',
  lost: () => void,
  { fill = false, solid = false, density = Math.min(devicePixelRatio, 2), swift: chip = false, over }: Options = {},
) {
  if (!hasWebGL(chip)) throw new Error('WebGL is not available');
  // OGL writes a fixed inline size; the stylesheet must rule, or a shrinking page is pushed wide
  const free = () => { canvas.style.width = canvas.style.height = ''; };
  const box = canvas.parentElement!;
  const measure = (): [number, number] => {
    if (fill) return [box.clientWidth || 1, box.clientHeight || 1];
    const w = box.clientWidth * (Number(getComputedStyle(canvas).getPropertyValue('--share')) || 1) || 1;
    return [w, w];
  };
  const [w0, h0] = measure();
  const renderer = new Renderer({ canvas, alpha: !solid, premultipliedAlpha: true, depth: false, dpr: density, width: w0, height: h0 });
  free();
  const { gl } = renderer;
  if (gl.isContextLost()) throw new Error('This canvas was already released');
  const program = new PatientProgram(gl, { vertex, fragment, uniforms, transparent: !solid, depthTest: false, depthWrite: false });
  const scene = new Transform();
  new Mesh(gl, { geometry: new Triangle(gl), program }).setParent(scene);
  const extra = over?.(gl) ?? [];
  extra.forEach((m) => m.setParent(scene));
  let built = false;
  let raf = 0;
  let last = 0;
  let seen = true;
  let gone = false;
  const frame = (t: number) => {
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
    const busy = step(dt, t / 1000);
    if (busy !== 'skip') {
      last = t;
      if (busy !== null) renderer.render({ scene, sort: false, frustumCull: false });
    }
    raf = busy && seen && !document.hidden && !gone ? requestAnimationFrame(frame) : 0;
  };
  const wake = () => {
    if (built && !raf && !gone && seen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); }
  };
  const resize = () => {
    if (gone || !box.clientWidth) return;
    renderer.setSize(...measure());
    free();
    wake();
  };
  const size = new ResizeObserver(() => requestAnimationFrame(resize));
  const eye = new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }, { rootMargin: '80px' });
  const drop = (e: Event) => { e.preventDefault(); gone = true; cancelAnimationFrame(raf); lost(); };
  size.observe(box);
  eye.observe(canvas);
  canvas.addEventListener('webglcontextlost', drop);
  document.addEventListener('visibilitychange', wake);
  const programs = [program, ...extra.map((m) => m.program as PatientProgram)];
  const compiled = new Promise<void>((ok) => {
    const look = () => {
      if (gone) return;
      if (!programs.every((p) => p.settled)) return void setTimeout(look, 16);
      programs.forEach((p) => p.finish());
      built = true;
      ok();
      wake();
    };
    look();
  });
  return {
    wake,
    /** Nothing is drawn before this; keep a picture in its place. */
    compiled,
    /** Trades sharpness for speed. */
    setDensity(k: number) { renderer.dpr = k; resize(); },
    texture: (url: string) => new Promise<Texture>((ok, fail) => {
      const im = new Image();
      im.onload = () => void compiled.then(() => ok(new Texture(gl, { image: im, premultiplyAlpha: false })));
      im.onerror = () => fail(new Error(`Could not load ${url}`));
      im.src = url;
    }),
    free: (t: Texture) => gl.deleteTexture(t.texture),
    destroy() {
      gone = true;
      cancelAnimationFrame(raf);
      size.disconnect();
      eye.disconnect();
      canvas.removeEventListener('webglcontextlost', drop);
      document.removeEventListener('visibilitychange', wake);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
