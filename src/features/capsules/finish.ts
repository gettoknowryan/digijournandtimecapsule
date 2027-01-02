import type { Entry } from "@/types/Entry";

import { dayMs } from "@/constants/limits";
export const finishes = [
  { name: "Sakura", wood: "#a6bc82", end: "#566444", edge: "#d0cf95" },
  { name: "Fuji", wood: "#94b5ca", end: "#455e76", edge: "#cadbe4" },
  { name: "Momiji", wood: "#c58d66", end: "#70412d", edge: "#ebbf91" },
  { name: "Yuki", wood: "#e2d7be", end: "#948771", edge: "#f5ead4" },
  { name: "Tsuki", wood: "#456a5e", end: "#253e38", edge: "#99b0a0" },
];

export const finishOf = (e: Entry) =>
  e.finish ?? Math.floor(e.id / dayMs) % finishes.length;
