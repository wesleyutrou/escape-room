import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);
const { clamp, lerp, smoothstep } = THREE.MathUtils;
const suave = t => t * t * (3 - 2 * t);
const embaralhar = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const CIMA = V(0, 1, 0);
const local = ['localhost', '127.0.0.1'].includes(location.hostname), params = new URLSearchParams(location.search);

// Óculos simulado com um quarto falso (só para testes: ?simular ou ?simular=vazio)
if (local && params.has('simular')) {
  const I = await import('https://cdn.jsdelivr.net/npm/iwer@2.0.1/build/iwer.module.js/+esm').catch(() => import('https://cdn.jsdelivr.net/npm/iwer@2.0.1/+esm'));
  const o = window.oculos = new I.XRDevice(I.metaQuest3); o.installRuntime();
  const planos = new Set(), giro = new THREE.Matrix4().makeRotationY(0.4);
  const add = (nome, pos, x, y, w, h) => { // x e y: eixos do plano; a normal é o eixo Y do espaço do plano
    const n = new THREE.Vector3().crossVectors(x, y), m = new THREE.Matrix4().makeBasis(x, n, new THREE.Vector3().crossVectors(x, n)).setPosition(pos).premultiply(giro), p = V(), q = new THREE.Quaternion(); m.decompose(p, q, V());
    planos.add(new I.NativePlane(new XRRigidTransform({ x: p.x, y: p.y, z: p.z }, { x: q.x, y: q.y, z: q.z, w: q.w }), [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([a, b]) => new DOMPointReadOnly(a, 0, b)), nome));
  };
  if (params.get('simular') !== 'vazio') {
    add('wall', V(0, 1.25, -1.7), V(1, 0, 0), V(0, 1, 0), 3.6, 2.5); add('wall', V(0, 1.25, 1.5), V(-1, 0, 0), V(0, 1, 0), 3.6, 2.5);
    add('wall', V(-1.8, 1.25, -0.1), V(0, 0, -1), V(0, 1, 0), 3.2, 2.5); add('wall', V(1.8, 1.25, -0.1), V(0, 0, 1), V(0, 1, 0), 3.2, 2.5);
    add('door', V(0.8, 1, 1.5), V(-1, 0, 0), V(0, 1, 0), 0.9, 2); add('window', V(-1.8, 1.4, 0), V(0, 0, -1), V(0, 1, 0), 1.3, 1.1);
    add('floor', V(0, 0, 0), V(1, 0, 0), V(0, 0, -1), 3.6, 3.2); add('table', V(-1.2, 0.74, -1.2), V(1, 0, 0), V(0, 0, -1), 1.1, 0.7);
  }
  o[I.P_DEVICE].sem = { trackedPlanes: planos, trackedMeshes: new Set(), render() {}, computeHitTestResults: () => [] };
}

// ───────── Base ─────────
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor');
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(66, 1, 0.03, 200);
scene.add(camera);
const amb = new THREE.HemisphereLight(0xcfe0ff, 0x6b5a48, 1.5), luzAlto = new THREE.DirectionalLight(0xfff0dc, 1.2); luzAlto.position.set(0.6, 3, 1.2); scene.add(amb, luzAlto);

function peca(geo, cor, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  g.clearGroups(); g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
  const c = new THREE.Color(cor), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
const cx = (w, h, d, r = 0.008) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), cil = (a, b, h, s = 24) => new THREE.CylinderGeometry(a, b, h, s), bola = (r, w = 20, h = 14) => new THREE.SphereGeometry(r, w, h), aro = (r, t, a = 6.2832) => new THREE.TorusGeometry(r, t, 10, 32, a);
const mFosco = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), mMetal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.35 });
const malha = (p, m = mFosco) => new THREE.Mesh(Array.isArray(p) ? mergeGeometries(p) : p, m);
const LATAO = 0xd9a441, VERDE = 0x1f5b50, VERDE2 = 0x17443d, MADEIRA = 0x7a4526, MADEIRA2 = 0x54301c, FERRO = 0x3a3f45, PEDRA = 0x8d918a, BRILHO = '#7ff0d0';

// ───────── Som ─────────
let ac, mestre, ruido, eco;
function ligarSom() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  ac = new AudioContext(); mestre = ac.createGain(); mestre.gain.value = 0.6; mestre.connect(ac.destination);
  ruido = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const r = ac.createBuffer(2, ac.sampleRate * 2.4, ac.sampleRate); for (let c = 0; c < 2; c++) { const q = r.getChannelData(c); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / q.length) ** 3; }
  eco = ac.createConvolver(); eco.buffer = r; const g = ac.createGain(); g.gain.value = 0.5; eco.connect(g).connect(mestre);
}
function nota(f1, f2, dur, vol, tipo = 'sine', em = 0, ataque = 0.01) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + em; o.type = tipo; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(mestre); g.connect(eco); o.start(t); o.stop(t + dur); }
function sopro(f1, f2, dur, vol, em = 0) { if (!ac) return; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + em; s.buffer = ruido; s.loop = true; f.type = 'bandpass'; f.frequency.setValueAtTime(f1, t); f.frequency.exponentialRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(g); g.connect(mestre); g.connect(eco); s.start(t, Math.random()); s.stop(t + dur); }
const som = {
  clique: () => { nota(1500, 700, 0.04, 0.18, 'square'); sopro(3000, 2000, 0.05, 0.2); }, pegar: () => nota(330, 520, 0.12, 0.2, 'triangle'),
  escurecer: () => { nota(70, 34, 3.5, 0.7, 'sine', 0, 0.6); sopro(500, 90, 3, 0.25); }, achou: () => [659, 988, 1319].forEach((f, i) => nota(f, f, 0.9, 0.12, 'sine', i * 0.11)),
  cofre: () => { nota(120, 60, 0.25, 0.6, 'square'); sopro(900, 300, 0.2, 0.5); sopro(260, 420, 1.1, 0.3, 0.25); [523, 784].forEach((f, i) => nota(f, f, 1, 0.14, 'triangle', 0.5 + i * 0.16)); },
  caixa: () => { som.clique(); sopro(350, 700, 0.7, 0.25, 0.15); [440, 554, 659, 880].forEach((f, i) => nota(f, f, 1.6, 0.11, 'sine', 0.5 + i * 0.14)); },
  porta: () => { nota(48, 30, 4, 0.9, 'sine', 0, 0.3); sopro(160, 90, 3.6, 0.9); [220, 277, 330, 440, 554].forEach((f, i) => nota(f, f, 5, 0.09, 'triangle', 1.6 + i * 0.35, 0.8)); },
  baleia: () => { nota(190, 330, 1.6, 0.13, 'sine', 0, 0.5); nota(330, 140, 2.4, 0.13, 'sine', 1.5, 0.4); },
};
let tAmb = 2; function ambiente(dt) { if (J.fase !== 'jogo' || (tAmb -= dt) > 0) return; tAmb = rnd(5, 9); const f = [55, 65.4, 73.4, 82.4][Math.floor(rnd(0, 4))]; nota(f, f * 1.01, 6, 0.16, 'triangle', 0, 2.5); if (Math.random() < 0.4) nota(f * 12, f * 11.9, 3, 0.02, 'sine', 1, 1); }

// ───────── Símbolos ─────────
const SIMBOLOS = {
  sol(x) { x.beginPath(); x.arc(0, 0, 30, 0, 7); x.stroke(); for (let i = 0; i < 8; i++) { x.save(); x.rotate(i * Math.PI / 4); x.beginPath(); x.moveTo(0, -46); x.lineTo(0, -70); x.stroke(); x.restore(); } },
  lua(x) { x.beginPath(); x.arc(0, 0, 58, 0.75, 5.53); x.bezierCurveTo(-14, -26, -14, 26, 42, 40); x.closePath(); x.stroke(); },
  estrela(x) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i & 1 ? 27 : 66; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.stroke(); },
  olho(x) { x.beginPath(); x.moveTo(-70, 0); x.quadraticCurveTo(0, -66, 70, 0); x.quadraticCurveTo(0, 66, -70, 0); x.closePath(); x.stroke(); x.beginPath(); x.arc(0, 0, 17, 0, 7); x.fill(); },
};
const NOMES = { sol: 'o sol', lua: 'a lua', estrela: 'a estrela', olho: 'o olho' };
function tela(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { c, t, x: c.getContext('2d') }; }
function simbolo(x, nome, px, py, e, cor) { x.save(); x.translate(px, py); x.scale(e, e); x.lineWidth = 9; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = x.fillStyle = cor; SIMBOLOS[nome](x); x.restore(); }
const FN = s => `400 ${s}px "IM Fell English SC",Georgia,serif`;

// ───────── O quarto ─────────
// parede: { o: ponto, n: normal para dentro, u: eixo horizontal, a..b: extensão em u, y0..y1, tipo }
// mesa:   { m: matriz, inv, pts: polígono, y, c: centro }
let paredes = [], vaos = [], mesas = [], quartoReal = false;
const mundo = new THREE.Group(); scene.add(mundo);
function lerPlanos(frame, espaco) {
  const ps = frame.detectedPlanes; if (!ps || !ps.size) return false;
  const P = [], Q = [], M = [], cab = camera.getWorldPosition(V());
  for (const p of ps) {
    const pose = frame.getPose(p.planeSpace, espaco); if (!pose) continue;
    const m = new THREE.Matrix4().fromArray(pose.transform.matrix), n = V(0, 1, 0).transformDirection(m), pts = p.polygon.map(q => V(q.x, 0, q.z).applyMatrix4(m)), rot = (p.semanticLabel || '').toLowerCase();
    if (pts.length < 3) continue; const c = pts.reduce((a, b) => a.add(b), V()).divideScalar(pts.length);
    if (Math.abs(n.y) < 0.35) {
      n.y = 0; n.normalize(); if (cab.clone().sub(c).dot(n) < 0) n.negate();
      const u = V().crossVectors(CIMA, n).normalize(), us = pts.map(q => q.clone().sub(c).dot(u)), ys = pts.map(q => q.y), w = { o: c.clone().setY(0), n, u, a: Math.min(...us), b: Math.max(...us), y0: Math.min(...ys), y1: Math.max(...ys), tipo: rot };
      const area = (w.b - w.a) * (w.y1 - w.y0); if (rot === 'wall' || (!rot && area > 1.5)) P.push(w); else Q.push(w);
    } else if (Math.abs(n.y) > 0.9 && c.y > 0.3 && c.y < 1.25) M.push({ m, inv: m.clone().invert(), pts: p.polygon.map(q => [q.x, q.z]), y: c.y, c, tipo: rot });
  }
  if (!P.length) return false; paredes = P; vaos = Q; mesas = M; quartoReal = true; return true;
}
function quartoFalso(cx0, cz0, w, d, h, ang = 0) {
  const R = (x, z) => V(x, 0, z).applyAxisAngle(CIMA, ang); const mk = (x, z, nx, nz, l) => { const n = R(nx, nz); return { o: R(x, z).add(V(cx0, 0, cz0)), n, u: V().crossVectors(CIMA, n), a: -l / 2, b: l / 2, y0: 0, y1: h, tipo: 'wall' }; };
  paredes = [mk(0, -d / 2, 0, 1, w), mk(0, d / 2, 0, -1, w), mk(-w / 2, 0, 1, 0, d), mk(w / 2, 0, -1, 0, d)]; vaos = []; mesas = []; quartoReal = false;
}
const dentroPol = (pts, x, z) => { let d = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, zi] = pts[i], [xj, zj] = pts[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) d = !d; } return d; };
const naMesa = (t, p) => { const q = p.clone().setY(t.c.y).applyMatrix4(t.inv); return dentroPol(t.pts, q.x, q.z); };
const naParede = (w, u, y, f = 0) => w.o.clone().addScaledVector(w.u, u).addScaledVector(w.n, f).setY(y);
// A faixa [u-l, u+l] x [y0, y1] da parede está livre de portas, janelas e quadros?
function livre(w, u, l, y0, y1) {
  if (u - l < w.a + 0.05 || u + l > w.b - 0.05) return false;
  for (const v of vaos) { if (Math.abs(v.n.dot(w.n)) < 0.9 || Math.abs(v.o.clone().sub(w.o).dot(w.n)) > 0.35) continue; const c = v.o.clone().sub(w.o).dot(w.u), m = (v.b - v.a) / 2 + 0.06; if (u + l > c - m && u - l < c + m && y1 > v.y0 && y0 < v.y1) return false; }
  return true;
}
// Móvel encostado na frente desta parte da parede (atrapalha chegar perto)
const bloqueio = (w, u, l) => mesas.some(t => [-0.8, 0, 0.8].some(k => [0.15, 0.4, 0.65].some(f => naMesa(t, naParede(w, u + k * l, 0, f)))));

// ───────── Objetos do jogo ─────────
let digitos = {}, ordem = [];
const DIG = Array.from({ length: 10 }, (_, d) => { const { t, x } = tela(96, 128); x.fillStyle = '#efe3c4'; x.fillRect(0, 0, 96, 128); x.fillStyle = '#1d1a14'; x.font = FN(112); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(d, 48, 68); return t; });

// Cofre: +Z sai da parede, origem no centro
const cofre = new THREE.Group(), cofrePorta = new THREE.Group(), volante = new THREE.Group(), discos = [];
{
  const W = 0.46, H = 0.46, D = 0.2, e = 0.03;
  cofre.add(malha([peca(cx(W, e, D), VERDE2, 0, H / 2 - e / 2, D / 2), peca(cx(W, e, D), VERDE2, 0, -H / 2 + e / 2, D / 2), peca(cx(e, H, D), VERDE2, -W / 2 + e / 2, 0, D / 2), peca(cx(e, H, D), VERDE2, W / 2 - e / 2, 0, D / 2), peca(new THREE.BoxGeometry(W - 0.02, H - 0.02, 0.01), 0x5b1f24, 0, 0, 0.008),
    peca(cx(0.1, 0.02, 0.05), LATAO, 0, -0.09, 0.05)]));
  cofrePorta.position.set(-W / 2 + 0.012, 0, D); cofre.add(cofrePorta); const X = W / 2 - 0.012;
  const p = [peca(cx(W - 0.02, H - 0.02, 0.035, 0.01), VERDE, X, 0, 0.012), peca(cx(0.38, 0.13, 0.012), VERDE2, X, 0.085, 0.031)];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) p.push(peca(bola(0.011, 12, 8), LATAO, X + sx * 0.195, sy * 0.195, 0.032));
  for (const [w, h, x, y] of [[0.4, 0.008, 0, 0.2], [0.4, 0.008, 0, -0.2], [0.008, 0.4, 0.203, 0], [0.008, 0.4, -0.203, 0]]) p.push(peca(cx(w, h, 0.01, 0.003), LATAO, X + x, y, 0.031));
  for (const y of [-0.13, 0.13]) p.push(peca(cil(0.013, 0.013, 0.08), LATAO, 0, y, 0.012));
  cofrePorta.add(malha(p, mMetal));
  volante.position.set(X, -0.09, 0.05); const v = [peca(aro(0.055, 0.007), LATAO), peca(cil(0.015, 0.018, 0.04), LATAO, 0, 0, -0.005, Math.PI / 2)]; for (let i = 0; i < 3; i++) v.push(peca(cil(0.005, 0.005, 0.11, 10), LATAO, 0, 0, 0, 0, 0, i * Math.PI / 3)); volante.add(malha(v, mMetal)); cofrePorta.add(volante);
  for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.position.set(X - 0.135 + i * 0.09, 0.085, 0.04); g.add(malha([peca(cx(0.074, 0.1, 0.012, 0.005), LATAO)], mMetal)); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.058, 0.08), new THREE.MeshStandardMaterial({ map: DIG[0], roughness: 0.6 })); m.position.z = 0.0068; g.add(m); cofrePorta.add(g); discos.push({ g, m, v: 0, gira: 0 }); }
}
const chave = malha([peca(aro(0.022, 0.005), LATAO, 0, 0, 0.052, Math.PI / 2), peca(cil(0.0055, 0.0055, 0.085, 12), LATAO, 0, 0, -0.01, Math.PI / 2), peca(cx(0.022, 0.006, 0.01, 0.002), LATAO, 0.012, 0, -0.045), peca(cx(0.015, 0.006, 0.008, 0.002), LATAO, 0.009, 0, -0.028)].map(g => g.scale(1.35, 1.35, 1.35)), mMetal);

// Caixa: origem na base, frente em +Z (virada para o jogador)
const caixa = new THREE.Group(), tampa = new THREE.Group(), pedestal = malha([peca(cil(0.17, 0.17, 0.03, 32), PEDRA, 0, -0.015, 0), peca(cil(0.09, 0.12, 1, 20), 0x777b74, 0, -0.53, 0), peca(cil(0.17, 0.18, 0.05, 32), PEDRA, 0, -1.0, 0)]);
const lousa = tela(640, 400);
{
  const W = 0.3, D = 0.2, H = 0.11, e = 0.014, p = [peca(cx(W, e, D), MADEIRA2, 0, e / 2, 0), peca(cx(W, H, e), MADEIRA, 0, H / 2, D / 2 - e / 2), peca(cx(W, H, e), MADEIRA, 0, H / 2, -D / 2 + e / 2), peca(cx(e, H, D), MADEIRA, -W / 2 + e / 2, H / 2, 0), peca(cx(e, H, D), MADEIRA, W / 2 - e / 2, H / 2, 0)];
  for (const s of [-1, 1]) for (const q of [-1, 1]) p.push(peca(cx(0.03, H + 0.006, 0.03, 0.004), LATAO, s * (W / 2 - 0.012), H / 2, q * (D / 2 - 0.012)));
  p.push(peca(cx(0.05, 0.055, 0.008, 0.003), LATAO, 0, 0.068, D / 2 + 0.003), peca(cil(0.007, 0.007, 0.01, 12), 0x14100a, 0, 0.074, D / 2 + 0.004, Math.PI / 2), peca(cx(0.006, 0.02, 0.01, 0.001), 0x14100a, 0, 0.062, D / 2 + 0.004));
  caixa.add(malha(p), tampa); tampa.position.set(0, H, -D / 2); tampa.add(malha([peca(cx(W + 0.008, 0.026, D + 0.008, 0.006), MADEIRA, 0, 0.013, D / 2)]));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.03, (W - 0.03) * 0.625).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: lousa.t, roughness: 0.6 })); m.position.set(0, 0.0268, D / 2); tampa.add(m);
}
function desenharTampa() {
  const { x, t } = lousa; x.fillStyle = '#4a2a18'; x.fillRect(0, 0, 640, 400); x.strokeStyle = '#d9a441'; x.lineWidth = 8; x.strokeRect(18, 18, 604, 364); x.lineWidth = 3; x.strokeRect(32, 32, 576, 336);
  ordem.forEach((s, i) => { simbolo(x, s, 108 + i * 141, 175, 0.8, '#f0c56a'); x.fillStyle = '#f0c56a'; for (let k = 0; k <= i; k++) { x.beginPath(); x.arc(108 + i * 141 + (k - i / 2) * 24, 288, 8, 0, 7); x.fill(); } }); t.needsUpdate = true;
}
const orbe = new THREE.Group(), mOrbe = new THREE.MeshStandardMaterial({ color: 0x1b7d6c, emissive: 0x3fe0b8, emissiveIntensity: 0.9, roughness: 0.15 }); orbe.add(new THREE.Mesh(bola(0.042, 32, 24), mOrbe), malha([peca(aro(0.044, 0.0035), LATAO, 0, 0, 0, Math.PI / 2), peca(aro(0.044, 0.0035), LATAO)], mMetal));
const luzOrbe = new THREE.PointLight(0x7ff0d0, 0, 2.5); orbe.add(luzOrbe);

// Lanterna: aponta para -Z
const lanterna = new THREE.Group(), feixe = new THREE.SpotLight(0xffe2b0, 0, 9, 0.36, 0.55, 1.2); lanterna.add(malha([peca(cil(0.019, 0.019, 0.13), FERRO, 0, 0, 0.03, Math.PI / 2), peca(cil(0.03, 0.02, 0.05), LATAO, 0, 0, -0.06, -Math.PI / 2), peca(cil(0.0205, 0.0205, 0.012), LATAO, 0, 0, 0.09, Math.PI / 2), peca(cx(0.012, 0.008, 0.024, 0.003), 0xb5402c, 0, 0.02, 0)], mMetal));
const lente = new THREE.Mesh(new THREE.CircleGeometry(0.026, 24).rotateY(Math.PI), new THREE.MeshBasicMaterial({ color: 0x55503f })); lente.position.z = -0.0856; feixe.position.set(0, 0, -0.08); feixe.target.position.set(0, 0, -1); lanterna.add(lente, feixe, feixe.target);

// Marcas secretas nas paredes
const marcas = ['sol', 'lua', 'estrela', 'olho'].map(nome => { const d = tela(320, 460), m = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.575), new THREE.MeshBasicMaterial({ map: d.t, transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); m.renderOrder = 3; return { nome, d, m, visto: 0, achada: false }; });
function desenharMarca(k) { const { x, t } = k.d; x.clearRect(0, 0, 320, 460); x.shadowColor = BRILHO; x.shadowBlur = 26; for (let i = 0; i < 2; i++) { simbolo(x, k.nome, 160, 130, 1.25, BRILHO); x.fillStyle = BRILHO; x.font = FN(210); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(digitos[k.nome], 160, 345); } x.shadowBlur = 0; t.needsUpdate = true; }

// Porta de pedra: origem no chão, +Z sai da parede
const porta = new THREE.Group(), PW = 0.96, PR = 0.48, PS = 1.45, folhas = [];
const arco = (r, inf = 0) => { const s = new THREE.Shape(); s.moveTo(-r, inf); s.lineTo(-r, PS); s.absarc(0, PS, r, Math.PI, 0, true); s.lineTo(r, inf); s.closePath(); return s; };
{
  const p = []; for (let i = 0; i < 6; i++) for (const s of [-1, 1]) p.push(peca(cx(0.15 + (i % 2) * 0.03, 0.232, 0.13, 0.015), [PEDRA, 0x7d827a, 0x9a9d94][(i + (s > 0)) % 3], s * (PR + 0.075), 0.12 + i * 0.241, 0.045));
  for (let i = 0; i < 9; i++) { const a = (i + 0.5) / 9 * Math.PI, g = cx(0.16, 0.185, 0.13 + (i === 4 ? 0.04 : 0), 0.015); p.push(peca(g, i === 4 ? LATAO : [PEDRA, 0x9a9d94, 0x7d827a][i % 3], Math.cos(a) * (PR + 0.08), PS + Math.sin(a) * (PR + 0.08), 0.045, 0, 0, a)); }
  porta.add(malha(p));
  for (const s of [-1, 1]) {
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(s * PR, 0); sh.lineTo(s * PR, PS); sh.absarc(0, PS, PR, s > 0 ? 0 : Math.PI, Math.PI / 2, s < 0); sh.closePath();
    const g = new THREE.Group(); g.position.x = s * PR; const ex = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false, curveSegments: 20 }).translate(-s * PR, 0, -0.025), q = [peca(ex, 0x6f756f)];
    for (let i = 0; i < 3; i++) q.push(peca(cx(PR - 0.12, 0.34, 0.02, 0.012), 0x7f857e, -s * PR / 2, 0.26 + i * 0.4, 0.028)); q.push(peca(aro(0.16, 0.012, Math.PI), LATAO, -s * PR, 1.2, 0.03, 0, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2));
    const m = malha(q, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide })); g.add(m); porta.add(g); folhas.push({ g, s });
  }
}
const encaixe = new THREE.Group(); encaixe.add(malha([peca(aro(0.055, 0.012), LATAO), peca(cil(0.05, 0.05, 0.012, 28), 0x14201d, 0, 0, -0.004, Math.PI / 2)], mMetal)); encaixe.position.set(0, 1.2, 0.04); porta.add(encaixe);
// Tampão invisível: esconde o outro mundo fora do vão da porta
const tampao = (() => { const s = new THREE.Shape([[-60, -60], [60, -60], [60, 60], [-60, 60]].map(p => new THREE.Vector2(...p))); s.holes.push(arco(PR)); return new THREE.Mesh(new THREE.ShapeGeometry(s, 24), new THREE.MeshBasicMaterial({ colorWrite: false })); })(); tampao.renderOrder = -5; tampao.position.z = -0.03; tampao.visible = false; porta.add(tampao);

// O outro mundo, atrás da porta
const outro = new THREE.Group(); outro.visible = false; outro.position.z = -0.04; porta.add(outro); const baleia = new THREE.Group(), nadadeiras = [];
{
  outro.add(new THREE.Mesh(new THREE.SphereGeometry(80, 32, 20, 0, Math.PI, 0, Math.PI).rotateY(Math.PI), new THREE.ShaderMaterial({ side: THREE.DoubleSide,
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
    void main(){vec3 n=normalize(d);vec3 c=mix(vec3(.95,.55,.38),vec3(.23,.42,.58),smoothstep(-.06,.2,n.y));c=mix(c,vec3(.05,.10,.26),smoothstep(.15,.7,n.y));c=mix(c,vec3(.30,.22,.42),smoothstep(-.02,-.5,n.y));
    vec3 q=n*90.;vec3 i=floor(q);float s=h(i);c+=step(.985,s)*smoothstep(.5,.1,length(fract(q)-.5))*smoothstep(.1,.4,n.y);
    vec3 l=normalize(vec3(-.28,.34,-1.));float a=acos(clamp(dot(n,l),-1.,1.));c+=vec3(1.,.8,.6)*exp(-a*7.)*.4;if(a<.15){vec2 u=(n-l).xy*20.;c=vec3(1.,.93,.78)-.12*smoothstep(.3,.6,sin(u.x*2.+1.)*cos(u.y*2.4));}
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }` })));
  const p = [], ilha = (x, y, z, r, arv) => { p.push(peca(bola(r, 20, 10).scale(1, 0.2, 1), 0x5fae7b, x, y, z), peca(new THREE.ConeGeometry(r * 0.96, r * 1.5, 9), 0x7a5a6e, x, y - r * 0.78, z, Math.PI)); for (let i = 0; i < arv; i++) { const a = rnd(0, 6.28), d = rnd(0.2, 0.65) * r, h = rnd(0.5, 1.1), X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; p.push(peca(cil(0.03, 0.06, h, 7), 0xe8d3c0, X, y + h / 2 + r * 0.1, Z), peca(bola(rnd(0.25, 0.42), 12, 9), [0xf08a6b, 0xf5b95e, 0xd96c8a][i % 3], X, y + h + r * 0.12, Z)); } };
  p.push(peca(cx(1.5, 0.12, 0.7, 0.03), PEDRA, 0, -0.07, -0.37)); for (let i = 0; i < 7; i++) p.push(peca(cil(0.42 - i * 0.02, 0.3, 0.13, 9), [PEDRA, 0x9a9d94][i % 2], Math.sin(i * 0.9) * 0.25 + i * 0.22, -0.08 - i * 0.07, -1.35 - i * 0.98));
  ilha(2.1, -0.9, -11.5, 2.3, 7); ilha(-6, 1.4, -15, 2, 4); ilha(6.5, -1.2, -13, 1.7, 4); ilha(4.5, 3.4, -24, 2.6, 5); ilha(-11, -2, -26, 3.4, 6);
  p.push(peca(cil(0.55, 0.7, 2.6, 14), 0xf1e6cc, 2.7, 0.6, -12.2), peca(new THREE.ConeGeometry(0.85, 1.1, 14), 0xb5402c, 2.7, 2.4, -12.2), peca(cx(0.3, 0.5, 0.06), 0xffd27a, 2.55, 1.0, -11.58));
  outro.add(malha(p, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a2036 })));
  const corpo = bola(1, 32, 20), ps = corpo.attributes.position; for (let i = 0; i < ps.count; i++) { const x = ps.getX(i), k = x < 0 ? 1 - 0.8 * (-x) ** 1.3 : 1 - 0.12 * x * x; ps.setXYZ(i, x * 3.1, ps.getY(i) * 0.95 * k + (x < 0 ? x * x * 0.35 : 0), ps.getZ(i) * 1.05 * k); } corpo.computeVertexNormals();
  const g = peca(corpo, 0x3b6f95), cg = g.attributes.color, pg = g.attributes.position, cb = new THREE.Color(0xdfeaf0); for (let i = 0; i < pg.count; i++) if (pg.getY(i) < -0.22) cg.setXYZ(i, cb.r, cb.g, cb.b);
  const mb = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x16243a }); baleia.add(malha([g, peca(bola(0.09, 12, 8), 0x10141c, 2.2, 0.02, 0.86), peca(bola(0.09, 12, 8), 0x10141c, 2.2, 0.02, -0.86)], mb));
  for (const s of [-1, 1]) { const f = malha([peca(bola(0.8, 14, 8).scale(0.45, 0.09, 1), 0x33617f, 0, 0, s * 0.7)], mb); f.position.set(1, -0.4, s * 0.75); baleia.add(f); nadadeiras.push({ f, s }); } const cauda = malha([-1, 1].map(s => peca(bola(0.7, 14, 8).scale(0.5, 0.09, 1), 0x33617f, -0.25, 0, s * 0.55, 0, s * 0.5)), mb); cauda.position.set(-3.1, 0.38, 0); baleia.add(cauda); nadadeiras.cauda = cauda; outro.add(baleia);
}
// Vaga-lumes que entram no quarto
const NV = 46, vagas = Array.from({ length: NV }, () => ({ p: V(), f: rnd(0, 6), r: rnd(0.4, 1.7), h: rnd(0.5, 2.1), v: rnd(0.15, 0.5), t: 0 })), mVagas = new THREE.InstancedMesh(new THREE.SphereGeometry(0.009, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe28a, toneMapped: false }), NV); mVagas.frustumCulled = false; mVagas.visible = false; mundo.add(mVagas);

// ───────── Escuridão: apaga o quarto real, menos onde a luz bate ─────────
const escuro = new THREE.Mesh(new THREE.SphereGeometry(60, 40, 28), new THREE.ShaderMaterial({
  side: THREE.BackSide, transparent: false, blending: THREE.NoBlending, depthWrite: false, depthTest: false, // desenhada antes de tudo, com alfa já multiplicado
  uniforms: { forca: { value: 0 }, foco: { value: V(0, 0, -1) }, raio: { value: 0.3 }, luz: { value: 0 } },
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform float forca,raio,luz;uniform vec3 foco;void main(){float a=acos(clamp(dot(normalize(d),foco),-1.,1.));float k=(1.-smoothstep(raio*.55,raio,a))*luz;
  float e=forca*(1.-k);float t=mix(e,.1*forca,k);gl_FragColor=vec4(vec3(1.,.72,.35)*k*t*.6,t);}`,
}));
escuro.renderOrder = -10; escuro.frustumCulled = false; scene.add(escuro);

// Quarto virtual, só para jogar na tela
let quartoVirtual = null;
function criarQuartoVirtual() {
  quartoFalso(0, -0.2, 4.2, 3.8, 2.6); const p = [];
  p.push(peca(new THREE.BoxGeometry(4.2, 0.05, 3.8), 0x7b5a40, 0, -0.025, -0.2), peca(new THREE.BoxGeometry(4.2, 0.05, 3.8), 0xb9b5a6, 0, 2.625, -0.2));
  for (const w of paredes) { const a = Math.atan2(w.n.x, w.n.z), l = w.b - w.a; p.push(peca(new THREE.BoxGeometry(l, 0.12, 0.02).translate(0, 0.06, 0.01), 0xe6dfcc, 0, 0, 0, 0, a).translate(w.o.x, 0, w.o.z)); }
  p.push(peca(cx(1.1, 0.04, 0.6), 0x9a6a42, -1.45, 0.74, -0.7)); for (const x of [-1.95, -0.95]) for (const z of [-0.95, -0.45]) p.push(peca(cx(0.05, 0.72, 0.05), 0x7d5231, x, 0.36, z)); p.push(peca(cil(0.9, 0.9, 0.012, 40), 0x7f3b36, 0.2, 0.006, -0.1));
  const m = new THREE.Matrix4().setPosition(-1.45, 0.76, -0.7); mesas = [{ m, inv: m.clone().invert(), pts: [[-0.55, -0.3], [0.55, -0.3], [0.55, 0.3], [-0.55, 0.3]], y: 0.76, c: V(-1.45, 0.76, -0.7), tipo: 'table' }];
  quartoVirtual = malha(p, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.FrontSide })); mundo.add(quartoVirtual);
}
// Paredes da versão de tela, com o vão da porta recortado
function paredesVirtuais() {
  if (!quartoVirtual) return; quartoVirtual.clear();
  for (const w of paredes) { const s = new THREE.Shape([[w.a, 0], [w.b, 0], [w.b, 2.6], [w.a, 2.6]].map(p => new THREE.Vector2(...p))), d = porta.userData.par; if (d.w === w) s.holes.push(new THREE.Path(arco(PR + 0.01, 0.001).getPoints(24).map(p => new THREE.Vector2(p.x + d.u, p.y)))); const m = malha([peca(new THREE.ShapeGeometry(s), 0xa9b3a3)], quartoVirtual.material); m.position.copy(w.o); m.rotation.y = Math.atan2(w.n.x, w.n.z); quartoVirtual.add(m); }
}

// ───────── Distribuir os objetos no quarto ─────────
function porNaParede(g, w, u, y, f = 0.004) { g.position.copy(naParede(w, u, y, f)); g.rotation.set(0, Math.atan2(w.n.x, w.n.z), 0); g.userData.par = { w, u, y }; }
function porCaixa(p, mesa) {
  caixa.position.copy(p); const c = cabeca(); caixa.rotation.set(0, Math.atan2(c.x - p.x, c.z - p.z), 0); pedestal.visible = !mesa; pedestal.position.copy(p); pedestal.scale.y = Math.max(p.y, 0.1) / 1.025; caixa.userData.mesa = !!mesa; caixa.updateMatrixWorld();
  if (J.etapa === 0 && !maos.some(m => m.item === lanterna)) { lanterna.position.copy(p).add(V(0.2, 0.031, 0.04).applyAxisAngle(CIMA, caixa.rotation.y)); if (!mesa) lanterna.position.copy(p).add(V(0, 0.03 + 0.11 + 0.026, 0.1).applyAxisAngle(CIMA, caixa.rotation.y)); lanterna.rotation.set(0, caixa.rotation.y + 1.2, 0); }
}
const cabeca = () => camera.getWorldPosition(V()), frenteCab = () => { const f = camera.getWorldDirection(V()); f.y = 0; return f.normalize(); };
function distribuir() {
  const c = cabeca(), f = frenteCab(); c.y = 0;
  const opc = (l, y0, y1) => { const r = []; for (const w of paredes) for (let u = w.a + l + 0.06; u <= w.b - l - 0.06; u += 0.15) if (livre(w, u, l, y0, y1)) { const p = naParede(w, u, 0), d = p.distanceTo(c), dir = p.clone().sub(c).normalize().dot(f); r.push({ w, u, p, nota: -Math.abs(d - 1.7) * 0.6 + dir * 1.1 - (bloqueio(w, u, l) ? 2.5 : 0) + Math.random() * 0.7 }); } return r.sort((a, b) => b.nota - a.nota); };
  const w0 = paredes.reduce((a, w) => (w.b - w.a > a.b - a.a ? w : a)), reserva = (l, u) => ({ w: w0, u: clamp(u, w0.a + l, Math.max(w0.a + l, w0.b - l)), p: naParede(w0, u, 0) });
  const P = opc(0.66, 0, 2.05)[0] || reserva(0.6, w0.a + 0.7), C = opc(0.28, 0.9, 1.55).find(o => o.p.distanceTo(P.p) > 1.15) || reserva(0.3, w0.b - 0.4);
  porNaParede(porta, P.w, P.u, 0); porNaParede(cofre, C.w, C.u, 1.2);
  // caixa: na melhor mesa, perto da borda do lado do jogador; sem mesa, num pedestal
  const pref = t => (t.tipo === 'table' || t.tipo === 'desk' ? 0 : t.tipo === 'couch' || t.tipo === 'bed' ? 9 : 2) + t.c.distanceTo(c) * 0.5, mesa = [...mesas].sort((a, b) => pref(a) - pref(b)).find(t => pref(t) < 6);
  if (mesa) { const d = c.clone().sub(mesa.c).setY(0).normalize(), p = mesa.c.clone(); if (naMesa(mesa, p)) for (let i = 0; i < 60 && naMesa(mesa, p.clone().addScaledVector(d, 0.2)); i++) p.addScaledVector(d, 0.02); porCaixa(p.setY(mesa.y), true); }
  else porCaixa(c.clone().addScaledVector(f, 0.85).add(V().crossVectors(f, CIMA).multiplyScalar(-0.35)).setY(0.85), false);
  espalharMarcas(); paredesVirtuais();
}
function espalharMarcas() {
  const usados = [porta.position.clone().setY(1.2), cofre.position.clone()], contagem = new Map();
  for (const k of marcas) {
    let melhor = null;
    for (let i = 0; i < 260; i++) { const w = paredes[Math.floor(Math.random() * paredes.length)], u = rnd(w.a + 0.25, w.b - 0.25), teto = Math.min(w.y1 - 0.35, 1.85), y = rnd(1.05, Math.max(teto, 1.1)); if (!livre(w, u, 0.22, y - 0.3, y + 0.3)) continue; const p = naParede(w, u, y), d = Math.min(...usados.map((q, j) => Math.hypot(q.x - p.x, q.z - p.z, (q.y - p.y) * 0.3) - (j === 0 ? 0.3 : 0))), n = Math.min(d, 1.4) - (contagem.get(w) || 0) * 0.45; if (d > 0.5 && (!melhor || n > melhor.n)) melhor = { n, w, u, y, p }; }
    if (!melhor) { const w = paredes[marcas.indexOf(k) % paredes.length], u = lerp(w.a, w.b, rnd(0.2, 0.8)); melhor = { w, u, y: 1.7, p: naParede(w, u, 1.7) }; }
    porNaParede(k.m, melhor.w, melhor.u, melhor.y, 0.02); usados.push(melhor.p); contagem.set(melhor.w, (contagem.get(melhor.w) || 0) + 1);
  }
}
mundo.add(porta, cofre, caixa, pedestal, lanterna, chave, orbe, ...marcas.map(k => k.m));

// ───────── Estado e enredo ─────────
// etapas: 0 pegar lanterna · 1 achar as marcas e abrir o cofre · 2 pegar a chave · 3 abrir a caixa · 4 pegar o orbe · 5 encaixar · 6 porta aberta
const J = { fase: 'capa', etapa: 0, tempo: 0, parado: 0, escuro: 0, cofre: 0, caixa: 0, porta: 0, avisoT: 0 };
function novoJogo() {
  const n = embaralhar([1, 2, 3, 4, 5, 6, 7, 8, 9]); marcas.forEach((k, i) => { digitos[k.nome] = n[i]; k.visto = 0; k.achada = false; k.m.material.opacity = 0; }); ordem = embaralhar(marcas.map(k => k.nome));
  desenharTampa(); marcas.forEach(desenharMarca); discos.forEach(d => { d.v = 0; d.m.material.map = DIG[0]; });
  Object.assign(J, { etapa: 0, tempo: 0, parado: 0, cofre: 0, caixa: 0, porta: 0 }); for (const m of maos) m.item = null; mundo.add(orbe, chave, lanterna); orbe.scale.setScalar(1);
  feixe.intensity = 0; lente.material.color.set(0x55503f); outro.visible = tampao.visible = mVagas.visible = false; luzOrbe.intensity = 0; if (quartoVirtual) quartoVirtual.visible = true; animar();
}
function animar() { cofrePorta.rotation.y = -suave(J.cofre) * 1.9; volante.rotation.z = -Math.min(J.cofre * 3, 1) * 3; tampa.rotation.x = -suave(J.caixa) * 1.75; for (const { g, s } of folhas) g.rotation.y = -s * suave(J.porta) * 1.8; }
const DICAS = [
  () => 'A lanterna está ao lado da caixa. Aproxime a mão e aperte o gatilho.',
  () => { const f = marcas.filter(k => !k.achada); return f.length ? `Passe a luz devagar pelas paredes. Falta encontrar ${f.map(k => NOMES[k.nome]).join(', ').replace(/, ([^,]*)$/, ' e $1')}.` : `Cada símbolo tem um número. A tampa da caixa mostra a ordem: ${ordem.map(s => NOMES[s]).join(', ')}.`; },
  () => 'A chave está dentro do cofre.', () => 'A caixa na mesa tem uma fechadura. Encoste a chave nela.', () => 'Pegue a esfera que está dentro da caixa.', () => 'A porta de pedra tem um encaixe redondo. Leve a esfera até lá.', () => 'Olhe pela porta, sem atravessar: a sua parede continua ali.'];
function etapa(n) { J.etapa = n; J.parado = 0; }

// Legenda que acompanha o jogador
const leg = tela(1200, 260), legM = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.195), new THREE.MeshBasicMaterial({ map: leg.t, transparent: true, depthTest: false, toneMapped: false })); legM.renderOrder = 20; legM.visible = false; scene.add(legM);
function falar(txt, dur = 7) {
  $('fala').textContent = renderer.xr.isPresenting ? '' : txt; J.avisoT = dur; const { x, t } = leg; x.clearRect(0, 0, 1200, 260); legM.visible = renderer.xr.isPresenting && !!txt; if (!txt) return;
  x.font = '500 50px "Alegreya Sans",sans-serif'; const L = ['']; for (const w of txt.split(' ')) { if (x.measureText(L.at(-1) + w).width > 1100) L.push(''); L[L.length - 1] += w + ' '; } const h = L.length * 60 + 36, y = (260 - h) / 2; x.fillStyle = '#0c1614e0'; x.beginPath(); x.roundRect(10, y, 1180, h, 22); x.fill(); x.fillStyle = '#f1e6cc'; x.textAlign = 'center'; x.textBaseline = 'middle'; L.forEach((l, i) => x.fillText(l.trim(), 600, y + 50 + i * 60)); t.needsUpdate = true;
}
// Botão flutuante (começar / jogar de novo)
const botT = tela(512, 160), botao = new THREE.Group(); { const m = malha([peca(cx(0.3, 0.1, 0.03, 0.012), LATAO)], mMetal), f = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.0875), new THREE.MeshBasicMaterial({ map: botT.t, transparent: true, toneMapped: false })); f.position.z = 0.0165; botao.add(m, f); } botao.visible = false; mundo.add(botao);
function mostrarBotao(txt, dist = 0.55, y = 0.42) { const { x, t } = botT; x.clearRect(0, 0, 512, 160); x.font = FN(72); x.fillStyle = '#1a1408'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 256, 82); t.needsUpdate = true; const c = cabeca(), f = frenteCab(); botao.position.copy(c).addScaledVector(f, dist).setY(Math.max(c.y - y, 0.5)); botao.rotation.set(-0.35, Math.atan2(-f.x, -f.z), 0, 'YXZ'); botao.visible = true; }

function preparar() { J.fase = 'preparo'; novoJogo(); distribuir(); if (renderer.xr.isPresenting) { falar(quartoReal ? 'Confira os lugares. Para mover um objeto, aponte e segure o botão lateral. Botão A ou X sorteia outros lugares.' : 'Não encontrei o mapa do seu quarto, então usei paredes imaginárias. Arraste os objetos com o botão lateral.', 14); mostrarBotao('Começar'); } else comecar(); }
function comecar() { espalharMarcas(); botao.visible = false; J.fase = 'jogo'; J.tempo = J.parado = 0; som.escurecer(); falar(renderer.xr.isPresenting ? 'As luzes se apagaram. Há uma lanterna perto da caixa. Aproxime a mão e aperte o gatilho.' : 'As luzes se apagaram. Arraste para olhar em volta e clique na lanterna, sobre a mesa.', 9); $('dica').hidden = renderer.xr.isPresenting; }
function terminar() { const s = Math.round(J.tempo); J.fase = 'fim'; falar(`Você abriu a porta em ${Math.floor(s / 60)} min e ${s % 60} s. Olhe o outro lado, mas não atravesse: a sua parede continua ali.`, 16); J.fimT = 14; }

// ───────── Interações ─────────
const wp = (o, x = 0, y = 0, z = 0) => o.localToWorld(V(x, y, z));
const novaMao = vr => ({ vr, pos: V(), dir: V(0, 0, -1), q: new THREE.Quaternion(), item: null, foco: null, tremer() {} });
function pegar(mao, it) {
  if (mao.item) { const o = maos.find(m => m !== mao && m.vr === mao.vr && m.ativa && !m.item); if (mao.vr && o) { o.item = mao.item; } else if (mao.item === lanterna) mao.luz = lanterna; }
  mao.item = it; som.pegar(); mao.tremer(0.5, 40);
}
const temItem = it => maos.some(m => m.item === it || m.luz === it);
const alvos = [
  { pos: () => wp(botao), raio: 0.13, on: () => botao.visible, agir: () => { som.clique(); if (J.fase === 'preparo') comecar(); else { botao.visible = false; preparar(); } }, obj: botao, toque: true },
  { pos: () => wp(lanterna), raio: 0.15, on: () => J.fase === 'jogo' && J.etapa === 0, obj: lanterna, agir: m => { pegar(m, lanterna); feixe.intensity = 14; lente.material.color.set(0xfff3d0); som.clique(); etapa(1); falar('A luz mostra o que os olhos não veem. Procure nas paredes.', 7); } },
  ...discos.map((d, i) => ({ pos: () => wp(d.g), raio: 0.075, on: () => J.fase === 'jogo' && J.etapa === 1, obj: d.g, agir: m => { d.v = (d.v + 1) % 10; d.m.material.map = DIG[d.v]; d.gira = 1; som.clique(); m.tremer(0.4, 25); J.parado = Math.min(J.parado, 30); if (ordem.every((s, k) => digitos[s] === discos[k].v)) { etapa(2); som.cofre(); falar('O cofre se abriu.', 4); } } })),
  { pos: () => wp(chave), raio: 0.16, on: () => J.etapa === 2 && J.cofre > 0.6, obj: chave, agir: m => { pegar(m, chave); etapa(3); falar('Uma chave antiga. O que ela abre?', 5); } },
  { pos: () => wp(caixa, 0, 0.07, 0.1), raio: 0.19, on: () => J.etapa === 3, obj: null, encosta: () => chave, agir: () => abrirCaixa() },
  { pos: () => wp(orbe), raio: 0.16, on: () => J.etapa === 4 && J.caixa > 0.7, obj: orbe, agir: m => { pegar(m, orbe); etapa(5); falar('Está morna e pulsa como um coração.', 5); } },
  { pos: () => wp(encaixe), raio: 0.2, on: () => J.etapa === 5, obj: null, encosta: () => orbe, agir: () => abrirPorta() },
];
function largar(it) { for (const m of maos) if (m.item === it) { m.item = m.luz || null; m.luz = null; } }
function abrirCaixa() { if (J.etapa !== 3) return; largar(chave); caixa.attach(chave); chave.position.set(0, 0.07, 0.135); chave.rotation.set(0, 0, Math.PI / 2); som.caixa(); etapa(4); falar('A fechadura cedeu.', 4); }
function abrirPorta() { if (J.etapa !== 5) return; largar(orbe); encaixe.attach(orbe); orbe.position.set(0, 0, 0.02); som.achou(); som.porta(); etapa(6); outro.visible = tampao.visible = true; falar('A porta está se abrindo.', 5); }
function agir(mao) { const a = mao.foco; if (a && a.on()) { if (a.encosta && !temItem(a.encosta())) return; a.agir(mao); mao.tremer(0.5, 40); } }
function focar(mao) {
  let b = null, dm = 9; for (const a of alvos) { if (!a.on() || (a.encosta && !temItem(a.encosta()))) continue; const p = a.pos(); let d; if (mao.vr) d = mao.pos.distanceTo(p); else { d = ray.ray.distanceToPoint(p); if (p.clone().sub(ray.ray.origin).dot(ray.ray.direction) < 0) d = 9; } if (d < a.raio * (mao.vr ? 1 : 0.85) && d < dm) { b = a; dm = d; } }
  if (b && b !== mao.foco) { mao.tremer(0.15, 14); if (mao.vr && b.encosta) { mao.foco = b; return b.encosta() === mao.item ? agir(mao) : undefined; } } mao.foco = b;
}

// ───────── Tela: mouse e toque ─────────
const maoPC = novaMao(false), ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), vista = { yaw: 0, pitch: -0.12, fov: 66 }, cv = renderer.domElement; let arr = null; maoPC.ativa = true;
const mirar = e => mouse.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
addEventListener('pointermove', e => { mirar(e); if (arr) { arr.d += Math.abs(e.clientX - arr.x) + Math.abs(e.clientY - arr.y); if (arr.d > 8) { vista.yaw += (e.clientX - arr.x) * 0.0042; vista.pitch = clamp(vista.pitch + (e.clientY - arr.y) * 0.0036, -1.2, 1.1); } arr.x = e.clientX; arr.y = e.clientY; } });
cv.addEventListener('pointerdown', e => { ligarSom(); mirar(e); arr = { x: e.clientX, y: e.clientY, d: 0 }; });
addEventListener('pointerup', () => { if (arr && arr.d <= 8 && !renderer.xr.isPresenting) { atualizarPC(); focar(maoPC); agir(maoPC); } arr = null; });
addEventListener('wheel', e => { vista.fov = clamp(vista.fov + e.deltaY * 0.03, 26, 72); });
function atualizarPC() { camera.position.set(0.15, 1.6, 0.75); camera.rotation.set(vista.pitch, vista.yaw, 0, 'YXZ'); if (camera.fov !== vista.fov) { camera.fov = vista.fov; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(); ray.setFromCamera(mouse, camera); maoPC.dir.copy(ray.ray.direction); camera.localToWorld(maoPC.pos.set(0.16, -0.15, -0.42)); }

// ───────── Mãos no óculos ─────────
const espacoMao = i => {
  const m = novaMao(true), r = renderer.xr.getController(i), g = renderer.xr.getControllerGrip(i); m.raio = r; m.punho = g; m.ativa = false; let bt = false;
  const luva = malha([peca(bola(0.034).scale(0.9, 0.62, 1.15), 0x2f3b3a, 0, 0, 0), ...[-1, 0, 1].map(k => peca(new THREE.CapsuleGeometry(0.0095, 0.026, 4, 8), 0x2f3b3a, k * 0.018, 0.002, -0.043, Math.PI / 2)), peca(cil(0.027, 0.031, 0.03), LATAO, 0, 0, 0.044, Math.PI / 2)]); g.add(luva); m.luva = luva;
  const linha = new THREE.Mesh(cil(0.0015, 0.0015, 1, 6).rotateX(Math.PI / 2).translate(0, 0, -0.5), new THREE.MeshBasicMaterial({ color: 0x7ff0d0, transparent: true, opacity: 0.6 })); linha.visible = false; r.add(linha); m.linha = linha;
  r.addEventListener('connected', e => { m.src = e.data; m.ativa = true; }); r.addEventListener('disconnected', () => { m.src = null; m.ativa = false; m.arrasta = null; });
  r.addEventListener('selectstart', () => { ligarSom(); agir(m); }); r.addEventListener('squeezestart', () => { ligarSom(); if (J.fase === 'preparo') iniciarArraste(m); else agir(m); }); r.addEventListener('squeezeend', () => { if (m.arrasta === caixa) porCaixa(caixa.position.clone(), caixa.userData.mesa); m.arrasta = null; });
  m.tremer = (f, ms) => { try { m.src?.gamepad?.hapticActuators?.[0]?.pulse(f, ms); } catch {} };
  m.botoes = () => { const b = !!m.src?.gamepad?.buttons[4]?.pressed; if (b && !bt) { if (J.fase === 'preparo') { distribuir(); som.clique(); } else if (J.fase === 'jogo') { falar(DICAS[J.etapa](), 9); som.clique(); } } bt = b; }; scene.add(r, g); return m;
};
const maosVR = [espacoMao(0), espacoMao(1)], maos = [maoPC, ...maosVR];
const rr = new THREE.Ray(), pq = V();
function iniciarArraste(m) { rr.set(m.raio.getWorldPosition(V()), m.dir); let b = null, dm = 0.5; for (const [o, dy] of [[cofre, 0], [porta, 1], [caixa, 0.06]]) { const d = rr.distanceToPoint(pq.copy(o.position).setY(o.position.y + dy)); const lim = o === porta ? 0.75 : 0.42; if (d < lim && d / lim < dm * 2) { b = o; dm = d / lim / 2; } } m.arrasta = b; if (b) { m.tremer(0.5, 40); som.pegar(); } }
const plano = new THREE.Plane();
function arrastar(m) {
  rr.set(m.raio.getWorldPosition(V()), m.dir); const o = m.arrasta;
  if (o === caixa) { let b = null, dm = 9; for (const t of mesas) if (rr.intersectPlane(plano.setFromNormalAndCoplanarPoint(CIMA, t.c), pq) && naMesa(t, pq) && pq.distanceTo(rr.origin) < dm) { dm = pq.distanceTo(rr.origin); b = { p: pq.clone(), t }; } if (!b && rr.intersectPlane(plano.set(CIMA, 0), pq) && pq.distanceTo(rr.origin) < 5) b = { p: pq.clone().setY(0.85) }; if (b) porCaixa(b.p, b.t); return; }
  let b = null, dm = 12; const l = o === porta ? 0.62 : 0.25; for (const w of paredes) { if (m.dir.dot(w.n) > -0.05 || !rr.intersectPlane(plano.setFromNormalAndCoplanarPoint(w.n, w.o), pq)) continue; const u = pq.clone().sub(w.o).dot(w.u), d = pq.distanceTo(rr.origin); if (u < w.a - 0.1 || u > w.b + 0.1 || d > dm) continue; dm = d; b = { w, u: clamp(u, w.a + l, Math.max(w.a + l, w.b - l)), y: pq.y }; }
  if (b) porNaParede(o, b.w, b.u, o === porta ? 0 : clamp(b.y, 0.6, 1.7));
}
function atualizarVR() {
  for (const m of maosVR) {
    if (!m.ativa) continue; m.raio.getWorldQuaternion(m.q); m.dir.set(0, 0, -1).applyQuaternion(m.q); m.punho.getWorldQuaternion(m.luva.quaternion).invert().multiply(m.q); m.punho.getWorldPosition(m.pos).addScaledVector(m.dir, 0.05); m.botoes();
    m.linha.visible = J.fase === 'preparo'; m.linha.scale.z = 3; if (m.arrasta) arrastar(m);
    if (botao.visible && m.pos.distanceTo(wp(botao)) < 0.07) { if (!m.tocou) { m.tocou = true; alvos[0].agir(m); m.tremer(0.6, 50); } } else m.tocou = false;
  }
}

// ───────── Entrada ─────────
(async () => { try { $('ar').hidden = !(await navigator.xr?.isSessionSupported('immersive-ar')); } catch {} if (!$('ar').hidden) $('texto').textContent = 'Uma porta de pedra apareceu na parede do seu quarto. Descubra como abri-la. Afaste cadeiras e objetos do caminho antes de começar.'; })();
let busca = 0, pediu = false, deslocado = new THREE.Matrix4();
$('ar').onclick = async () => {
  ligarSom(); let s; try { s = await navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['local-floor'], optionalFeatures: ['plane-detection'] }); } catch (e) { console.error(e); $('texto').textContent = 'O óculos não abriu o jogo. Confira se o navegador tem permissão para realidade mista e tente de novo.'; return; }
  if (quartoVirtual) { mundo.remove(quartoVirtual); quartoVirtual = null; } $('capa').hidden = true; $('dica').hidden = true; J.fase = 'procura'; busca = 0; pediu = false; mundo.visible = false; deslocado.identity(); await renderer.xr.setSession(s); falar('Procurando as paredes do seu quarto.', 60);
  // Se o jogador recentrar a vista, os objetos continuam presos ao quarto.
  const base = renderer.xr.getReferenceSpace(); base.addEventListener('reset', e => { if (!e.transform) return; deslocado.premultiply(new THREE.Matrix4().fromArray(e.transform.inverse.matrix)); const p = V(), q = new THREE.Quaternion(); deslocado.decompose(p, q, V()); renderer.xr.setReferenceSpace(base.getOffsetReferenceSpace(new XRRigidTransform({ x: p.x, y: p.y, z: p.z }, { x: q.x, y: q.y, z: q.z, w: q.w }))); });
};
$('pc').onclick = () => { ligarSom(); $('capa').hidden = true; mundo.visible = true; atualizarPC(); criarQuartoVirtual(); preparar(); };
$('dica').onclick = () => falar(DICAS[J.etapa](), 9);
renderer.xr.addEventListener('sessionend', () => { J.fase = 'capa'; J.escuro = 0; $('capa').hidden = false; legM.visible = false; botao.visible = false; $('fala').textContent = ''; for (const m of maos) { m.item = m.luz = m.arrasta = null; } redimensionar(); });
function procurar(dt, frame) {
  busca += dt; const achou = frame && lerPlanos(frame, renderer.xr.getReferenceSpace());
  if (achou && busca > 1.5) return pronto(); if (busca < 4) return;
  const s = renderer.xr.getSession(); if (!pediu && s?.initiateRoomCapture) { pediu = true; busca = -8; falar('Preciso conhecer o seu quarto. Siga o mapeamento do óculos.', 60); s.initiateRoomCapture().then(() => { busca = -3; }).catch(() => { busca = 4; }); return; }
  const c = cabeca(), f = frenteCab(); quartoFalso(c.x, c.z, 3.4, 3.4, 2.5, Math.atan2(-f.x, -f.z)); pronto();
}
function pronto() { mundo.visible = true; preparar(); }

// ───────── Laço ─────────
let relogio = 0; const c0 = V(), alvoLeg = V(), pf = V(), O = new THREE.Object3D(), dirMarca = V(), mAnda = V();
function posLanterna() { const m = maos.find(m => m.item === lanterna || m.luz === lanterna); if (!m) return null; lanterna.position.copy(m.pos); if (m.vr) lanterna.quaternion.copy(m.q); else { let d = 6; for (const w of paredes) if (ray.ray.direction.dot(w.n) < 0 && ray.ray.intersectPlane(plano.setFromNormalAndCoplanarPoint(w.n, w.o), pq)) d = Math.min(d, pq.distanceTo(ray.ray.origin)); lanterna.lookAt(pq.copy(m.pos).multiplyScalar(2).sub(ray.ray.at(d, V()))); } lanterna.updateMatrixWorld(true); return m; }
function passo(dt, frame) {
  relogio += dt; const vr = renderer.xr.isPresenting; if (vr) atualizarVR(); else atualizarPC(); camera.getWorldPosition(c0);
  if (J.fase === 'procura') procurar(dt, frame); if (J.fase === 'capa' || J.fase === 'procura') { escuro.visible = false; legenda(dt, vr); return; }
  for (const m of vr ? maosVR : [maoPC]) if (m.ativa) focar(m); cv.style.cursor = maoPC.foco && (!maoPC.foco.encosta || temItem(maoPC.foco.encosta())) ? 'pointer' : 'grab';
  // destaque do que a mão alcança
  for (const a of alvos) if (a.obj) { a.k = lerp(a.k || 0, maos.some(m => m.foco === a) ? 1 : 0, 1 - Math.exp(-dt * 16)); a.obj.scale.setScalar(1 + a.k * 0.12); }
  if (J.fase === 'jogo') { J.tempo += dt; J.parado += dt; if (J.parado > 75) { J.parado = 20; falar(DICAS[J.etapa](), 9); } } ambiente(dt);
  // animações
  if (J.etapa >= 2) J.cofre = Math.min(1, J.cofre + dt / 1.4); if (J.etapa >= 4) J.caixa = Math.min(1, J.caixa + dt / 1.3); if (J.etapa >= 6 && J.porta < 1) { J.porta = Math.min(1, J.porta + dt / 4.5); if (J.porta >= 1 && J.fase === 'jogo') terminar(); } animar();
  for (const d of discos) { d.gira = Math.max(0, d.gira - dt * 6); d.m.rotation.x = -Math.sin(d.gira * Math.PI) * 0.35; }
  // objetos soltos e na mão
  if (J.etapa <= 2) { chave.visible = J.etapa === 2; wp(cofre, 0, -0.045, 0.08); chave.position.copy(wp(cofre, 0, -0.03, 0.09)); chave.rotation.set(-Math.PI / 2, cofre.rotation.y, 0, 'YXZ'); }
  if (J.etapa <= 4) { orbe.visible = J.etapa === 4; orbe.position.copy(wp(caixa, 0, 0.06 + suave(J.caixa) * 0.13 + Math.sin(relogio * 2) * 0.006, 0)); }
  orbe.children[0].material.emissiveIntensity = 0.9 + Math.sin(relogio * 3.4) * 0.45; luzOrbe.intensity = J.etapa >= 4 && orbe.visible ? 0.9 + Math.sin(relogio * 3.4) * 0.25 : 0; if (J.etapa >= 4) orbe.rotation.y += dt * 0.7;
  for (const m of maos) if (m.item && m.item !== lanterna) { m.item.position.copy(m.vr ? m.pos : camera.localToWorld(V(-0.16, -0.14, -0.45))).addScaledVector(m.dir, m.vr ? 0.04 : 0); if (m.item === chave) { if (m.vr) chave.quaternion.copy(m.q); else chave.rotation.set(0, camera.rotation.y + 0.5, 0); } }
  // lanterna, escuridão e marcas
  const comLuz = posLanterna(), U = escuro.material.uniforms, alvoE = J.fase === 'jogo' ? (J.etapa >= 6 ? 0.42 : 0.8) : J.fase === 'fim' ? 0.35 : 0; J.escuro += (alvoE - J.escuro) * (1 - Math.exp(-dt * 0.9)); escuro.visible = J.escuro > 0.01; escuro.position.copy(c0); escuro.updateMatrixWorld();
  U.forca.value = quartoVirtual ? 0 : J.escuro; const claro = quartoVirtual ? 1 : 1.5; amb.intensity = claro * (1 - J.escuro * (quartoVirtual ? 0.6 : 0.74)); luzAlto.intensity = 1.2 * (1 - J.escuro * 0.9); U.luz.value = comLuz ? 1 : 0;
  if (comLuz) {
    feixe.getWorldPosition(pf); mAnda.set(0, 0, -1).applyQuaternion(lanterna.quaternion); rr.set(pf, mAnda); let dist = 4; for (const w of paredes) if (mAnda.dot(w.n) < -0.02 && rr.intersectPlane(plano.setFromNormalAndCoplanarPoint(w.n, w.o), pq)) dist = Math.min(dist, Math.max(0.2, pq.distanceTo(pf)));
    pq.copy(pf).addScaledVector(mAnda, dist); U.foco.value.copy(pq).sub(c0).normalize(); U.raio.value = Math.atan(Math.tan(0.36) * dist / Math.max(0.3, pq.distanceTo(c0)));
  }
  for (const k of marcas) {
    let alvo = 0; if (J.fase === 'jogo' && comLuz && J.etapa < 6) { dirMarca.copy(k.m.position).sub(pf).normalize(); alvo = 1 - smoothstep(Math.acos(clamp(dirMarca.dot(mAnda), -1, 1)), 0.18, 0.44); } else if (J.fase === 'preparo') alvo = 0;
    if (k.achada && J.etapa === 1) alvo = Math.max(alvo, 0.16); k.visto += (alvo - k.visto) * (1 - Math.exp(-dt * 5)); k.m.material.opacity = k.visto; k.m.visible = k.visto > 0.01;
    if (!k.achada && k.visto > 0.55) { k.achada = true; J.parado = 0; som.achou(); const n = marcas.filter(q => q.achada).length; falar(n === 1 ? 'Um símbolo e um número. Deve haver outros.' : n < 4 ? `${n} de 4 símbolos.` : 'Os quatro símbolos. A tampa da caixa mostra a ordem.', n === 4 ? 8 : 4); }
  }
  // o outro mundo
  if (outro.visible) {
    const a = relogio * 0.16; baleia.position.set(Math.cos(a) * 9, 2.6 + Math.sin(a * 2) * 0.9, -17 + Math.sin(a) * 5); baleia.rotation.set(0, -a - Math.PI / 2, Math.sin(a * 2) * 0.1); for (const { f, s } of nadadeiras) f.rotation.x = Math.sin(relogio * 1.3) * 0.35 * s; nadadeiras.cauda.rotation.z = Math.sin(relogio * 1.3) * 0.3; if (Math.floor(relogio / 13) !== Math.floor((relogio - dt) / 13)) som.baleia();
    mVagas.visible = J.porta > 0.5; if (mVagas.visible) { const o = wp(porta, 0, 1.1, 0.1); vagas.forEach((v, i) => { if (!v.t) v.p.copy(o).add(V(rnd(-0.3, 0.3), rnd(-0.6, 0.6), 0)); v.t += dt; const an = v.f + relogio * v.v; pq.set(c0.x + Math.cos(an) * v.r, v.h + Math.sin(relogio * 0.9 + v.f) * 0.2, c0.z + Math.sin(an) * v.r); v.p.lerp(pq, 1 - Math.exp(-dt * 0.5)); O.position.copy(v.p); O.scale.setScalar(0.6 + 0.6 * Math.abs(Math.sin(relogio * 1.6 + v.f * 3))); O.updateMatrix(); mVagas.setMatrixAt(i, O.matrix); }); mVagas.instanceMatrix.needsUpdate = true; }
  }
  if (J.fase === 'fim' && J.fimT > 0 && (J.fimT -= dt) <= 0) mostrarBotao('De novo');
  legenda(dt, vr);
}
function legenda(dt, vr) { if (J.avisoT > 0 && (J.avisoT -= dt) <= 0) falar(''); if (!vr || !legM.visible) return; const f = camera.getWorldDirection(alvoLeg).clone(); f.y = clamp(f.y, -0.5, 0.35) - 0.3; f.normalize(); alvoLeg.copy(c0).addScaledVector(f, 1.1); if (legM.userData.novo === undefined || legM.position.distanceTo(alvoLeg) > 2) legM.position.copy(alvoLeg); legM.userData.novo = 1; legM.position.lerp(alvoLeg, 1 - Math.exp(-dt * 3)); legM.lookAt(c0); }
function redimensionar() { if (renderer.xr.isPresenting) return; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); }
addEventListener('resize', redimensionar); redimensionar();
document.fonts?.load(FN(60)).then(() => { DIG.forEach((t, d) => { const x = t.image.getContext('2d'); x.fillStyle = '#efe3c4'; x.fillRect(0, 0, 96, 128); x.fillStyle = '#1d1a14'; x.font = FN(112); x.fillText(d, 48, 68); t.needsUpdate = true; }); if (ordem.length) marcas.forEach(desenharMarca); }).catch(() => {});
const rel = new THREE.Clock(); renderer.setAnimationLoop((t, frame) => { passo(Math.min(rel.getDelta(), 0.05), frame); renderer.render(scene, camera); });
if (local) window.jogo = { J, V, passo, renderer, scene, camera, vista, maos, maoPC, maosVR, alvos, discos, marcas, cofre, porta, caixa, lanterna, chave, orbe, encaixe, botao, wp, digitos: () => digitos, ordem: () => ordem, quarto: () => ({ paredes, vaos, mesas, quartoReal }), distribuir, desenhar: () => renderer.render(scene, camera) };
