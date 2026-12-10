import { Component, signal } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { IMAGES } from '../../../../core/config/image-paths';
import { ScrollRevealDirective } from '../../../../shared/directives/scroll-reveal.directive';

interface GradingSample {
    id: string;
    label: string;
    image: string;
    caption: string;
}

const SAMPLES: GradingSample[] = [
    {
        id: 'landscape',
        label: 'Golden Hour Tone',
        image: IMAGES.goldenHour,
        caption: 'Warm filmic color grade & dynamic shadow recovery',
    },
    {
        id: 'wedding',
        label: 'Wedding Editorial',
        image: IMAGES.photoMarriage,
        caption: 'Natural skin tones with rich ceremonial contrast',
    },
];

@Component({
    selector: 'app-before-after',
    standalone: true,
    imports: [NgOptimizedImage, ScrollRevealDirective],
    templateUrl: './before-after.component.html',
    styleUrl: './before-after.component.scss',
})
export class BeforeAfterComponent {
    readonly samples = SAMPLES;
    activeSample = signal<GradingSample>(SAMPLES[0]);
    splitPercent = signal(50);

    selectSample(sample: GradingSample): void {
        this.activeSample.set(sample);
    }

    onSliderInput(event: Event): void {
        const value = Number((event.target as HTMLInputElement).value);
        this.splitPercent.set(value);
    }

    onPointerMove(event: PointerEvent): void {
        if (event.buttons !== 1 && event.pointerType === 'mouse') return;
        const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
        const pct = ((event.clientX - rect.left) / rect.width) * 100;
        this.splitPercent.set(Math.min(95, Math.max(5, Math.round(pct))));
    }
}
