/* Hero: turns the flat workspace artwork into a living 3D scene.
   A hand-built depth map drives mouse parallax and the scroll "camera dolly";
   the fragment shader animates the details. All regions are in artwork pixels (1672x941). */
(() => {
  const canvas = document.getElementById('scene');
  const still = document.getElementById('still');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = canvas.getContext('webgl', { antialias: false, powerPreference: 'high-performance' });

  const W = 1672, H = 941;

  function depthMap() {
    const c = document.createElement('canvas');
    c.width = W / 4; c.height = H / 4;
    const x = c.getContext('2d');
    x.scale(.25, .25);
    const grey = v => `rgb(${v * 255},${v * 255},${v * 255})`;
    const poly = (v, pts) => {
      x.fillStyle = grey(v); x.beginPath();
      pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b));
      x.fill();
    };
    const oval = (v, cx, cy, rx, ry) => {
      x.fillStyle = grey(v); x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.fill();
    };
    const box = (v, a, b, w, h) => { x.fillStyle = grey(v); x.fillRect(a, b, w, h); };

    const draw = () => {
      box(.06, 0, 0, W, H);                                   // sky
      box(.16, 0, 470, 1090, 260);                            // city
      poly(.14, [[790, 520], [800, 330], [870, 270], [890, 330], [1020, 340], [1020, 520]]);
      poly(.34, [[1090, 130], [1672, 40], [1672, 760], [1090, 700]]); // shelf wall
      oval(.42, 1130, 200, 90, 140); oval(.42, 1330, 160, 110, 130);  // hanging plants
      poly(.55, [[797, 408], [1283, 383], [1285, 668], [794, 660]]);  // main monitor
      poly(.55, [[922, 660], [1180, 660], [1190, 760], [920, 758]]);
      poly(.56, [[1288, 392], [1640, 318], [1642, 688], [1290, 664]]); // side monitor
      const desk = x.createLinearGradient(0, 700, 0, H);
      desk.addColorStop(0, grey(.5)); desk.addColorStop(1, grey(.88));
      poly(.5, [[0, 810], [430, 725], [1672, 725], [1672, H], [0, H]]);
      x.fillStyle = desk; x.fill();
      box(.58, 315, 682, 232, 108);                           // books
      oval(.66, 614, 650, 90, 68); oval(.66, 618, 730, 88, 52); // robot
      poly(.76, [[636, 808], [720, 756], [1076, 776], [1102, 796], [1040, 852]]); // keyboard
      oval(.8, 1188, 843, 82, 45);                            // mouse
      box(.74, 1336, 712, 150, 130); oval(.74, 1490, 772, 34, 46); // mug
      box(.6, 1560, 700, 105, 115);                           // pens
      oval(.9, 190, 585, 205, 125); oval(.9, 120, 730, 120, 150); // plant
      box(.9, 95, 686, 145, 125); oval(.9, 300, 660, 80, 90);
      oval(1, 70, 935, 210, 80);                              // chair
    };
    draw();
    if ('filter' in x) {                                      // soften edges so nothing tears
      const copy = document.createElement('canvas');
      copy.width = c.width; copy.height = c.height;
      copy.getContext('2d').drawImage(c, 0, 0);
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.filter = 'blur(3px)';
      x.drawImage(copy, 0, 0);
    }
    return c;
  }

  const vert = `attribute vec2 p; varying vec2 v;
    void main(){ v = vec2(p.x, -p.y) * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;

  const frag = `precision highp float;
    varying vec2 v;
    uniform sampler2D art, depth;
    uniform vec2 vis, focus, mouse;
    uniform float zoom, dolly, t;
    const vec2 S = vec2(1672., 941.);

    float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
    float noise(vec2 p){
      vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
    }
    float inBox(vec2 p, vec2 a, vec2 b){ vec2 s = step(a, p) * step(p, b); return s.x * s.y; }
    float blob(vec2 p, vec2 c, vec2 r){ return 1. - smoothstep(.55, 1., length((p - c) / r)); }

    void main(){
      vec2 uv = focus + (v - .5) * vis / zoom;
      float d = texture2D(depth, uv).r;
      uv = focus + (uv - focus) / (1. + dolly * d * .45);   // near things rush past faster
      d = texture2D(depth, uv).r;
      uv += mouse * (d - .42) * vec2(.022, .026) / (1. + dolly);
      vec2 px = uv * S;

      // swaying leaves
      float leaf = blob(px, vec2(190., 575.), vec2(240., 150.))
                 + blob(px, vec2(1125., 215.), vec2(100., 150.))
                 + blob(px, vec2(1320., 175.), vec2(120., 130.));
      px.x += leaf * sin(t * 1.4 + px.y * .03 + px.x * .012) * 3.2;
      px.y += leaf * cos(t * 1.1 + px.x * .025) * 1.6;
      // river ripples
      float water = inBox(px, vec2(322., 588.), vec2(520., 668.));
      px.x += water * sin(px.y * .7 - t * 3.) * 2.2;

      vec3 c = texture2D(art, px / S).rgb;

      // drifting sunset clouds
      float sky = inBox(px, vec2(590., 120.), vec2(1040., 470.)) * step(.55, c.r) * step(c.g, .5) * step(.4, c.b);
      c += sky * (noise(px * vec2(.008, .022) + vec2(t * .18, 0.)) - .45) * vec3(.22, .08, .14);

      // twinkling city windows
      float city = inBox(px, vec2(378., 270.), vec2(1060., 700.)) * (1. - blob(px, vec2(615., 690.), vec2(110., 130.)));
      float warm = step(.72, c.r) * step(.42, c.g) * step(c.b, .55);
      float tw = sin(t * (1. + 3. * hash(floor(px / 7.))) + 6.28 * hash(floor(px / 7.) + 3.));
      c += city * warm * tw * vec3(.34, .24, .1);

      // warm shelf strips breathing
      float strip = step(1100., px.x) * step(px.y, 570.) * step(.8, c.r) * step(.38, c.g) * step(c.b, .42);
      c += strip * vec3(.2, .11, 0.) * (sin(t * 2.2 - px.x * .012) * .7 + .2 * step(.97, hash(vec2(floor(t * 12.), 1.))));

      // editor typing itself
      float code = inBox(px, vec2(984., 455.), vec2(1246., 634.));
      float row = floor((px.y - 455.) / 15.);
      float typed = fract(t / 11.) * 17.;
      float hidden = code * (step(floor(typed) + 1., row) + step(row, floor(typed)) * step(floor(typed), row) * step(984. + fract(typed) * 262., px.x));
      c = mix(c, vec3(.059, .066, .118), clamp(hidden, 0., 1.));
      float caret = code * step(floor(typed), row) * step(row, floor(typed))
                  * inBox(px, vec2(984. + fract(typed) * 262., 455.), vec2(990. + fract(typed) * 262., 634.));
      c = mix(c, vec3(1., .74, .47), caret * step(.4, fract(t * 2.)));

      // keyboard RGB wave
      float keys = inBox(px, vec2(652., 758.), vec2(1095., 838.)) * smoothstep(.3, .75, c.b) * smoothstep(.2, .6, c.r);
      float wave = px.x * .018 - t * 2.6;
      c = mix(c, c.b * (vec3(.6) + .55 * cos(wave + vec3(0., 2.1, 4.2))), keys * .75);

      // YR.bot blinks and glows
      float eyes = inBox(px, vec2(558., 622.), vec2(682., 668.)) * step(c.r + .18, c.b) * step(.5, c.g);
      float shut = step(.955, fract(t / 4.3));
      c = mix(c, vec3(.03, .03, .07), eyes * shut);
      c += eyes * (1. - shut) * vec3(0., .12, .16) * (.5 + .5 * sin(t * 3.));
      c += blob(px, vec2(541., 647.), vec2(30., 38.)) * vec3(0., .1, .16) * (.5 + .5 * sin(t * 2.));

      // sun on the second screen
      c += blob(px, vec2(1503., 447.), vec2(100., 100.)) * vec3(.2, .11, .04) * (.55 + .45 * sin(t * 1.3));

      // coffee steam
      float rise = clamp((716. - px.y) / 160., 0., 1.);
      float sx = px.x - 1405. - sin(px.y * .045 + t * 2.) * 16. * rise;
      float plume = exp(-sx * sx / (90. + 900. * rise)) * step(px.y, 716.) * (1. - rise) * smoothstep(0., .12, rise);
      float puff = noise(vec2(px.x * .055, px.y * .045 + t * 1.7)) * noise(vec2(px.x * .02, px.y * .02 + t));
      c += plume * puff * 1.25 * vec3(1., .86, .82);

      // headlights crossing the bridge
      float lane = exp(-pow((px.y - 584. - (px.x - 330.) * .012) / 2.2, 2.)) * inBox(px, vec2(330., 560.), vec2(790., 610.));
      c += lane * pow(.5 + .5 * sin(px.x * .11 - t * 5.), 8.) * vec3(1., .72, .35);

      c *= 1. - .35 * smoothstep(.45, .95, length(v - .5));  // vignette
      gl_FragColor = vec4(c, 1.);
    }`;

  function start(img) {
    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, vert));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, frag));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    [img, depthMap()].forEach((source, unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
    });

    const U = n => gl.getUniformLocation(prog, n);
    gl.uniform1i(U('art'), 0); gl.uniform1i(U('depth'), 1);
    const uVis = U('vis'), uFocus = U('focus'), uMouse = U('mouse'), uZoom = U('zoom'), uDolly = U('dolly'), uT = U('t');

    let tx = 0, ty = 0, mx = 0, my = 0, onScreen = true, touched = 0;
    const aim = (x, y) => { tx = x / innerWidth * 2 - 1; ty = y / innerHeight * 2 - 1; touched = performance.now(); };
    addEventListener('pointermove', e => aim(e.clientX, e.clientY), { passive: true });
    addEventListener('touchmove', e => aim(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
    addEventListener('deviceorientation', e => {
      if (e.gamma == null) return;
      tx = Math.max(-1, Math.min(1, e.gamma / 25)); ty = Math.max(-1, Math.min(1, (e.beta - 45) / 25));
      touched = performance.now();
    });

    const size = () => {
      const r = Math.min(devicePixelRatio || 1, 1.75);
      canvas.width = canvas.clientWidth * r; canvas.height = canvas.clientHeight * r;
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    addEventListener('resize', size); size();
    new IntersectionObserver(([e]) => onScreen = e.isIntersecting).observe(document.getElementById('hero'));

    const t0 = performance.now();
    function frame(now) {
      if (!calm) requestAnimationFrame(frame);
      if (!onScreen) return;
      const t = calm ? 3 : (now - t0) / 1000;
      if (now - touched > 2500) { tx = Math.sin(t * .35) * .65; ty = Math.cos(t * .27) * .35; } // idle drift
      mx += (tx - mx) * .05; my += (ty - my) * .05;

      const p = window.heroProgress || 0;                  // 0..1, set by main.js
      const e = p * p * (3 - 2 * p);
      const ca = canvas.width / canvas.height, ia = W / H;
      const vx = ca > ia ? 1 : ca / ia, vy = ca > ia ? ia / ca : 1;
      const intro = calm ? 0 : Math.pow(Math.max(0, 1 - t / 2.4), 3);
      const zoom = 1.045 + intro * .35 + e * 1.7;
      // fly from the framed desk into the main monitor
      let fx = (ca < .9 ? .47 : .5) * (1 - e) + .622 * e, fy = .55 * (1 - e) + .552 * e;
      fx = Math.max(vx / zoom / 2, Math.min(1 - vx / zoom / 2, fx));
      fy = Math.max(vy / zoom / 2, Math.min(1 - vy / zoom / 2, fy));

      gl.uniform2f(uVis, vx, vy);
      gl.uniform2f(uFocus, fx, fy);
      gl.uniform2f(uMouse, calm ? 0 : mx, calm ? 0 : my);
      gl.uniform1f(uZoom, zoom);
      gl.uniform1f(uDolly, e);
      gl.uniform1f(uT, t);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    requestAnimationFrame(frame);
    canvas.classList.add('ready');
  }

  function load(src) {
    still.src = src;
    if (!gl) return;
    const img = new Image();
    img.onload = () => { try { start(img); } catch (err) { console.warn('3D scene unavailable:', err); } };
    img.src = src;
  }

  // Browsers block file:// images in WebGL, so a local preview uses the inline copy.
  if (location.protocol === 'file:') {
    const s = document.createElement('script');
    s.src = 'assets/art.js';
    s.onload = () => load(window.ART);
    document.head.append(s);
  } else load('assets/workspace.jpg');
})();
