import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ScrollRevealDirective } from '../../../../shared/directives/scroll-reveal.directive';

interface ServicePackage {
    id: string;
    title: string;
    summary: string;
    turnaround: string;
    deliverables: string[];
}

const PACKAGES: ServicePackage[] = [
    {
        id: 'wedding',
        title: 'Weddings & Celebrations',
        summary: 'Candid storytelling across haldi, sangeet, rituals, and intimate couple portraits.',
        turnaround: '2–3 weeks full gallery',
        deliverables: ['Pre-shoot consultation & timeline planning', 'Full high-res edited digital gallery', 'Highlight sneak peek within 48 hours'],
    },
    {
        id: 'fashion',
        title: 'Fashion & Editorial',
        summary: 'Lookbooks, designer campaigns, and model portfolios shot on location or in-studio.',
        turnaround: '5–7 business days',
        deliverables: ['Moodboard & lighting direction', 'Skin & color retouching', 'Web + print-ready aspect exports'],
    },
    {
        id: 'corporate',
        title: 'Corporate & Product',
        summary: 'Leadership portraits, summits, and crisp commercial product visuals for brands.',
        turnaround: '3–5 business days',
        deliverables: ['Same-day press selects on request', 'Consistent brand color grading', 'Commercial usage licensing'],
    },
];

@Component({
    selector: 'app-services',
    standalone: true,
    imports: [RouterLink, ScrollRevealDirective],
    templateUrl: './services.component.html',
    styleUrl: './services.component.scss',
})
export class ServicesComponent {
    readonly packages = PACKAGES;
    expandedId = signal<string | null>('wedding');

    toggle(id: string): void {
        this.expandedId.update(cur => (cur === id ? null : id));
    }
}
