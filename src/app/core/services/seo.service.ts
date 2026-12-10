import { Injectable, DOCUMENT, inject } from '@angular/core';
import { Title, Meta } from '@angular/platform-browser';
import { GALLERY_CATEGORIES, GalleryCategory } from './gallery-api.service';

export const SITE_URL = 'https://aditya-deshmukh-photography.netlify.app';
export const SITE_NAME = 'Aditya Deshmukh Photography';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/assets/images/golden-hour.jpg`;

export interface CategorySeoInfo {
    slug: string;
    title: string;
    h1: string;
    description: string;
    keywords: string;
    altPrefix: string;
}

export const GALLERY_CATEGORY_SEO: Record<GalleryCategory, CategorySeoInfo> = {
    Corporate: {
        slug: 'corporate',
        title: 'Corporate Event & Executive Photography in Pune | Aditya Deshmukh Photography',
        h1: 'Corporate Photography, Conferences & Brand Storytelling',
        description:
            'Corporate event photography, executive portraits, conferences, and brand storytelling in Pune and across India by Aditya Deshmukh Photography.',
        keywords:
            'corporate photographer Pune, business event photography, executive portraits India, brand photography Aditya Deshmukh',
        altPrefix: 'Corporate event photography in Pune by Aditya Deshmukh',
    },
    Fashion: {
        slug: 'fashion',
        title: 'Fashion & Editorial Photography Portfolio | Aditya Deshmukh Photography',
        h1: 'Fashion Photography, Editorial Portraits & Studio Lookbooks',
        description:
            'High-fashion editorials, designer lookbooks, and studio portrait photography in Pune and Mumbai by Aditya Deshmukh Photography.',
        keywords:
            'fashion photographer Pune, fashion photography Mumbai, model portfolio shoot, editorial photography India',
        altPrefix: 'Fashion editorial portrait photography by Aditya Deshmukh',
    },
    Wedding: {
        slug: 'wedding',
        title: 'Wedding & Candid Photography in Pune | Aditya Deshmukh Photography',
        h1: 'Wedding Photography, Candid Moments & Celebrations',
        description:
            'Candid Indian wedding photography, pre-wedding shoots, haldi, sangeet, and timeless couple portraits in Pune and destinations worldwide.',
        keywords:
            'wedding photographer in Pune, candid wedding photography India, pre-wedding photographer Pune, destination wedding photography',
        altPrefix: 'Candid wedding photography in Pune by Aditya Deshmukh',
    },
    Product: {
        slug: 'product',
        title: 'Commercial & Product Photography in Pune | Aditya Deshmukh Photography',
        h1: 'Commercial Product Photography & Studio Craft',
        description:
            'Crisp commercial product photography, e-commerce visuals, and campaign imagery tailored for modern brands by Aditya Deshmukh Photography.',
        keywords:
            'product photographer Pune, commercial product photography India, ecommerce photography studio, brand campaign photos',
        altPrefix: 'Commercial product photography by Aditya Deshmukh',
    },
    Films: {
        slug: 'films',
        title: 'Film Stills & Behind-the-Scenes Photography | Aditya Deshmukh Photography',
        h1: 'Cinema Set Stills & Behind-the-Scenes Photography',
        description:
            'On-set movie stills, unit photography, and behind-the-scenes cinema frames captured by Aditya Deshmukh Photography.',
        keywords:
            'film still photographer India, cinema behind the scenes photography, movie unit stills Aditya Deshmukh',
        altPrefix: 'Film set still photography by Aditya Deshmukh',
    },
    Videos: {
        slug: 'videos',
        title: 'Cinematography, Highlight Films & Reels | Aditya Deshmukh Photography',
        h1: 'Wedding Films, Fashion Reels & Commercial Videography',
        description:
            'Watch cinematic highlight films, wedding stories, fashion reels, and visual production work by Aditya Deshmukh Photography.',
        keywords:
            'wedding cinematography Pune, fashion video production, commercial videographer India, photography highlight reels',
        altPrefix: 'Cinematography and highlight film by Aditya Deshmukh',
    },
};

export function getCategorySlug(category: GalleryCategory): string {
    return GALLERY_CATEGORY_SEO[category].slug;
}

export function resolveCategoryFromParam(raw: string | null | undefined): GalleryCategory | null {
    if (!raw) return null;
    const normalized = raw.trim().toLowerCase();
    return (
        GALLERY_CATEGORIES.find(
            cat => cat.toLowerCase() === normalized || GALLERY_CATEGORY_SEO[cat].slug === normalized
        ) ?? null
    );
}

export function formatMediaAlt(subject: string, rawFileName?: string | null): string {
    const cleanSubject = subject.trim() || 'Photography portfolio';
    if (!rawFileName) return cleanSubject;

    const cleanName = rawFileName
        .replace(/\.[^/.]+$/, '')
        .replace(/[_-]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    if (!cleanName || cleanName.toLowerCase() === cleanSubject.toLowerCase()) {
        return cleanSubject;
    }
    return `${cleanSubject} — ${cleanName}`;
}

export interface PageSeoConfig {
    title: string;
    description: string;
    path: string;
    keywords?: string;
    image?: string;
    type?: string;
    jsonLd?: Record<string, unknown> | Record<string, unknown>[];
}

@Injectable({ providedIn: 'root' })
export class SeoService {
    private readonly title = inject(Title);
    private readonly meta = inject(Meta);
    private readonly document = inject(DOCUMENT);

    updatePageSeo(config: PageSeoConfig): void {
        const canonicalPath = config.path.startsWith('/') ? config.path : `/${config.path}`;
        const url = canonicalPath === '/' ? `${SITE_URL}/` : `${SITE_URL}${canonicalPath}`;
        const image = config.image ?? DEFAULT_OG_IMAGE;
        const type = config.type ?? 'website';

        this.title.setTitle(config.title);
        this.meta.updateTag({ name: 'description', content: config.description });
        this.meta.updateTag({ name: 'robots', content: 'index, follow, max-image-preview:large' });
        if (config.keywords) {
            this.meta.updateTag({ name: 'keywords', content: config.keywords });
        }

        this.meta.updateTag({ property: 'og:type', content: type });
        this.meta.updateTag({ property: 'og:site_name', content: SITE_NAME });
        this.meta.updateTag({ property: 'og:locale', content: 'en_IN' });
        this.meta.updateTag({ property: 'og:url', content: url });
        this.meta.updateTag({ property: 'og:title', content: config.title });
        this.meta.updateTag({ property: 'og:description', content: config.description });
        this.meta.updateTag({ property: 'og:image', content: image });

        this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
        this.meta.updateTag({ name: 'twitter:title', content: config.title });
        this.meta.updateTag({ name: 'twitter:description', content: config.description });
        this.meta.updateTag({ name: 'twitter:image', content: image });

        this.setCanonicalUrl(url);
        if (config.jsonLd) {
            this.setStructuredData(config.jsonLd);
        }
    }

    buildBusinessSchema(): Record<string, unknown> {
        return {
            '@type': ['PhotographyBusiness', 'LocalBusiness'],
            '@id': `${SITE_URL}/#business`,
            name: SITE_NAME,
            url: `${SITE_URL}/`,
            image: DEFAULT_OG_IMAGE,
            logo: `${SITE_URL}/assets/logo.svg`,
            description:
                'Professional photography and visual storytelling in Pune, Maharashtra & Worldwide — specializing in wedding, fashion, corporate, product, and film photography.',
            telephone: '+91-90228-00857',
            email: 'adityadeshmukhadi@gmail.com',
            priceRange: '$$',
            address: {
                '@type': 'PostalAddress',
                addressLocality: 'Pune',
                addressRegion: 'Maharashtra',
                addressCountry: 'IN',
            },
            areaServed: [
                { '@type': 'City', name: 'Pune' },
                { '@type': 'City', name: 'Mumbai' },
                { '@type': 'Country', name: 'India' },
            ],
            founder: {
                '@type': 'Person',
                name: 'Aditya Deshmukh',
                jobTitle: 'Photographer & Cinematographer',
                url: `${SITE_URL}/`,
                sameAs: [
                    'https://www.instagram.com/addy_d_0607',
                    'https://www.facebook.com/addy.photography.films',
                    'https://www.imdb.com/name/nm18816501/',
                ],
            },
            sameAs: [
                'https://www.instagram.com/addy_d_0607',
                'https://www.facebook.com/addy.photography.films',
                'https://www.imdb.com/name/nm18816501/',
            ],
            hasOfferCatalog: {
                '@type': 'OfferCatalog',
                name: 'Photography & Visual Services',
                itemListElement: [
                    {
                        '@type': 'Offer',
                        itemOffered: {
                            '@type': 'Service',
                            name: 'Wedding & Candid Photography',
                            url: `${SITE_URL}/gallery/wedding`,
                        },
                    },
                    {
                        '@type': 'Offer',
                        itemOffered: {
                            '@type': 'Service',
                            name: 'Fashion & Editorial Photography',
                            url: `${SITE_URL}/gallery/fashion`,
                        },
                    },
                    {
                        '@type': 'Offer',
                        itemOffered: {
                            '@type': 'Service',
                            name: 'Corporate Event & Portrait Photography',
                            url: `${SITE_URL}/gallery/corporate`,
                        },
                    },
                    {
                        '@type': 'Offer',
                        itemOffered: {
                            '@type': 'Service',
                            name: 'Commercial Product Photography',
                            url: `${SITE_URL}/gallery/product`,
                        },
                    },
                    {
                        '@type': 'Offer',
                        itemOffered: {
                            '@type': 'Service',
                            name: 'Film Stills & Behind-the-Scenes Photography',
                            url: `${SITE_URL}/gallery/films`,
                        },
                    },
                ],
            },
        };
    }

    buildBreadcrumbSchema(items: { name: string; path: string }[]): Record<string, unknown> {
        return {
            '@type': 'BreadcrumbList',
            itemListElement: items.map((item, idx) => ({
                '@type': 'ListItem',
                position: idx + 1,
                name: item.name,
                item: item.path === '/' ? `${SITE_URL}/` : `${SITE_URL}${item.path}`,
            })),
        };
    }

    private setCanonicalUrl(url: string): void {
        const head = this.document.head;
        if (!head) return;

        let link = head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
        if (!link) {
            link = this.document.createElement('link');
            link.setAttribute('rel', 'canonical');
            head.appendChild(link);
        }
        link.setAttribute('href', url);
    }

    private setStructuredData(schema: Record<string, unknown> | Record<string, unknown>[]): void {
        const head = this.document.head;
        if (!head) return;

        let script = head.querySelector<HTMLScriptElement>('script#app-structured-data');
        if (!script) {
            script = this.document.createElement('script');
            script.type = 'application/ld+json';
            script.id = 'app-structured-data';
            head.appendChild(script);
        }

        const payload = Array.isArray(schema)
            ? { '@context': 'https://schema.org', '@graph': schema }
            : { '@context': 'https://schema.org', ...schema };

        script.textContent = JSON.stringify(payload);
    }
}
