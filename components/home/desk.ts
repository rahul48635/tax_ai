import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { rupees } from "@/lib/tax/fields";

// Builds the hero's 3D scene and moves it. Everything is plain three.js, with no React in it.

const INK = "#1b2a5c", SOFT = "#4f5d86", RULE = "#b7c5d8", STAMP = "#6a2fa0", MARKER = "#ffe45c";
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => x * x * (3 - 2 * x);
const go = (t: number, from: number, to: number) => ease(clamp((t - from) / (to - from)));
const mix = (a: number, b: number, x: number) => a + (b - a) * x;

const W = 3.9, H = 5.05; // the form, with 100 drawing units to one unit of the scene
const ROWS: [y: number, label: string, amount: number][] = [
  [110, "Gross salary", 1450000], [139, "Interest and dividends", 33500],
  [262, "New regime tax", 85570], [291, "Old regime tax", 140310],
  [413, "Tax already deducted", 86200], [442, "Refund due", 630],
];
const MARKS: [x: number, y: number, title: string, note: string][] = [
  [282, 176, "Figures approved", "by you"], [282, 328, "New regime", "chosen by you"], [282, 477, "Form approved", "by you"],
];
const onForm = (x: number, y: number, z: number) => new THREE.Vector3(x / 100 - W / 2, H / 2 - y / 100, z);

function write(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, weight: number, color = INK, align: CanvasTextAlign = "left") {
  ctx.font = `${weight} ${size}px "Anek Latin Variable", system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
}
function rule(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, color = INK, thick = 1.6) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, thick);
}

/** A sheet of paper with something drawn on it. It is drawn again only when `key` changes. */
function sheet(w: number, h: number, draw: (ctx: CanvasRenderingContext2D, key: string) => void, color = "#ffffff") {
  const sharp = 2.6;
  const canvas = Object.assign(document.createElement("canvas"), { width: Math.round(w * 100 * sharp), height: Math.round(h * 100 * sharp) });
  const ctx = canvas.getContext("2d")!;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const face = new THREE.MeshStandardMaterial({ map, roughness: 0.8, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: 0.07 });
  const edge = new THREE.MeshStandardMaterial({ color, roughness: 0.8 });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.035), [edge, edge, edge, edge, face, edge]);
  mesh.castShadow = mesh.receiveShadow = true;
  let last: string | null = null;
  const show = (key = "") => {
    if (key === last) return;
    last = key;
    ctx.setTransform(sharp, 0, 0, sharp, 0, 0);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w * 100, h * 100);
    draw(ctx, key);
    map.needsUpdate = true;
  };
  show();
  return { mesh, face, show };
}

function drawForm(ctx: CanvasRenderingContext2D, key: string) {
  const [filled, stamped] = key ? key.split("|").map((s) => s.split(",").map(Number)) : [[], [0]];
  write(ctx, "Your ITR-1, 2026-27", 18, 41, 27, 700);
  for (const y of [57, 209, 361]) rule(ctx, 0, y, 390);
  ([["Income", 84], ["Old or new regime", 236], ["Final form", 388]] as const).forEach(([title, y]) => write(ctx, title, 18, y, 21, 650));
  ROWS.forEach(([y, label, amount], i) => {
    const part = filled[i] ?? 0;
    if (part > 0 && Math.floor(i / 2) >= stamped[0]) { ctx.fillStyle = MARKER; ctx.fillRect(262, y - 20, 112, 26); }
    write(ctx, label, 18, y, 20, 500, SOFT);
    if (part > 0) write(ctx, rupees(amount * part), 370, y, 21, 650, INK, "right");
    if (i % 2 === 0) rule(ctx, 18, y + 8, 354, RULE, 1.2);
  });
  MARKS.slice(0, stamped[0]).forEach(([x, y, title, note]) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.07);
    ctx.lineWidth = 3.4;
    ctx.strokeStyle = STAMP;
    ctx.beginPath();
    ctx.roundRect(-92, -24, 184, 48, 6);
    ctx.stroke();
    write(ctx, title, 0, -1, 21, 750, STAMP, "center");
    write(ctx, note, 0, 16, 15, 550, STAMP, "center");
    ctx.restore();
  });
}

function solid(geometry: THREE.BufferGeometry, color: string, roughness = 0.5, metalness = 0) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness, metalness }));
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/** A rubber stamp that presses towards -z. */
function rubberStamp() {
  const profile = [[0, 0], [0.2, 0], [0.15, 0.14], [0.12, 0.34], [0.16, 0.52], [0.27, 0.68], [0.3, 0.86], [0.24, 1.02], [0.12, 1.1], [0, 1.12]].map(([x, y]) => new THREE.Vector2(x, y));
  const handle = solid(new THREE.LatheGeometry(new THREE.SplineCurve(profile).getPoints(48), 48), "#2a2b33", 0.22, 0.35);
  const mount = solid(new RoundedBoxGeometry(2.02, 0.22, 0.7, 4, 0.06), "#2a2b33", 0.28, 0.35);
  const rubber = solid(new RoundedBoxGeometry(1.95, 0.18, 0.64, 3, 0.03), "#8a45cc", 0.7);
  const collar = solid(new THREE.CylinderGeometry(0.25, 0.25, 0.07, 40), "#f4f4f6", 0.35);
  handle.position.y = 0.43;
  mount.position.y = 0.28;
  rubber.position.y = 0.09;
  collar.position.y = 0.42;
  const tool = new THREE.Group();
  tool.add(rubber, mount, collar, handle);
  return tool;
}

export function buildDesk() {
  const group = new THREE.Group();

  const lamp = new THREE.SpotLight("#ffffff", 3.5, 0, 0.42, 0.9, 0);
  lamp.position.set(-3, 6.4, 11);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024);
  lamp.shadow.radius = 7;
  lamp.shadow.blurSamples = 16;
  lamp.shadow.bias = -0.0006;
  lamp.shadow.camera.near = 4;
  lamp.shadow.camera.far = 26;
  const rim = new THREE.DirectionalLight("#c3a2ff", 3);
  rim.position.set(7, 4, -5);
  const front = new THREE.DirectionalLight("#ffffff", 0.35);
  front.position.set(5, 1, 9);
  group.add(lamp, lamp.target, rim, front, new THREE.AmbientLight("#ffffff", 0.1));

  const form = sheet(W, H, drawForm), blank = sheet(W, H, drawForm);
  const pad = new THREE.Group();
  pad.add(blank.mesh, form.mesh);
  pad.position.set(0.95, 0.42, 0);
  pad.rotation.set(-0.12, -0.3, 0.015, "YXZ");
  const tool = rubberStamp(), arm = new THREE.Group();
  arm.add(tool);
  arm.rotation.z = 0.07;
  pad.add(arm);
  group.add(pad);

  const papers = ["Form 16", "AIS", "Form 26AS"].map((title, i) => {
    const paper = sheet(1.5, 1.95, (ctx) => {
      write(ctx, title, 13, 33, 25, 700);
      rule(ctx, 13, 45, 124);
      [62, 78, 94, 134, 150, 166].forEach((y, n) => rule(ctx, 13, y, [110, 92, 118, 100, 116, 74][n], RULE, 6));
      ctx.fillStyle = MARKER;
      ctx.fillRect(9, 106, 132, 20);
      rule(ctx, 13, 113, 50, INK, 6);
      rule(ctx, 90, 113, 46, INK, 6);
    });
    paper.mesh.position.set([-2.2, -2.62, -2.02][i], [2.3, 0.35, -1.55][i], [-1.7, -1.1, -0.6][i]);
    paper.mesh.rotation.set(-0.06, [0.34, 0.28, 0.24][i], [0.08, -0.06, 0.06][i]);
    group.add(paper.mesh);
    return { ...paper, home: paper.mesh.position.clone() };
  });

  // Which paper each figure comes from, the line it goes to, and which round it belongs to.
  const flights = ([[0, 0, 0, 0.1], [1, 1, 0, 0.55], [2, 4, 6, 0.1]] as const).map(([paper, row, step, start]) => {
    const strip = sheet(1.12, 0.27, (ctx) => write(ctx, rupees(ROWS[row][2]), 56, 21, 21, 650, INK, "center"), MARKER);
    strip.face.emissiveIntensity = 0.5;
    group.add(strip.mesh);
    return { mesh: strip.mesh, paper, row, step, start, end: start + 1.05 };
  });

  const a = new THREE.Vector3(), b = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  const look = new THREE.Vector2();

  /** `step` counts fill, ask, stamp three times over, then 9 is done and 10 clears the desk. `t` is seconds into it. */
  function update(step: number, t: number, delta: number, pointer: THREE.Vector2) {
    look.lerp(pointer, 1 - Math.exp(-delta * 4));
    pad.rotation.y = -0.3 + look.x * 0.07;
    pad.rotation.x = -0.12 - look.y * 0.045;
    lamp.target.position.set(0.75 + look.x * 0.9, 0.35 + look.y * 0.7, 0);

    const round = Math.floor(Math.min(step, 8) / 3), part = step > 8 ? step : step % 3;
    const hit = part === 2 ? go(t, 0.02, 0.34) : 0;
    const landed = step >= 9 ? 3 : part === 2 && t > 0.33 ? round + 1 : round;
    const filled = ROWS.map((_, i) => {
      const mine = Math.floor(i / 2);
      if (step >= 9 || mine < round || (mine === round && part > 0)) return 1;
      if (mine > round) return 0;
      const flight = flights.find((f) => f.row === i);
      if (flight) return t >= flight.end ? 1 : 0;
      return Math.round(go(t, i === 5 ? 1.1 : 0.2 + (i - 2) * 0.25, i === 5 ? 1.7 : 1.3 + (i - 2) * 0.25) * 24) / 24;
    });
    const leaving = step === 10 ? go(t, 0, 0.95) : 0;
    form.show(step === 10 && leaving >= 1 ? "" : `${filled}|${landed}`);
    form.mesh.visible = leaving < 1;
    form.mesh.position.set(leaving * 0.8, leaving ** 2 * 7.5, 0.04 + Math.sin(leaving * Math.PI) * 1.6);
    form.mesh.rotation.x = -leaving * 0.9;

    // The stamp hovers over the next place that needs a yes, and comes down only when it gets one.
    const [x, y] = MARKS[round], before = MARKS[Math.max(0, round - 1)];
    const move = part === 0 && round > 0 ? go(t, 0.1, 0.9) : 1;
    const high = part === 2 ? (t < 0.34 ? 1 - hit ** 2 : go(t, 0.5, 1)) : 1;
    const away = step === 0 ? 1 - go(t, 0.9, 1.8) : step >= 9 ? go(t, 0, 0.8) : 0;
    const breathe = Math.sin(performance.now() / 620) * 0.045 * high;
    arm.position.copy(onForm(mix(before[0], x, move), mix(before[1], y, move), 0.08 + high * 0.72 + breathe + away * 2.6));
    arm.position.x += away * 4.6;
    arm.position.y += away * 1.4;
    tool.rotation.set(Math.PI / 2 - high * 0.85, 0, high * 0.12);

    group.updateMatrixWorld(true);
    papers.forEach((p, i) => {
      const f = flights[i], lifting = f.step === step ? Math.sin(clamp((t - f.start) / 0.8) * Math.PI) : 0;
      p.mesh.position.copy(p.home).z += lifting * 0.4;
      p.face.emissiveIntensity = 0.04 + lifting * 0.34;
    });
    for (const f of flights) {
      const p = f.step === step ? go(t, f.start, f.end) : 0;
      f.mesh.visible = p > 0 && p < 1;
      if (!f.mesh.visible) continue;
      papers[f.paper].mesh.localToWorld(a.set(0, -0.2, 0.05));
      pad.localToWorld(b.copy(onForm(318, ROWS[f.row][0] - 7, 0.12)));
      const arc = Math.sin(p * Math.PI);
      f.mesh.position.lerpVectors(a, b, p).add(new THREE.Vector3(0, arc * 0.5, arc * 2.2));
      f.mesh.quaternion.slerpQuaternions(papers[f.paper].mesh.getWorldQuaternion(qa), pad.getWorldQuaternion(qb), p);
      f.mesh.scale.setScalar(1 + arc * 0.4);
    }
  }

  function dispose() {
    group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      for (const m of [o.material].flat() as THREE.MeshStandardMaterial[]) { m.map?.dispose(); m.dispose(); }
    });
    lamp.dispose();
  }
  return { group, update, dispose };
}
