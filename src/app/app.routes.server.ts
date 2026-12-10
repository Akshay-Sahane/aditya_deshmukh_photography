import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'gallery', renderMode: RenderMode.Prerender },
  { path: 'gallery/corporate', renderMode: RenderMode.Prerender },
  { path: 'gallery/fashion', renderMode: RenderMode.Prerender },
  { path: 'gallery/wedding', renderMode: RenderMode.Prerender },
  { path: 'gallery/product', renderMode: RenderMode.Prerender },
  { path: 'gallery/films', renderMode: RenderMode.Prerender },
  { path: 'gallery/videos', renderMode: RenderMode.Prerender },
  // Case-variant or custom category slugs fall back to client rendering cleanly.
  { path: 'gallery/:category', renderMode: RenderMode.Client },
  { path: 'contact', renderMode: RenderMode.Prerender },
  { path: '**', renderMode: RenderMode.Prerender }
];
