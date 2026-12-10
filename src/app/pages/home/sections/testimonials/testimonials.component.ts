import {
    Component,
    AfterViewInit,
    OnDestroy,
    ElementRef,
    ViewChild,
    signal,
    inject,
    PLATFORM_ID,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { ScrollRevealDirective } from '../../../../shared/directives/scroll-reveal.directive';

interface Testimonial {
    id: number;
    quote: string;
    clientName: string;
    eventTag: string;
    rating: number;
}

const TESTIMONIALS: Testimonial[] = [
    { id: 1, quote: "Working with this photographer was an absolute dream. Every shot from our wedding day tells a story — we couldn't be happier with the results.", clientName: 'Sarah & James Mitchell', eventTag: 'Wedding · Pune', rating: 5 },
    { id: 2, quote: 'The portrait session exceeded all my expectations. The photographer has a rare gift for making you feel at ease while capturing something truly special.', clientName: 'Elena Vasquez', eventTag: 'Fashion · Mumbai', rating: 5 },
    { id: 3, quote: 'I commissioned a series of landscape prints for my office and the quality is stunning. Each image has a depth and atmosphere that photographs rarely achieve.', clientName: 'David Okafor', eventTag: 'Print Commission', rating: 4 },
    { id: 4, quote: 'Our corporate event was documented beautifully. Every key moment was captured with professionalism and a creative eye that set these photos apart.', clientName: 'Priya Sharma', eventTag: 'Corporate · Pune', rating: 5 },
];

@Component({
    selector: 'app-testimonials',
    standalone: true,
    imports: [ScrollRevealDirective],
    templateUrl: './testimonials.component.html',
    styleUrl: './testimonials.component.scss',
})
export class TestimonialsComponent implements AfterViewInit, OnDestroy {
    private readonly platformId = inject(PLATFORM_ID);

    @ViewChild('viewport') viewportEl?: ElementRef<HTMLDivElement>;

    readonly doubled = [...TESTIMONIALS, ...TESTIMONIALS];
    isDragging = signal(false);

    private isTouching = false;
    private manualPauseUntil = 0;
    private rafId: number | null = null;
    private lastTime = 0;
    private dragStartX = 0;
    private dragStartScrollLeft = 0;

    ngAfterViewInit(): void {
        if (!isPlatformBrowser(this.platformId)) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        const tick = (now: number) => {
            const el = this.viewportEl?.nativeElement;
            if (el && this.lastTime > 0) {
                const dt = Math.min(0.05, (now - this.lastTime) / 1000);
                const paused = this.isTouching || this.isDragging() || now < this.manualPauseUntil;
                if (!paused) {
                    el.scrollLeft += 68 * dt;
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
        const el = this.viewportEl?.nativeElement;
        if (!el) return;

        const halfWidth = el.scrollWidth / 2;
        if (direction === -1 && el.scrollLeft <= 10) {
            el.scrollLeft += halfWidth;
        } else if (direction === 1 && el.scrollLeft >= halfWidth - 10) {
            el.scrollLeft -= halfWidth;
        }

        this.manualPauseUntil = performance.now() + 1200;
        const step = Math.min(364, Math.max(280, el.clientWidth * 0.8));
        el.scrollBy({ left: direction * step, behavior: 'smooth' });
    }

    setTouching(touching: boolean): void {
        this.isTouching = touching;
        if (!touching) {
            this.manualPauseUntil = performance.now() + 800;
        }
    }

    onPointerDown(event: PointerEvent): void {
        if (event.pointerType !== 'mouse' || event.button !== 0) return;
        const el = this.viewportEl?.nativeElement;
        if (!el) return;

        this.isDragging.set(true);
        this.dragStartX = event.clientX;
        this.dragStartScrollLeft = el.scrollLeft;
        el.setPointerCapture?.(event.pointerId);
    }

    onPointerMove(event: PointerEvent): void {
        if (!this.isDragging()) return;
        const el = this.viewportEl?.nativeElement;
        if (!el) return;

        el.scrollLeft = this.dragStartScrollLeft - (event.clientX - this.dragStartX);
        this.wrapScroll(el);
    }

    onPointerUp(event: PointerEvent): void {
        if (!this.isDragging()) return;
        this.isDragging.set(false);
        this.manualPauseUntil = performance.now() + 800;
        this.viewportEl?.nativeElement.releasePointerCapture?.(event.pointerId);
    }

    onScroll(): void {
        const el = this.viewportEl?.nativeElement;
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

    getStars(rating: number): number[] {
        return Array.from({ length: rating }, (_, i) => i);
    }
}
