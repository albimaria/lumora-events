import { Briefcase, Cake, Camera, Flower2, GlassWater, Heart, Music, Presentation, Rocket, Sparkles, Utensils, type LucideIcon } from 'lucide-react';

/** Icons an admin can assign to a service; the stored value is the key. */
export const SERVICE_ICONS: Record<string, LucideIcon> = {
  Heart, Briefcase, Cake, GlassWater, Presentation, Rocket, Sparkles, Camera, Flower2, Music, Utensils,
};

export const serviceIcon = (key: string | null | undefined): LucideIcon => SERVICE_ICONS[key ?? ''] ?? Sparkles;
