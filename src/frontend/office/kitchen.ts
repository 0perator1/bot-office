/**
 * Charming low-poly office kitchen for the KÜCHE module.
 */
import * as THREE from "three";
import { MODULE_SIZE } from "../team";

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

export interface KitchenBuild {
  root: THREE.Group;
  /** Replace the default carpet with this floor mesh (already positioned at world origin of module) */
  floor: THREE.Mesh;
  animators: Array<(t: number) => void>;
  /** World-local coffee stand point (relative to module center) for pause bots */
  coffeeSpot: { x: number; z: number; rotY: number };
}

function tileTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  const a = "#8a7f74"; // medium warm gray
  const b = "#5a4f48"; // warm anthracite / terracotta-dark
  const n = 8;
  const s = 256 / n;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? a : b;
      ctx.fillRect(x * s, y * s, s + 0.5, s + 0.5);
      ctx.strokeStyle = "rgba(70,60,52,0.45)";
      ctx.strokeRect(x * s + 0.5, y * s + 0.5, s - 1, s - 1);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.2, 2.2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function buildKitchen(cx: number, cz: number): KitchenBuild {
  const root = new THREE.Group();
  root.position.set(cx, 0, cz);
  const animators: Array<(t: number) => void> = [];

  // Tiled floor (slightly above wood plate)
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(MODULE_SIZE * 0.94, 0.03, MODULE_SIZE * 0.94),
    mat(0xc8c0b6, { roughness: 0.9, metalness: 0.02, map: tileTexture() }),
  );
  floor.position.set(0, 0.06, 0);
  floor.receiveShadow = true;
  // floor is returned separately so scene can skip purple carpet; still parent for disposal ease
  root.add(floor);

  // --- Counter run along back (−z), L-return along +x ---
  const wood = 0xc4a574;
  const cabinet = 0xf5f2eb;
  const counterY = 0.88;

  // Base cabinets back
  root.add(box(2.2, 0.78, 0.58, cabinet, -0.15, 0.39, -1.05));
  // Wood countertop back
  root.add(box(2.25, 0.05, 0.62, wood, -0.15, counterY, -1.05, { roughness: 0.55 }));
  // L-return base + top (right side)
  root.add(box(0.58, 0.78, 1.35, cabinet, 1.15, 0.39, -0.35));
  root.add(box(0.62, 0.05, 1.4, wood, 1.15, counterY, -0.35, { roughness: 0.55 }));
  // Cabinet door lines
  for (const ox of [-0.85, -0.15, 0.55]) {
    root.add(box(0.02, 0.55, 0.01, 0xd6d3d1, ox, 0.4, -0.75));
  }
  root.add(box(0.01, 0.55, 0.4, 0xd6d3d1, 0.86, 0.4, -0.55));
  root.add(box(0.01, 0.55, 0.4, 0xd6d3d1, 0.86, 0.4, 0.05));

  // Sink basin + faucet (left of back run)
  root.add(
    box(0.42, 0.06, 0.32, 0xcbd5e1, -0.75, counterY + 0.04, -1.0, { metalness: 0.35, roughness: 0.4 }),
  );
  root.add(
    box(0.34, 0.04, 0.24, 0x94a3b8, -0.75, counterY + 0.02, -1.0, { metalness: 0.5, roughness: 0.35 }),
  );
  root.add(
    box(0.04, 0.22, 0.04, 0x94a3b8, -0.75, counterY + 0.18, -1.14, { metalness: 0.55, roughness: 0.3 }),
  );
  root.add(
    box(0.04, 0.04, 0.14, 0x94a3b8, -0.75, counterY + 0.28, -1.08, { metalness: 0.55, roughness: 0.3 }),
  );

  // Coffee machine
  root.add(box(0.28, 0.32, 0.22, 0x1e293b, 0.15, counterY + 0.18, -1.0));
  root.add(box(0.22, 0.06, 0.16, 0x334155, 0.15, counterY + 0.36, -1.0));
  root.add(
    box(0.1, 0.08, 0.08, 0x0f172a, 0.15, counterY + 0.06, -0.92, {
      emissive: 0x1e293b,
      emissiveIntensity: 0.2,
    }),
  );
  // Steam puffs (animated)
  const steams: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(0.035 + i * 0.01, 8, 6),
      mat(0xf8fafc, { transparent: true, opacity: 0.45, depthWrite: false }),
    );
    puff.position.set(0.15, counterY + 0.42 + i * 0.08, -1.0);
    root.add(puff);
    steams.push(puff);
  }
  animators.push((t) => {
    steams.forEach((p, i) => {
      const phase = t * 1.4 + i * 0.7;
      const rise = (phase % 1.8) / 1.8;
      p.position.y = counterY + 0.42 + rise * 0.35;
      p.position.x = 0.15 + Math.sin(phase * 2.1) * 0.03;
      const m = p.material as THREE.MeshStandardMaterial;
      m.opacity = 0.5 * (1 - rise);
      p.scale.setScalar(0.7 + rise * 0.9);
    });
  });

  // Cups
  for (const [ox, oz, col] of [
    [0.45, -0.95, 0xf8fafc],
    [0.55, -1.05, 0xfef3c7],
    [0.42, -1.08, 0xdbeafe],
  ] as [number, number, number][]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.07, 10), mat(col));
    cup.position.set(ox, counterY + 0.06, oz);
    cup.castShadow = true;
    root.add(cup);
  }

  // Fruit bowl
  const bowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.1, 0.05, 12),
    mat(0xb45309, { roughness: 0.6 }),
  );
  bowl.position.set(0.95, counterY + 0.05, -0.55);
  root.add(bowl);
  for (const [fx, fy, fz, col] of [
    [0.95, 0.08, -0.55, 0xef4444],
    [0.9, 0.07, -0.5, 0xfbbf24],
    [1.0, 0.07, -0.58, 0x22c55e],
    [0.92, 0.1, -0.52, 0xf97316],
  ] as [number, number, number, number][]) {
    const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), mat(col));
    fruit.position.set(fx, counterY + fy, fz);
    root.add(fruit);
  }

  // Tall white fridge (far right back)
  root.add(box(0.7, 1.65, 0.65, 0xf8fafc, 1.2, 0.82, -1.0, { roughness: 0.35, metalness: 0.12 }));
  root.add(box(0.02, 0.7, 0.02, 0x94a3b8, 1.48, 1.0, -0.7)); // handle
  root.add(box(0.55, 0.02, 0.01, 0xe2e8f0, 1.2, 0.95, -0.67)); // door seam

  // Upper cabinets / open shelf on back wall
  root.add(box(1.5, 0.55, 0.32, cabinet, -0.35, 1.85, -1.2));
  root.add(box(0.02, 0.4, 0.01, 0xd6d3d1, -0.35, 1.85, -1.03));
  // open shelf section
  root.add(box(0.7, 0.04, 0.28, wood, 0.7, 1.65, -1.18));
  root.add(box(0.7, 0.04, 0.28, wood, 0.7, 1.95, -1.18));
  root.add(box(0.04, 0.55, 0.28, wood, 0.38, 1.8, -1.18));
  root.add(box(0.04, 0.55, 0.28, wood, 1.02, 1.8, -1.18));
  // jars on shelf
  root.add(box(0.1, 0.14, 0.1, 0xfef3c7, 0.55, 1.75, -1.15));
  root.add(box(0.1, 0.12, 0.1, 0xdbeafe, 0.75, 1.74, -1.15));
  root.add(box(0.1, 0.16, 0.1, 0xfce7f3, 0.9, 1.76, -1.15));

  // Bistro table + stools (front / toward lounge side = +z)
  const table = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 0.05, 20),
    mat(0xf8fafc, { roughness: 0.45 }),
  );
  table.position.set(-0.55, 0.78, 0.85);
  table.castShadow = true;
  root.add(table);
  root.add(box(0.1, 0.75, 0.1, 0xe2e8f0, -0.55, 0.38, 0.85));

  for (const [sx, sz, rot] of [
    [-0.95, 0.7, 0.4],
    [-0.25, 1.15, -0.6],
    [-0.95, 1.15, 0.9],
  ] as [number, number, number][]) {
    const stool = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 12), mat(0x78716c));
    seat.position.y = 0.52;
    seat.castShadow = true;
    stool.add(seat);
    stool.add(box(0.04, 0.5, 0.04, 0x57534e, 0, 0.25, 0));
    stool.position.set(sx, 0, sz);
    stool.rotation.y = rot;
    root.add(stool);
  }

  // Pendant lamp over table
  root.add(box(0.03, 0.45, 0.03, 0x64748b, -0.55, 2.0, 0.85));
  const shade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.22, 0.18, 12),
    mat(0xfef3c7, { emissive: 0xfde68a, emissiveIntensity: 0.35 }),
  );
  shade.position.set(-0.55, 1.72, 0.85);
  root.add(shade);
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 8, 8),
    mat(0xfff7ed, { emissive: 0xfbbf24, emissiveIntensity: 0.6 }),
  );
  bulb.position.set(-0.55, 1.62, 0.85);
  root.add(bulb);

  // Plant near table
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.16, 10), mat(0xc4784a));
  pot.position.set(0.35, 0.08, 1.15);
  pot.castShadow = true;
  root.add(pot);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), mat(0x3d7a45));
  crown.position.set(0.35, 0.32, 1.15);
  crown.castShadow = true;
  root.add(crown);

  return {
    root,
    floor,
    animators,
    coffeeSpot: { x: -0.55, z: 0.85, rotY: Math.PI },
  };
}
