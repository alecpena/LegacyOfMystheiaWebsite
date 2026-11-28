import { Compass, Users, Flag, Sparkles, ScrollText, Moon, User, BookOpen, Map as MapIcon, Folder } from 'lucide-react';

const ICONS = { compass: Compass, users: Users, flag: Flag, sparkles: Sparkles, scroll: ScrollText, moon: Moon, user: User, book: BookOpen, map: MapIcon };

export function CategoryIcon({ name, size = 18 }: { name: string; size?: number }) {
  const Icon = ICONS[name as keyof typeof ICONS] ?? Folder;
  return <Icon size={size} aria-hidden="true" />;
}
