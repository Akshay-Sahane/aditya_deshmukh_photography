import { Routes } from '@angular/router';

const loadGalleryComponent = () =>
    import('./pages/gallery/gallery.component').then((m) => m.GalleryComponent);

export const routes: Routes = [
    {
        path: '',
        loadComponent: () =>
            import('./pages/home/home.component').then((m) => m.HomeComponent),
    },
    {
        path: 'gallery',
        loadComponent: loadGalleryComponent,
    },
    {
        path: 'gallery/corporate',
        data: { category: 'Corporate' },
        loadComponent: loadGalleryComponent,
    },
    {
        path: 'gallery/fashion',
        data: { category: 'Fashion' },
        loadComponent: loadGalleryComponent,
    },
    {
        path: 'gallery/wedding',
        data: { category: 'Wedding' },
        loadComponent: loadGalleryComponent,
    },
    {
        path: 'gallery/product',
        data: { category: 'Product' },
        loadComponent: loadGalleryComponent,
    },
    {
        path: 'gallery/films',
        data: { category: 'Films' },
        loadComponent: loadGalleryComponent,
    },
    {
        path: 'gallery/videos',
        data: { category: 'Videos' },
        loadComponent: loadGalleryComponent,
    },
    {
        path: 'gallery/:category',
        loadComponent: loadGalleryComponent,
    },
    {
        path: 'contact',
        loadComponent: () =>
            import('./pages/contact/contact.component').then((m) => m.ContactComponent),
    },
    {
        path: '**',
        redirectTo: '',
    },
];
