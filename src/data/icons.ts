import raw from './icons.json';

const icons = raw as Record<string, string | null>;

/** Simple Icons path data (24x24 viewBox, CC0). */
export function iconPath(slug: string): string | undefined {
  return icons[slug] ?? undefined;
}
