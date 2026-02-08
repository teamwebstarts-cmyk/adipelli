import type { IBannerConfig } from '@adipeli/shared-types/src/adCampaign';

export interface BannerTemplate {
  id: string;
  name: string;
  description: string;
  thumbnail: string; // CSS background string
  config: Partial<IBannerConfig>;
}

// Helper to encode SVG for Data URI
const encodeSVG = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

// --- COMPLEX SVG ASSETS - REMOVED UNUSED ONES TO CLEAN UP ---

// 1. Mega Sale - Exploding background with SALE text


export const BANNER_TEMPLATES: BannerTemplate[] = [
  {
    id: 'app-theme-standard',
    name: 'App Theme (Standard)',
    description: 'Matches the app purple/pink gradient style',
    thumbnail: 'linear-gradient(135deg, #a855f7 0%, #ec4899 100%)',
    config: {
      backgroundColor: '#a855f7',
      backgroundImage: encodeSVG(`<svg viewBox="0 0 800 400" xmlns="http://www.w3.org/2000/svg">
        <defs>
            <linearGradient id="appGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style="stop-color:#a855f7;stop-opacity:1" />
            <stop offset="100%" style="stop-color:#ec4899;stop-opacity:1" />
            </linearGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#appGrad)" />
        <circle cx="90%" cy="50%" r="200" fill="#ffffff" fill-opacity="0.1" />
        <circle cx="80%" cy="20%" r="100" fill="#ffffff" fill-opacity="0.05" />
        </svg>`),
      titleColor: '#ffffff',
      descriptionColor: '#fdf2f8',
      buttonColor: '#ffffff',
      buttonTextColor: '#a855f7',
      alignment: 'left'
    }
  },
  {
    id: 'app-theme-reverse',
    name: 'App Theme (Reverse)',
    description: 'Pink to Purple reverse gradient',
    thumbnail: 'linear-gradient(135deg, #ec4899 0%, #a855f7 100%)',
    config: {
      backgroundColor: '#ec4899',
      backgroundImage: encodeSVG(`<svg viewBox="0 0 800 400" xmlns="http://www.w3.org/2000/svg">
        <defs>
            <linearGradient id="revGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style="stop-color:#ec4899;stop-opacity:1" />
            <stop offset="100%" style="stop-color:#a855f7;stop-opacity:1" />
            </linearGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#revGrad)" />
        <circle cx="10%" cy="80%" r="150" fill="#ffffff" fill-opacity="0.1" />
        <circle cx="20%" cy="90%" r="80" fill="#ffffff" fill-opacity="0.05" />
        </svg>`),
      titleColor: '#ffffff',
      descriptionColor: '#fdf2f8',
      buttonColor: '#ffffff',
      buttonTextColor: '#ec4899',
      alignment: 'left'
    }
  },
  {
    id: 'app-theme-soft',
    name: 'App Theme (Soft)',
    description: 'Light lavender for a subtle look',
    thumbnail: 'linear-gradient(135deg, #e9d5ff 0%, #fbcfe8 100%)',
    config: {
      backgroundColor: '#e9d5ff',
      backgroundImage: encodeSVG(`<svg viewBox="0 0 800 400" xmlns="http://www.w3.org/2000/svg">
        <defs>
            <linearGradient id="softGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style="stop-color:#e9d5ff;stop-opacity:1" />
            <stop offset="100%" style="stop-color:#fbcfe8;stop-opacity:1" />
            </linearGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#softGrad)" />
        <circle cx="50%" cy="50%" r="300" fill="#ffffff" fill-opacity="0.4" />
        </svg>`),
      titleColor: '#6b21a8',
      descriptionColor: '#701a75',
      buttonColor: '#9333ea',
      buttonTextColor: '#ffffff',
      alignment: 'center'
    }
  },
  {
    id: 'app-theme-deep',
    name: 'App Theme (Deep)',
    description: 'Rich dark purple for contrast',
    thumbnail: 'linear-gradient(135deg, #581c87 0%, #831843 100%)',
    config: {
      backgroundColor: '#581c87',
      backgroundImage: encodeSVG(`<svg viewBox="0 0 800 400" xmlns="http://www.w3.org/2000/svg">
        <defs>
            <linearGradient id="deepGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style="stop-color:#581c87;stop-opacity:1" />
            <stop offset="100%" style="stop-color:#831843;stop-opacity:1" />
            </linearGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#deepGrad)" />
        <path d="M0,400 L800,0 L800,400 Z" fill="#000000" fill-opacity="0.1" />
        </svg>`),
      titleColor: '#fae8ff',
      descriptionColor: '#fce7f3',
      buttonColor: '#f472b6',
      buttonTextColor: '#ffffff',
      alignment: 'left'
    }
  },
  {
    id: 'app-theme-minimal',
    name: 'App Theme (Minimal)',
    description: 'Clean white with theme accents',
    thumbnail: '#ffffff',
    config: {
      backgroundColor: '#ffffff',
      backgroundImage: encodeSVG(`<svg viewBox="0 0 800 400" xmlns="http://www.w3.org/2000/svg">
        <rect width="100%" height="100%" fill="#ffffff" />
        <circle cx="100%" cy="0%" r="300" fill="url(#gradMin)" opacity="0.1" />
        <defs>
            <linearGradient id="gradMin" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style="stop-color:#a855f7;stop-opacity:1" />
            <stop offset="100%" style="stop-color:#ec4899;stop-opacity:1" />
            </linearGradient>
        </defs>
        <rect x="0" y="0" width="800" height="400" fill="none" stroke="url(#gradMin)" stroke-width="2" opacity="0.1" />
        </svg>`),
      titleColor: '#1f2937',
      descriptionColor: '#4b5563',
      buttonColor: '#a855f7',
      buttonTextColor: '#ffffff',
      alignment: 'left'
    }
  },
  // --- NEW MODERN STANDARD TEMPLATES (Purple + Blue + White + Pink) ---
  {
    id: 'modern-aurora',
    name: 'Modern Aurora',
    description: 'Ethereal blend of Purple, Blue, and Pink',
    thumbnail: 'linear-gradient(135deg, #c084fc 0%, #60a5fa 50%, #f472b6 100%)',
    config: {
      backgroundColor: '#c084fc',
      backgroundImage: encodeSVG(`<svg viewBox="0 0 800 400" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="aurora" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style="stop-color:#c084fc;stop-opacity:1" /> <!-- Purple -->
            <stop offset="50%" style="stop-color:#60a5fa;stop-opacity:1" /> <!-- Blue -->
            <stop offset="100%" style="stop-color:#f472b6;stop-opacity:1" /> <!-- Pink -->
          </linearGradient>
          <filter id="blurMe">
            <feGaussianBlur in="SourceGraphic" stdDeviation="20" />
          </filter>
        </defs>
        <rect width="100%" height="100%" fill="url(#aurora)" />
        <circle cx="20%" cy="20%" r="150" fill="#ffffff" fill-opacity="0.2" filter="url(#blurMe)" />
        <circle cx="80%" cy="80%" r="200" fill="#ffffff" fill-opacity="0.1" filter="url(#blurMe)" />
      </svg>`),
      titleColor: '#ffffff',
      descriptionColor: '#f0f9ff',
      buttonColor: '#ffffff',
      buttonTextColor: '#7c3aed',
      alignment: 'center'
    }
  },
  {
    id: 'frost-glass',
    name: 'Frost Glass',
    description: 'Clean white with soft blue/purple glow',
    thumbnail: '#ffffff',
    config: {
      backgroundColor: '#ffffff',
      backgroundImage: encodeSVG(`<svg viewBox="0 0 800 400" xmlns="http://www.w3.org/2000/svg">
        <rect width="100%" height="100%" fill="#ffffff" />
        <defs>
          <radialGradient id="softGlow" cx="50%" cy="50%" r="50%" fx="50%" fy="50%">
            <stop offset="0%" style="stop-color:#a855f7;stop-opacity:0.1" />
            <stop offset="100%" style="stop-color:#ffffff;stop-opacity:0" />
          </radialGradient>
        </defs>
        <circle cx="0%" cy="0%" r="400" fill="url(#softGlow)" />
        <circle cx="100%" cy="100%" r="400" fill="url(#softGlow)" />
        <path d="M0,0 L800,400" stroke="url(#softGlow)" stroke-width="100" stroke-opacity="0.5" />
      </svg>`),
      titleColor: '#1e3a8a', // Dark Blue text
      descriptionColor: '#4c1d95', // Dark Purple text
      buttonColor: '#3b82f6', // Bright Blue button
      buttonTextColor: '#ffffff',
      alignment: 'left'
    }
  },
  {
    id: 'midnight-glow',
    name: 'Midnight Glow',
    description: 'Deep indigo with hot pink accents',
    thumbnail: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)',
    config: {
      backgroundColor: '#1e1b4b',
      backgroundImage: encodeSVG(`<svg viewBox="0 0 800 400" xmlns="http://www.w3.org/2000/svg">
        <rect width="100%" height="100%" fill="#1e1b4b" /> <!-- Midnight Blue -->
        <circle cx="90%" cy="10%" r="100" fill="#ec4899" opacity="0.4" filter="blur(40px)" /> <!-- Pink Glow -->
        <circle cx="10%" cy="90%" r="120" fill="#3b82f6" opacity="0.3" filter="blur(50px)" /> <!-- Blue Glow -->
        <line x1="0" y1="350" x2="800" y2="350" stroke="#ec4899" stroke-width="2" opacity="0.5" />
      </svg>`),
      titleColor: '#ffffff',
      descriptionColor: '#e0e7ff',
      buttonColor: '#ec4899', // Hot Pink button
      buttonTextColor: '#ffffff',
      alignment: 'left'
    }
  },
  {
    id: 'electric-flow',
    name: 'Electric Flow',
    description: 'Vibrant Blue to Pink diagonal energy',
    thumbnail: 'linear-gradient(45deg, #2563eb 0%, #db2777 100%)',
    config: {
      backgroundColor: '#2563eb',
      backgroundImage: encodeSVG(`<svg viewBox="0 0 800 400" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="electric" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" style="stop-color:#2563eb;stop-opacity:1" /> <!-- Blue -->
            <stop offset="100%" style="stop-color:#db2777;stop-opacity:1" /> <!-- Pink -->
          </linearGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#electric)" />
        <path d="M0,400 Q 400,200 800,0" stroke="#ffffff" stroke-width="2" fill="none" opacity="0.2" />
        <path d="M-100,400 Q 300,200 700,-100" stroke="#ffffff" stroke-width="1" fill="none" opacity="0.1" />
      </svg>`),
      titleColor: '#ffffff',
      descriptionColor: '#f0f9ff',
      buttonColor: '#ffffff',
      buttonTextColor: '#2563eb',
      alignment: 'right'
    }
  }
];
