import {
  Bomb,
  CloudLightning,
  Crown,
  Flame,
  Heart,
  Hourglass,
  Moon,
  Shield,
  Tornado,
  Zap,
} from "lucide-react";

const ICONS: Record<string, typeof Zap> = {
  explorer: Tornado,
  falcon: Zap,
  titan: Bomb,
  lightning: CloudLightning,
  orbiter: Shield,
  "lunar-x": Moon,
  "mars-runner": Flame,
  nova: Heart,
  "galaxy-rider": Hourglass,
  "cosmic-king": Crown,
};

export default function WeaponIcon({
  shipId,
  size = 18,
  color,
}: {
  shipId: string;
  size?: number;
  color?: string;
}) {
  const Icon = ICONS[shipId] || Zap;
  return (
    <Icon
      size={size}
      color={color}
      style={{ verticalAlign: "-3px" }}
    />
  );
}
