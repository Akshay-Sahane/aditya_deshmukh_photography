import {
    Component,
    OnDestroy,
    input,
    signal,
    computed,
    effect,
    untracked,
    PLATFORM_ID,
    inject,
} from '@angular/core';
import { isPlatformBrowser, NgOptimizedImage } from '@angular/common';
import { RouterLink } from '@angular/router';

export interface CarouselSlide {
    image: string;
    title: string;
    subtitle?: string;
}

@Component({
    selector: 'app-carousel',
    standalone: true,
    imports: [NgOptimizedImage, RouterLink],
    templateUrl: './carousel.component.html',
    styleUrl: './carousel.component.scss',
})
export class CarouselComponent implements OnDestroy {
    slides = input<CarouselSlide[]>([]);
    interval = input(5000);
    loading = input(false);

    private readonly platformId = inject(PLATFORM_ID);
    private timer: ReturnType<typeof setInterval> | null = null;
    private animTimer: ReturnType<typeof setTimeout> | null = null;
    private touchStartX: number | null = null;
    private touchStartY: number | null = null;

    activeIndex = signal(0);
    isAnimating = signal(false);
    animKey = signal(0);

    /** Tracks which slide images have finished loading */
    loadedSlides = signal<Set<number>>(new Set());

    total = computed(() => this.slides().length);
    current = computed(() => this.slides()[this.activeIndex()]);

    constructor() {
        effect(() => {
            const count = this.slides().length;
            const intervalMs = this.interval();

            untracked(() => {
                this.activeIndex.set(0);
                this.isAnimating.set(false);
                this.loadedSlides.set(new Set());
                this.animKey.update(k => k + 1);
                this.stopTimer();

                if (isPlatformBrowser(this.platformId) && count > 1 && intervalMs > 0) {
                    this.startTimer();
                }
            });
        });
    }

    isSlideLoaded(index: number): boolean {
        return this.loadedSlides().has(index);
    }

    onSlideImageLoad(index: number): void {
        this.loadedSlides.update(s => new Set([...s, index]));
    }

    shouldRenderSlide(index: number): boolean {
        const count = this.total();
        if (count === 0) return false;
        const active = this.activeIndex();
        return index === active || index === (active + 1) % count || this.isSlideLoaded(index);
    }

    ngOnDestroy(): void {
        this.stopTimer();
        if (this.animTimer) {
            clearTimeout(this.animTimer);
            this.animTimer = null;
        }
    }

    goTo(index: number): void {
        const count = this.total();
        if (count <= 1 || this.isAnimating()) return;
        const targetIndex = ((index % count) + count) % count;
        if (targetIndex === this.activeIndex()) return;

        this.isAnimating.set(true);
        this.activeIndex.set(targetIndex);
        this.animKey.update(k => k + 1);
        if (this.animTimer) clearTimeout(this.animTimer);
        this.animTimer = setTimeout(() => this.isAnimating.set(false), 700);
        this.restartTimer();
    }

    prev(): void { this.goTo(this.activeIndex() - 1); }
    next(): void { this.goTo(this.activeIndex() + 1); }

    onTouchStart(event: TouchEvent): void {
        const touch = event.touches[0];
        if (!touch) return;
        this.touchStartX = touch.clientX;
        this.touchStartY = touch.clientY;
    }

    onTouchEnd(event: TouchEvent): void {
        if (this.touchStartX === null || this.touchStartY === null) return;
        const touch = event.changedTouches[0];
        if (!touch) return;

        const dx = touch.clientX - this.touchStartX;
        const dy = touch.clientY - this.touchStartY;
        this.touchStartX = null;
        this.touchStartY = null;

        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
            if (dx < 0) this.next();
            else this.prev();
        }
    }

    private startTimer(): void {
        this.timer = setInterval(() => this.next(), this.interval());
    }

    private stopTimer(): void {
        if (this.timer) { clearInterval(this.timer); this.timer = null; }
    }

    private restartTimer(): void {
        this.stopTimer();
        if (isPlatformBrowser(this.platformId) && this.total() > 1 && this.interval() > 0) {
            this.startTimer();
        }
    }

}
