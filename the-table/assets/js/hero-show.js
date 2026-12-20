/* ==========================================================================
   The Table — Hero "show"
   A short, looping WebGL particle film in eight scenes. Each scene is drawn
   to an offscreen 2D canvas, sampled into N target points, and the GPU morphs
   every particle from the previous scene to the next with a staggered,
   swirling ease. No libraries.
   ========================================================================== */
(function () {
  'use strict';

  var stage = document.querySelector('[data-stage]');
  if (!stage) return;

  var canvas = stage.querySelector('canvas');
  var titleEl = stage.querySelector('[data-stage-title]');
  var captionEl = stage.querySelector('[data-stage-caption]');
  var sceneNumEl = stage.querySelector('[data-stage-scene]');
  var segWrap = stage.querySelector('[data-stage-segments]');
  var toggleBtn = stage.querySelector('[data-stage-toggle]');

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Config ---------- */
  var SCENE_W = 800, SCENE_H = 600, SCENE_ASPECT = SCENE_W / SCENE_H;
  var HOLD = 3600;          // ms a scene sits still
  var TRANSITION = 2000;    // ms to morph into a scene
  var SAMPLE_STEP = 2;      // px grid when sampling scene pixels
  var STATIC_SCENE = 4;     // shown when motion is reduced
  var INK = '#000', ACC = '#f00';

  // Particle palette on the dark stage
  var C_INK = [0.969, 0.961, 0.941];   // paper #F7F5F0
  var C_ACC = [0.933, 0.416, 0.298];   // vermilion, brightened for the dark stage #EE6A4C
  var C_GRN = [0.949, 0.714, 0.188];   // saffron #F2B630, sprinkled into the paper particles
  var C_BG = [0.067, 0.075, 0.082];    // ink #111315

  /* ---------- Drawing helpers (scene space: 800 × 600) ---------- */
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function circle(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); }
  function text(ctx, str, x, y, font, color) {
    ctx.font = font; ctx.fillStyle = color;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }
  var SERIF = 'Fraunces, Georgia, serif';
  var SANS = 'Inter, system-ui, sans-serif';

  /* ---------- The script ---------- */
  var SCENES = [
    {
      title: 'The Room',
      caption: 'City Hall, 7:00 PM. Seven officials at the dais. Three minutes at the mic.',
      draw: function (ctx) {
        ctx.fillStyle = INK;
        // dais + seven officials
        rr(ctx, 130, 118, 540, 34, 6); ctx.fill();
        for (var i = 0; i < 7; i++) { circle(ctx, 178 + i * 74, 92, 17); ctx.fill(); }
        // podium + mic
        ctx.fillRect(382, 236, 36, 46);
        ctx.fillRect(397, 204, 6, 32);
        circle(ctx, 400, 198, 9); ctx.fill();
        // rows of empty chairs
        ctx.strokeStyle = INK; ctx.lineWidth = 4;
        for (var r = 0; r < 4; r++) {
          for (var c = 0; c < 9; c++) { rr(ctx, 150 + c * 56, 320 + r * 50, 36, 30, 5); ctx.stroke(); }
        }
        // you: one small chair, far back corner
        ctx.fillStyle = ACC;
        rr(ctx, 690, 526, 38, 32, 6); ctx.fill();
      }
    },
    {
      title: 'The Schedule',
      caption: 'Tuesday, 7 PM: right on top of practice, shifts, and homework.',
      draw: function (ctx) {
        text(ctx, '7:00', 400, 236, '850 240px ' + SERIF, INK);
        text(ctx, 'PM · TUESDAY', 400, 442, 'italic 700 84px ' + SERIF, ACC);
      }
    },
    {
      title: 'The Language',
      caption: '“Motion to table item 4(b), pending referral to committee.” Translation: not tonight.',
      draw: function (ctx) {
        text(ctx, '§4-112(b)', 400, 226, 'italic 600 150px ' + SERIF, INK);
        text(ctx, 'MOTION TO TABLE', 400, 396, '900 70px ' + SANS, ACC);
      }
    },
    {
      title: 'The Chair',
      caption: 'So we’re pulling up a chair.',
      draw: function (ctx) {
        ctx.fillStyle = ACC;
        ctx.fillRect(360, 96, 32, 404);   // back post + back leg
        ctx.fillRect(360, 290, 250, 32);  // seat
        ctx.fillRect(578, 322, 32, 178);  // front leg
        ctx.fillRect(392, 420, 186, 14);  // stretcher
        ctx.fillRect(360, 96, 120, 26);   // top rail
        ctx.fillRect(360, 176, 120, 18);  // mid rail
        // motion lines + floor
        ctx.fillStyle = INK;
        rr(ctx, 120, 170, 190, 12, 6); ctx.fill();
        rr(ctx, 150, 250, 160, 12, 6); ctx.fill();
        rr(ctx, 100, 330, 210, 12, 6); ctx.fill();
        ctx.fillRect(120, 506, 560, 8);
      }
    },
    {
      title: 'The Table',
      caption: 'After the last bell. Students run the room. Officials take a seat.',
      draw: function (ctx) {
        var cx = 400, cy = 300;
        ctx.globalAlpha = 0.05; ctx.fillStyle = INK;
        circle(ctx, cx, cy, 124); ctx.fill();
        ctx.globalAlpha = 1; ctx.strokeStyle = INK; ctx.lineWidth = 10;
        circle(ctx, cx, cy, 124); ctx.stroke();
        var n = 10;
        for (var i = 0; i < n; i++) {
          var a = (i / n) * Math.PI * 2 - Math.PI / 2;
          ctx.save();
          ctx.translate(cx + Math.cos(a) * 196, cy + Math.sin(a) * 196);
          ctx.rotate(a + Math.PI / 2);
          ctx.fillStyle = (i === 0) ? INK : ACC;   // one seat for the official
          rr(ctx, -24, -20, 48, 40, 8); ctx.fill();
          ctx.restore();
        }
      }
    },
    {
      title: 'The Proposals',
      caption: 'Real proposals, on index cards or by QR: late buses, park hours, a student seat on the board.',
      draw: function (ctx) {
        var cards = [[250, 318, -0.18], [400, 292, 0], [550, 318, 0.18]];
        cards.forEach(function (c, idx) {
          ctx.save();
          ctx.translate(c[0], c[1]); ctx.rotate(c[2]);
          ctx.fillStyle = '#000'; ctx.globalAlpha = 1;
          ctx.strokeStyle = INK; ctx.lineWidth = 6;
          rr(ctx, -95, -64, 190, 128, 8); ctx.stroke();
          ctx.fillStyle = ACC;
          rr(ctx, -70, -40, idx === 1 ? 110 : 90, 14, 7); ctx.fill();
          ctx.fillStyle = INK;
          rr(ctx, -70, -6, 140, 7, 3.5); ctx.fill();
          rr(ctx, -70, 16, 120, 7, 3.5); ctx.fill();
          rr(ctx, -70, 38, 80, 7, 3.5); ctx.fill();
          ctx.restore();
        });
        // arrows up toward the table
        ctx.fillStyle = ACC;
        [250, 400, 550].forEach(function (x, i) {
          var y = i === 1 ? 160 : 186;
          ctx.beginPath(); ctx.moveTo(x, y - 46); ctx.lineTo(x + 24, y - 18); ctx.lineTo(x - 24, y - 18); ctx.closePath(); ctx.fill();
          ctx.fillRect(x - 6, y - 20, 12, 30);
        });
      }
    },
    {
      title: 'The Follow-Up',
      caption: 'Then a written recap: who committed to what, and when we’ll check back.',
      draw: function (ctx) {
        ctx.strokeStyle = INK; ctx.lineWidth = 12;
        circle(ctx, 400, 290, 170); ctx.stroke();
        ctx.strokeStyle = ACC; ctx.lineWidth = 40; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(320, 296); ctx.lineTo(380, 356); ctx.lineTo(488, 224); ctx.stroke();
        ctx.lineCap = 'butt';
      }
    },
    {
      title: 'The Table',
      caption: 'The Table. Fairfield County Youth Forums. Launching in Stamford, 2027.',
      draw: function (ctx) {
        text(ctx, 'The Table', 400, 240, '850 150px ' + SERIF, INK);
        ctx.fillStyle = ACC;
        rr(ctx, 130, 348, 540, 22, 6); ctx.fill();
        ctx.fillRect(172, 370, 22, 120);
        ctx.fillRect(606, 370, 22, 120);
        circle(ctx, 400, 322, 15); ctx.fill();
      }
    }
  ];

  /* ---------- WebGL ---------- */
  var gl = null;
  try {
    gl = canvas.getContext('webgl', { antialias: true, alpha: false, premultipliedAlpha: false, powerPreference: 'low-power' }) ||
         canvas.getContext('experimental-webgl');
  } catch (e) { gl = null; }
  if (!gl) { fallback(); return; }

  var VS = [
    'precision highp float;',
    'attribute vec3 aFrom;',
    'attribute vec3 aTo;',
    'attribute vec4 aRand;',
    'uniform float uProgress;',
    'uniform float uTime;',
    'uniform float uFit;',
    'uniform float uAspect;',
    'uniform float uOffsetY;',
    'uniform float uPointSize;',
    'uniform vec2 uPointer;',
    'uniform float uPointerActive;',
    'uniform vec3 uInk;',
    'uniform vec3 uAcc;',
    'uniform vec3 uGrn;',
    'varying vec3 vColor;',
    'varying float vAlpha;',
    'float ease(float t) { return t < 0.5 ? 4.0*t*t*t : 1.0 - pow(-2.0*t + 2.0, 3.0) / 2.0; }',
    'void main() {',
    '  float t = clamp((uProgress - aRand.x * 0.35) / 0.65, 0.0, 1.0);',
    '  float e = ease(t);',
    '  float arc = sin(t * 3.14159265);',
    '  vec2 dir = aTo.xy - aFrom.xy;',
    '  vec2 p = mix(aFrom.xy, aTo.xy, e);',
    '  p += vec2(-dir.y, dir.x) * arc * (aRand.y - 0.5) * 0.7;',
    '  p += vec2(sin(uTime * 0.8 + aRand.z * 6.2831), cos(uTime * 0.95 + aRand.w * 6.2831)) * (0.0045 + 0.03 * arc);',
    '  vec2 d = p - uPointer;',
    '  float dist = length(d) + 1e-4;',
    '  p += (d / dist) * 0.16 * smoothstep(0.32, 0.0, dist) * uPointerActive;',
    '  gl_Position = vec4(p.x * uFit / uAspect, p.y * uFit + uOffsetY, 0.0, 1.0);',
    '  float accent = mix(aFrom.z, aTo.z, e);',
    '  vec3 base = aRand.w > 0.86 ? uGrn : uInk;',
    '  vColor = mix(base, uAcc, accent);',
    '  vAlpha = (0.72 + 0.28 * sin(uTime * 1.7 + aRand.w * 40.0)) * (1.0 - 0.25 * arc);',
    '  gl_PointSize = uPointSize * (0.75 + aRand.z * 0.6) * (1.0 + arc * 0.6 + accent * 0.12);',
    '}'
  ].join('\n');

  var FS = [
    'precision mediump float;',
    'varying vec3 vColor;',
    'varying float vAlpha;',
    'void main() {',
    '  float r = length(gl_PointCoord - 0.5);',
    '  float a = smoothstep(0.5, 0.32, r);',
    '  if (a < 0.01) discard;',
    '  gl_FragColor = vec4(vColor, a * vAlpha);',
    '}'
  ].join('\n');

  function compile(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
    return s;
  }
  var vs = compile(gl.VERTEX_SHADER, VS), fs = compile(gl.FRAGMENT_SHADER, FS);
  var prog = gl.createProgram();
  if (!vs || !fs) { fallback(); return; }
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(prog)); fallback(); return; }
  gl.useProgram(prog);

  var loc = {};
  ['aFrom', 'aTo', 'aRand'].forEach(function (n) { loc[n] = gl.getAttribLocation(prog, n); });
  ['uProgress', 'uTime', 'uFit', 'uAspect', 'uOffsetY', 'uPointSize', 'uPointer', 'uPointerActive', 'uInk', 'uAcc', 'uGrn']
    .forEach(function (n) { loc[n] = gl.getUniformLocation(prog, n); });

  gl.uniform3fv(loc.uInk, C_INK);
  gl.uniform3fv(loc.uAcc, C_ACC);
  gl.uniform3fv(loc.uGrn, C_GRN);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(C_BG[0], C_BG[1], C_BG[2], 1);

  /* ---------- Particles ---------- */
  var small = Math.min(window.innerWidth, window.innerHeight) < 700;
  var N = small ? 3600 : 6400;

  var rand = new Float32Array(N * 4);
  for (var i = 0; i < N; i++) {
    rand[i * 4] = Math.random();       // stagger delay
    rand[i * 4 + 1] = Math.random();   // swirl direction/amount
    rand[i * 4 + 2] = Math.random();   // size / jitter phase
    rand[i * 4 + 3] = Math.random();   // twinkle / jitter phase
  }
  var fromArr = new Float32Array(N * 3);
  var toArr = new Float32Array(N * 3);

  function makeBuffer(data, attr, size, usage) {
    var b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, usage);
    gl.enableVertexAttribArray(attr);
    gl.vertexAttribPointer(attr, size, gl.FLOAT, false, 0, 0);
    return b;
  }
  var bFrom = makeBuffer(fromArr, loc.aFrom, 3, gl.DYNAMIC_DRAW);
  var bTo = makeBuffer(toArr, loc.aTo, 3, gl.DYNAMIC_DRAW);
  makeBuffer(rand, loc.aRand, 4, gl.STATIC_DRAW);

  function upload() {
    gl.bindBuffer(gl.ARRAY_BUFFER, bFrom); gl.bufferSubData(gl.ARRAY_BUFFER, 0, fromArr);
    gl.bindBuffer(gl.ARRAY_BUFFER, bTo); gl.bufferSubData(gl.ARRAY_BUFFER, 0, toArr);
  }

  /* ---------- Scene sampling ---------- */
  function sampleScene(scene) {
    var c = document.createElement('canvas');
    c.width = SCENE_W; c.height = SCENE_H;
    var ctx = c.getContext('2d', { willReadFrequently: true });
    scene.draw(ctx);
    var data = ctx.getImageData(0, 0, SCENE_W, SCENE_H).data;
    var pts = [];
    for (var y = 0; y < SCENE_H; y += SAMPLE_STEP) {
      for (var x = 0; x < SCENE_W; x += SAMPLE_STEP) {
        var k = (y * SCENE_W + x) * 4, a = data[k + 3];
        if (a < 20 || Math.random() > a / 255) continue;   // alpha = density
        var acc = (data[k] > 140 && data[k + 1] < 100) ? 1 : 0;
        pts.push(x + Math.random() * SAMPLE_STEP, y + Math.random() * SAMPLE_STEP, acc);
      }
    }
    var count = pts.length / 3;
    var order = new Uint32Array(count);
    for (var j = 0; j < count; j++) order[j] = j;
    for (var m = count - 1; m > 0; m--) { var r = (Math.random() * (m + 1)) | 0, t = order[m]; order[m] = order[r]; order[r] = t; }

    var out = new Float32Array(N * 3), half = SCENE_H / 2;
    for (var n = 0; n < N; n++) {
      var src = count ? (n < count ? order[n] : order[(Math.random() * count) | 0]) : 0;
      var jitter = n < count ? 0 : 1.6;
      var px = count ? pts[src * 3] + (Math.random() - 0.5) * jitter : SCENE_W / 2;
      var py = count ? pts[src * 3 + 1] + (Math.random() - 0.5) * jitter : SCENE_H / 2;
      out[n * 3] = (px - SCENE_W / 2) / half;
      out[n * 3 + 1] = -(py - SCENE_H / 2) / half;
      out[n * 3 + 2] = count ? pts[src * 3 + 2] : 0;
    }
    return out;
  }

  function scatter() {
    var out = new Float32Array(N * 3);
    for (var n = 0; n < N; n++) {
      var a = Math.random() * Math.PI * 2, r = 0.9 + Math.pow(Math.random(), 0.5) * 1.3;
      out[n * 3] = Math.cos(a) * r * SCENE_ASPECT;
      out[n * 3 + 1] = Math.sin(a) * r;
      out[n * 3 + 2] = Math.random() < 0.12 ? 1 : 0;
    }
    return out;
  }

  /* ---------- Timeline state ---------- */
  var sceneData = [];
  var current = -1;
  var phase = 'transition';
  var elapsed = 0;
  var time = 0;
  var playing = !reduceMotion.matches;
  var inView = true;
  var raf = 0, last = 0;
  var finishMorph = false;   // paused, but the user picked a scene: play just that morph
  var pointer = { x: 0, y: 0, active: 0, target: 0 };
  var segFills = [];

  function easeCPU(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  // Snapshot where every particle is right now (mirrors the vertex shader)
  function snapshot() {
    var progress = phase === 'transition' ? Math.min(elapsed / TRANSITION, 1) : 1;
    var out = new Float32Array(N * 3);
    for (var n = 0; n < N; n++) {
      var t = Math.min(Math.max((progress - rand[n * 4] * 0.35) / 0.65, 0), 1);
      var e = easeCPU(t), arc = Math.sin(t * Math.PI);
      var fx = fromArr[n * 3], fy = fromArr[n * 3 + 1], tx = toArr[n * 3], ty = toArr[n * 3 + 1];
      var dx = tx - fx, dy = ty - fy, s = arc * (rand[n * 4 + 1] - 0.5) * 0.7;
      out[n * 3] = fx + dx * e - dy * s;
      out[n * 3 + 1] = fy + dy * e + dx * s;
      out[n * 3 + 2] = fromArr[n * 3 + 2] + (toArr[n * 3 + 2] - fromArr[n * 3 + 2]) * e;
    }
    return out;
  }

  function goTo(index, instant) {
    index = (index + SCENES.length) % SCENES.length;
    fromArr = current < 0 ? scatter() : snapshot();
    toArr = sceneData[index];
    current = index;
    phase = instant ? 'hold' : 'transition';
    elapsed = 0;
    upload();
    updateHud();
  }

  /* ---------- HUD ---------- */
  function buildSegments() {
    SCENES.forEach(function (s, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'stage__seg';
      b.setAttribute('aria-label', 'Scene ' + (i + 1) + ': ' + s.title);
      b.appendChild(document.createElement('i'));
      b.addEventListener('click', function () {
        goTo(i, false);
        if (!playing) { finishMorph = true; startLoop(true); }
      });
      segWrap.appendChild(b);
      segFills.push(b);
    });
  }

  var swapTimer = 0;
  function updateHud() {
    var s = SCENES[current];
    sceneNumEl.textContent = String(current + 1).padStart(2, '0');
    segFills.forEach(function (b, i) {
      b.classList.toggle('is-done', i < current);
      b.querySelector('i').style.transform = i < current ? 'scaleX(1)' : 'scaleX(0)';
      if (i === current) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    stage.classList.add('is-swapping');
    clearTimeout(swapTimer);
    swapTimer = setTimeout(function () {
      titleEl.textContent = s.title;
      captionEl.textContent = s.caption;
      stage.classList.remove('is-swapping');
    }, reduceMotion.matches ? 0 : 260);
  }

  function updateSegmentFill() {
    var seg = segFills[current];
    if (!seg) return;
    var total = TRANSITION + HOLD;
    var done = phase === 'transition' ? elapsed : TRANSITION + elapsed;
    seg.querySelector('i').style.transform = 'scaleX(' + Math.min(done / total, 1).toFixed(4) + ')';
  }

  /* ---------- Sizing ---------- */
  var cssW = 1, cssH = 1;
  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var rect = canvas.getBoundingClientRect();
    cssW = Math.max(rect.width, 1); cssH = Math.max(rect.height, 1);
    var w = Math.round(cssW * dpr), h = Math.round(cssH * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    var aspect = w / h;
    var fit = 0.74 * Math.min(1, aspect / SCENE_ASPECT);
    gl.uniform1f(loc.uAspect, aspect);
    gl.uniform1f(loc.uFit, fit);
    gl.uniform1f(loc.uOffsetY, 0.07);
    gl.uniform1f(loc.uPointSize, Math.max(2.0 * dpr, (h / SCENE_H) * 2.9 * (small ? 1.25 : 1)));
    render();
  }

  /* ---------- Render loop ---------- */
  function render() {
    var progress = phase === 'transition' ? Math.min(elapsed / TRANSITION, 1) : 1;
    gl.uniform1f(loc.uProgress, progress);
    gl.uniform1f(loc.uTime, time);
    gl.uniform2f(loc.uPointer, pointer.x, pointer.y);
    gl.uniform1f(loc.uPointerActive, pointer.active);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, N);
  }

  function frame(now) {
    raf = 0;
    var dt = last ? Math.min(now - last, 64) : 16;
    last = now;
    if (playing) {
      elapsed += dt;
      time += dt / 1000;
      if (phase === 'transition' && elapsed >= TRANSITION) { phase = 'hold'; elapsed -= TRANSITION; }
      else if (phase === 'hold' && elapsed >= HOLD) { goTo(current + 1, false); }
    } else if (finishMorph) {
      elapsed += dt;
      if (elapsed >= TRANSITION) { phase = 'hold'; elapsed = 0; finishMorph = false; }
    }
    pointer.active += (pointer.target - pointer.active) * 0.12;
    render();
    updateSegmentFill();
    var keepGoing = playing || finishMorph || Math.abs(pointer.target - pointer.active) > 0.01;
    if (keepGoing && inView && !document.hidden) raf = requestAnimationFrame(frame);
  }

  function startLoop(force) {
    if (raf || (!inView && !force) || document.hidden) return;
    last = 0;
    raf = requestAnimationFrame(frame);
  }
  function stopLoop() { if (raf) cancelAnimationFrame(raf); raf = 0; }

  function setPlaying(next) {
    playing = next;
    stage.classList.toggle('is-paused', !playing);
    toggleBtn.setAttribute('aria-label', playing ? 'Pause animation' : 'Play animation');
    if (playing) startLoop(); else updateSegmentFill();
  }

  /* ---------- Interaction ---------- */
  toggleBtn.addEventListener('click', function () { setPlaying(!playing); });

  canvas.parentElement.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    var rect = canvas.getBoundingClientRect();
    var aspect = rect.width / rect.height;
    var fit = 0.74 * Math.min(1, aspect / SCENE_ASPECT);
    var clipX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    var clipY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    pointer.x = clipX * aspect / fit;
    pointer.y = (clipY - 0.07) / fit;
    pointer.target = 1;
    if (!raf && !playing) startLoop();
  });
  canvas.parentElement.addEventListener('pointerleave', function () {
    pointer.target = 0;
    if (!raf && !playing) startLoop();
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      inView = entries[0].isIntersecting;
      if (inView) startLoop(); else stopLoop();
    }, { threshold: 0.05 }).observe(stage);
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopLoop(); else startLoop();
  });
  if (reduceMotion.addEventListener) {
    reduceMotion.addEventListener('change', function (e) { if (e.matches) setPlaying(false); });
  }
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener('resize', resize);

  canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); stopLoop(); fallback(); });

  /* ---------- Boot (after fonts, so canvas text uses the poster fonts) ---------- */
  function fontsReady() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var loads = Promise.all([
      document.fonts.load('850 240px Fraunces'),
      document.fonts.load('italic 600 150px Fraunces'),
      document.fonts.load('900 70px Inter')
    ]);
    return Promise.race([loads, new Promise(function (r) { setTimeout(r, 2500); })]);
  }

  buildSegments();
  stage.classList.toggle('is-paused', !playing);
  if (!playing) toggleBtn.setAttribute('aria-label', 'Play animation');

  fontsReady().catch(function () {}).then(function () {
    sceneData = SCENES.map(sampleScene);
    resize();
    if (playing) { goTo(0, false); startLoop(); }
    else { goTo(STATIC_SCENE, true); render(); }
  });

  function fallback() {
    stage.classList.add('no-webgl');
    var s = SCENES[STATIC_SCENE];
    if (titleEl) titleEl.textContent = s.title;
    if (captionEl) captionEl.textContent = s.caption;
  }
})();
