import { Component, OnInit, DestroyRef, inject, signal, computed, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { SeoService, SITE_URL } from '../../core/services/seo.service';

@Component({
    selector: 'app-contact',
    standalone: true,
    imports: [],
    templateUrl: './contact.component.html',
    styleUrl: './contact.component.scss',
})
export class ContactComponent implements OnInit {
    private readonly route = inject(ActivatedRoute);
    private readonly destroyRef = inject(DestroyRef);
    private readonly platformId = inject(PLATFORM_ID);
    private readonly seo = inject(SeoService);

    readonly shootTypes = [
        'Weddings & Celebrations',
        'Fashion & Editorial',
        'Corporate & Product',
        'Portrait Session',
        'Print Commission',
    ];

    name = signal('');
    email = signal('');
    shootType = signal(this.shootTypes[0]);
    shootDate = signal('');
    city = signal('');
    message = signal('');

    touched = signal({ name: false, email: false, message: false });
    nameInvalid = computed(() => this.name().trim().length < 2);
    emailInvalid = computed(() => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email().trim()));
    messageInvalid = computed(() => this.message().trim().length < 10);
    formInvalid = computed(() => this.nameInvalid() || this.emailInvalid() || this.messageInvalid());

    readonly contactItems = [
        { icon: 'phone', label: 'Call Us', value: '+91 90228 00857', href: 'tel:+919022800857' },
        { icon: 'email', label: 'Email Us', value: 'adityadeshmukhadi@gmail.com', href: 'mailto:adityadeshmukhadi@gmail.com' },
        { icon: 'map', label: 'Find Us', value: 'Pune, Maharashtra', href: null },
    ];

    readonly socialLinks = [
        { name: 'Instagram', href: 'https://www.instagram.com/addy_d_0607?igsh=dnBvN2hneHNidHhs&utm_source=qr', icon: 'instagram' },
        { name: 'WhatsApp', href: 'https://wa.me/919022800857', icon: 'whatsapp' },
    ];

    constructor() {
        this.seo.updatePageSeo({
            title: 'Book a Photography Session | Contact Aditya Deshmukh Photography (Pune)',
            description:
                'Get in touch with Aditya Deshmukh Photography in Pune, Maharashtra to book a wedding, fashion, corporate, product, or film shoot via WhatsApp or email.',
            keywords:
                'book photographer Pune, wedding photographer inquiry Pune, hire fashion photographer India, Aditya Deshmukh Photography contact',
            path: '/contact',
            image: `${SITE_URL}/assets/images/photo-marriage.jpg`,
            jsonLd: [
                this.seo.buildBusinessSchema(),
                {
                    '@type': 'ContactPage',
                    name: 'Contact Aditya Deshmukh Photography',
                    url: `${SITE_URL}/contact`,
                },
                this.seo.buildBreadcrumbSchema([
                    { name: 'Home', path: '/' },
                    { name: 'Contact', path: '/contact' },
                ]),
            ],
        });
    }

    ngOnInit(): void {
        this.route.queryParams
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(params => {
                const service = params['service'];
                if (typeof service === 'string' && this.shootTypes.includes(service)) {
                    this.shootType.set(service);
                }
            });
    }

    markTouched(field: 'name' | 'email' | 'message'): void {
        this.touched.update(t => ({ ...t, [field]: true }));
    }

    onFieldInput(field: 'name' | 'email' | 'shootType' | 'shootDate' | 'city' | 'message', event: Event): void {
        const value = (event.target as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement).value;
        this[field].set(value);
    }

    onSubmit(event: Event): void {
        event.preventDefault();
        if (this.formInvalid()) {
            this.touched.set({ name: true, email: true, message: true });
            return;
        }
        this.openWhatsAppQuote();
    }

    private openWhatsAppQuote(): void {
        if (!isPlatformBrowser(this.platformId)) return;

        const lines = [
            '*New Photography Inquiry*',
            '',
            `*Name:* ${this.name().trim()}`,
            `*Email:* ${this.email().trim()}`,
            `*Shoot Type:* ${this.shootType()}`,
        ];

        if (this.shootDate()) {
            lines.push(`*Preferred Date:* ${this.shootDate()}`);
        }
        if (this.city().trim()) {
            lines.push(`*City / Venue:* ${this.city().trim()}`);
        }

        lines.push('', '*Message:*', this.message().trim());

        const url = `https://wa.me/919022800857?text=${encodeURIComponent(lines.join('\n'))}`;
        window.open(url, '_blank', 'noopener,noreferrer');
    }
}
