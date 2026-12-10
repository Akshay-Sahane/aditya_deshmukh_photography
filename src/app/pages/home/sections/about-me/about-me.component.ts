import { Component } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { IMAGES } from '../../../../core/config/image-paths';
import { ScrollRevealDirective } from '../../../../shared/directives/scroll-reveal.directive';

@Component({
    selector: 'app-about-me',
    standalone: true,
    imports: [NgOptimizedImage, ScrollRevealDirective],
    templateUrl: './about-me.component.html',
    styleUrl: './about-me.component.scss',
})
export class AboutMeComponent {
    readonly portraitImage = IMAGES.photoImage1;
    readonly stats = [
        { value: '6+', label: 'Years Shooting' },
        { value: '180+', label: 'Projects & Events' },
        { value: '4', label: 'Core Genres' },
    ];
}
