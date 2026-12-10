import { Component, OnInit, OnDestroy, inject, signal, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Subscription } from 'rxjs';
import { CarouselComponent, CarouselSlide } from '../../shared/carousel/carousel.component';
import { AboutMeComponent } from './sections/about-me/about-me.component';
import { FeaturedCollectionsComponent } from './sections/featured-collections/featured-collections.component';
import { ServicesComponent } from './sections/services/services.component';
import { TestimonialsComponent } from './sections/testimonials/testimonials.component';
import { GalleryApiService } from '../../core/services/gallery-api.service';
import { SeoService, SITE_NAME, SITE_URL, formatMediaAlt } from '../../core/services/seo.service';

@Component({
    selector: 'app-home',
    standalone: true,
    imports: [
        CarouselComponent,
        AboutMeComponent,
        FeaturedCollectionsComponent,
        ServicesComponent,
        TestimonialsComponent,
    ],
    templateUrl: './home.component.html',
    styleUrl: './home.component.scss',
})
export class HomeComponent implements OnInit, OnDestroy {
    private readonly galleryApi = inject(GalleryApiService);
    private readonly platformId = inject(PLATFORM_ID);
    private readonly seo = inject(SeoService);

    slides = signal<CarouselSlide[]>([]);
    isLoadingSlides = signal(true);

    private activeRequest: Subscription | null = null;
    private mobileQuery: MediaQueryList | null = null;
    private readonly onMediaChange = (e: MediaQueryListEvent) => this.loadSlides(e.matches);

    constructor() {
        this.seo.updatePageSeo({
            title: 'Aditya Deshmukh Photography | Wedding, Fashion & Commercial Photographer in Pune',
            description:
                'Aditya Deshmukh Photography — professional photographer in Pune, Maharashtra serving India & worldwide for candid weddings, fashion editorials, corporate events, product shoots, and films.',
            keywords:
                'Aditya Deshmukh Photography, photographer in Pune, wedding photographer Pune, fashion photographer India, corporate photography, commercial product photographer, cinematography',
            path: '/',
            jsonLd: [
                this.seo.buildBusinessSchema(),
                {
                    '@type': 'WebSite',
                    '@id': `${SITE_URL}/#website`,
                    name: SITE_NAME,
                    url: `${SITE_URL}/`,
                },
            ],
        });
    }

    ngOnInit(): void {
        if (!isPlatformBrowser(this.platformId)) return;

        this.mobileQuery = window.matchMedia('(max-width: 767px)');
        this.mobileQuery.addEventListener('change', this.onMediaChange);
        this.loadSlides(this.mobileQuery.matches);
    }

    ngOnDestroy(): void {
        this.activeRequest?.unsubscribe();
        this.mobileQuery?.removeEventListener('change', this.onMediaChange);
    }

    private loadSlides(isMobile: boolean): void {
        this.activeRequest?.unsubscribe();
        this.isLoadingSlides.set(true);

        this.activeRequest = this.galleryApi.getHomePageImages(isMobile).subscribe({
            next: images => {
                this.slides.set(
                    images.map(img => ({
                        image: img.url,
                        title: formatMediaAlt(
                            img.eventType === 'HomePage' || img.eventType === 'HomePageMobile'
                                ? 'Photography portfolio highlight by Aditya Deshmukh in Pune'
                                : `${img.eventType} photography by Aditya Deshmukh`,
                            img.fileName
                        ),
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
