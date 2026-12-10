import {
    Component, OnInit, OnDestroy, DestroyRef,
    signal, computed, inject, ElementRef, ViewChild, PLATFORM_ID
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule, isPlatformBrowser, NgOptimizedImage } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Title, Meta } from '@angular/platform-browser';
import { Subscription } from 'rxjs';
import { GalleryApiService, GalleryImage, GALLERY_CATEGORIES, GalleryCategory, isVideoMedia } from '../../core/services/gallery-api.service';
import { getYoutubeGalleryItems } from '../../core/config/youtube-videos';
import { LightboxComponent } from '../../shared/lightbox/lightbox.component';

@Component({
    selector: 'app-gallery',
    standalone: true,
    imports: [CommonModule, NgOptimizedImage, LightboxComponent],
    templateUrl: './gallery.component.html',
    styleUrl: './gallery.component.scss',
})
export class GalleryComponent implements OnInit, OnDestroy {
    private readonly api = inject(GalleryApiService);
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly titleService = inject(Title);
    private readonly metaService = inject(Meta);
    private readonly platformId = inject(PLATFORM_ID);
    private readonly destroyRef = inject(DestroyRef);

    private sentinelEl: ElementRef<HTMLDivElement> | undefined;
    private observer: IntersectionObserver | null = null;
    private activeRequest: Subscription | null = null;
    private initialized = false;

    @ViewChild('sentinel')
    set sentinel(el: ElementRef<HTMLDivElement> | undefined) {
        this.sentinelEl = el;
        if (isPlatformBrowser(this.platformId)) {
            this.setupObserver();
        }
    }

    readonly categories = GALLERY_CATEGORIES;

    activeCategory = signal<GalleryCategory>('Corporate');
    images = signal<GalleryImage[]>([]);
    isLoading = signal(false);
    isInitialLoad = signal(true);
    hasMore = signal(true);
    totalItems = signal<number | null>(null);

    private currentPage = 1;
    private hasNext = true;
    private loadingPage = false;

    readonly skeletonItems = Array.from({ length: 12 }, (_, i) => i);

    lightboxIndex = signal<number | null>(null);
    triggerElement: HTMLElement | null = null;

    lightboxPhotos = computed(() =>
        this.images().map((img, i) => ({
            id: i,
            title: img.fileName.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '),
            description: `${img.eventType}${img.youtubeId ? '' : ' collection'}`,
            filename: img.url,
            category: img.eventType as any,
            isVideo: isVideoMedia(img.fileName, img.url, img.youtubeId),
            youtubeId: img.youtubeId,
            watchUrl: img.watchUrl,
        }))
    );

    isVideo(img: GalleryImage): boolean {
        return isVideoMedia(img.fileName, img.url, img.youtubeId);
    }

    constructor() {
        this.titleService.setTitle('Gallery | Aditya Deshmukh Photography');
        this.metaService.updateTag({ name: 'description', content: 'Browse the full gallery — corporate, fashion, wedding, product, films and videos.' });
    }

    ngOnInit(): void {
        this.route.queryParams
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(params => {
                const cat = params['category'] as GalleryCategory;
                const validCat = this.categories.find(c => c === cat) ?? 'Corporate';
                if (!this.initialized || validCat !== this.activeCategory()) {
                    this.initialized = true;
                    this.loadCategory(validCat);
                }
            });
    }

    ngOnDestroy(): void {
        this.activeRequest?.unsubscribe();
        this.observer?.disconnect();
    }

    setCategory(cat: GalleryCategory): void {
        if (cat === this.activeCategory()) return;
        this.loadCategory(cat);
        this.router.navigate([], { queryParams: { category: cat }, replaceUrl: true });
    }

    private loadCategory(cat: GalleryCategory): void {
        this.activeRequest?.unsubscribe();
        this.activeCategory.set(cat);
        this.loadingPage = false;

        if (cat === 'Videos') {
            const ytVideos = getYoutubeGalleryItems();
            this.images.set(ytVideos);
            this.currentPage = 1;
            this.hasNext = false;
            this.hasMore.set(false);
            this.totalItems.set(ytVideos.length);
            this.isLoading.set(false);
            this.isInitialLoad.set(false);
            return;
        }

        this.images.set([]);
        this.currentPage = 1;
        this.hasNext = true;
        this.hasMore.set(true);
        this.totalItems.set(null);
        this.isInitialLoad.set(true);
        this.fetchPage();
    }

    loadNextPage(): void {
        this.fetchPage();
    }

    private fetchPage(): void {
        if (this.activeCategory() === 'Videos' || this.loadingPage || !this.hasNext) return;
        this.loadingPage = true;
        this.isLoading.set(true);

        this.activeRequest = this.api.getImages(this.activeCategory(), this.currentPage).subscribe({
            next: result => {
                this.images.update(imgs => [...imgs, ...result.images]);
                this.currentPage++;
                this.hasNext = result.pagination.hasNext;
                this.hasMore.set(this.hasNext);
                this.totalItems.set(result.pagination.totalItems);
                this.isInitialLoad.set(false);
                this.isLoading.set(false);
                this.loadingPage = false;

                if (isPlatformBrowser(this.platformId) && this.hasNext) {
                    requestAnimationFrame(() => this.checkSentinelInView());
                }
            },
            error: (err) => {
                console.error('[Gallery] API error:', err);
                this.isLoading.set(false);
                this.loadingPage = false;
                this.isInitialLoad.set(false);
            }
        });
    }

    private setupObserver(): void {
        this.observer?.disconnect();
        if (!this.sentinelEl?.nativeElement) return;

        this.observer = new IntersectionObserver(entries => {
            if (entries[0]?.isIntersecting && !this.loadingPage && this.hasNext) {
                this.fetchPage();
            }
        }, { rootMargin: '200px' });
        this.observer.observe(this.sentinelEl.nativeElement);
    }

    private checkSentinelInView(): void {
        const el = this.sentinelEl?.nativeElement;
        if (!el || this.loadingPage || !this.hasNext) return;
        const rect = el.getBoundingClientRect();
        if (rect.top <= window.innerHeight + 200) {
            this.fetchPage();
        }
    }

    onImgLoad(event: Event): void {
        const img = event.target as HTMLImageElement;
        const item = img.closest('.photo-item') as HTMLElement | null;
        if (!item) return;
        if (img.naturalWidth && img.naturalHeight) {
            const ratio = img.naturalWidth / img.naturalHeight;
            item.style.setProperty('--ratio', ratio.toFixed(4));
        }
        item.classList.add('loaded');
    }

    onImgError(event: Event): void {
        const img = event.target as HTMLImageElement;
        const item = img.closest('.photo-item') as HTMLElement | null;
        if (item) item.classList.add('load-error');
    }

    onVideoMetadata(event: Event): void {
        const video = event.target as HTMLVideoElement;
        const item = video.closest('.photo-item') as HTMLElement | null;
        if (!item) return;
        if (video.videoWidth && video.videoHeight) {
            const ratio = video.videoWidth / video.videoHeight;
            item.style.setProperty('--ratio', ratio.toFixed(4));
        }
        item.classList.add('loaded');
    }

    onVideoError(event: Event): void {
        const video = event.target as HTMLVideoElement;
        const item = video.closest('.photo-item') as HTMLElement | null;
        if (item) item.classList.add('load-error');
    }

    openLightbox(index: number, event: MouseEvent): void {
        this.triggerElement = event.currentTarget as HTMLElement;
        this.lightboxIndex.set(index);
    }

    closeLightbox(): void {
        this.lightboxIndex.set(null);
        this.triggerElement?.focus();
    }
}
