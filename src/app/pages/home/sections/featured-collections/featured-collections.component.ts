import {
    Component,
    OnInit,
    AfterViewInit,
    OnDestroy,
    DestroyRef,
    ElementRef,
    ViewChild,
    inject,
    signal,
    computed,
    PLATFORM_ID,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { GALLERY_CATEGORIES, GalleryApiService, GalleryCategory } from '../../../../core/services/gallery-api.service';
import { getCategorySlug } from '../../../../core/services/seo.service';
import { IMAGES } from '../../../../core/config/image-paths';
import { getYoutubeGalleryItems } from '../../../../core/config/youtube-videos';
import { ScrollRevealDirective } from '../../../../shared/directives/scroll-reveal.directive';

interface CollectionCard {
    category: GalleryCategory;
    slug: string;
    tagline: string;
    coverUrl: string;
    count: number | null;
    unit: 'shots' | 'videos';
}

const CATEGORY_CONFIG: Partial<Record<GalleryCategory, { tagline: string; fallbackCover: string }>> = {
    Corporate: { tagline: 'Executive events & brand storytelling', fallbackCover: IMAGES.goldenHour },
    Fashion: { tagline: 'Editorial portraits & studio lookbooks', fallbackCover: IMAGES.photoImage1 },
    Wedding: { tagline: 'Candid rituals & timeless celebrations', fallbackCover: IMAGES.photoMarriage },
    Product: { tagline: 'Crisp commercial & studio craft', fallbackCover: IMAGES.desertVastness },
    Films: { tagline: 'Behind-the-scenes & cinema set stills', fallbackCover: IMAGES.mountainDreams },
    Videos: { tagline: 'Highlight films, reels & motion stories', fallbackCover: IMAGES.forestWhispers },
};

function buildInitialCollections(): CollectionCard[] {
    const ytVideos = getYoutubeGalleryItems();
    return GALLERY_CATEGORIES.map(category => {
        const cfg = CATEGORY_CONFIG[category] ?? {
            tagline: 'Curated portfolio collection',
            fallbackCover: IMAGES.oceanSerenity,
        };
        if (category === 'Videos') {
            return {
                category,
                slug: getCategorySlug(category),
                tagline: cfg.tagline,
                coverUrl: ytVideos[0]?.thumbnailUrl ?? cfg.fallbackCover,
                count: ytVideos.length,
                unit: 'videos',
            };
        }
        return {
            category,
            slug: getCategorySlug(category),
            tagline: cfg.tagline,
            coverUrl: cfg.fallbackCover,
            count: null,
            unit: 'shots',
        };
    });
}

@Component({
    selector: 'app-featured-collections',
    standalone: true,
    imports: [RouterLink, ScrollRevealDirective],
    templateUrl: './featured-collections.component.html',
    styleUrl: './featured-collections.component.scss',
})
export class FeaturedCollectionsComponent implements OnInit, AfterViewInit, OnDestroy {
    private readonly api = inject(GalleryApiService);
    private readonly platformId = inject(PLATFORM_ID);
    private readonly destroyRef = inject(DestroyRef);

    @ViewChild('track') trackEl?: ElementRef<HTMLDivElement>;

    collections = signal<CollectionCard[]>(buildInitialCollections());
    isSlider = computed(() => this.collections().length > 4);
    displayCollections = computed(() =>
        this.isSlider() ? [...this.collections(), ...this.collections()] : this.collections()
    );
    isDragging = signal(false);

    private isTouching = false;
    private manualPauseUntil = 0;
    private rafId: number | null = null;
    private lastTime = 0;
    private dragStartX = 0;
    private dragStartScrollLeft = 0;
    private hasDragged = false;

    ngOnInit(): void {
        if (!isPlatformBrowser(this.platformId)) return;

        const apiCategories = this.collections().filter(col => col.category !== 'Videos');
        const requests = apiCategories.map(col =>
            this.api.getImages(col.category, 1, 1).pipe(catchError(() => of(null)))
        );

        forkJoin(requests)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(results => {
                const byCategory = new Map<GalleryCategory, { coverUrl?: string; count?: number }>();
                apiCategories.forEach((col, idx) => {
                    const res = results[idx];
                    if (!res) return;
                    const first = res.images[0];
                    byCategory.set(col.category, {
                        coverUrl: first ? (first.thumbnailUrl ?? first.url) : undefined,
                        count: res.pagination?.totalItems,
                    });
                });

                this.collections.update(current =>
                    current.map(col => {
                        const update = byCategory.get(col.category);
                        if (!update) return col;
                        return {
                            ...col,
                            coverUrl: update.coverUrl ?? col.coverUrl,
                            count: update.count ?? col.count,
                        };
                    })
                );
            });
    }

    ngAfterViewInit(): void {
        if (!isPlatformBrowser(this.platformId) || !this.isSlider()) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        const tick = (now: number) => {
            const el = this.trackEl?.nativeElement;
            if (el && this.lastTime > 0) {
                const dt = Math.min(0.05, (now - this.lastTime) / 1000);
                const paused = this.isTouching || this.isDragging() || now < this.manualPauseUntil;
                if (!paused) {
                    el.scrollLeft += 52 * dt;
                    this.wrapScroll(el);
                }
            }
            this.lastTime = now;
            this.rafId = requestAnimationFrame(tick);
        };

        this.rafId = requestAnimationFrame(tick);
    }

    ngOnDestroy(): void {
        if (this.rafId !== null) {
            cancelAnimationFrame(this.rafId);
            this.rafId = null;
        }
    }

    slide(direction: -1 | 1): void {
        const el = this.trackEl?.nativeElement;
        if (!el) return;

        const halfWidth = el.scrollWidth / 2;
        if (direction === -1 && el.scrollLeft <= 10) {
            el.scrollLeft += halfWidth;
        } else if (direction === 1 && el.scrollLeft >= halfWidth - 10) {
            el.scrollLeft -= halfWidth;
        }

        this.manualPauseUntil = performance.now() + 1200;
        const step = Math.max(280, el.clientWidth * 0.75);
        el.scrollBy({ left: direction * step, behavior: 'smooth' });
    }

    setTouching(touching: boolean): void {
        this.isTouching = touching;
        if (!touching) {
            this.manualPauseUntil = performance.now() + 800;
        }
    }

    onPointerDown(event: PointerEvent): void {
        if (!this.isSlider() || event.pointerType !== 'mouse' || event.button !== 0) return;
        const el = this.trackEl?.nativeElement;
        if (!el) return;

        this.isDragging.set(true);
        this.hasDragged = false;
        this.dragStartX = event.clientX;
        this.dragStartScrollLeft = el.scrollLeft;
        el.setPointerCapture?.(event.pointerId);
    }

    onPointerMove(event: PointerEvent): void {
        if (!this.isDragging()) return;
        const el = this.trackEl?.nativeElement;
        if (!el) return;

        const delta = event.clientX - this.dragStartX;
        if (Math.abs(delta) > 6) {
            this.hasDragged = true;
        }
        el.scrollLeft = this.dragStartScrollLeft - delta;
        this.wrapScroll(el);
    }

    onPointerUp(event: PointerEvent): void {
        if (!this.isDragging()) return;
        this.isDragging.set(false);
        this.manualPauseUntil = performance.now() + 800;
        this.trackEl?.nativeElement.releasePointerCapture?.(event.pointerId);
        setTimeout(() => (this.hasDragged = false), 0);
    }

    onCardClick(event: MouseEvent): void {
        if (this.hasDragged) {
            event.preventDefault();
            event.stopPropagation();
        }
    }

    onScroll(): void {
        if (!this.isSlider()) return;
        const el = this.trackEl?.nativeElement;
        if (el) this.wrapScroll(el);
    }

    private wrapScroll(el: HTMLDivElement): void {
        const halfWidth = el.scrollWidth / 2;
        if (halfWidth <= 0) return;
        if (el.scrollLeft >= halfWidth) {
            el.scrollLeft -= halfWidth;
        } else if (el.scrollLeft <= 0 && (this.isDragging() || this.isTouching)) {
            el.scrollLeft += halfWidth;
        }
    }
}
