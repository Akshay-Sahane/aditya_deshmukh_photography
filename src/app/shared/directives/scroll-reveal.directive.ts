import { Directive, ElementRef, OnInit, OnDestroy, inject, PLATFORM_ID, Renderer2 } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

/**
 * Adds `.reveal-ready` on mount in the browser and `.revealed` once the element
 * enters the viewport, enabling subtle scroll-reveal CSS transitions.
 */
@Directive({
    selector: '[appScrollReveal]',
    standalone: true,
})
export class ScrollRevealDirective implements OnInit, OnDestroy {
    private readonly el = inject(ElementRef<HTMLElement>);
    private readonly renderer = inject(Renderer2);
    private readonly platformId = inject(PLATFORM_ID);
    private observer: IntersectionObserver | null = null;

    ngOnInit(): void {
        if (!isPlatformBrowser(this.platformId)) return;

        const nativeEl = this.el.nativeElement;
        this.renderer.addClass(nativeEl, 'reveal-ready');

        this.observer = new IntersectionObserver(
            entries => {
                if (entries[0]?.isIntersecting) {
                    this.renderer.addClass(nativeEl, 'revealed');
                    this.observer?.disconnect();
                    this.observer = null;
                }
            },
            { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
        );

        this.observer.observe(nativeEl);
    }

    ngOnDestroy(): void {
        this.observer?.disconnect();
    }
}
