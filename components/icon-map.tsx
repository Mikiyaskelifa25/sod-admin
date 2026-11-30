import type { ComponentType } from "react";
import {
  BoardIcon,
  CubeIcon,
  DropletIcon,
  FenceIcon,
  FertilizerIcon,
  LayersIcon,
  LeafIcon,
  PaverIcon,
  PebblesIcon,
  SoilIcon,
  SproutIcon,
} from "./icons";

/** Registry icon strings → components (server + client safe). */
export const ICON_MAP: Record<string, ComponentType<{ className?: string }>> = {
  leaf: LeafIcon,
  sprout: SproutIcon,
  soil: SoilIcon,
  layers: LayersIcon,
  pebbles: PebblesIcon,
  paver: PaverIcon,
  cube: CubeIcon,
  fence: FenceIcon,
  board: BoardIcon,
  fertilizer: FertilizerIcon,
  droplet: DropletIcon,
};

export function iconFor(name: string): ComponentType<{ className?: string }> {
  return ICON_MAP[name] ?? SproutIcon;
}
