// The pinned first screen: one WebGL quad draws his photo, scrolling moves the camera through the
// right lens, and each song changes what is seen on the other side. The page is complete without it.
import frag from './lens.frag?raw';

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, x: number) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

const BOX = [340, 540, 620, 250];                          // part of the photo the lens mask covers, px
const EYE = [800, 654];                                    // point in the right lens the camera flies to
const INK = ['#000', '#fff', '#fff', '#fff', '#fff'];      // text colour in each song

const canvas = $<HTMLCanvasElement>('canvas');
const gl = matchMedia('(prefers-reduced-motion: reduce)').matches ? null
  : canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
if (gl) start(gl).catch(console.error);

async function start(gl: WebGL2RenderingContext) {
  const photo = new Image();
  photo.src = '/elvin.jpg';
  await Promise.all([photo.decode(), document.fonts.load('900 60px "Anybody"', 'Sarı')]);

  const program = gl.createProgram();
  const attach = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
    gl.attachShader(program, s);
  };
  attach(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(p,0,1);}');
  attach(gl.FRAGMENT_SHADER, frag);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'link');
  gl.useProgram(program);
  const U = Object.fromEntries(['uPhoto', 'uMask', 'uRes', 'uCam', 'uCam2', 'uState', 'uLight', 'uTime', 'uWorlds']
    .map((n) => [n, gl.getUniformLocation(program, n)]));

  const texture = (unit: number, source: TexImageSource) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };
  texture(0, photo);
  // The mask is drawn from the same SVG outlines that take the clicks. Red: right lens, green: left.
  const mask = Object.assign(document.createElement('canvas'), { width: BOX[2] * 3, height: BOX[3] * 3 });
  const pen = mask.getContext('2d')!;
  pen.fillRect(0, 0, mask.width, mask.height);
  pen.setTransform(3, 0, 0, 3, -BOX[0] * 3, -BOX[1] * 3);
  for (const [id, colour] of [['#lens-r', '#f00'], ['#lens-l', '#0f0']]) {
    pen.fillStyle = colour;
    pen.fill(new Path2D($(id).getAttribute('d')!));
  }
  texture(1, mask);
  gl.uniform1i(U.uPhoto, 0);
  gl.uniform1i(U.uMask, 1);

  const root = document.documentElement;
  const stage = $('.stage'), songs = $('.songs'), track = $('.track'), glasses = $('.glasses'), who = $('.who'), dialog = $<HTMLDialogElement>('dialog');
  const items = [...document.querySelectorAll<HTMLElement>('.songs li')];
  const word = $('.t', items[0]), length = $('.d', items[0]);
  root.classList.add('live');

  let w = 0, h = 0, dpr = 1, zoomLen = 1, stepLen = 1;
  let base = { x: 0, y: 0, s: 1 }, cam2 = base;
  const layout = () => {
    w = stage.clientWidth;
    h = stage.clientHeight;
    dpr = Math.min(devicePixelRatio, w < 760 ? 1.75 : 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    gl.viewport(0, 0, canvas.width, canvas.height);
    const tall = w / h <= 1;
    // same framing as the static SVG in index.css, so nothing jumps when the canvas takes over
    const box = tall ? h : h * 1.12, s = Math.max(w / 1310, box / 1342);
    // camera: photo point at the middle of the screen, and its scale
    base = { x: 655, y: 677 + (box - h) / 2 / s, s };
    cam2 = tall ? { x: 652, y: 664 + .23 * h / (s * 1.05), s: s * 1.05 } : { x: 664 - .2 * w / (s * 1.12), y: 664 + .04 * h / s, s: s * 1.12 };
    zoomLen = h * 1.15;
    stepLen = h * .42;
  };
  layout();
  const resized = new ResizeObserver(layout);
  resized.observe(stage);

  let p = -1, picked = -1, world = 0, from = 0, change = 1, since = 0, last = 0, time = 0, raf = 0, seen = true;
  let light = [0, 0], aim = [0, 0];
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') aim = [e.clientX / w * 2 - 1, e.clientY / h * 2 - 1]; });
  items.forEach((li, i) => {
    li.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') picked = i; });
    li.addEventListener('pointerleave', () => { picked = -1; });
    li.addEventListener('focusin', (e) => {                // keyboard: bring the list on screen
      if (root.classList.contains('live') && (e.target as Element).matches(':focus-visible')) {
        scrollTo({ top: track.offsetTop + zoomLen + stepLen * (i + .5) });
      }
    });
  });

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, .05);
    last = now;
    time += dt;
    const y = -track.getBoundingClientRect().top, target = clamp(y / zoomLen);
    p = p < 0 ? target : mix(p, target, 1 - Math.exp(-dt * 8));
    if (Math.abs(p - target) < .0004) p = target;
    light = light.map((v, i) => mix(v, aim[i], 1 - Math.exp(-dt * 2.5)));

    const next = p < .97 ? 0 : picked >= 0 ? picked : clamp(Math.floor((y - zoomLen) / stepLen), 0, items.length - 1);
    if (next !== world) { from = change > .5 ? world : from; world = next; change = 0; since = 0; }
    change = Math.min(1, change + dt / 1.1);
    since += dt;
    items.forEach((li, i) => li.classList.toggle('on', i === world));
    stage.style.setProperty('--ink1', p < .97 ? '#000' : 'inherit');
    stage.classList.toggle('through', p > .8);

    // camera: exponential, so the approach feels constant
    const e = p * p * (3 - 2 * p);
    const s = base.s * Math.pow(Math.max(w / 84, h / 54) / base.s, e);
    stage.style.setProperty('--ink', s < Math.max(w / 180, h / 90) ? '#fff' : INK[change > .6 ? world : from]);   // switches as the lens passes the text
    const ex = (EYE[0] - base.x) * base.s * (1 - e), ey = (EYE[1] - base.y) * base.s * (1 - e);
    const cx = EYE[0] - ex / s, cy = EYE[1] - ey / s;
    glasses.style.transform = `translate(${w / 2 - cx * s}px,${h / 2 - (cy - 6) * s}px) scale(${s})`;
    glasses.style.visibility = p > .55 ? 'hidden' : '';

    // the word sits in the lens, then becomes the first line of the list
    // (its place in the list is read every frame: a font that arrives late changes its width)
    const away = 1 - smooth(.4, .92, e), width = word.offsetWidth;
    const dx = w / 2 + ex - word.offsetLeft - width / 2, dy = h / 2 + ey + 6 * s - songs.offsetTop - word.offsetTop - word.offsetHeight / 2;
    word.style.transform = away ? `translate(${dx * away}px,${dy * away}px) rotate(${-8 * away}deg) scale(${Math.min(148 * s / width, 1)})` : 'none';
    who.style.opacity = `${1 - smooth(0, .3, p)}`;
    who.style.transform = `translateY(${p * h * .5}px)`;
    items.forEach((li, i) => { (i ? li : length).style.opacity = `${smooth(.74 + i * .03, .86 + i * .03, p)}`; });

    gl.uniform3f(U.uRes, w, h, dpr);
    gl.uniform3f(U.uCam, cx, cy, s);
    gl.uniform3f(U.uCam2, cam2.x, cam2.y, cam2.s * mix(.8, 1, smooth(.3, 1, p)));
    gl.uniform2f(U.uLight, light[0] + .35 * Math.sin(time * .5), light[1] + .25 * Math.cos(time * .37));
    gl.uniform3f(U.uState, p, change * change * (3 - 2 * change), since);
    gl.uniform1f(U.uTime, time);
    gl.uniform2i(U.uWorlds, from, world);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  // draw only while the stage can be seen
  const run = () => {
    cancelAnimationFrame(raf);
    if (document.hidden || !seen || dialog.open) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  const visible = new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; run(); });
  visible.observe(stage);
  document.addEventListener('visibilitychange', run);
  new MutationObserver(run).observe(dialog, { attributeFilter: ['open'] });

  // phones drop the context under memory pressure: go back to the static page
  canvas.addEventListener('webglcontextlost', () => {
    seen = false;
    visible.disconnect();
    resized.disconnect();
    run();
    root.classList.remove('live');
    [stage, glasses, who, word, length, ...items].forEach((el) => el.removeAttribute('style'));
  });
}
