function createCircuitTree(canvas, urls, getOpts, onFail) {
  var META = { W: 1488, H: 2036, Dr: 683.76, Dc: 1424.88, YS: 1266, YG: 1466, SX: 730, SY: 1200, RX: 50, RY: 66, SDF_LO: -128, SDF_HI: 384 };
  var OFF0 = META.YG + 18 - (META.SY - META.RY);
  var DURATION = 17;
  var gl = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  if (!gl) { onFail(); return null; }
  var halfFloat = !!gl.getExtension('EXT_color_buffer_float');

  var PAL = {
    'Ember and signal': { r: [1.0, 0.50, 0.15], c: [0.20, 0.95, 0.80], h: [1.0, 0.97, 0.90], bg: [0.030, 0.036, 0.042] },
    'Copper': { r: [0.95, 0.40, 0.15], c: [1.0, 0.64, 0.28], h: [1.0, 0.93, 0.80], bg: [0.036, 0.032, 0.030] },
    'Moonlight': { r: [0.66, 0.74, 0.95], c: [0.80, 0.90, 1.0], h: [1.0, 1.0, 1.0], bg: [0.030, 0.034, 0.044] },
    'CRT green': { r: [0.50, 1.0, 0.22], c: [0.16, 1.0, 0.34], h: [0.82, 1.0, 0.84], bg: [0.012, 0.030, 0.016] }
  };

  var VS = '#version 300 es\nin vec2 aP;\nvoid main(){ gl_Position = vec4(aP, 0.0, 1.0); }\n';

  var SCENE = [
    '#version 300 es',
    'precision highp float;',
    'uniform sampler2D uMask;',
    'uniform sampler2D uData;',
    'uniform sampler2D uSdf;',
    'uniform vec2 uView;',
    'uniform vec4 uRect;',
    'uniform vec2 uTreePx;',
    'uniform float uPx;',
    'uniform float uT;',
    'uniform float uX;',
    'uniform float uFR;',
    'uniform float uGrowR;',
    'uniform float uP;',
    'uniform float uGrowP;',
    'uniform float uIdle;',
    'uniform float uPump;',
    'uniform float uGlow;',
    'uniform float uOff;',
    'uniform float uMorph;',
    'uniform float uSeedIn;',
    'uniform float uSeedGlow;',
    'uniform float uGround;',
    'uniform float uGDraw;',
    'uniform float uGFlash;',
    'uniform vec3 uCR;',
    'uniform vec3 uCC;',
    'uniform vec3 uCH;',
    'uniform vec4 uSurge;',
    'uniform vec3 uMouse;',
    'out vec4 o;',
    'const float YS = ' + META.YS.toFixed(1) + ';',
    'const float YG = ' + META.YG.toFixed(1) + ';',
    'const vec2 SEEDC = vec2(' + META.SX.toFixed(1) + ', ' + META.SY.toFixed(1) + ');',
    'const vec2 SEEDR = vec2(' + META.RX.toFixed(1) + ', ' + META.RY.toFixed(1) + ');',
    'float hash1(float n){ return fract(sin(n * 91.3458 + 17.13) * 47453.5453); }',
    'float packet(float x, float lam, float seed, float head, float tail){',
    '  float k = floor(x / lam);',
    '  float u = (x / lam - k - 0.5) * lam;',
    '  float amp = smoothstep(0.30, 0.9, hash1(k * 1.731 + seed));',
    '  float h = exp(-u * u / (head * head));',
    '  float tl = exp(u / tail) * smoothstep(-0.5 * lam, -0.25 * lam, u);',
    '  return amp * (u > 0.0 ? h : tl);',
    '}',
    'float sdEllipse(vec2 p, vec2 r){',
    '  float k0 = length(p / r);',
    '  float k1 = length(p / (r * r));',
    '  return k0 * (k0 - 1.0) / max(k1, 1e-4);',
    '}',
    'float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }',
    'float sdSeed(vec2 p, vec2 r){',
    '  vec2 q = vec2(p.x / (1.0 - 0.3 * clamp(-p.y / r.y, 0.0, 1.0)), p.y);',
    '  return sdEllipse(q, r);',
    '}',
    'float inBox(vec2 uv){ return step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0); }',
    // shade one layer sample: D data, cov coverage, rev reveal, org organic, extra seed glow
    'void shade(vec4 D, float cov, float rev, float org, float seedG, vec2 tp, out vec3 base, out vec3 emit){',
    '  float s = D.r;',
    '  float pad = clamp(D.b, 0.0, 1.0);',
    '  float pr = D.a;',
    '  float root = step(s, 0.0);',
    '  float d = abs(s);',
    '  vec3 col = mix(uCC, uCR, org);',
    '  vec3 hot = mix(col, uCH, 0.6);',
    '  float ddr = d - uFR;',
    '  float coreR = root * exp(-ddr * ddr / 90.0) * uGrowR;',
    '  float trailR = (root > 0.5 && ddr < 0.0) ? exp(ddr / 120.0) * uGrowR : 0.0;',
    '  float ddp = s - uP;',
    '  float coreP = exp(-ddp * ddp / 110.0) * uGrowP;',
    '  float trailP = ddp < 0.0 ? exp(ddp / 150.0) * uGrowP : 0.0;',
    '  float x = s - uX;',
    '  float amp = max(uIdle, uPump * root);',
    '  float pl = (packet(x, 430.0, 3.1, 9.0, 85.0) + 0.75 * packet(x + 137.0, 290.0, 7.7, 7.0, 60.0)) * amp;',
    '  float sg = 0.0; float psg = 0.0;',
    '  for (int i = 0; i < 4; i++) {',
    '    float a = uSurge[i];',
    '    if (a < 0.0) continue;',
    '    float ds = a * 1100.0;',
    '    float e = d - ds;',
    '    float fade = exp(-a * 0.55);',
    '    sg += (exp(-e * e / 160.0) + (e < 0.0 ? 0.55 * exp(e / 170.0) : 0.0)) * fade;',
    '    psg += (ds > pr ? exp(-(ds - pr) / 320.0) : 0.0) * fade;',
    '  }',
    '  float heart = org * exp(-d / 230.0) * (0.55 + 0.45 * sin(uT * 1.6)) * uIdle;',
    '  vec2 mv = tp - uMouse.xy;',
    '  float mg = exp(-dot(mv, mv) / (2.0 * 120.0 * 120.0)) * uMouse.z;',
    '  vec3 e = hot * (coreR * 3.2 + coreP * 3.0)',
    '    + col * (trailR * 1.2 + trailP * 1.1)',
    '    + mix(col, hot, 0.35) * pl * 1.7 * rev',
    '    + hot * sg * 2.4 * rev',
    '    + uCR * heart * 0.55 * rev',
    '    + col * mg * 0.9 * rev',
    '    + mix(uCR, uCH, 0.25) * seedG;',
    '  float pon = smoothstep(pr - 6.0, pr + 24.0, uP);',
    '  float flash = pon * exp(-max(uP - pr, 0.0) / 150.0) * uGrowP;',
    '  float hp = hash1(floor(pr) * 0.0137 + 4.0);',
    '  float tw = pow(max(0.0, sin(uT * (0.45 + 0.9 * hp) + hp * 40.0)), 28.0) * uIdle;',
    '  float pp = packet(pr - uX, 430.0, 3.1, 18.0, 240.0) + 0.75 * packet(pr - uX + 137.0, 290.0, 7.7, 14.0, 180.0);',
    '  float padE = 0.5 * pon + 3.2 * flash + 2.2 * pp * uIdle + 1.3 * tw + 2.6 * psg + 1.2 * mg * pon;',
    '  e += mix(col, hot, 0.4) * pad * padE * (1.0 - org);',
    '  emit = e * cov * uGlow;',
    '  base = cov * rev * (col * 0.13 + vec3(0.02));',
    '}',
    'void scene(vec2 uv, out vec3 base, out vec3 emit){',
    '  base = vec3(0.0); emit = vec3(0.0);',
    '  vec2 tp = uv * uTreePx;',
    '  float Y = tp.y;',
    // lower layer: roots, fixed in place, below the ground line
    '  vec2 uvA = clamp(uv, 0.0, 1.0);',
    '  float mA = texture(uMask, uvA).r * inBox(uv) * step(YG, Y);',
    '  vec4 DA = texture(uData, uvA);',
    // upper layer: Shin + trunk + canopy, lifted by uOff
    '  vec2 srcU = vec2(tp.x, Y - uOff);',
    '  vec2 uvU0 = srcU / uTreePx;',
    '  vec2 uvU = clamp(uvU0, 0.0, 1.0);',
    '  float mU = texture(uMask, uvU).r * inBox(uvU0);',
    '  vec4 DU = texture(uData, uvU);',
    '  float sdS = texture(uSdf, uvU).r;',
    '  float mm = uMorph * uMorph * (3.0 - 2.0 * uMorph);',
    '  vec2 sp = srcU - SEEDC;',
    '  float dSeed = sdSeed(sp, SEEDR * max(uSeedIn * (1.0 - mm), 0.001));',
    '  float rg = mix(-20.0, 300.0, mm);',
    '  float dGrow = sdS + max(0.0, length(sp) - rg) * 0.9 + (1.0 - mm) * 6.0;',
    '  float sdM = smin(dSeed, dGrow, 26.0);',
    '  float covMorph = clamp(0.5 - sdM / (uPx * 1.3), 0.0, 1.0) * step(0.001, uSeedIn);',
    '  float done = smoothstep(0.9, 1.0, uMorph);',
    '  float shinBand = step(srcU.y, YS);',
    '  float covShin = mix(covMorph, mU, done);',
    '  float covTrunk = mU * step(Y, YG) * (1.0 - shinBand);',
    '  float covU = shinBand > 0.5 ? covShin : covTrunk;',
    '  float gU = clamp(DU.g, 0.0, 1.0);',
    '  float orgU = shinBand > 0.5 ? mix(max(gU, step(0.001, covMorph)), gU, done) : gU;',
    '  float revCirc = 1.0 - smoothstep(uP - 14.0, uP + 2.0, DU.r);',
    '  float revU = mix(revCirc, 1.0, orgU);',
    '  float seedG = uSeedGlow * shinBand * orgU * (0.6 + 0.4 * clamp(-sdM / 40.0, 0.0, 1.0));',
    '  float revA = 1.0 - smoothstep(uFR - 14.0, uFR + 2.0, abs(DA.r));',
    '  vec3 bA; vec3 eA; vec3 bU; vec3 eU;',
    '  shade(DA, mA, revA, clamp(DA.g, 0.0, 1.0), 0.0, tp, bA, eA);',
    '  shade(DU, covU, revU, orgU, seedG, tp, bU, eU);',
    '  float aU = clamp(covU * revU, 0.0, 1.0);',
    '  base = bA * (1.0 - aU) + bU;',
    '  emit = eA * (1.0 - aU) + eU;',
    // ground line and a hint of soil
    '  float hx = abs(uv.x - 0.5) * 2.0;',
    '  float span = (1.0 - smoothstep(uGDraw - 0.04, uGDraw, hx)) * (1.0 - smoothstep(0.72, 1.0, hx)) * inBox(uv);',
    '  float gy = (Y - YG) / max(uPx, 0.2);',
    '  float line = exp(-gy * gy / 1.6) * span * uGround;',
    '  float haze = exp(-abs(gy) / 14.0) * span * uGround;',
    '  float soil = step(YG, Y) * exp(-(Y - YG) / 420.0) * (1.0 - smoothstep(0.2, 1.0, hx)) * inBox(uv) * uGround;',
    '  float nx = (tp.x - SEEDC.x) / 150.0;',
    '  float near = exp(-nx * nx);',
    '  base += vec3(0.30, 0.27, 0.23) * line * (1.0 - aU) + vec3(0.014, 0.011, 0.008) * soil;',
    '  emit += uCR * (haze * 0.05 + (line * 2.0 + haze * 0.6) * near * uGFlash) * uGlow;',
    '}',
    ''
  ].join('\n');

  var FS_EMIT = SCENE + [
    'uniform vec2 uScale;',
    'void main(){',
    '  vec2 fc = gl_FragCoord.xy * uScale;',
    '  vec2 px = vec2(fc.x, uView.y - fc.y);',
    '  vec3 base; vec3 emit;',
    '  scene((px - uRect.xy) / uRect.zw, base, emit);',
    '  o = vec4(emit, 1.0);',
    '}'
  ].join('\n');

  var FS_COMP = SCENE + [
    'uniform sampler2D uB1;',
    'uniform sampler2D uB2;',
    'uniform float uBloom;',
    'uniform vec3 uBg;',
    'void main(){',
    '  vec2 px = vec2(gl_FragCoord.x, uView.y - gl_FragCoord.y);',
    '  vec3 base; vec3 emit;',
    '  scene((px - uRect.xy) / uRect.zw, base, emit);',
    '  vec2 q = px / uView - vec2(0.5, 0.45);',
    '  float r = length(q * vec2(1.0, 0.8));',
    '  vec3 bg = mix(uBg, uBg * 0.2, smoothstep(0.0, 0.75, r));',
    '  vec2 suv = gl_FragCoord.xy / uView;',
    '  vec3 bl = texture(uB1, suv).rgb * 0.85 + texture(uB2, suv).rgb * 0.9;',
    '  vec3 c = bg + base + emit + bl * uBloom;',
    '  c = vec3(1.0) - exp(-c * 1.15);',
    '  float n = hash1(dot(gl_FragCoord.xy, vec2(0.1279, 1.7163)));',
    '  c += (n - 0.5) / 255.0;',
    '  o = vec4(c, 1.0);',
    '}'
  ].join('\n');

  var FS_BLUR = [
    '#version 300 es',
    'precision highp float;',
    'uniform sampler2D uTex;',
    'uniform vec2 uDir;',
    'uniform vec2 uOut;',
    'out vec4 o;',
    'void main(){',
    '  vec2 uv = gl_FragCoord.xy / uOut;',
    '  vec3 c = texture(uTex, uv).rgb * 0.2270270270;',
    '  c += texture(uTex, uv + uDir * 1.3846153846).rgb * 0.3162162162;',
    '  c += texture(uTex, uv - uDir * 1.3846153846).rgb * 0.3162162162;',
    '  c += texture(uTex, uv + uDir * 3.2307692308).rgb * 0.0702702703;',
    '  c += texture(uTex, uv - uDir * 3.2307692308).rgb * 0.0702702703;',
    '  o = vec4(c, 1.0);',
    '}'
  ].join('\n');

  function compile(type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
    return sh;
  }
  function program(fs) {
    var p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, VS));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'aP');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    p.loc = {};
    return p;
  }
  function U(p, name) {
    if (!(name in p.loc)) p.loc[name] = gl.getUniformLocation(p, name);
    return p.loc[name];
  }

  var progEmit, progComp, progBlur;
  try {
    progEmit = program(FS_EMIT);
    progComp = program(FS_COMP);
    progBlur = program(FS_BLUR);
  } catch (err) {
    console.error(err);
    onFail();
    return null;
  }

  var vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  var texMask = null, texData = null, texSdf = null, ready = false, dead = false;
  var targets = null;
  var t0 = 0, surges = [], mouse = { x: 0, y: 0, on: 0, target: 0 }, uX = 0, lastNow = 0;
  var raf = 0, visible = true, recording = null;
  var startAt = 0;
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var reduced = !!(mq && mq.matches);

  function clamp01(x) { return Math.min(1, Math.max(0, x)); }
  function ss(a, b, x) { var t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); }
  function easeOutCubic(x) { return 1 - Math.pow(1 - x, 3); }
  function easeInOutCubic(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function easeOutBack(x) { var c1 = 1.6, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }

  function bitmap(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error('load ' + url);
      return r.blob();
    }).then(function (b) {
      return createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
    });
  }
  function pixels(bmp) {
    var c = (typeof OffscreenCanvas !== 'undefined') ? new OffscreenCanvas(bmp.width, bmp.height) : document.createElement('canvas');
    c.width = bmp.width; c.height = bmp.height;
    var x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(bmp, 0, 0);
    return x.getImageData(0, 0, bmp.width, bmp.height).data;
  }
  function floatTex(internal, format, w, h, data) {
    var t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, gl.FLOAT, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  Promise.all([bitmap(urls.mask), bitmap(urls.data1), bitmap(urls.data2), bitmap(urls.data3)]).then(function (b) {
    if (dead) return;
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    texMask = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texMask);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, b[0]);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    var w = b[1].width, h = b[1].height;
    var p1 = pixels(b[1]), p2 = pixels(b[2]), p3 = pixels(b[3]);
    var f = new Float32Array(w * h * 4), g = new Float32Array(w * h), span = META.Dr + META.Dc, sspan = META.SDF_HI - META.SDF_LO;
    for (var i = 0, j = 0; i < w * h; i++, j += 4) {
      f[j] = ((p1[j] << 8) | p1[j + 1]) / 65535 * span - META.Dr;
      f[j + 1] = p1[j + 2] / 255;
      f[j + 2] = p2[j] / 255;
      f[j + 3] = ((p2[j + 1] << 8) | p2[j + 2]) / 65535 * META.Dc;
      g[i] = ((p3[j] << 8) | p3[j + 1]) / 65535 * sspan + META.SDF_LO;
    }
    texData = floatTex(gl.RGBA16F, gl.RGBA, w, h, f);
    texSdf = floatTex(gl.R16F, gl.RED, b[3].width, b[3].height, g);
    ready = true;
    t0 = performance.now() / 1000 - startAt;
    if (reduced) t0 -= 60;
    kick();
  }).catch(function (err) { console.error(err); onFail(); });

  function makeTarget(w, h) {
    var tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    if (halfFloat) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    var fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex: tex, fb: fb, w: w, h: h };
  }
  function freeTargets() {
    if (!targets) return;
    Object.keys(targets).forEach(function (k) { gl.deleteTexture(targets[k].tex); gl.deleteFramebuffer(targets[k].fb); });
    targets = null;
  }

  function size() {
    var cw = canvas.clientWidth || 1, ch = canvas.clientHeight || 1;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (cw * ch * dpr * dpr > 5.5e6) dpr = Math.sqrt(5.5e6 / (cw * ch));
    var W = Math.max(1, Math.round(cw * dpr)), H = Math.max(1, Math.round(ch * dpr));
    if (recording) { W = recording.w; H = recording.h; }
    if (canvas.width !== W || canvas.height !== H || !targets) {
      canvas.width = W; canvas.height = H;
      freeTargets();
      var w4 = Math.max(1, Math.round(W / 4)), h4 = Math.max(1, Math.round(H / 4));
      var w8 = Math.max(1, Math.round(W / 8)), h8 = Math.max(1, Math.round(H / 8));
      targets = { e4: makeTarget(w4, h4), t4: makeTarget(w4, h4), b4: makeTarget(w4, h4), t8: makeTarget(w8, h8), b8: makeTarget(w8, h8) };
    }
    return { W: W, H: H, k: W / cw };
  }

  function treeRect(sz, o) {
    var cw = sz.W / sz.k, ch = sz.H / sz.k;
    var top = o.padTop, bottom = o.padBottom, side = 40;
    var aspect = META.W / META.H;
    var availH = Math.max(10, ch - top - bottom);
    var th = Math.min(availH, (cw - 2 * side) / aspect), tw = th * aspect;
    return [((cw - tw) / 2) * sz.k, (top + (availH - th) / 2) * sz.k, tw * sz.k, th * sz.k];
  }

  function setScene(p, st, sz) {
    gl.useProgram(p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texMask); gl.uniform1i(U(p, 'uMask'), 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texData); gl.uniform1i(U(p, 'uData'), 1);
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, texSdf); gl.uniform1i(U(p, 'uSdf'), 4);
    gl.uniform2f(U(p, 'uView'), sz.W, sz.H);
    gl.uniform4f(U(p, 'uRect'), st.rect[0], st.rect[1], st.rect[2], st.rect[3]);
    gl.uniform2f(U(p, 'uTreePx'), META.W, META.H);
    gl.uniform1f(U(p, 'uPx'), META.W / st.rect[2]);
    var names = ['t', 'x', 'FR', 'growR', 'P', 'growP', 'idle', 'pump', 'glow', 'off', 'morph', 'seedIn', 'seedGlow', 'ground', 'gDraw', 'gFlash'];
    var unis = ['uT', 'uX', 'uFR', 'uGrowR', 'uP', 'uGrowP', 'uIdle', 'uPump', 'uGlow', 'uOff', 'uMorph', 'uSeedIn', 'uSeedGlow', 'uGround', 'uGDraw', 'uGFlash'];
    for (var i = 0; i < names.length; i++) gl.uniform1f(U(p, unis[i]), st[names[i]]);
    gl.uniform3fv(U(p, 'uCR'), st.pal.r);
    gl.uniform3fv(U(p, 'uCC'), st.pal.c);
    gl.uniform3fv(U(p, 'uCH'), st.pal.h);
    gl.uniform4fv(U(p, 'uSurge'), st.surge);
    gl.uniform3f(U(p, 'uMouse'), mouse.x, mouse.y, mouse.on);
  }

  function blur(src, dst, dx, dy, spread) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb);
    gl.viewport(0, 0, dst.w, dst.h);
    gl.useProgram(progBlur);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.tex);
    gl.uniform1i(U(progBlur, 'uTex'), 0);
    gl.uniform2f(U(progBlur, 'uDir'), dx * spread / src.w, dy * spread / src.h);
    gl.uniform2f(U(progBlur, 'uOut'), dst.w, dst.h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // The story, in seconds from the start:
  // 0-1.2 ground line draws in, a seed glows in the soil
  // 1.0-3.8 roots grow out of the seed
  // 3.4-5.8 the seed rises, unfolding into the Shin, and lifts the trunk out of the ground
  // 6.0-7.2 power gathers from the root tips into the trunk
  // 7.2-12.0 it climbs through the Shin and out along the circuits; pads flash as it arrives
  // 11+ the tree keeps running: pulses, twinkling pads, a slow heartbeat in the Shin
  function heartbeat(t) {
    var ph = t * Math.PI * 2 / 1.15;
    return Math.pow(Math.max(0, Math.sin(ph)), 12) + 0.6 * Math.pow(Math.max(0, Math.sin(ph - 0.75)), 12);
  }
  // Power-on front position (in flow units) over time: monotone cubic through keyframes,
  // so it eases in at the root tips, climbs the trunk and Shin, then spreads out to the pads.
  var PK = [[6.0, -META.Dr * 1.05], [7.2, -20], [8.2, 330], [12.0, META.Dc * 1.15]];
  var PM = (function () {
    var n = PK.length, d = [], m = [];
    for (var i = 0; i < n - 1; i++) d.push((PK[i + 1][1] - PK[i][1]) / (PK[i + 1][0] - PK[i][0]));
    m.push(0);
    for (var k = 1; k < n - 1; k++) m.push(d[k - 1] * d[k] <= 0 ? 0 : 2 / (1 / d[k - 1] + 1 / d[k]));
    m.push(0);
    return m;
  })();
  function powerFront(t) {
    if (t <= PK[0][0]) return PK[0][1] - 60;
    if (t >= PK[PK.length - 1][0]) return PK[PK.length - 1][1];
    for (var i = 0; i < PK.length - 1; i++) {
      var a = PK[i], b = PK[i + 1];
      if (t <= b[0]) {
        var h = b[0] - a[0], x = (t - a[0]) / h, x2 = x * x, x3 = x2 * x;
        return (2 * x3 - 3 * x2 + 1) * a[1] + (x3 - 2 * x2 + x) * h * PM[i] + (-2 * x3 + 3 * x2) * b[1] + (x3 - x2) * h * PM[i + 1];
      }
    }
    return PK[PK.length - 1][1];
  }

  function state(nowS) {
    var o = getOpts();
    var dt = Math.min(0.05, Math.max(0, nowS - (lastNow || nowS)));
    lastNow = nowS;
    var t = nowS - t0;
    var still = reduced && !recording;
    var FR = 80 + (META.Dr * 1.2 - 80) * easeOutCubic(clamp01((t - 1.0) / 2.8));
    var P = powerFront(t);
    var seedIn = t < 0.4 ? 0 : (t > 1.3 ? 1 : easeOutBack(clamp01((t - 0.4) / 0.9)));
    var rise = easeInOutCubic(clamp01((t - 3.4) / 2.4));
    var st = {
      t: t,
      FR: FR,
      growR: (1 - ss(META.Dr, META.Dr * 1.2, FR)) * ss(1.0, 1.3, t),
      P: P,
      growP: ss(5.9, 6.2, t) * (1 - ss(META.Dc, META.Dc * 1.15, P)),
      idle: still ? 0 : ss(11.0, 13.5, t),
      pump: still ? 0 : ss(1.2, 2.0, t) * (1 - ss(5.0, 6.0, t)),
      glow: o.glow,
      off: OFF0 * (1 - rise),
      morph: ss(3.6, 5.3, t),
      seedIn: Math.max(0.001, seedIn),
      seedGlow: seedIn * (0.35 + 0.65 * heartbeat(t) * (1 - ss(3.6, 4.6, t)) + 0.5 * ss(1.0, 2.0, t)) * (1 - 0.75 * ss(4.2, 5.4, t)) * (1 - ss(6.8, 8.0, t)),
      ground: ss(0.0, 0.5, t) * (1 - ss(7.0, 8.8, t)),
      gDraw: easeOutCubic(clamp01((t - 0.1) / 1.1)),
      gFlash: Math.pow(Math.sin(Math.PI * clamp01((t - 3.5) / 1.3)), 2),
      pal: PAL[o.palette] || PAL['Ember and signal']
    };
    uX += dt * 240 * o.speed;
    st.x = uX;
    surges = surges.filter(function (s0) { return nowS - s0 < 4; });
    var sa = [-1, -1, -1, -1];
    for (var i = 0; i < surges.length && i < 4; i++) sa[i] = nowS - surges[surges.length - 1 - i];
    st.surge = sa;
    mouse.on += (mouse.target - mouse.on) * Math.min(1, dt * 6);
    st.busy = t < 14.5 || surges.length > 0 || Math.abs(mouse.target - mouse.on) > 0.01;
    return st;
  }

  function draw(nowS) {
    if (!ready || dead) return false;
    var sz = size();
    var st = state(nowS);
    st.rect = treeRect(sz, getOpts());
    var T = targets;
    gl.bindVertexArray(vao);
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.e4.fb);
    gl.viewport(0, 0, T.e4.w, T.e4.h);
    setScene(progEmit, st, sz);
    gl.uniform2f(U(progEmit, 'uScale'), sz.W / T.e4.w, sz.H / T.e4.h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    blur(T.e4, T.t4, 1, 0, 1.4);
    blur(T.t4, T.b4, 0, 1, 1.4);
    blur(T.b4, T.t8, 1, 0, 2.2);
    blur(T.t8, T.b8, 0, 1, 2.2);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, sz.W, sz.H);
    setScene(progComp, st, sz);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, T.b4.tex); gl.uniform1i(U(progComp, 'uB1'), 2);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, T.b8.tex); gl.uniform1i(U(progComp, 'uB2'), 3);
    gl.uniform1f(U(progComp, 'uBloom'), 0.9 * getOpts().glow);
    gl.uniform3fv(U(progComp, 'uBg'), st.pal.bg);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return st.busy;
  }

  function frame(now) {
    raf = 0;
    if (dead) return;
    var busy = draw(now / 1000);
    if ((visible || recording) && (!reduced || busy || recording)) raf = requestAnimationFrame(frame);
  }
  function kick() {
    if (!raf && !dead) raf = requestAnimationFrame(frame);
  }

  function onMotionPref() {
    reduced = !!(mq && mq.matches);
    if (reduced && !recording) t0 = performance.now() / 1000 - 60;
    kick();
  }
  if (mq) {
    if (mq.addEventListener) mq.addEventListener('change', onMotionPref);
    else if (mq.addListener) mq.addListener(onMotionPref);
  }

  var io = null;
  if (window.IntersectionObserver) {
    io = new IntersectionObserver(function (es) {
      visible = es[es.length - 1].isIntersecting;
      if (visible) { lastNow = 0; kick(); }
    });
    io.observe(canvas);
  }
  var ro = null;
  if (window.ResizeObserver) { ro = new ResizeObserver(function () { kick(); }); ro.observe(canvas); }

  function pickMime() {
    if (typeof MediaRecorder === 'undefined') return null;
    var list = ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.4d0028', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    for (var i = 0; i < list.length; i++) if (MediaRecorder.isTypeSupported(list[i])) return list[i];
    return null;
  }

  return {
    duration: DURATION,
    canRecord: function () { return !!(canvas.captureStream && pickMime()); },
    // Records the whole story from the seed, at 1080 x 1440. Resolves { blob, ext }.
    record: function (onTick) {
      return new Promise(function (resolve, reject) {
        var mime = pickMime();
        if (!ready || !mime || !canvas.captureStream) { reject(new Error('Recording is not supported in this browser')); return; }
        recording = { w: 1080, h: 1440 };
        surges = [];
        size();
        var stream = canvas.captureStream(30);
        var rec;
        try { rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8000000 }); }
        catch (err) { recording = null; reject(err); return; }
        var chunks = [];
        rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
        rec.onerror = function (e) { recording = null; reject(e.error || new Error('Recording failed')); };
        rec.onstop = function () {
          stream.getTracks().forEach(function (tr) { tr.stop(); });
          recording = null;
          if (reduced) t0 = performance.now() / 1000 - 60;
          kick();
          var ext = mime.indexOf('mp4') >= 0 ? 'mp4' : 'webm';
          resolve({ blob: new Blob(chunks, { type: mime.split(';')[0] }), ext: ext });
        };
        t0 = performance.now() / 1000;
        lastNow = 0;
        kick();
        rec.start(500);
        var started = performance.now();
        var timer = setInterval(function () {
          var el = (performance.now() - started) / 1000;
          if (onTick) onTick(Math.max(0, Math.ceil(DURATION - el)));
          if (el >= DURATION || dead) { clearInterval(timer); if (rec.state !== 'inactive') rec.stop(); }
        }, 250);
      });
    },
    isRecording: function () { return !!recording; },
    replay: function () { if (recording) return; t0 = performance.now() / 1000; surges = []; kick(); },
    seek: function (t) { if (recording) return; if (!ready) { startAt = t; return; } t0 = performance.now() / 1000 - t; kick(); },
    surge: function () { surges.push(performance.now() / 1000); if (surges.length > 4) surges.shift(); kick(); },
    pointer: function (fx, fy, inside) {
      var sz = { W: canvas.width, H: canvas.height, k: canvas.width / (canvas.clientWidth || 1) };
      var r = treeRect(sz, getOpts());
      mouse.x = (fx * sz.W - r[0]) / r[2] * META.W;
      mouse.y = (fy * sz.H - r[1]) / r[3] * META.H;
      mouse.target = inside ? 1 : 0;
      kick();
    },
    refresh: function () { kick(); },
    destroy: function () {
      dead = true;
      if (raf) cancelAnimationFrame(raf);
      if (io) io.disconnect();
      if (ro) ro.disconnect();
      if (mq) {
        if (mq.removeEventListener) mq.removeEventListener('change', onMotionPref);
        else if (mq.removeListener) mq.removeListener(onMotionPref);
      }
      var lose = gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
    }
  };
}
