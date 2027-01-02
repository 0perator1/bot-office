import * as THREE from "three";
import { getLang, t as tr, type MessageKey } from "../i18n";
import { DAYLIGHT_PRESETS, type DaylightMode } from "./daylight";
import { MODULES, MODULE_SIZE, moduleCenter, officeBounds, TEAM, type OfficeModule } from "../team";
import { createAmenities, type AmenitiesHandles, type DashboardData } from "./amenities";
import { buildWorkplace } from "./workplaces";
import { buildKitchen } from "./kitchen";

export type { DashboardData };

function mat(color: number, opts: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.88,
    metalness: 0.02,
    flatShading: false,
    ...opts,
  });
}

function box(
  w: number,
  h: number,
  d: number,
  color: number,
  x: number,
  y: number,
  z: number,
  opts: Partial<THREE.MeshStandardMaterialParameters> = {},
) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, opts));
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/** Warm parquet texture */
function woodFloorTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#edd9b5";
  ctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 36) {
    const shade = 210 + ((y * 11) % 28);
    ctx.fillStyle = `rgb(${shade},${shade - 28},${shade - 70})`;
    ctx.fillRect(0, y, 512, 34);
    ctx.strokeStyle = "rgba(120,80,40,0.22)";
    ctx.beginPath();
    ctx.moveTo(0, y + 34);
    ctx.lineTo(512, y + 34);
    ctx.stroke();
    for (let x = y % 72 === 0 ? 0 : 36; x < 512; x += 72) {
      ctx.strokeStyle = "rgba(100,65,30,0.12)";
      ctx.strokeRect(x, y, 70, 32);
    }
  }
  const img = ctx.getImageData(0, 0, 512, 512);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = ((i * 17) % 13) - 6;
    img.data[i] = Math.min(255, Math.max(0, img.data[i] + n));
    img.data[i + 1] = Math.min(255, Math.max(0, img.data[i + 1] + n));
    img.data[i + 2] = Math.min(255, Math.max(0, img.data[i + 2] + n * 0.5));
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Canvas textures with language-dependent text: repainted in place (no new textures, no leaks). */
const labelTextures = new Set<THREE.CanvasTexture>();
const labelRepainters: Array<() => void> = [];
/** Text currently drawn per label texture (also exposed as `data-scene-labels` on the canvas for smoke checks). */
const drawnLabels = new Map<THREE.CanvasTexture, string>();

function registerLabel(tex: THREE.CanvasTexture, repaint: () => void) {
  labelTextures.add(tex);
  labelRepainters.push(repaint);
  repaint();
}

function carpetLabel(getText: () => string, free = false): THREE.Mesh {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  registerLabel(tex, () => {
    ctx.clearRect(0, 0, 512, 128);
    ctx.fillStyle = free ? "rgba(60,70,80,0.55)" : "rgba(30,35,40,0.62)";
    ctx.font = "700 48px Segoe UI, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const text = getText().toUpperCase();
    drawnLabels.set(tex, text);
    ctx.fillText(text, 256, 64);
    tex.needsUpdate = true;
  });
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(MODULE_SIZE * 0.72, MODULE_SIZE * 0.18),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
  );
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

/** Round dark-green crown in terracotta pot */
function plant(x: number, z: number, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16 * scale, 0.2 * scale, 0.22 * scale, 12),
    mat(0xc4784a, { roughness: 0.75 }),
  );
  pot.position.y = 0.11 * scale;
  pot.castShadow = true;
  g.add(pot);
  const crown = new THREE.Mesh(
    new THREE.SphereGeometry(0.32 * scale, 16, 12),
    mat(0x3d7a45, { roughness: 0.8 }),
  );
  crown.position.y = 0.48 * scale;
  crown.scale.set(1, 1.05, 1);
  crown.castShadow = true;
  g.add(crown);
  g.position.set(x, 0, z);
  return g;
}

function chair(x: number, z: number, rotY = 0): THREE.Group {
  const g = new THREE.Group();
  g.add(box(0.38, 0.05, 0.38, 0x1f2937, 0, 0.42, 0));
  g.add(box(0.38, 0.42, 0.05, 0x111827, 0, 0.65, -0.16));
  for (const [lx, lz] of [
    [-0.13, -0.13],
    [0.13, -0.13],
    [-0.13, 0.13],
    [0.13, 0.13],
  ] as [number, number][]) {
    g.add(box(0.035, 0.4, 0.035, 0x374151, lx, 0.2, lz));
  }
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  return g;
}

function deskWithMonitor(x: number, z: number, rotY = 0): THREE.Group {
  const g = new THREE.Group();
  g.add(box(1.25, 0.05, 0.62, 0xf8fafc, 0, 0.72, 0, { roughness: 0.55 }));
  for (const [lx, lz] of [
    [-0.52, -0.24],
    [0.52, -0.24],
    [-0.52, 0.24],
    [0.52, 0.24],
  ] as [number, number][]) {
    g.add(box(0.05, 0.72, 0.05, 0xe2e8f0, lx, 0.36, lz));
  }
  g.add(box(0.52, 0.36, 0.04, 0x1e293b, 0, 1.05, -0.22));
  g.add(
    box(0.44, 0.28, 0.02, 0x0f172a, 0, 1.05, -0.19, {
      emissive: 0x111827,
      emissiveIntensity: 0.35,
    }),
  );
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  return g;
}

function serverRack(x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.add(box(0.55, 1.55, 0.45, 0x1e293b, 0, 0.78, 0));
  for (let i = 0; i < 6; i++) {
    g.add(
      box(0.48, 0.06, 0.02, 0x22c55e, 0, 0.35 + i * 0.2, 0.23, {
        emissive: 0x16a34a,
        emissiveIntensity: 0.55,
      }),
    );
  }
  g.position.set(x, 0, z);
  return g;
}

function glassPanel(w: number, h: number, d: number, x: number, y: number, z: number): THREE.Mesh {
  return box(w, h, d, 0xb8d4ea, x, y, z, {
    transparent: true,
    opacity: 0.32,
    roughness: 0.12,
    metalness: 0.12,
    depthWrite: false,
  });
}

function sofa(x: number, z: number, rotY = 0): THREE.Group {
  const g = new THREE.Group();
  g.add(box(1.5, 0.35, 0.7, 0x3b82f6, 0, 0.28, 0));
  g.add(box(1.5, 0.45, 0.18, 0x2563eb, 0, 0.55, -0.26));
  g.add(box(0.18, 0.35, 0.7, 0x2563eb, -0.66, 0.4, 0));
  g.add(box(0.18, 0.35, 0.7, 0x2563eb, 0.66, 0.4, 0));
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  return g;
}

function pouf(x: number, z: number, color = 0xef4444): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 0.45), mat(color, { roughness: 0.85 }));
  m.position.set(x, 0.18, z);
  m.castShadow = true;
  return m;
}

function roundTable(x: number, z: number, r = 0.7): THREE.Group {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.05, 24), mat(0xf8fafc, { roughness: 0.5 }));
  top.position.y = 0.72;
  top.castShadow = true;
  g.add(top);
  g.add(box(0.1, 0.7, 0.1, 0xe2e8f0, 0, 0.35, 0));
  g.position.set(x, 0, z);
  return g;
}

function whiteboard(x: number, z: number, rotY = 0): THREE.Group {
  const g = new THREE.Group();
  g.add(box(1.1, 1.4, 0.08, 0xf1f5f9, 0, 1.0, 0));
  g.add(box(1.15, 0.08, 0.1, 0x94a3b8, 0, 0.28, 0));
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  return g;
}

function filingCabinet(x: number, z: number, color = 0x6b7c4a): THREE.Group {
  const g = new THREE.Group();
  g.add(box(0.7, 1.2, 0.45, color, 0, 0.6, 0));
  for (let i = 0; i < 3; i++) {
    g.add(box(0.55, 0.04, 0.02, 0x4a5635, 0, 0.35 + i * 0.28, 0.23));
  }
  g.position.set(x, 0, z);
  return g;
}

function woodCabinet(x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.add(box(0.9, 1.0, 0.4, 0xa67c52, 0, 0.5, 0, { roughness: 0.7 }));
  g.add(box(0.02, 0.7, 0.02, 0x78716c, -0.2, 0.55, 0.21));
  g.add(box(0.02, 0.7, 0.02, 0x78716c, 0.2, 0.55, 0.21));
  g.position.set(x, 0, z);
  return g;
}

function buildModuleDecor(
  scene: THREE.Scene,
  mod: OfficeModule,
  dash: { canvas: HTMLCanvasElement; tex: THREE.CanvasTexture } | undefined,
  sinks: {
    serverLights: THREE.Mesh[];
    researchScreens: THREE.Mesh[];
    animators: Array<(t: number) => void>;
  },
) {
  const c = moduleCenter(mod);
  const half = MODULE_SIZE * 0.35;
  const member = TEAM.find((t) => t.moduleId === mod.id);

  // Bot workplaces: theme furniture replaces generic desks
  if (member) {
    if (mod.kind === "glass") {
      scene.add(glassPanel(MODULE_SIZE * 0.92, 1.7, 0.06, c.x, 1.0, c.z + half + 0.15));
      scene.add(glassPanel(0.06, 1.7, MODULE_SIZE * 0.7, c.x + half + 0.1, 1.0, c.z));
    }
    const wp = buildWorkplace(member.theme, c.x, c.z);
    scene.add(wp.root);
    sinks.serverLights.push(...wp.serverLights);
    sinks.researchScreens.push(...wp.screens);
    sinks.animators.push(...wp.animators);
    scene.add(plant(c.x + (mod.col % 2 === 0 ? 1.2 : -1.2), c.z - 1.05, 0.7));
    return;
  }

  if (mod.kind === "hq") {
    scene.add(deskWithMonitor(c.x - 0.5, c.z + 0.3, 0));
    scene.add(chair(c.x - 0.5, c.z + 0.9, Math.PI));
    if (dash) {
      const panel = box(2.2, 1.3, 0.08, 0x1e293b, 0, 1.4, 0);
      const screen = new THREE.Mesh(
        new THREE.PlaneGeometry(2.0, 1.15),
        new THREE.MeshBasicMaterial({ map: dash.tex, toneMapped: false }),
      );
      screen.position.set(0, 1.4, 0.05);
      const grp = new THREE.Group();
      grp.add(panel);
      grp.add(screen);
      grp.position.set(c.x + 0.3, 0, c.z - half - 0.05);
      scene.add(grp);
    }
    const rack = serverRack(c.x - 1.35, c.z - 0.85);
    scene.add(rack);
    for (const led of rack.children) {
      if ((led as THREE.Mesh).isMesh && (led as THREE.Mesh).position.z > 0.2)
        sinks.serverLights.push(led as THREE.Mesh);
    }
    scene.add(plant(c.x + 1.2, c.z + 1.0, 0.75));
  } else if (mod.kind === "meeting") {
    scene.add(roundTable(c.x, c.z, 0.75));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      scene.add(chair(c.x + Math.cos(a) * 1.05, c.z + Math.sin(a) * 1.05, a + Math.PI));
    }
    scene.add(whiteboard(c.x - 1.0, c.z - 1.45, 0));
    scene.add(woodCabinet(c.x + 1.15, c.z - 1.35));
    scene.add(plant(c.x + 1.5, c.z + 1.2, 0.8));
  } else if (mod.kind === "kitchen") {
    const kit = buildKitchen(c.x, c.z);
    scene.add(kit.root);
    sinks.animators.push(...kit.animators);
  } else if (mod.kind === "lounge") {
    if (mod.id === "lounge-l") {
      scene.add(sofa(c.x + 0.3, c.z + 0.2, 0.15));
      scene.add(pouf(c.x + 1.3, c.z + 0.9, 0xef4444));
      scene.add(pouf(c.x - 0.5, c.z + 1.0, 0xdc2626));
      scene.add(roundTable(c.x + 0.5, c.z + 1.15, 0.35));
      scene.add(plant(c.x - 1.2, c.z - 1.0, 0.9));
      scene.add(plant(c.x + MODULE_SIZE - 0.3, c.z - 0.9, 0.85));
    } else {
      scene.add(filingCabinet(c.x + 0.9, c.z - 0.8));
      scene.add(plant(c.x + 1.2, c.z + 1.0, 0.8));
    }
  } else if (mod.kind === "free") {
    scene.add(box(1.0, 0.04, 0.5, 0xe2e8f0, c.x, 0.7, c.z, { transparent: true, opacity: 0.55 }));
    scene.add(plant(c.x + 1.0, c.z - 0.9, 0.65));
  }
}

export interface OfficeHandles {
  scene: THREE.Scene;
  camera: THREE.OrthographicCamera;
  renderer: THREE.WebGLRenderer;
  researchScreens: THREE.Mesh[];
  serverLights: THREE.Mesh[];
  amenities: AmenitiesHandles;
  setUsageTexture: (pct: number | null) => void;
  setDaylight: (mode: DaylightMode) => void;
  setDashboard: (data: DashboardData) => void;
  /** Repaint all language-dependent canvas labels (room names, wall plaque, dashboard). */
  refreshLabels: () => void;
  /** Smoothly pan & zoom the orthographic camera toward a world spot (no-op under reduced motion). */
  focusOn: (target: { x: number; z: number } | null) => void;
  resize: () => void;
  render: () => void;
  dispose: () => void;
  tick: (dt: number, now: number) => void;
}

/** Neutral wall plaque with a short text label (no third-party marks). */
function addWallPlaque(
  scene: THREE.Scene,
  getLabel: () => string,
  opts: { x: number; y: number; z: number; w: number; h: number },
) {
  const plate = box(opts.w + 0.08, opts.h + 0.08, 0.04, 0xd8dde4, opts.x, opts.y, opts.z - 0.01, {
    roughness: 0.55,
    metalness: 0.08,
  });
  scene.add(plate);
  const c = document.createElement("canvas");
  const vertical = opts.h > opts.w;
  c.width = vertical ? 256 : 512;
  c.height = vertical ? 512 : 256;
  const ctx = c.getContext("2d")!;
  const tex = new THREE.CanvasTexture(c);
  registerLabel(tex, () => {
    const label = getLabel();
    drawnLabels.set(tex, label);
    ctx.fillStyle = "#eef1f5";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = "#3a4450";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (vertical) {
      ctx.font = "700 72px Segoe UI, system-ui, sans-serif";
      const letters = label.split("");
      const step = c.height / (letters.length + 1);
      letters.forEach((ch, i) => ctx.fillText(ch, c.width / 2, step * (i + 1)));
    } else {
      ctx.font = "700 96px Segoe UI, system-ui, sans-serif";
      ctx.fillText(label, c.width / 2, c.height / 2);
    }
    tex.needsUpdate = true;
  });
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(opts.w, opts.h),
    new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, depthWrite: false }),
  );
  mesh.position.set(opts.x, opts.y, opts.z + 0.012);
  scene.add(mesh);
}

export function createOffice(canvas: HTMLCanvasElement): OfficeHandles {
  labelRepainters.length = 0;
  labelTextures.clear();
  drawnLabels.clear();
  const bounds = officeBounds();
  const plateW = bounds.maxX - bounds.minX;
  const plateD = bounds.maxZ - bounds.minZ;
  const cx0 = (bounds.minX + bounds.maxX) / 2;
  const cz0 = (bounds.minZ + bounds.maxZ) / 2;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0e13);

  // Classic isometric ~35° elevation, 45° azimuth
  const camera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 80);
  const _isoDir = new THREE.Vector3();
  const camDefaultLook = new THREE.Vector3(cx0, 0.25, cz0);
  const camLookCurrent = camDefaultLook.clone();
  const camLookGoal = camDefaultLook.clone();
  let camZoomCurrent = 1;
  let camZoomGoal = 1;
  const FOCUS_ZOOM = 1.65;

  function applyCameraPose(look: THREE.Vector3, zoom: number) {
    _isoDir.set(1, 1.0, 1).normalize().multiplyScalar(28);
    camera.position.set(look.x + _isoDir.x, look.y - 0.25 + _isoDir.y, look.z + _isoDir.z);
    camera.lookAt(look.x, look.y, look.z);
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
  }

  function placeCamera() {
    applyCameraPose(camDefaultLook, 1);
  }

  function focusOn(target: { x: number; z: number } | null) {
    const reduce =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      camLookGoal.copy(camDefaultLook);
      camLookCurrent.copy(camDefaultLook);
      camZoomGoal = 1;
      camZoomCurrent = 1;
      applyCameraPose(camLookCurrent, camZoomCurrent);
      return;
    }
    if (target) {
      camLookGoal.set(target.x, 0.45, target.z);
      camZoomGoal = FOCUS_ZOOM;
    } else {
      camLookGoal.copy(camDefaultLook);
      camZoomGoal = 1;
    }
  }
  placeCamera();

  const lowDetail =
    typeof window.matchMedia === "function" && window.matchMedia("(max-width: 900px)").matches;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !lowDetail,
    powerPreference: "high-performance",
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = !lowDetail;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  // Bright friendly daylight
  const hemi = new THREE.HemisphereLight(0xfff7ea, 0xc5cdd6, 0.85);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1d6, 1.15);
  sun.position.set(8, 16, 6);
  sun.castShadow = !lowDetail;
  sun.shadow.mapSize.set(lowDetail ? 512 : 2048, lowDetail ? 512 : 2048);
  sun.shadow.camera.left = -18;
  sun.shadow.camera.right = 18;
  sun.shadow.camera.top = 18;
  sun.shadow.camera.bottom = -18;
  sun.shadow.bias = -0.0003;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xdbeafe, 0.35);
  fill.position.set(-6, 8, -4);
  scene.add(fill);
  const ambient = new THREE.AmbientLight(0xffffff, 0.28);
  scene.add(ambient);

  function setDaylight(mode: DaylightMode) {
    const p = DAYLIGHT_PRESETS[mode];
    (scene.background as THREE.Color).setHex(p.background);
    hemi.color.setHex(p.hemiSky);
    hemi.groundColor.setHex(p.hemiGround);
    hemi.intensity = p.hemi;
    sun.color.setHex(p.sunColor);
    sun.intensity = p.sun;
    fill.intensity = p.fill;
    ambient.intensity = p.ambient;
    renderer.toneMappingExposure = p.exposure;
  }

  // Thick dark-brown floor plate edge
  const edge = box(plateW + 0.35, 0.28, plateD + 0.35, 0x4a3424, cx0, -0.08, cz0, {
    roughness: 0.92,
  });
  edge.receiveShadow = true;
  scene.add(edge);

  // Wood parquet
  const floor = box(plateW - 0.2, 0.08, plateD - 0.2, 0xffffff, cx0, 0.02, cz0, {
    roughness: 0.78,
    metalness: 0.02,
  });
  floor.receiveShadow = true;
  const floorMat = floor.material as THREE.MeshStandardMaterial;
  floorMat.map = woodFloorTexture();
  scene.add(floor);

  // Two light-gray walls (back + left) with windows — open front
  const wallH = 2.6;
  const wallBack = box(plateW - 0.1, wallH, 0.18, 0xe8eaed, cx0, wallH / 2, bounds.minZ + 0.05);
  wallBack.receiveShadow = true;
  scene.add(wallBack);
  const wallLeft = box(0.18, wallH, plateD - 0.1, 0xe4e6ea, bounds.minX + 0.05, wallH / 2, cz0);
  wallLeft.receiveShadow = true;
  scene.add(wallLeft);

  // Window panes (bright sky)
  const skyMat = new THREE.MeshBasicMaterial({ color: 0xd6e8f8 });
  const nBack = 4;
  for (let i = 0; i < nBack; i++) {
    const wx = bounds.minX + 1.5 + i * ((plateW - 3) / Math.max(1, nBack - 1));
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.35), skyMat);
    pane.position.set(wx, 1.7, bounds.minZ + 0.16);
    scene.add(pane);
  }
  for (let i = 0; i < 3; i++) {
    const wz = bounds.minZ + 1.8 + i * ((plateD - 3.5) / 2);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.35), skyMat);
    pane.rotation.y = Math.PI / 2;
    pane.position.set(bounds.minX + 0.16, 1.7, wz);
    scene.add(pane);
  }

  // Neutral wall plaques on the back wall (between windows)
  {
    const zLogo = bounds.minZ + 0.155;
    // Between window 0 and 1, above Atelier/HQ
    addWallPlaque(scene, () => "TEAM", {
      x: -5.05,
      y: 1.55,
      z: zLogo,
      w: 0.78,
      h: 1.05,
    });
    // Between window 2 and 3, above the workshop / kitchen side
    addWallPlaque(scene, () => tr("scene.plaqueOffice"), {
      x: 5.15,
      y: 1.7,
      z: zLogo,
      w: 1.85,
      h: 0.36,
    });
  }

  // Carpets + labels (kitchen uses its own tile floor)
  for (const mod of MODULES) {
    const c = moduleCenter(mod);
    if (mod.kind !== "kitchen") {
      const carpet = box(MODULE_SIZE * 0.94, 0.025, MODULE_SIZE * 0.94, mod.carpet, c.x, 0.06, c.z, {
        roughness: 0.96,
        metalness: 0,
      });
      carpet.receiveShadow = true;
      scene.add(carpet);
    }
    if (mod.id !== "lounge-r") {
      const roomKey = `room.${mod.id}` as MessageKey;
      const label = carpetLabel(() => tr(roomKey), mod.kind === "free");
      label.position.set(c.x, 0.085, c.z + MODULE_SIZE * 0.28);
      scene.add(label);
    }
  }

  // Dashboard texture for HQ wall
  const dashCanvas = document.createElement("canvas");
  dashCanvas.width = 1024;
  dashCanvas.height = 640;
  const dashTex = new THREE.CanvasTexture(dashCanvas);
  dashTex.colorSpace = THREE.SRGBColorSpace;
  let lastDash: { pct: number | null; clock: string } = { pct: null, clock: "" };
  paintDash(dashCanvas, null, "");

  const researchScreens: THREE.Mesh[] = [];
  const serverLights: THREE.Mesh[] = [];
  const workplaceAnimators: Array<(t: number) => void> = [];

  for (const mod of MODULES) {
    buildModuleDecor(
      scene,
      mod,
      { canvas: dashCanvas, tex: dashTex },
      {
        serverLights,
        researchScreens,
        animators: workplaceAnimators,
      },
    );
  }

  // Perimeter plants
  scene.add(plant(bounds.minX + 1.2, bounds.maxZ - 1.0, 0.95));
  scene.add(plant(bounds.maxX - 1.2, bounds.maxZ - 1.1, 0.9));
  scene.add(plant(bounds.maxX - 1.4, bounds.minZ + 1.3, 0.8));

  if (lowDetail) {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
  }

  const amenities = createAmenities(scene, { lowDetail });

  function setUsageTexture(pct: number | null) {
    lastDash = { pct, clock: "" };
    paintDash(dashCanvas, pct, "");
    dashTex.needsUpdate = true;
  }

  function setDashboard(data: DashboardData) {
    amenities.setDashboard(data);
    lastDash = { pct: data.remainingPercent, clock: data.clockLabel };
    paintDash(dashCanvas, data.remainingPercent, data.clockLabel);
    dashTex.needsUpdate = true;
  }

  function publishLabels() {
    canvas.dataset.sceneLabels = [...drawnLabels.values()].join("|");
  }

  function refreshLabels() {
    for (const repaint of labelRepainters) repaint();
    publishLabels();
    paintDash(dashCanvas, lastDash.pct, lastDash.clock);
    dashTex.needsUpdate = true;
  }

  const fitBox = new THREE.Box3(
    new THREE.Vector3(bounds.minX, -0.2, bounds.minZ),
    new THREE.Vector3(bounds.maxX, 2.5, bounds.maxZ),
  );
  const _fitCorners: THREE.Vector3[] = [];
  for (let i = 0; i < 8; i++) {
    _fitCorners.push(
      new THREE.Vector3(
        i & 1 ? fitBox.max.x : fitBox.min.x,
        i & 2 ? fitBox.max.y : fitBox.min.y,
        i & 4 ? fitBox.max.z : fitBox.min.z,
      ),
    );
  }
  const _fitTmp = new THREE.Vector3();

  function resize() {
    const parent = canvas.parentElement || document.body;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const desktopFill =
      typeof window.matchMedia === "function" && window.matchMedia("(min-width: 1200px)").matches;

    placeCamera();
    camera.updateMatrixWorld(true);
    const inv = camera.matrixWorldInverse;
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity;
    for (const c of _fitCorners) {
      _fitTmp.copy(c).applyMatrix4(inv);
      if (_fitTmp.x < minX) minX = _fitTmp.x;
      if (_fitTmp.x > maxX) maxX = _fitTmp.x;
      if (_fitTmp.y < minY) minY = _fitTmp.y;
      if (_fitTmp.y > maxY) maxY = _fitTmp.y;
    }
    const contentW = Math.max(0.01, maxX - minX);
    const contentH = Math.max(0.01, maxY - minY);

    if (desktopFill) {
      // Desktop unchanged: fill stage from CSS grid
      parent.style.aspectRatio = "";
      parent.style.minHeight = "0";
      parent.style.height = "100%";
      parent.style.maxHeight = "";
    } else {
      // Mobile/tablet: tall card (~70vh), unlock aspect — room fills via cover zoom
      parent.style.aspectRatio = "unset";
      const vh = window.innerHeight || 800;
      const target = Math.round(Math.min(vh * 0.72, vh * 0.75));
      parent.style.height = `${Math.max(420, target)}px`;
      parent.style.minHeight = "420px";
      parent.style.maxHeight = "75vh";
    }

    const w = Math.max(1, parent.clientWidth);
    const h = Math.max(1, parent.clientHeight);
    const aspect = w / h;
    const cx = (minX + maxX) * 0.5;
    let cy = (minY + maxY) * 0.5;

    let halfW: number;
    let halfH: number;
    if (desktopFill) {
      // contain — full office visible (unchanged)
      const fill = 0.97;
      const margin = 1 / fill;
      halfW = contentW * 0.5 * margin;
      halfH = contentH * 0.5 * margin;
      if (halfW / halfH > aspect) halfH = halfW / aspect;
      else halfW = halfH * aspect;
      const bottomPad = halfH * 2 * 0.05;
      halfH += bottomPad * 0.5;
      cy += bottomPad * 0.5;
    } else {
      // cover — fill tall mobile card (slight side crop OK; room may look mildly portrait)
      // multiply (<1) zooms IN so content covers the viewport
      const coverZoom = 0.9;
      halfW = Math.min(contentW * 0.5, contentH * 0.5 * aspect) * coverZoom;
      halfH = halfW / aspect;
      // tiny bottom bias so Simulieren doesn't cover lounge bots
      cy += halfH * 0.02;
    }

    camera.left = cx - halfW;
    camera.right = cx + halfW;
    camera.top = cy + halfH;
    camera.bottom = cy - halfH;
    applyCameraPose(camLookCurrent, camZoomCurrent);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
  }

  function render() {
    renderer.render(scene, camera);
  }
  function dispose() {
    for (const tex of labelTextures) tex.dispose();
    labelTextures.clear();
    drawnLabels.clear();
    labelRepainters.length = 0;
    dashTex.dispose();
    renderer.dispose();
  }

  resize();
  publishLabels();
  return {
    scene,
    camera,
    renderer,
    researchScreens,
    serverLights,
    amenities,
    setUsageTexture,
    setDaylight,
    setDashboard,
    refreshLabels,
    focusOn,
    tick: (dt, now) => {
      amenities.tick(dt, now);
      const t = now / 1000;
      for (const a of workplaceAnimators) a(t);
      const alpha = 1 - Math.exp(-Math.min(0.1, dt) * 6);
      const movedLook = camLookCurrent.distanceToSquared(camLookGoal) > 1e-6;
      const movedZoom = Math.abs(camZoomCurrent - camZoomGoal) > 1e-4;
      if (movedLook || movedZoom) {
        camLookCurrent.lerp(camLookGoal, alpha);
        camZoomCurrent += (camZoomGoal - camZoomCurrent) * alpha;
        if (camLookCurrent.distanceToSquared(camLookGoal) <= 1e-6) camLookCurrent.copy(camLookGoal);
        if (Math.abs(camZoomCurrent - camZoomGoal) <= 1e-4) camZoomCurrent = camZoomGoal;
        applyCameraPose(camLookCurrent, camZoomCurrent);
      }
    },
    resize,
    render,
    dispose,
  };
}

function paintDash(canvas: HTMLCanvasElement, pct: number | null, clock: string) {
  const ctx = canvas.getContext("2d")!;
  const W = canvas.width,
    H = canvas.height;
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, W, H);
  // gauge
  const cx = 280,
    cy = 300,
    r = 140;
  ctx.strokeStyle = "#1e293b";
  ctx.lineWidth = 28;
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 2.25);
  ctx.stroke();
  const p = pct ?? 0;
  const col = p > 40 ? "#22c55e" : p > 15 ? "#eab308" : "#ef4444";
  ctx.strokeStyle = col;
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 0.75 + Math.PI * 1.5 * (p / 100));
  ctx.stroke();
  ctx.fillStyle = "#f8fafc";
  ctx.font = "800 72px Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(
    pct != null
      ? `${pct.toFixed(1).replace(".", getLang() === "de" ? "," : ".")}${getLang() === "de" ? " %" : "%"}`
      : "–",
    cx,
    cy + 20,
  );
  ctx.fillStyle = "#94a3b8";
  ctx.font = "600 28px Segoe UI, sans-serif";
  ctx.fillText(tr("scene.quota"), cx, cy + 60);
  // bars
  ctx.textAlign = "left";
  ctx.fillStyle = "#e2e8f0";
  ctx.font = "700 36px Segoe UI, sans-serif";
  ctx.fillText(tr("scene.statusTitle"), 520, 120);
  if (clock) {
    ctx.fillStyle = "#38bdf8";
    ctx.font = "700 48px Segoe UI, sans-serif";
    ctx.fillText(clock, 520, 200);
  }
  const bars = [
    { y: 280, c: "#22c55e", w: 0.7 },
    { y: 360, c: "#3b82f6", w: 0.45 },
    { y: 440, c: "#eab308", w: 0.3 },
  ];
  for (const b of bars) {
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(520, b.y, 420, 36);
    ctx.fillStyle = b.c;
    ctx.fillRect(520, b.y, 420 * b.w, 36);
  }
}

export function updateResearchScreens(_screens: THREE.Mesh[], _t: number) {}
export function blinkServers(lights: THREE.Mesh[], t: number) {
  const reduce =
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  lights.forEach((led, i) => {
    const m = led.material as THREE.MeshStandardMaterial;
    if (!m.emissive) return;
    m.emissiveIntensity = reduce ? 0.5 : 0.4 + Math.sin(t * 0.005 + i) * 0.3;
  });
}
