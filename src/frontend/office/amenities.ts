import * as THREE from "three";
import { moduleCenter, getModule } from "../team";

export type LeisureKind = "sofa" | "meeting" | "coffee";

export interface LeisureSpot {
  id: string;
  kind: LeisureKind;
  x: number;
  z: number;
  rotY: number;
}

export interface DashboardData {
  remainingPercent: number | null;
  remainingLabel: string | null;
  resetsAt: string | null;
  working: number;
  waiting: number;
  idle: number;
  clockLabel: string;
}

export interface AmenitiesHandles {
  leisureSpots: LeisureSpot[];
  setNight: (night: boolean) => void;
  setDashboard: (data: DashboardData) => void;
  tick: (dt: number, now: number) => void;
}

/** Minimal amenities — leisure spots for pause state only; no neon/fox/arcade/TV */
export function createAmenities(
  scene: THREE.Scene,
  _opts: { lowDetail?: boolean } = {}
): AmenitiesHandles {
  void scene;
  const leisureSpots: LeisureSpot[] = [];
  const lounge = moduleCenter(getModule("lounge-l"));
  const loungeR = moduleCenter(getModule("lounge-r"));
  const meeting = moduleCenter(getModule("meeting"));

  const kitchen = moduleCenter(getModule("kitchen"));
  leisureSpots.push(
    { id: "sofa-1", kind: "sofa", x: lounge.x - 0.3, z: lounge.z + 0.35, rotY: 0.2 },
    { id: "sofa-2", kind: "sofa", x: lounge.x + 0.9, z: lounge.z + 0.4, rotY: -0.2 },
    { id: "sofa-3", kind: "sofa", x: loungeR.x - 0.4, z: loungeR.z + 0.5, rotY: -0.4 },
    { id: "meet-1", kind: "meeting", x: meeting.x + 0.9, z: meeting.z, rotY: Math.PI },
    { id: "coffee-1", kind: "coffee", x: kitchen.x - 0.55, z: kitchen.z + 0.85, rotY: Math.PI },
    { id: "coffee-2", kind: "coffee", x: kitchen.x - 0.95, z: kitchen.z + 1.0, rotY: 0.5 },
  );

  return {
    leisureSpots,
    setNight() {},
    setDashboard() {},
    tick() {},
  };
}
