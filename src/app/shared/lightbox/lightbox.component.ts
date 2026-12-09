import {
    Component,
    OnInit,
    OnDestroy,
    AfterViewInit,
    ViewChild,
    ElementRef,
    HostListener,
    input,
    output,
    signal,
    computed,
    effect,
    untracked,
    inject,
    PLATFORM_ID,
} from '@angular/core';
import { isPlatformBrowser, DOCUMENT, NgOptimizedImage } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

export interface LightboxPhoto {
    id: number;
    title: string;
    description: string;
    filename: string;
    category: string;
    isVideo?: boolean;
    youtubeId?: string;
    watchUrl?: string;
}

@Component({
    selector: 'app-lightbox',
    standalone: true,
    imports: [NgOptimizedImage],
    templateUrl: './lightbox.component.html',
    styleUrl: './lightbox.component.scss',
})
export class LightboxComponent implements OnInit, OnDestroy, AfterViewInit {
    photos = input<LightboxPhoto[]>([]);
    activeIndex = input<number>(0);
    hasMore = input<boolean>(false);
    loadingMore = input<boolean>(false);

    close = output<void>();
    loadMore = output<void>();

    @ViewChild('closeBtn') closeBtn!: ElementRef<HTMLButtonElement>;
    @ViewChild('photoStage') photoStage?: ElementRef<HTMLDivElement>;

    private readonly platformId = inject(PLATFORM_ID);
    private readonly document = inject(DOCUMENT);
    private readonly sanitizer = inject(DomSanitizer);

    readonly minZoom = 1;
    readonly maxZoom = 4;

    currentIndex = signal(0);
    zoom = signal(1);
    panX = signal(0);
    panY = signal(0);
    isInteracting = signal(false);
    isPlaying = signal(false);
    showInfo = signal(false);

    imageTransform = computed(
        () => `translate3d(${this.panX()}px, ${this.panY()}px, 0) scale(${this.zoom()})`
    );
    zoomPercent = computed(() => Math.round(this.zoom() * 100));

    private pendingAdvance = false;
    private lastPrefetchCount = -1;
    private slideshowTimer: ReturnType<typeof setInterval> | null = null;
    private pointers = new Map<number, { x: number; y: number }>();
    private dragStart: { x: number; y: number; panX: number; panY: number } | null = null;
    private lastPinchDist = 0;
    private lastTapTime = 0;
    private lastTapPos: { x: number; y: number } | null = null;

    currentPhoto = computed(() => this.photos()[this.currentIndex()]);
    isCurrentVideo = computed(() => !!this.currentPhoto()?.isVideo);
    youtubeEmbedUrl = computed<SafeResourceUrl | null>(() => {
        const id = this.currentPhoto()?.youtubeId;
        if (!id) return null;
        return this.sanitizer.bypassSecurityTrustResourceUrl(
            `https://www.youtube.com/embed/${id}?autoplay=1&rel=0&playsinline=1`
        );
    });
    hasPrev = computed(() => this.currentIndex() > 0);
    hasNext = computed(() => this.currentIndex() < this.photos().length - 1);
    canGoNext = computed(() => this.hasNext() || this.hasMore());
    whatsappInquiryUrl = computed(() => {
        const photo = this.currentPhoto();
        if (!photo) return 'https://wa.me/919022800857';
        const msg = `Hi Aditya, I saw "${photo.title}" in your ${photo.category} gallery and would love to inquire about a similar shoot.`;
        return `https://wa.me/919022800857?text=${encodeURIComponent(msg)}`;
    });

    constructor() {
        effect(() => {
            const total = this.photos().length;
            const idx = this.currentIndex();
            const more = this.hasMore();
            const loading = this.loadingMore();

            untracked(() => {
                if (this.pendingAdvance && idx < total - 1) {
                    this.pendingAdvance = false;
                    this.resetZoom();
                    this.currentIndex.set(idx + 1);
                    return;
                }

                if (this.isPlaying() && this.isCurrentVideo()) {
                    this.stopSlideshow();
                }

                if (!more && !loading && idx >= total - 1) {
                    this.pendingAdvance = false;
                    if (this.isPlaying()) {
                        this.stopSlideshow();
                    }
                }

                if (more && !loading && total > 0 && idx >= total - 3 && this.lastPrefetchCount !== total) {
                    this.lastPrefetchCount = total;
                    this.loadMore.emit();
                }
            });
        });
    }

    ngOnInit(): void {
        this.currentIndex.set(this.activeIndex());
        if (isPlatformBrowser(this.platformId)) {
            this.document.body.style.overflow = 'hidden';
        }
    }

    ngOnDestroy(): void {
        this.stopSlideshow();
        if (isPlatformBrowser(this.platformId)) {
            this.document.body.style.overflow = '';
        }
    }

    ngAfterViewInit(): void {
        if (isPlatformBrowser(this.platformId)) {
            this.closeBtn?.nativeElement?.focus();
        }
    }

    @HostListener('document:keydown', ['$event'])
    onKeydown(event: KeyboardEvent): void {
        if (event.key === 'Escape') {
            this.close.emit();
        } else if (event.key === 'ArrowLeft') {
            this.prev();
        } else if (event.key === 'ArrowRight') {
            this.next();
        } else if (event.key === '+' || event.key === '=') {
            if (!this.isCurrentVideo()) this.zoomIn();
        } else if (event.key === '-') {
            if (!this.isCurrentVideo()) this.zoomOut();
        } else if (event.key === '0') {
            if (!this.isCurrentVideo()) this.resetZoom();
        }
    }

    prev(): void {
        this.stopSlideshow();
        this.pendingAdvance = false;
        if (this.hasPrev()) {
            this.resetZoom();
            this.currentIndex.update(i => i - 1);
        }
    }

    next(fromSlideshow = false): void {
        if (!fromSlideshow) {
            this.stopSlideshow();
        }
        if (this.hasNext()) {
            this.pendingAdvance = false;
            this.resetZoom();
            this.currentIndex.update(i => i + 1);
        } else if (this.hasMore()) {
            this.pendingAdvance = true;
            if (!this.loadingMore()) {
                this.loadMore.emit();
            }
        } else if (fromSlideshow) {
            this.stopSlideshow();
        }
    }

    selectPhoto(index: number): void {
        this.stopSlideshow();
        this.pendingAdvance = false;
        if (index >= 0 && index < this.photos().length && index !== this.currentIndex()) {
            this.resetZoom();
            this.currentIndex.set(index);
        }
    }

    toggleSlideshow(): void {
        if (this.isPlaying()) {
            this.stopSlideshow();
        } else if (isPlatformBrowser(this.platformId) && this.canGoNext() && !this.isCurrentVideo()) {
            this.resetZoom();
            this.isPlaying.set(true);
            this.slideshowTimer = setInterval(() => this.next(true), 3500);
        }
    }

    toggleInfo(): void {
        this.showInfo.update(v => !v);
    }

    private stopSlideshow(): void {
        this.isPlaying.set(false);
        if (this.slideshowTimer) {
            clearInterval(this.slideshowTimer);
            this.slideshowTimer = null;
        }
    }

    zoomIn(): void {
        if (this.isCurrentVideo()) return;
        this.setZoomCentered(this.clampZoom(this.zoom() + 0.5));
    }

    zoomOut(): void {
        if (this.isCurrentVideo()) return;
        this.setZoomCentered(this.clampZoom(this.zoom() - 0.5));
    }

    resetZoom(): void {
        this.zoom.set(1);
        this.panX.set(0);
        this.panY.set(0);
        this.isInteracting.set(false);
        this.pointers.clear();
        this.dragStart = null;
        this.lastPinchDist = 0;
    }

    onWheel(event: WheelEvent): void {
        if (this.isCurrentVideo()) return;
        event.preventDefault();
        const step = event.deltaY < 0 ? 0.25 : -0.25;
        const nextZoom = this.clampZoom(this.zoom() + step);
        this.setZoomAt(nextZoom, event.clientX, event.clientY);
    }

    onDoubleClick(event: MouseEvent): void {
        if (this.isCurrentVideo()) return;
        if (this.zoom() > 1) {
            this.resetZoom();
        } else {
            this.setZoomAt(2.2, event.clientX, event.clientY);
        }
    }

    onPointerDown(event: PointerEvent): void {
        if (this.isCurrentVideo()) return;
        if (event.pointerType === 'mouse' && event.button !== 0) return;

        const target = event.currentTarget as HTMLElement;
        target.setPointerCapture?.(event.pointerId);
        this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

        if (this.pointers.size === 1) {
            this.dragStart = {
                x: event.clientX,
                y: event.clientY,
                panX: this.panX(),
                panY: this.panY(),
            };
            this.isInteracting.set(this.zoom() > 1);
        } else if (this.pointers.size === 2) {
            this.isInteracting.set(true);
            this.dragStart = null;
            this.lastPinchDist = this.getPinchDistance();
        }
    }

    onPointerMove(event: PointerEvent): void {
        if (!this.pointers.has(event.pointerId)) return;
        this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

        if (this.pointers.size === 2) {
            const dist = this.getPinchDistance();
            if (this.lastPinchDist > 0 && dist > 0) {
                const mid = this.getPinchMidpoint();
                const nextZoom = this.clampZoom(this.zoom() * (dist / this.lastPinchDist));
                this.setZoomAt(nextZoom, mid.x, mid.y);
            }
            this.lastPinchDist = dist;
        } else if (this.pointers.size === 1 && this.zoom() > 1 && this.dragStart) {
            const dx = event.clientX - this.dragStart.x;
            const dy = event.clientY - this.dragStart.y;
            const clamped = this.clampPan(
                this.dragStart.panX + dx,
                this.dragStart.panY + dy,
                this.zoom()
            );
            this.panX.set(clamped.x);
            this.panY.set(clamped.y);
        }
    }

    onPointerUp(event: PointerEvent): void {
        const hadMovedFar =
            this.dragStart !== null &&
            Math.hypot(event.clientX - this.dragStart.x, event.clientY - this.dragStart.y) > 10;

        this.pointers.delete(event.pointerId);

        if (this.pointers.size < 2) {
            this.lastPinchDist = 0;
        }

        if (this.pointers.size === 1) {
            const remaining = this.pointers.values().next().value;
            if (remaining) {
                this.dragStart = {
                    x: remaining.x,
                    y: remaining.y,
                    panX: this.panX(),
                    panY: this.panY(),
                };
            }
        } else {
            this.dragStart = null;
            this.isInteracting.set(false);
        }

        if (event.pointerType === 'touch' && !hadMovedFar && this.pointers.size === 0) {
            const now = Date.now();
            if (
                this.lastTapPos &&
                now - this.lastTapTime < 300 &&
                Math.hypot(event.clientX - this.lastTapPos.x, event.clientY - this.lastTapPos.y) < 24
            ) {
                this.lastTapTime = 0;
                this.lastTapPos = null;
                if (this.zoom() > 1) {
                    this.resetZoom();
                } else {
                    this.setZoomAt(2.2, event.clientX, event.clientY);
                }
            } else {
                this.lastTapTime = now;
                this.lastTapPos = { x: event.clientX, y: event.clientY };
            }
        }
    }

    onBackdropClick(event: MouseEvent): void {
        if (event.target === event.currentTarget) {
            this.close.emit();
        }
    }

    private clampZoom(value: number): number {
        return Math.min(this.maxZoom, Math.max(this.minZoom, Math.round(value * 100) / 100));
    }

    private setZoomCentered(nextZoom: number): void {
        if (nextZoom <= 1) {
            this.resetZoom();
            return;
        }
        const ratio = nextZoom / this.zoom();
        const clamped = this.clampPan(this.panX() * ratio, this.panY() * ratio, nextZoom);
        this.zoom.set(nextZoom);
        this.panX.set(clamped.x);
        this.panY.set(clamped.y);
    }

    private setZoomAt(nextZoom: number, clientX: number, clientY: number): void {
        if (nextZoom <= 1) {
            this.resetZoom();
            return;
        }
        const stage = this.photoStage?.nativeElement;
        if (!stage) {
            this.setZoomCentered(nextZoom);
            return;
        }
        const rect = stage.getBoundingClientRect();
        const dx = clientX - (rect.left + rect.width / 2);
        const dy = clientY - (rect.top + rect.height / 2);
        const oldZoom = this.zoom();
        const rawX = dx - ((dx - this.panX()) * nextZoom) / oldZoom;
        const rawY = dy - ((dy - this.panY()) * nextZoom) / oldZoom;
        const clamped = this.clampPan(rawX, rawY, nextZoom);
        this.zoom.set(nextZoom);
        this.panX.set(clamped.x);
        this.panY.set(clamped.y);
    }

    private clampPan(x: number, y: number, zoom: number): { x: number; y: number } {
        const stage = this.photoStage?.nativeElement;
        if (!stage || zoom <= 1) return { x: 0, y: 0 };
        const rect = stage.getBoundingClientRect();
        const maxX = (rect.width * (zoom - 1)) / 2;
        const maxY = (rect.height * (zoom - 1)) / 2;
        return {
            x: Math.min(maxX, Math.max(-maxX, x)),
            y: Math.min(maxY, Math.max(-maxY, y)),
        };
    }

    private getPinchDistance(): number {
        const pts = Array.from(this.pointers.values());
        if (pts.length < 2) return 0;
        return Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    }

    private getPinchMidpoint(): { x: number; y: number } {
        const pts = Array.from(this.pointers.values());
        if (pts.length < 2) return { x: 0, y: 0 };
        return {
            x: (pts[0].x + pts[1].x) / 2,
            y: (pts[0].y + pts[1].y) / 2,
        };
    }
}
