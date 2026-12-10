import { Component, OnInit, DestroyRef, ElementRef, ViewChild, inject, signal, computed, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { GALLERY_CATEGORIES, GalleryApiService, GalleryCategory } from '../../../../core/services/gallery-api.service';
import { IMAGES } from '../../../../core/config/image-paths';
import { getYoutubeGalleryItems } from '../../../../core/config/youtube-videos';
import { ScrollRevealDirective } from '../../../../shared/directives/scroll-reveal.directive';

interface CollectionCard {
    category: GalleryCategory;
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
                tagline: cfg.tagline,
                coverUrl: ytVideos[0]?.thumbnailUrl ?? cfg.fallbackCover,
                count: ytVideos.length,
                unit: 'videos',
            };
        }
        return {
            category,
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
export class FeaturedCollectionsComponent implements OnInit {
    private readonly api = inject(GalleryApiService);
    private readonly platformId = inject(PLATFORM_ID);
    private readonly destroyRef = inject(DestroyRef);

    @ViewChild('track') trackEl?: ElementRef<HTMLDivElement>;

    collections = signal<CollectionCard[]>(buildInitialCollections());
    isSlider = computed(() => this.collections().length > 4);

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

    slide(direction: -1 | 1): void {
        const el = this.trackEl?.nativeElement;
        if (!el) return;
        const step = Math.max(280, el.clientWidth * 0.75);
        el.scrollBy({ left: direction * step, behavior: 'smooth' });
    }
}
