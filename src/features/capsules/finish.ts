import type { Entry } from "@/types/Entry";
import { finishes } from "./Capsule";
import { dayMs } from "@/constants/limits";
export const finishOf = (e: Entry) =>
  e.finish ?? Math.floor(e.id / dayMs) % finishes.length;
