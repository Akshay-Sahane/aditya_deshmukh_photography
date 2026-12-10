import { Component, OnInit, DestroyRef, inject, signal, computed, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { Title, Meta } from '@angular/platform-browser';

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
    private readonly title = inject(Title);
    private readonly meta = inject(Meta);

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
        this.title.setTitle('Contact | Aditya Deshmukh Photography');
        this.meta.updateTag({ name: 'description', content: 'Get in touch with Aditya to book a photography session, commission a print, or just say hello. Based in Pune, India.' });
        this.meta.updateTag({ property: 'og:title', content: 'Contact Aditya Deshmukh Photography' });
        this.meta.updateTag({ property: 'og:description', content: 'Book a session or inquire about prints. Based in Pune, India.' });
        this.meta.updateTag({ property: 'og:type', content: 'website' });
        this.meta.updateTag({ property: 'og:url', content: 'https://adityadeshmukhphotgraphy.netlify.app/contact' });
        this.meta.updateTag({ property: 'og:image', content: 'https://adityadeshmukhphotgraphy.netlify.app/assets/images/photo-marriage.jpg' });
        this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
        this.meta.updateTag({ name: 'twitter:title', content: 'Contact Aditya Deshmukh Photography' });
        this.meta.updateTag({ name: 'twitter:description', content: 'Book a photography session or inquire about prints.' });
        this.meta.updateTag({ name: 'twitter:image', content: 'https://adityadeshmukhphotgraphy.netlify.app/assets/images/photo-marriage.jpg' });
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
