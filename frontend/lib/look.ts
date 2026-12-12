// The icon and tile colour of each service.
import {
  AirVent, BrickWall, Droplets, Flame, Hammer, House, PackageOpen, PaintRoller, Sparkles, WashingMachine, Wrench, Zap, type LucideIcon,
} from "lucide-react";

const icons: Record<string, LucideIcon> = {
  zap: Zap, droplets: Droplets, hammer: Hammer, paint: PaintRoller, mason: BrickWall, ac: AirVent,
  sparkles: Sparkles, labour: PackageOpen, welding: Flame, maintenance: House, appliance: WashingMachine, wrench: Wrench,
};
export const iconFor = (name: string) => icons[name] ?? Wrench;

const tiles = ["bg-brand text-ink", "bg-cobalt-deep text-white", "bg-mustard text-ink", "bg-maroon text-white", "bg-lavender text-ink", "bg-forest text-white"];
export const tileFor = (index: number) => tiles[index % tiles.length];
