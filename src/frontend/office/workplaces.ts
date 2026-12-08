/**
 * Low-poly workplace themes — one set per bot, charming & small, no logos.
 */
import * as THREE from "three";
import type { WorkplaceTheme } from "../../shared/roster";

function mat(color: number, opts: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.88,
    metalness: 0.02,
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

export interface WorkplaceBuild {
  root: THREE.Group;
  /** LED strips / blink targets */
  serverLights: THREE.Mesh[];
  /** Monitor faces that can pulse */
  screens: THREE.Mesh[];
  /** Objects animated each frame (e.g. print head) */
  animators: Array<(t: number) => void>;
}

function emptyBuild(): WorkplaceBuild {
  return { root: new THREE.Group(), serverLights: [], screens: [], animators: [] };
}

function woodDesk(g: THREE.Group, w = 1.35, d = 0.7, y = 0.72, color = 0x8b5a2b) {
  g.add(box(w, 0.06, d, color, 0, y, 0, { roughness: 0.65 }));
  for (const [lx, lz] of [
    [-w * 0.42, -d * 0.38],
    [w * 0.42, -d * 0.38],
    [-w * 0.42, d * 0.38],
    [w * 0.42, d * 0.38],
  ] as [number, number][]) {
    g.add(box(0.06, y, 0.06, 0x6b4423, lx, y / 2, lz));
  }
}

function leatherChair(g: THREE.Group, x: number, z: number, rotY = Math.PI) {
  const c = new THREE.Group();
  c.add(box(0.48, 0.08, 0.48, 0x2c1810, 0, 0.48, 0));
  c.add(box(0.48, 0.55, 0.08, 0x3b2418, 0, 0.8, -0.2));
  c.add(box(0.08, 0.35, 0.4, 0x2c1810, -0.22, 0.7, 0));
  c.add(box(0.08, 0.35, 0.4, 0x2c1810, 0.22, 0.7, 0));
  for (const [lx, lz] of [
    [-0.16, -0.16],
    [0.16, -0.16],
    [-0.16, 0.16],
    [0.16, 0.16],
  ] as [number, number][]) {
    c.add(box(0.04, 0.45, 0.04, 0x1a1a1a, lx, 0.22, lz));
  }
  // base
  c.add(box(0.35, 0.04, 0.35, 0x374151, 0, 0.08, 0));
  c.position.set(x, 0, z);
  c.rotation.y = rotY;
  g.add(c);
}

function monitor(g: THREE.Group, x: number, y: number, z: number, w = 0.55, h = 0.38, out?: THREE.Mesh[]) {
  g.add(box(w + 0.04, h + 0.04, 0.04, 0x1e293b, x, y, z));
  const screen = box(w, h, 0.02, 0x0f172a, x, y, z + 0.025, {
    emissive: 0x1e3a5f,
    emissiveIntensity: 0.45,
  });
  g.add(screen);
  out?.push(screen);
  g.add(box(0.08, 0.12, 0.08, 0x64748b, x, y - h * 0.5 - 0.08, z));
  g.add(box(0.22, 0.03, 0.14, 0x475569, x, y - h * 0.5 - 0.14, z + 0.02));
}

function teamWallScreen(g: THREE.Group, x: number, y: number, z: number, screens: THREE.Mesh[]) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 448;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#0b1220";
  ctx.fillRect(0, 0, 512, 448);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "700 26px Segoe UI, sans-serif";
  ctx.fillText("TEAM", 24, 36);
  const rows = [
    ["Zora", "#22c55e"],
    ["Postfach", "#3b82f6"],
    ["Research", "#22c55e"],
    ["SmartHome", "#eab308"],
    ["Netzwerk", "#22c55e"],
    ["Art Director", "#94a3b8"],
    ["3D Druck", "#3b82f6"],
    ["Update", "#0ea5e9"],
    ["Sekretärin", "#a34a6a"],
    ["Entwicklung", "#4f46e5"],
  ];
  rows.forEach(([name, col], i) => {
    const yy = 62 + i * 36;
    ctx.fillStyle = col as string;
    ctx.beginPath();
    ctx.arc(36, yy - 6, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "600 20px Segoe UI, sans-serif";
    ctx.fillText(name as string, 56, yy);
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  g.add(box(1.15, 0.92, 0.06, 0x1e293b, x, y, z));
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.05, 0.82),
    new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }),
  );
  screen.position.set(x, y, z + 0.04);
  g.add(screen);
  screens.push(screen);
}

function buildLead(): WorkplaceBuild {
  const b = emptyBuild();
  const g = b.root;
  woodDesk(g, 1.45, 0.75, 0.72, 0x7a4a28);
  // blotter
  g.add(box(0.7, 0.02, 0.45, 0x1e3a2f, 0, 0.76, 0.05));
  monitor(g, 0.15, 1.1, -0.22, 0.5, 0.34, b.screens);
  leatherChair(g, 0, 0.85, Math.PI);
  // filing cabinet
  g.add(box(0.55, 1.15, 0.42, 0x5c4033, 1.15, 0.58, -0.55));
  for (let i = 0; i < 4; i++) {
    g.add(box(0.45, 0.03, 0.02, 0x3b2a20, 1.15, 0.3 + i * 0.22, -0.33));
  }
  teamWallScreen(g, -0.15, 1.55, -1.15, b.screens);
  // phone
  g.add(box(0.22, 0.06, 0.14, 0x111827, -0.45, 0.78, 0.15));
  g.add(box(0.08, 0.1, 0.08, 0x1f2937, -0.45, 0.86, 0.15));
  const handset = box(0.16, 0.04, 0.06, 0x374151, -0.45, 0.92, 0.05);
  g.add(handset);
  return b;
}

function buildMail(): WorkplaceBuild {
  const b = emptyBuild();
  const g = b.root;
  woodDesk(g, 1.2, 0.65, 0.72, 0xc4a574);
  g.add(box(0.05, 0.72, 0.05, 0xb8956a, -0.5, 0.36, -0.25));
  g.add(box(0.05, 0.72, 0.05, 0xb8956a, 0.5, 0.36, -0.25));
  g.add(box(0.05, 0.72, 0.05, 0xb8956a, -0.5, 0.36, 0.25));
  g.add(box(0.05, 0.72, 0.05, 0xb8956a, 0.5, 0.36, 0.25));
  // inbox tray
  g.add(box(0.35, 0.04, 0.28, 0x94a3b8, -0.3, 0.78, 0.05));
  g.add(box(0.32, 0.08, 0.02, 0xf8fafc, -0.3, 0.84, 0.05));
  g.add(box(0.32, 0.06, 0.02, 0xfef3c7, -0.3, 0.9, 0.08));
  // letter stacks
  for (let i = 0; i < 3; i++) {
    g.add(box(0.22, 0.03, 0.16, 0xf1f5f9, 0.25 + i * 0.02, 0.76 + i * 0.035, -0.1));
  }
  // mailbox shelf with slots
  g.add(box(0.85, 1.35, 0.35, 0x64748b, 1.1, 0.68, -0.7));
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 3; col++) {
      g.add(box(0.22, 0.22, 0.02, 0x1e293b, 0.85 + col * 0.25, 0.35 + row * 0.28, -0.52));
    }
  }
  // packages on floor
  g.add(box(0.35, 0.22, 0.28, 0xc4a35a, -0.9, 0.12, 0.7));
  g.add(box(0.28, 0.18, 0.22, 0xb45309, -0.55, 0.1, 0.85));
  g.add(box(0.4, 0.15, 0.3, 0xd6b56c, 0.9, 0.08, 0.75));
  // simple chair
  g.add(box(0.36, 0.05, 0.36, 0x1f2937, 0, 0.42, 0.7));
  g.add(box(0.36, 0.4, 0.05, 0x111827, 0, 0.64, 0.55));
  return b;
}

function buildResearch(): WorkplaceBuild {
  const b = emptyBuild();
  const g = b.root;
  woodDesk(g, 1.5, 0.7, 0.72, 0xe8e4dc);
  for (const [lx, lz] of [
    [-0.6, -0.28],
    [0.6, -0.28],
    [-0.6, 0.28],
    [0.6, 0.28],
  ] as [number, number][]) {
    g.add(box(0.05, 0.72, 0.05, 0xd4d0c8, lx, 0.36, lz));
  }
  monitor(g, -0.3, 1.1, -0.22, 0.48, 0.34, b.screens);
  monitor(g, 0.35, 1.08, -0.2, 0.42, 0.3, b.screens);
  // bookshelf
  g.add(box(0.7, 1.4, 0.32, 0x78716c, -1.2, 0.7, -0.85));
  const bookColors = [0xdc2626, 0x2563eb, 0x16a34a, 0xf59e0b, 0x7c3aed, 0x0891b2];
  for (let i = 0; i < 12; i++) {
    const row = Math.floor(i / 6);
    const col = i % 6;
    g.add(
      box(0.08, 0.28, 0.22, bookColors[i % bookColors.length], -1.4 + col * 0.1, 0.35 + row * 0.45, -0.85),
    );
  }
  // globe
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), mat(0x3b82f6, { roughness: 0.55 }));
  globe.position.set(0.85, 0.95, 0.05);
  globe.castShadow = true;
  g.add(globe);
  g.add(box(0.06, 0.12, 0.06, 0x78716c, 0.85, 0.78, 0.05));
  // pinboard with notes + red threads
  g.add(box(0.95, 0.7, 0.04, 0xd6b56c, 0.2, 1.45, -1.15));
  const noteColors = [0xfef3c7, 0xfce7f3, 0xdbeafe, 0xdcfce7, 0xffedd5];
  for (let i = 0; i < 5; i++) {
    const nx = -0.15 + (i % 3) * 0.28;
    const ny = 1.55 - Math.floor(i / 3) * 0.28;
    g.add(box(0.16, 0.14, 0.02, noteColors[i], nx, ny, -1.12));
  }
  // red thread lines (thin boxes)
  g.add(box(0.5, 0.01, 0.01, 0xef4444, 0.05, 1.5, -1.11));
  g.add(box(0.01, 0.35, 0.01, 0xef4444, 0.2, 1.4, -1.11));
  g.add(box(0.4, 0.01, 0.01, 0xef4444, 0.0, 1.3, -1.11));
  // magnifier on desk
  const lens = new THREE.Mesh(
    new THREE.TorusGeometry(0.08, 0.015, 8, 16),
    mat(0xcbd5e1, { metalness: 0.4, roughness: 0.35 }),
  );
  lens.position.set(-0.7, 0.8, 0.15);
  lens.rotation.x = Math.PI / 2.5;
  g.add(lens);
  g.add(box(0.03, 0.18, 0.03, 0x92400e, -0.7, 0.72, 0.22));
  g.add(box(0.36, 0.05, 0.36, 0x1f2937, 0, 0.42, 0.75));
  g.add(box(0.36, 0.4, 0.05, 0x111827, 0, 0.64, 0.58));
  return b;
}

function buildHome(): WorkplaceBuild {
  const b = emptyBuild();
  const g = b.root;
  woodDesk(g, 1.15, 0.6, 0.72, 0xd6d3d1);
  monitor(g, 0.1, 1.05, -0.18, 0.45, 0.3, b.screens);
  // house model
  g.add(box(0.45, 0.28, 0.35, 0xf8fafc, -0.55, 0.9, 0.05));
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.22, 4), mat(0xdc2626));
  roof.position.set(-0.55, 1.16, 0.05);
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  g.add(roof);
  g.add(box(0.08, 0.12, 0.02, 0x78350f, -0.55, 0.82, 0.23));
  // wall tablet on the back edge (toward Netzwerk); shifted left of the wallbox
  g.add(box(0.55, 0.4, 0.04, 0x1e293b, 0.0, 1.4, -1.1));
  const tab = box(0.48, 0.34, 0.02, 0x0f172a, 0.0, 1.4, -1.07, {
    emissive: 0x14532d,
    emissiveIntensity: 0.35,
  });
  g.add(tab);
  b.screens.push(tab);
  for (let i = 0; i < 3; i++) {
    g.add(
      box(0.08, 0.08, 0.02, 0xfbbf24, -0.2 + i * 0.16, 1.45, -1.05, {
        emissive: 0xf59e0b,
        emissiveIntensity: 0.6,
      }),
    );
  }
  // floor lamp
  g.add(box(0.06, 1.2, 0.06, 0x78716c, -1.15, 0.6, 0.7));
  const shade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.22, 0.2, 12),
    mat(0xfef3c7, { emissive: 0xfde68a, emissiveIntensity: 0.25 }),
  );
  shade.position.set(-1.15, 1.3, 0.7);
  g.add(shade);
  // solar panel model
  g.add(box(0.5, 0.02, 0.35, 0x1e3a5f, 1.0, 0.85, 0.15, { metalness: 0.3, roughness: 0.4 }));
  g.add(box(0.04, 0.2, 0.04, 0x64748b, 1.0, 0.74, 0.15));
  // wallbox on the right-back (plant sits left-back on odd columns)
  g.add(box(0.28, 0.4, 0.12, 0x16a34a, 1.2, 1.0, -1.05));
  g.add(box(0.12, 0.08, 0.08, 0x15803d, 1.2, 0.85, -0.95));
  g.add(box(0.36, 0.05, 0.36, 0x1f2937, 0, 0.42, 0.7));
  g.add(box(0.36, 0.4, 0.05, 0x111827, 0, 0.64, 0.55));
  return b;
}

function buildNetwork(): WorkplaceBuild {
  const b = emptyBuild();
  const g = b.root;
  woodDesk(g, 1.1, 0.55, 0.72, 0x94a3b8);
  monitor(g, -0.15, 1.05, -0.15, 0.48, 0.32, b.screens);
  // server rack with LEDs
  g.add(box(0.55, 1.55, 0.48, 0x0f172a, 1.05, 0.78, -0.55));
  for (let i = 0; i < 7; i++) {
    const led = box(0.42, 0.05, 0.02, 0x22c55e, 1.05, 0.28 + i * 0.18, -0.3, {
      emissive: 0x16a34a,
      emissiveIntensity: 0.7,
    });
    g.add(led);
    b.serverLights.push(led);
    // tiny status LEDs
    const c2 = box(0.04, 0.04, 0.02, 0x3b82f6, 1.22, 0.28 + i * 0.18, -0.3, {
      emissive: 0x2563eb,
      emissiveIntensity: 0.8,
    });
    g.add(c2);
    b.serverLights.push(c2);
  }
  // switch with colorful cables
  g.add(box(0.5, 0.12, 0.25, 0x1e293b, -0.5, 0.82, 0.1));
  const cableColors = [0xef4444, 0x22c55e, 0x3b82f6, 0xf59e0b, 0xa855f7, 0x06b6d4];
  for (let i = 0; i < 6; i++) {
    g.add(box(0.04, 0.04, 0.08, cableColors[i], -0.7 + i * 0.08, 0.88, 0.18));
    // cable hanging
    g.add(box(0.02, 0.35, 0.02, cableColors[i], -0.7 + i * 0.08, 0.62, 0.22));
  }
  // wall AP
  g.add(box(0.35, 0.12, 0.08, 0xf8fafc, 0.2, 1.7, -1.15));
  g.add(
    box(0.08, 0.08, 0.04, 0x22c55e, 0.2, 1.7, -1.1, {
      emissive: 0x16a34a,
      emissiveIntensity: 0.5,
    }),
  );
  // cable spool shelf
  g.add(box(0.55, 0.9, 0.35, 0x57534e, -1.15, 0.45, -0.7));
  for (let i = 0; i < 3; i++) {
    const spool = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 12), mat(cableColors[i]));
    spool.rotation.z = Math.PI / 2;
    spool.position.set(-1.15, 0.3 + i * 0.25, -0.55);
    g.add(spool);
  }
  g.add(box(0.36, 0.05, 0.36, 0x1f2937, 0, 0.42, 0.65));
  g.add(box(0.36, 0.4, 0.05, 0x111827, 0, 0.64, 0.5));
  return b;
}

function buildAtelier(): WorkplaceBuild {
  const b = emptyBuild();
  const g = b.root;
  woodDesk(g, 1.2, 0.65, 0.72, 0xe7e5e4);
  // drawing tablet
  g.add(box(0.45, 0.03, 0.3, 0x1e293b, -0.2, 0.76, 0.05));
  g.add(
    box(0.38, 0.01, 0.24, 0x0f172a, -0.2, 0.78, 0.05, {
      emissive: 0x1e293b,
      emissiveIntensity: 0.3,
    }),
  );
  // palette
  const pal = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.03, 10), mat(0xf5f5f4));
  pal.position.set(0.4, 0.78, 0.1);
  g.add(pal);
  for (const [cx, cz, col] of [
    [-0.05, 0.04, 0xef4444],
    [0.05, 0.04, 0x3b82f6],
    [0, -0.05, 0xfbbf24],
    [-0.06, -0.04, 0x22c55e],
  ] as [number, number, number][]) {
    const dab = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), mat(col));
    dab.position.set(0.4 + cx, 0.81, 0.1 + cz);
    g.add(dab);
  }
  // easel + canvas
  g.add(box(0.04, 1.3, 0.04, 0x92400e, -1.0, 0.65, -0.5));
  g.add(box(0.04, 1.3, 0.04, 0x92400e, -0.55, 0.65, -0.5));
  g.add(box(0.55, 0.04, 0.04, 0x92400e, -0.77, 1.15, -0.5));
  g.add(box(0.5, 0.65, 0.03, 0xf8fafc, -0.77, 0.95, -0.48));
  // paint strokes on canvas
  g.add(box(0.2, 0.12, 0.02, 0x60a5fa, -0.85, 1.0, -0.46));
  g.add(box(0.15, 0.1, 0.02, 0xf472b6, -0.7, 0.9, -0.46));
  g.add(box(0.18, 0.08, 0.02, 0xfbbf24, -0.78, 0.85, -0.46));
  // softbox
  g.add(box(0.08, 1.1, 0.08, 0x374151, 1.15, 0.55, 0.3));
  g.add(
    box(0.45, 0.45, 0.12, 0xf8fafc, 1.15, 1.25, 0.3, {
      emissive: 0xfefce8,
      emissiveIntensity: 0.4,
    }),
  );
  // picture frames
  g.add(box(0.35, 0.45, 0.04, 0x78716c, 0.3, 1.4, -1.15));
  g.add(box(0.28, 0.36, 0.02, 0x93c5fd, 0.3, 1.4, -1.12));
  g.add(box(0.28, 0.35, 0.04, 0xa8a29e, 0.75, 1.25, -1.15));
  g.add(box(0.22, 0.28, 0.02, 0xfda4af, 0.75, 1.25, -1.12));
  g.add(box(0.36, 0.05, 0.36, 0x1f2937, 0.15, 0.42, 0.7));
  g.add(box(0.36, 0.4, 0.05, 0x111827, 0.15, 0.64, 0.55));
  return b;
}

function buildWorkshop(): WorkplaceBuild {
  const b = emptyBuild();
  const g = b.root;
  // workbench
  g.add(box(1.6, 0.08, 0.75, 0x78716c, 0, 0.78, 0, { roughness: 0.7 }));
  g.add(box(0.08, 0.78, 0.08, 0x57534e, -0.7, 0.39, -0.3));
  g.add(box(0.08, 0.78, 0.08, 0x57534e, 0.7, 0.39, -0.3));
  g.add(box(0.08, 0.78, 0.08, 0x57534e, -0.7, 0.39, 0.3));
  g.add(box(0.08, 0.78, 0.08, 0x57534e, 0.7, 0.39, 0.3));
  // 3D printer
  const printer = new THREE.Group();
  printer.add(box(0.55, 0.08, 0.55, 0x1e293b, 0, 0.04, 0)); // base
  printer.add(box(0.04, 0.55, 0.04, 0x334155, -0.22, 0.32, -0.22));
  printer.add(box(0.04, 0.55, 0.04, 0x334155, 0.22, 0.32, -0.22));
  printer.add(box(0.04, 0.55, 0.04, 0x334155, -0.22, 0.32, 0.22));
  printer.add(box(0.04, 0.55, 0.04, 0x334155, 0.22, 0.32, 0.22));
  printer.add(box(0.5, 0.04, 0.5, 0x475569, 0, 0.58, 0)); // top
  // print bed
  printer.add(box(0.38, 0.03, 0.38, 0x64748b, 0, 0.12, 0));
  // printed part
  printer.add(box(0.12, 0.1, 0.12, 0x22c55e, 0, 0.18, 0));
  // print head (animated)
  const head = box(0.12, 0.1, 0.12, 0xf97316, 0, 0.45, 0);
  printer.add(head);
  printer.add(box(0.03, 0.08, 0.03, 0x0ea5e9, 0, 0.38, 0)); // nozzle
  printer.position.set(-0.25, 0.82, 0);
  g.add(printer);
  b.animators.push((t) => {
    head.position.x = Math.sin(t * 1.3) * 0.12;
    head.position.z = Math.cos(t * 0.9) * 0.1;
  });

  // filament rack
  g.add(box(0.5, 1.1, 0.35, 0x44403c, 1.1, 0.55, -0.65));
  const filColors = [0xef4444, 0x3b82f6, 0x22c55e, 0xf59e0b, 0xa855f7, 0xf8fafc];
  for (let i = 0; i < 6; i++) {
    const spool = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 12), mat(filColors[i]));
    spool.rotation.z = Math.PI / 2;
    spool.position.set(1.1, 0.25 + (i % 3) * 0.3, -0.5 + Math.floor(i / 3) * 0.22);
    g.add(spool);
  }
  // finished prints on shelf / floor
  g.add(box(0.15, 0.2, 0.15, 0x6366f1, -1.0, 0.12, 0.6));
  g.add(box(0.2, 0.08, 0.12, 0xec4899, -0.75, 0.06, 0.75));
  const fig = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 6), mat(0x14b8a6));
  fig.position.set(-1.15, 0.15, 0.85);
  g.add(fig);
  // stool
  g.add(box(0.32, 0.05, 0.32, 0x57534e, 0.35, 0.45, 0.75));
  g.add(box(0.06, 0.45, 0.06, 0x44403c, 0.35, 0.22, 0.75));
  return b;
}

function buildUpdates(): WorkplaceBuild {
  const b = emptyBuild();
  const g = b.root;
  // cool metal desk
  woodDesk(g, 1.25, 0.65, 0.72, 0x64748b);
  // progress monitor (canvas with bars)
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#0b1220";
  ctx.fillRect(0, 0, 256, 160);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "700 16px Segoe UI, sans-serif";
  ctx.fillText("UPDATES", 14, 24);
  const bars = [
    ["OS Patch", 0.82, "#22c55e"],
    ["Apps", 0.55, "#3b82f6"],
    ["Firmware", 0.3, "#f59e0b"],
  ] as const;
  bars.forEach(([label, pct, col], i) => {
    const y = 42 + i * 36;
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "600 13px Segoe UI, sans-serif";
    ctx.fillText(label, 14, y);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(14, y + 6, 220, 12);
    ctx.fillStyle = col;
    ctx.fillRect(14, y + 6, 220 * pct, 12);
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  g.add(box(0.62, 0.42, 0.04, 0x1e293b, -0.15, 1.08, -0.18));
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 0.36),
    new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }),
  );
  screen.position.set(-0.15, 1.08, -0.15);
  g.add(screen);
  b.screens.push(screen);
  g.add(box(0.08, 0.14, 0.08, 0x64748b, -0.15, 0.82, -0.18));
  g.add(box(0.22, 0.03, 0.14, 0x475569, -0.15, 0.74, -0.14));

  // update package rack / crates
  g.add(box(0.55, 1.05, 0.4, 0x334155, 1.05, 0.53, -0.55));
  const pkgColors = [0x0ea5e9, 0x38bdf8, 0x0284c7, 0x7dd3fc, 0x0369a1, 0xbae6fd];
  for (let i = 0; i < 6; i++) {
    const row = Math.floor(i / 2);
    const col = i % 2;
    g.add(box(0.2, 0.14, 0.16, pkgColors[i], 0.92 + col * 0.24, 0.22 + row * 0.28, -0.4));
    // label stripe
    g.add(box(0.16, 0.03, 0.01, 0xf8fafc, 0.92 + col * 0.24, 0.22 + row * 0.28, -0.31));
  }

  // floating refresh / download icon on desk
  const icon = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.1, 0.022, 8, 20, Math.PI * 1.5),
    mat(0x0ea5e9, { emissive: 0x0284c7, emissiveIntensity: 0.35 }),
  );
  ring.rotation.x = -Math.PI / 2.2;
  icon.add(ring);
  icon.add(box(0.04, 0.04, 0.04, 0x38bdf8, 0.1, 0.02, 0));
  // download arrow
  icon.add(box(0.035, 0.14, 0.035, 0xf8fafc, 0, 0.02, 0));
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.08, 6), mat(0xf8fafc));
  tip.position.set(0, -0.08, 0);
  tip.rotation.x = Math.PI;
  icon.add(tip);
  icon.position.set(0.35, 0.82, 0.05);
  g.add(icon);
  b.animators.push((t) => {
    icon.rotation.y = t * 0.8;
  });

  // wall status board
  g.add(box(0.7, 0.45, 0.05, 0x1e293b, 0.1, 1.45, -1.15));
  g.add(
    box(0.55, 0.08, 0.02, 0x22c55e, 0.1, 1.52, -1.12, {
      emissive: 0x16a34a,
      emissiveIntensity: 0.5,
    }),
  );
  g.add(
    box(0.4, 0.08, 0.02, 0x3b82f6, 0.1, 1.4, -1.12, {
      emissive: 0x2563eb,
      emissiveIntensity: 0.45,
    }),
  );
  g.add(
    box(0.25, 0.08, 0.02, 0xf59e0b, 0.1, 1.28, -1.12, {
      emissive: 0xd97706,
      emissiveIntensity: 0.4,
    }),
  );

  // chair
  g.add(box(0.36, 0.05, 0.36, 0x1f2937, 0, 0.42, 0.7));
  g.add(box(0.36, 0.4, 0.05, 0x0f172a, 0, 0.64, 0.55));
  return b;
}

function codeMonitor(
  g: THREE.Group,
  x: number,
  y: number,
  z: number,
  w = 0.52,
  h = 0.36,
  out?: THREE.Mesh[],
) {
  g.add(box(w + 0.04, h + 0.04, 0.04, 0x1e293b, x, y, z));
  const screen = box(w, h, 0.02, 0x022c22, x, y, z + 0.025, {
    emissive: 0x14532d,
    emissiveIntensity: 0.55,
  });
  g.add(screen);
  out?.push(screen);
  const lines = [0.85, 0.7, 0.55, 0.9, 0.4, 0.65];
  for (let i = 0; i < lines.length; i++) {
    const lw = w * lines[i] * 0.72;
    g.add(
      box(lw, 0.016, 0.01, 0x4ade80, x - (w - lw) * 0.28, y + h * 0.32 - i * 0.048, z + 0.04, {
        emissive: 0x22c55e,
        emissiveIntensity: 0.35,
      }),
    );
  }
  g.add(box(0.08, 0.12, 0.08, 0x64748b, x, y - h * 0.5 - 0.08, z));
  g.add(box(0.22, 0.03, 0.14, 0x475569, x, y - h * 0.5 - 0.14, z + 0.02));
}

function buildSecretariat(): WorkplaceBuild {
  const b = emptyBuild();
  const g = b.root;
  woodDesk(g, 1.3, 0.7, 0.72, 0x8b5a2b);

  // document stacks
  for (let i = 0; i < 4; i++) {
    g.add(box(0.22, 0.02, 0.16, i % 2 ? 0xf8fafc : 0xfef3c7, -0.38, 0.76 + i * 0.022, 0.08));
  }

  // standing binders on the desk
  const binderColors = [0x1d4ed8, 0xdc2626, 0x16a34a, 0x78716c];
  for (let i = 0; i < 4; i++) {
    g.add(box(0.06, 0.26, 0.18, binderColors[i], 0.12 + i * 0.08, 0.88, -0.18));
    g.add(box(0.065, 0.04, 0.03, 0xe2e8f0, 0.12 + i * 0.08, 0.95, -0.09));
  }

  // Ablagefächer (stacked trays)
  g.add(box(0.34, 0.025, 0.26, 0x64748b, 0.42, 0.775, 0.12));
  g.add(box(0.3, 0.02, 0.22, 0xf1f5f9, 0.42, 0.8, 0.12));
  g.add(box(0.34, 0.05, 0.015, 0x64748b, 0.42, 0.8, 0.0));
  g.add(box(0.34, 0.025, 0.26, 0x94a3b8, 0.42, 0.86, 0.12));
  g.add(box(0.3, 0.02, 0.22, 0xfef3c7, 0.42, 0.885, 0.12));
  g.add(box(0.34, 0.05, 0.015, 0x94a3b8, 0.42, 0.885, 0.0));

  // printer / scanner on the right, clear of the back-right plant (even column)
  g.add(box(0.42, 0.22, 0.36, 0xe2e8f0, 1.0, 0.2, 0.2));
  g.add(box(0.38, 0.08, 0.32, 0x334155, 1.0, 0.36, 0.2));
  g.add(box(0.28, 0.03, 0.18, 0x94a3b8, 1.0, 0.41, 0.27));
  const paper = box(0.22, 0.01, 0.16, 0xf8fafc, 1.0, 0.44, 0.33);
  g.add(paper);
  b.animators.push((t) => {
    paper.position.z = 0.29 + Math.sin(t * 2) * 0.05;
  });
  g.add(
    box(0.04, 0.015, 0.04, 0x22c55e, 1.14, 0.41, 0.07, {
      emissive: 0x16a34a,
      emissiveIntensity: 0.5,
    }),
  );

  // binder shelf against the left office wall, facing into the room
  g.add(box(0.32, 1.2, 0.55, 0x78716c, -1.2, 0.6, -0.35));
  g.add(box(0.32, 0.03, 0.55, 0x57534e, -1.2, 0.55, -0.35));
  g.add(box(0.32, 0.03, 0.55, 0x57534e, -1.2, 1.05, -0.35));
  const shelfBinders = [0x1d4ed8, 0xb91c1c, 0x15803d, 0xca8a04, 0x6d28d9, 0x0f766e, 0x9f1239, 0x44403c];
  for (let i = 0; i < 8; i++) {
    const row = Math.floor(i / 4);
    const col = i % 4;
    g.add(box(0.22, 0.32, 0.08, shelfBinders[i], -1.2, 0.32 + row * 0.5, -0.55 + col * 0.12));
    g.add(box(0.02, 0.04, 0.08, 0xf1f5f9, -1.07, 0.36 + row * 0.5, -0.55 + col * 0.12));
  }

  // chair
  g.add(box(0.36, 0.05, 0.36, 0x1f2937, 0, 0.42, 0.7));
  g.add(box(0.36, 0.4, 0.05, 0x111827, 0, 0.64, 0.55));
  return b;
}

function buildDev(): WorkplaceBuild {
  const b = emptyBuild();
  const g = b.root;
  woodDesk(g, 1.45, 0.72, 0.72, 0x3f3f46);

  // dual monitors in code-look
  codeMonitor(g, -0.32, 1.12, -0.2, 0.52, 0.36, b.screens);
  codeMonitor(g, 0.32, 1.1, -0.18, 0.52, 0.36, b.screens);

  // mechanical keyboard
  g.add(box(0.52, 0.04, 0.18, 0x27272a, 0, 0.77, 0.12));
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 10; c++) {
      const accent = r === 2 && c === 4;
      g.add(box(0.038, 0.02, 0.038, accent ? 0x4f46e5 : 0xe4e4e7, -0.2 + c * 0.045, 0.8, 0.06 + r * 0.045));
    }
  }

  // coffee mug
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.1, 12), mat(0xf8fafc));
  mug.position.set(0.55, 0.83, 0.12);
  mug.castShadow = true;
  g.add(mug);
  const coffee = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.02, 12), mat(0x44403c));
  coffee.position.set(0.55, 0.875, 0.12);
  g.add(coffee);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 10, Math.PI), mat(0xf8fafc));
  handle.position.set(0.6, 0.83, 0.12);
  handle.rotation.y = Math.PI / 2;
  g.add(handle);

  // whiteboard on the back wall, left (plant sits back-right)
  g.add(box(0.95, 0.65, 0.04, 0x57534e, -0.25, 1.45, -1.15));
  g.add(box(0.88, 0.58, 0.02, 0xf8fafc, -0.25, 1.45, -1.12));
  g.add(box(0.16, 0.12, 0.01, 0x4f46e5, -0.5, 1.55, -1.105));
  g.add(box(0.16, 0.12, 0.01, 0x0ea5e9, -0.15, 1.55, -1.105));
  g.add(box(0.22, 0.12, 0.01, 0x22c55e, -0.32, 1.32, -1.105));
  g.add(box(0.28, 0.01, 0.01, 0x1f2937, -0.32, 1.44, -1.105));
  g.add(box(0.01, 0.1, 0.01, 0x1f2937, -0.32, 1.4, -1.105));
  g.add(box(0.5, 0.03, 0.06, 0x44403c, -0.25, 1.1, -1.1));
  g.add(box(0.08, 0.02, 0.02, 0x2563eb, -0.4, 1.13, -1.08));
  g.add(box(0.08, 0.02, 0.02, 0xdc2626, -0.28, 1.13, -1.08));

  // small PC tower
  g.add(box(0.18, 0.42, 0.32, 0x18181b, 0.85, 0.22, 0.05));
  g.add(
    box(0.04, 0.04, 0.02, 0x22c55e, 0.95, 0.35, 0.05, {
      emissive: 0x16a34a,
      emissiveIntensity: 0.6,
    }),
  );

  // chair
  g.add(box(0.36, 0.05, 0.36, 0x1f2937, 0, 0.42, 0.72));
  g.add(box(0.36, 0.4, 0.05, 0x0f172a, 0, 0.64, 0.57));
  return b;
}

const BUILDERS: Record<WorkplaceTheme, () => WorkplaceBuild> = {
  lead: buildLead,
  mail: buildMail,
  research: buildResearch,
  home: buildHome,
  network: buildNetwork,
  atelier: buildAtelier,
  workshop: buildWorkshop,
  updates: buildUpdates,
  secretariat: buildSecretariat,
  dev: buildDev,
};

export function buildWorkplace(theme: WorkplaceTheme, cx: number, cz: number): WorkplaceBuild {
  const b = BUILDERS[theme]();
  b.root.position.set(cx, 0, cz);
  return b;
}
