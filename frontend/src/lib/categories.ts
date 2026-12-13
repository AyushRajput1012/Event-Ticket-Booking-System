import { Mic2, Presentation, Theater, Trophy, type LucideIcon } from 'lucide-react';
import type { Category } from '../types';

/** Display metadata for each event category. */
export const CATEGORY_META: Record<Category, { label: string; icon: LucideIcon; color: string; tint: string }> = {
  CONCERT: { label: 'Concert', icon: Mic2, color: 'bg-concert', tint: 'bg-concert/10 text-concert' },
  CONFERENCE: { label: 'Conference', icon: Presentation, color: 'bg-conference', tint: 'bg-conference/10 text-conference' },
  SPORTS: { label: 'Sports', icon: Trophy, color: 'bg-sports', tint: 'bg-sports/10 text-sports' },
  THEATRE: { label: 'Theatre', icon: Theater, color: 'bg-theatre', tint: 'bg-theatre/10 text-theatre' },
};
