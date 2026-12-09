import { Component, OnInit, DestroyRef, inject, signal, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title, Meta } from '@angular/platform-browser';
import { CarouselComponent, CarouselSlide } from '../../shared/carousel/carousel.component';
import { AboutMeComponent } from './sections/about-me/about-me.component';
import { FeaturedCollectionsComponent } from './sections/featured-collections/featured-collections.component';
import { BeforeAfterComponent } from './sections/before-after/before-after.component';
import { ServicesComponent } from './sections/services/services.component';
import { TestimonialsComponent } from './sections/testimonials/testimonials.component';
import { GalleryApiService } from '../../core/services/gallery-api.service';

@Component({
    selector: 'app-home',
    standalone: true,
    imports: [
        CarouselComponent,
        AboutMeComponent,
        FeaturedCollectionsComponent,
        BeforeAfterComponent,
        ServicesComponent,
        TestimonialsComponent,
    ],
    templateUrl: './home.component.html',
    styleUrl: './home.component.scss',
})
export class HomeComponent implements OnInit {
    private readonly galleryApi = inject(GalleryApiService);
    private readonly platformId = inject(PLATFORM_ID);
    private readonly destroyRef = inject(DestroyRef);
    private readonly title = inject(Title);
    private readonly meta = inject(Meta);

    slides = signal<CarouselSlide[]>([]);
    isLoadingSlides = signal(true);

    constructor() {
        this.title.setTitle('Aditya Deshmukh Photography | Portfolio');
        this.meta.updateTag({ name: 'description', content: 'Aditya Deshmukh Photography — professional portfolio showcasing landscapes, portraits, nature, and events.' });
        this.meta.updateTag({ property: 'og:title', content: 'Aditya Deshmukh Photography | Portfolio' });
        this.meta.updateTag({ property: 'og:description', content: 'Aditya Deshmukh Photography — professional portfolio showcasing landscapes, portraits, nature, and events.' });
        this.meta.updateTag({ property: 'og:type', content: 'website' });
        this.meta.updateTag({ property: 'og:url', content: 'https://adityadeshmukhphotgraphy.netlify.app' });
        this.meta.updateTag({ property: 'og:image', content: 'https://adityadeshmukhphotgraphy.netlify.app/assets/images/golden-hour.jpg' });
        this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
        this.meta.updateTag({ name: 'twitter:title', content: 'Aditya Deshmukh Photography | Portfolio' });
        this.meta.updateTag({ name: 'twitter:description', content: 'Professional photography portfolio — landscapes, portraits, nature, and events.' });
        this.meta.updateTag({ name: 'twitter:image', content: 'https://adityadeshmukhphotgraphy.netlify.app/assets/images/golden-hour.jpg' });
    }

    ngOnInit(): void {
        if (!isPlatformBrowser(this.platformId)) return;

        this.galleryApi.getHomePageImages()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: images => {
                    this.slides.set(
                        images.map(img => ({
                            image: img.url,
                            title: img.fileName,
                            subtitle: img.eventType,
                        }))
                    );
                    this.isLoadingSlides.set(false);
                },
                error: err => {
                    console.error('[Home] Failed to load HomePage slider images:', err);
                    this.isLoadingSlides.set(false);
                },
            });
    }
}
