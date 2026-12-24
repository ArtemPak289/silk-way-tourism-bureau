import { describe, expect, test } from 'vitest';
import {
  buildBreadcrumbs,
  buildHash,
  parseHash,
} from '../src/services/router.ts';

describe('router service', () => {
  test('parseHash extracts valid routes, query parameters, and falls back to about', () => {
    expect(parseHash('')).toEqual({ route: 'about', params: {} });
    expect(parseHash('#tours?category=cultural&search=khiva')).toEqual({
      route: 'tours',
      params: { category: 'cultural', search: 'khiva' },
    });
    expect(parseHash('#unknown-page')).toEqual({ route: 'about', params: {} });
  });

  test('buildHash formats route and non-empty query parameters', () => {
    expect(buildHash('tours')).toBe('#tours');
    expect(buildHash('tours', { category: 'nature', search: '' })).toBe('#tours?category=nature');
    expect(buildHash('invalid')).toBe('#about');
  });

  test('buildBreadcrumbs constructs hierarchical breadcrumb trails', () => {
    const aboutTrail = buildBreadcrumbs('about');
    expect(aboutTrail.map((c) => c.label)).toEqual(['Home', 'About Bureau']);
    expect(aboutTrail[1].current).toBe(true);

    const scheduleTrail = buildBreadcrumbs('schedule');
    expect(scheduleTrail.map((c) => c.label)).toEqual([
      'Home',
      'Excursions & Events',
      'Upcoming Schedule',
    ]);

    const filteredTrail = buildBreadcrumbs('tours', { category: 'cultural', search: 'registan' });
    expect(filteredTrail.map((c) => c.label)).toEqual([
      'Home',
      'Excursions & Events',
      'Cultural Heritage',
      'Search: "registan"',
    ]);
    expect(filteredTrail[3].current).toBe(true);
  });
});
