import type {
  BreadcrumbItem,
  ParsedRoute,
  RouteName,
} from '../types/index.ts';

/**
 * Hash-based client router with query parameter parsing and dynamic breadcrumb builder.
 */

interface RouteMetaEntry {
  label: string;
  parent: RouteName | null;
}

export const ROUTE_META: Record<RouteName, RouteMetaEntry> = {
  about: { label: 'About Bureau', parent: null },
  tours: { label: 'Excursions & Events', parent: null },
  schedule: { label: 'Upcoming Schedule', parent: 'tours' },
  calendar: { label: 'My Calendar', parent: null },
  gallery: { label: 'Photo Gallery', parent: null },
  contacts: { label: 'Contacts & Map', parent: null },
};

export const CATEGORY_LABELS: Record<string, string> = {
  cultural: 'Cultural Heritage',
  nature: 'Mountain & Nature',
  gastronomy: 'Gastronomy & Bazaars',
  events: 'Festivals & Workshops',
  adventure: 'Desert & Adventure',
};

function isRouteName(value: string): value is RouteName {
  return Object.prototype.hasOwnProperty.call(ROUTE_META, value);
}

export function parseHash(hashValue = ''): ParsedRoute {
  const cleaned = String(hashValue || '').replace(/^#/, '').trim();
  if (!cleaned) {
    return { route: 'about', params: {} };
  }

  const [rawRoute, queryString = ''] = cleaned.split('?');
  const route: RouteName = isRouteName(rawRoute) ? rawRoute : 'about';
  const params: Record<string, string> = {};

  if (queryString) {
    const searchParams = new URLSearchParams(queryString);
    searchParams.forEach((value, key) => {
      params[key] = value;
    });
  }

  return { route, params };
}

export function buildHash(
  route: RouteName | string,
  params: Record<string, string | number | null | undefined> = {},
): string {
  const safeRoute: RouteName = isRouteName(route) ? route : 'about';
  const entries = Object.entries(params)
    .filter((entry): entry is [string, string | number] => entry[1] !== '' && entry[1] !== null && entry[1] !== undefined)
    .map(([key, value]): [string, string] => [key, String(value)]);

  if (entries.length === 0) {
    return `#${safeRoute}`;
  }
  const query = new URLSearchParams(entries).toString();
  return `#${safeRoute}?${query}`;
}

export function buildBreadcrumbs(
  route: RouteName,
  params: Record<string, string> = {},
): BreadcrumbItem[] {
  const meta = ROUTE_META[route] || ROUTE_META.about;
  const trail: BreadcrumbItem[] = [{ label: 'Home', hash: '#about', current: false }];

  if (route === 'about') {
    trail.push({ label: meta.label, hash: '#about', current: true });
    return trail;
  }

  if (meta.parent && ROUTE_META[meta.parent]) {
    trail.push({
      label: ROUTE_META[meta.parent].label,
      hash: `#${meta.parent}`,
      current: false,
    });
  }

  const hasSubCrumb = Boolean(
    (route === 'tours' && params.category && CATEGORY_LABELS[params.category])
    || params.search,
  );

  trail.push({
    label: meta.label,
    hash: `#${route}`,
    current: !hasSubCrumb,
  });

  if (route === 'tours' && params.category && CATEGORY_LABELS[params.category]) {
    trail.push({
      label: CATEGORY_LABELS[params.category],
      hash: buildHash('tours', { category: params.category }),
      current: !params.search,
    });
  }

  if (params.search) {
    trail.push({
      label: `Search: "${params.search}"`,
      hash: buildHash(route, params),
      current: true,
    });
  }

  return trail;
}
