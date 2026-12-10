import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, of, switchMap, catchError } from 'rxjs';

const API_URL = 'https://iqwjs2qhag.execute-api.ap-south-1.amazonaws.com/dev';

export const GALLERY_CATEGORIES = ['Corporate', 'Fashion', 'Wedding', 'Product', 'Films', 'Videos'] as const;
export type GalleryCategory = typeof GALLERY_CATEGORIES[number];

const VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v|ogg)(\?.*)?$/i;

export function isVideoMedia(fileName: string, url?: string, youtubeId?: string): boolean {
    return !!youtubeId || VIDEO_EXT_RE.test(fileName) || (!!url && VIDEO_EXT_RE.test(url));
}

export interface GalleryImage {
    key: string;
    eventType: string;
    fileName: string;
    size?: number;
    url: string;
    /** Optional grid-sized image supplied by the API; the lightbox still uses url. */
    thumbnailUrl?: string;
    /** Optional YouTube video ID when displaying YouTube videos. */
    youtubeId?: string;
    /** Optional YouTube watch page URL for external link. */
    watchUrl?: string;
}

export interface GalleryPageResult {
    images: GalleryImage[];
    pagination: {
        page: number;
        limit: number;
        totalItems: number;
        totalPages: number;
        hasNext: boolean;
        hasPrevious: boolean;
    };
}

@Injectable({ providedIn: 'root' })
export class GalleryApiService {
    private readonly http = inject(HttpClient);

    getImages(eventType: string, page: number, limit = 12): Observable<GalleryPageResult> {
        return this.http
            .post<{ body: GalleryPageResult }>(API_URL, { eventType, page, limit })
            .pipe(map(res => res.body));
    }

    getHomePageImages(isMobile = false): Observable<GalleryImage[]> {
        if (!isMobile) {
            return this.fetchHomeByEventType('HomePage');
        }
        return this.fetchHomeByEventType('HomePageMobile').pipe(
            catchError(() => of([] as GalleryImage[])),
            switchMap(mobileImages =>
                mobileImages.length > 0 ? of(mobileImages) : this.fetchHomeByEventType('HomePage')
            )
        );
    }

    private fetchHomeByEventType(eventType: 'HomePage' | 'HomePageMobile'): Observable<GalleryImage[]> {
        return this.http
            .post<{ body: GalleryPageResult }>(API_URL, { eventType })
            .pipe(map(res => res.body?.images ?? []));
    }
}
