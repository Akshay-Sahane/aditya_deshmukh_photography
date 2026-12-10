import { GalleryImage } from '../services/gallery-api.service';

export interface YoutubeVideoEntry {
    /** YouTube video ID or full YouTube URL (watch, youtu.be, or shorts). */
    urlOrId: string;
    title: string;
    eventLabel: string;
}

/**
 * Sample event videos displayed in the "Videos" gallery tab.
 * Replace `urlOrId` with links from your own YouTube channel anytime.
 */
export const YOUTUBE_EVENT_VIDEOS: YoutubeVideoEntry[] = [
    {
        urlOrId: 'https://www.youtube.com/watch?v=vpvDCf3M3-s',
        title: 'Luxury Wedding Highlight Film',
        eventLabel: 'Haldi Function',
    },
    {
        urlOrId: 'https://www.youtube.com/watch?v=d6GDtVoNNUM',
        title: 'Cinematic Wedding Story',
        eventLabel: 'Wedding Home Function',
    },
    {
        urlOrId: 'https://www.youtube.com/watch?v=6vUFNdEQ0ds',
        title: 'Luxury Fashion Editorial BTS',
        eventLabel: 'Mehandi',
    },
    {
        urlOrId: 'https://www.youtube.com/watch?v=M04VRJTYWAk',
        title: 'Sangeet Shoot Reel',
        eventLabel: 'Sangeet',
    },
    {
        urlOrId: 'https://www.youtube.com/watch?v=vBIQFRxCNrw',
        title: 'Wedding Trailer',
        eventLabel: 'Wedding Trailer',
    },
    {
        urlOrId: 'https://www.youtube.com/watch?v=HNs8cIkSWlo',
        title: 'Simant Pujan',
        eventLabel: 'Simant Pujan',
    },
    {
        urlOrId: 'https://www.youtube.com/watch?v=XARs3Pd4K4k',
        title: 'Aarpar BTS',
        eventLabel: 'Aarpar BTS'
    },
    {
        urlOrId: 'https://www.youtube.com/watch?v=-lcPaIk5MC0',
        title: 'BTS Highlight',
        eventLabel: 'BTS Highlight'
    },
    {
        urlOrId: 'https://www.youtube.com/watch?v=Jie7UZV7B1k',
        title: 'Samarth BTS',
        eventLabel: 'Samarth BTS'
    }
];

export function parseYoutubeId(input: string): string | null {
    const trimmed = input.trim();
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
    const match = trimmed.match(
        /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
    );
    return match ? match[1] : null;
}

export function getYoutubeGalleryItems(): GalleryImage[] {
    return YOUTUBE_EVENT_VIDEOS.map((entry): GalleryImage | null => {
        const id = parseYoutubeId(entry.urlOrId);
        if (!id) return null;
        return {
            key: `yt-${id}`,
            eventType: entry.eventLabel,
            fileName: entry.title,
            url: `https://www.youtube.com/embed/${id}?autoplay=1&rel=0&playsinline=1`,
            watchUrl: `https://www.youtube.com/watch?v=${id}`,
            thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
            youtubeId: id,
        };
    }).filter((item): item is GalleryImage => item !== null);
}
