import { Component, inject, signal, computed, HostListener, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { GALLERY_CATEGORIES, GalleryCategory } from '../../core/services/gallery-api.service';
import { getCategorySlug } from '../../core/services/seo.service';

@Component({
    selector: 'app-header',
    standalone: true,
    imports: [RouterLink, RouterLinkActive],
    templateUrl: './header.component.html',
    styleUrl: './header.component.scss',
    host: {
        '[class.header--overlay]': 'isOverlayHeader()',
        '[class.header--menu-open]': 'menuOpen()',
    },
})
export class HeaderComponent {
    private readonly router = inject(Router);
    private readonly platformId = inject(PLATFORM_ID);

    /** Set to false to revert to the solid sticky navbar on all pages. */
    private readonly transparentOnHome = true;

    menuOpen = signal(false);
    galleryDropdownOpen = signal(false);
    mobileGalleryOpen = signal(false);
    isHomeRoute = signal(false);
    isFullscreen = signal(false);
    private closeTimer: ReturnType<typeof setTimeout> | null = null;

    readonly categories = GALLERY_CATEGORIES;

    readonly isOverlayHeader = computed(() => this.transparentOnHome && this.isHomeRoute());

    constructor() {
        this.updateHomeState(this.router.url);

        if (isPlatformBrowser(this.platformId)) {
            this.isFullscreen.set(!!document.fullscreenElement);
            this.router.events
                .pipe(filter(event => event instanceof NavigationEnd))
                .subscribe(event => {
                    this.menuOpen.set(false);
                    this.mobileGalleryOpen.set(false);
                    this.updateHomeState((event as NavigationEnd).urlAfterRedirects);
                });
        }
    }

    @HostListener('document:fullscreenchange')
    onFullscreenChange(): void {
        if (!isPlatformBrowser(this.platformId)) return;
        this.isFullscreen.set(!!document.fullscreenElement);
    }

    async toggleFullscreen(): Promise<void> {
        if (!isPlatformBrowser(this.platformId)) return;
        try {
            if (!document.fullscreenElement) {
                await document.documentElement.requestFullscreen();
            } else {
                await document.exitFullscreen();
            }
        } catch (err) {
            console.warn('[Header] Fullscreen toggle failed:', err);
        }
    }

    private updateHomeState(url: string): void {
        const path = url.split('?')[0].split('#')[0];
        this.isHomeRoute.set(path === '' || path === '/');
    }

    openDropdown(): void {
        if (this.closeTimer) {
            clearTimeout(this.closeTimer);
            this.closeTimer = null;
        }
        this.galleryDropdownOpen.set(true);
    }

    scheduleCloseDropdown(): void {
        this.closeTimer = setTimeout(() => {
            this.galleryDropdownOpen.set(false);
        }, 150);
    }

    toggleMenu(): void {
        this.menuOpen.update(open => !open);
    }

    closeMenu(): void {
        this.menuOpen.set(false);
        this.mobileGalleryOpen.set(false);
    }

    navigateGallery(category: GalleryCategory): void {
        this.galleryDropdownOpen.set(false);
        this.router.navigate(['/gallery', getCategorySlug(category)]);
    }

    navigateGalleryMobile(category: GalleryCategory): void {
        this.closeMenu();
        this.router.navigate(['/gallery', getCategorySlug(category)]);
    }

    scrollToAbout(): void {
        this.closeMenu();
        const scroll = () => {
            const el = document.getElementById('about');
            if (!el) return;
            const offset = this.isOverlayHeader()
                ? 0
                : (document.querySelector('.site-header')?.getBoundingClientRect().height ?? 84);
            const top = el.getBoundingClientRect().top + window.scrollY - offset;
            window.scrollTo({ top, behavior: 'smooth' });
        };
        if (this.isHomeRoute()) {
            scroll();
        } else {
            this.router.navigate(['/']).then(() => {
                setTimeout(scroll, 300);
            });
        }
    }
}
