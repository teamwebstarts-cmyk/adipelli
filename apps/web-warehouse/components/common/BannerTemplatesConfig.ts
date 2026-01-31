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

// --- COMPLEX SVG ASSETS ---

// 1. Mega Sale - Exploding background with SALE text
const SALE_BG = encodeSVG(`<svg viewBox="0 0 800 400" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="g1" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#ff9a9e;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#fecfef;stop-opacity:1" />
    </linearGradient>
    <radialGradient id="burst" cx="50%" cy="50%" r="50%" fx="50%" fy="50%">
      <stop offset="0%" style="stop-color:#fff700;stop-opacity:0.3" />
      <stop offset="100%" style="stop-color:#ff0000;stop-opacity:0" />
    </radialGradient>
  </defs>
  <rect width="100%" height="100%" fill="url(#g1)" />
  <circle cx="10%" cy="10%" r="100" fill="url(#burst)" />
  <circle cx="90%" cy="90%" r="150" fill="url(#burst)" />
  <path d="M0,400 L400,0 L800,0 L800,400 Z" fill="#ff0000" opacity="0.05" />
  <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="Arial, sans-serif" font-weight="900" font-size="120" fill="white" opacity="0.1" transform="rotate(-15, 400, 200)">SALE</text>
  <path d="M-50,350 Q 200,200 850,450" stroke="#fff" stroke-width="2" fill="none" opacity="0.3" />
  <path d="M-50,380 Q 200,230 850,480" stroke="#fff" stroke-width="2" fill="none" opacity="0.3" />
</svg>`);

// 2. Birthday Bash - Balloons and Confetti
const BIRTHDAY_BG = encodeSVG(`<svg viewBox="0 0 800 400" xmlns="http://www.w3.org/2000/svg">
  <rect width="100%" height="100%" fill="#f3e8ff" />
  <circle cx="50" cy="50" r="30" fill="#ff6b6b" opacity="0.8" />
  <path d="M50,80 Q 55,100 50,120" stroke="#999" stroke-width="1" fill="none" />
  <circle cx="750" cy="80" r="40" fill="#4ecdc4" opacity="0.8" />
  <path d="M750,120 Q 745,150 750,180" stroke="#999" stroke-width="1" fill="none" />
  <circle cx="120" cy="350" r="25" fill="#ffe66d" opacity="0.8" />
  
  <!-- Confetti -->
  <rect x="200" y="50" width="10" height="10" fill="#ff6b6b" transform="rotate(45)" />
  <circle cx="400" cy="80" r="5" fill="#4ecdc4" />
  <polygon points="600,60 610,80 590,80" fill="#ffe66d" transform="rotate(20)" />
  <rect x="300" y="300" width="8" height="8" fill="#ff6b6b" opacity="0.6" transform="rotate(15)" />
  <circle cx="550" cy="320" r="6" fill="#4ecdc4" opacity="0.6" />
  
  <text x="40%" y="40%" font-family="Comic Sans MS, cursive" font-size="80" fill="#a78bfa" opacity="0.1" transform="rotate(-5)">Party!</text>
</svg>`);

// 3. Festival - Golden Lamps and Sparkles
const FESTIVAL_BG = encodeSVG(`<svg viewBox="0 0 800 400" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="deepPurple" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#2e1065;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#581c87;stop-opacity:1" />
    </linearGradient>
  </defs>
  <rect width="100%" height="100%" fill="url(#deepPurple)" />
  <!-- Hanging Lanterns -->
  <path d="M100,0 L100,60" stroke="#fbbf24" stroke-width="2" />
  <circle cx="100" cy="80" r="20" fill="#fbbf24" fill-opacity="0.8" />
  <circle cx="100" cy="80" r="10" fill="#fef3c7" />
  
  <path d="M700,0 L700,90" stroke="#fbbf24" stroke-width="2" />
  <circle cx="700" cy="110" r="25" fill="#fbbf24" fill-opacity="0.8" />
  <circle cx="700" cy="110" r="12" fill="#fef3c7" />

  <!-- Sparkles -->
  <g fill="#fbbf24">
     <circle cx="200" cy="200" r="2" opacity="0.5" />
     <circle cx="400" cy="100" r="3" opacity="0.7" />
     <circle cx="600" cy="300" r="2" opacity="0.5" />
     <path d="M500,50 L502,55 L507,57 L502,59 L500,64 L498,59 L493,57 L498,55 Z" opacity="0.8"/>
  </g>
  
  <!-- Decorative Bottom Border -->
  <path d="M0,380 Q 50,360 100,380 T 200,380 T 300,380 T 400,380 T 500,380 T 600,380 T 700,380 T 800,380 V400 H0 Z" fill="#fbbf24" opacity="0.3" />
</svg>`);

// 4. Fresh Organic - Leaves and Nature
const FRESH_BG = encodeSVG(`<svg viewBox="0 0 800 400" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="leafGreen" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" style="stop-color:#ecfccb;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#d9f99d;stop-opacity:1" />
    </linearGradient>
  </defs>
  <rect width="100%" height="100%" fill="url(#leafGreen)" />
  <!-- Big Leaf Outline -->
  <path d="M-50,450 Q 150,150 400,0" stroke="#65a30d" stroke-width="2" fill="none" opacity="0.2" />
  <path d="M0,0 Q 250,250 800,200" stroke="#65a30d" stroke-width="1" fill="none" opacity="0.1" />
  
  <!-- Leaf shapes -->
  <path d="M50,50 Q 80,20 110,50 Q 80,80 50,50 Z" fill="#84cc16" opacity="0.2" transform="rotate(30, 80, 50)" />
  <path d="M750,350 Q 780,320 810,350 Q 780,380 750,350 Z" fill="#84cc16" opacity="0.2" transform="rotate(-15, 780, 350)" />
  
  <text x="90%" y="20%" text-anchor="end" font-family="serif" font-style="italic" font-size="60" fill="#365314" opacity="0.1">Pure</text>
</svg>`);

// 5. Cyber Tech - Neon Circuit
const CYBER_BG = encodeSVG(`<svg viewBox="0 0 800 400" xmlns="http://www.w3.org/2000/svg">
  <rect width="100%" height="100%" fill="#0f172a" />
  <!-- Grid -->
  <defs>
    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#38bdf8" stroke-width="0.5" opacity="0.2"/>
    </pattern>
  </defs>
  <rect width="100%" height="100%" fill="url(#grid)" />
  
  <!-- Glowing Lines -->
  <path d="M0,200 L200,200 L250,150 L800,150" stroke="#22d3ee" stroke-width="2" fill="none" stroke-linecap="round" filter="drop-shadow(0 0 5px #22d3ee)" opacity="0.8" />
  <path d="M0,210 L190,210 L240,160 L800,160" stroke="#c026d3" stroke-width="2" fill="none" stroke-linecap="round" filter="drop-shadow(0 0 5px #c026d3)" opacity="0.6" />
  
  <circle cx="250" cy="150" r="4" fill="#fff" filter="drop-shadow(0 0 8px #fff)" />
</svg>`);

// 6. Summer Vibes - Beach and Sun
const SUMMER_BG = encodeSVG(`<svg viewBox="0 0 800 400" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="sky" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" style="stop-color:#38bdf8;stop-opacity:1" />
      <stop offset="70%" style="stop-color:#bae6fd;stop-opacity:1" />
       <stop offset="100%" style="stop-color:#fef3c7;stop-opacity:1" /> <!-- Sand -->
    </linearGradient>
  </defs>
  <rect width="100%" height="100%" fill="url(#sky)" />
  <!-- Sun -->
  <circle cx="700" cy="80" r="40" fill="#fcd34d" opacity="0.9" />
  <g stroke="#fcd34d" stroke-width="3" opacity="0.7">
    <line x1="700" y1="20" x2="700" y2="0" />
    <line x1="700" y1="140" x2="700" y2="160" />
    <line x1="640" y1="80" x2="620" y2="80" />
    <line x1="760" y1="80" x2="780" y2="80" />
  </g>
  
  <!-- Waves -->
  <path d="M0,350 Q 50,340 100,350 T 200,350 T 300,350 T 400,350 T 500,350 T 600,350 T 700,350 T 800,350 V400 H0 Z" fill="#0ea5e9" opacity="0.3" />
  <path d="M0,370 Q 50,360 100,370 T 200,370 T 300,370 T 400,370 T 500,370 T 600,370 T 700,370 T 800,370 V400 H0 Z" fill="#0284c7" opacity="0.4" />
</svg>`);


export const BANNER_TEMPLATES: BannerTemplate[] = [
  {
    id: 'mega-sale-2',
    name: 'Mega Sale Explosion',
    description: 'Dynamic red background with "SALE" watermark',
    thumbnail: 'linear-gradient(135deg, #ff9a9e 0%, #ff0000 100%)',
    config: {
      backgroundColor: '#ff9a9e',
      backgroundImage: SALE_BG,
      titleColor: '#be123c',
      descriptionColor: '#881337',
      buttonColor: '#be123c',
      buttonTextColor: '#ffffff',
      alignment: 'center'
    }
  },
  {
    id: 'birthday-bash',
    name: 'Birthday Bash',
    description: 'Balloons, confetti, and party vibes',
    thumbnail: 'linear-gradient(135deg, #f3e8ff 0%, #d8b4fe 100%)',
    config: {
      backgroundColor: '#f3e8ff',
      backgroundImage: BIRTHDAY_BG,
      titleColor: '#7c3aed',
      descriptionColor: '#5b21b6',
      buttonColor: '#7c3aed',
      buttonTextColor: '#ffffff',
      alignment: 'center'
    }
  },
  {
    id: 'festival-lights',
    name: 'Festival of Lights',
    description: 'Elegant purple with gold lanterns',
    thumbnail: 'linear-gradient(135deg, #2e1065 0%, #fbbf24 100%)',
    config: {
      backgroundColor: '#2e1065',
      backgroundImage: FESTIVAL_BG,
      titleColor: '#fef3c7',
      descriptionColor: '#fbbf24',
      buttonColor: '#fbbf24',
      buttonTextColor: '#2e1065',
      alignment: 'center'
    }
  },
  {
    id: 'fresh-organic',
    name: 'Pure Organic',
    description: 'Subtle nature prints with leaves',
    thumbnail: 'linear-gradient(135deg, #ecfccb 0%, #84cc16 100%)',
    config: {
      backgroundColor: '#ecfccb',
      backgroundImage: FRESH_BG,
      titleColor: '#3f6212',
      descriptionColor: '#4d7c0f',
      buttonColor: '#4d7c0f',
      buttonTextColor: '#ffffff',
      alignment: 'left'
    }
  },
  {
    id: 'cyber-future',
    name: 'Cyber Tech',
    description: 'Neon glowing lines on dark grid',
    thumbnail: 'linear-gradient(135deg, #0f172a 0%, #22d3ee 100%)',
    config: {
      backgroundColor: '#0f172a',
      backgroundImage: CYBER_BG,
      titleColor: '#22d3ee',
      descriptionColor: '#e0f2fe',
      buttonColor: '#22d3ee',
      buttonTextColor: '#000000',
      alignment: 'left'
    }
  },
  {
    id: 'summer-vacation',
    name: 'Summer Vibes',
    description: 'Beach, sun, and blue sky gradient',
    thumbnail: 'linear-gradient(135deg, #38bdf8 0%, #fcd34d 100%)',
    config: {
      backgroundColor: '#38bdf8',
      backgroundImage: SUMMER_BG,
      titleColor: '#0c4a6e',
      descriptionColor: '#075985',
      buttonColor: '#0ea5e9',
      buttonTextColor: '#ffffff',
      alignment: 'right'
    }
  },
  {
    id: 'new-arrival-modern',
    name: 'New Arrival',
    description: 'Sleek, modern design for new products',
    thumbnail: 'linear-gradient(135deg, #000000 0%, #434343 100%)',
    config: {
      backgroundColor: '#000000',
      // Simple geometric overlay for modern look
      backgroundImage: encodeSVG(`<svg viewBox="0 0 800 400" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" style="stop-color:#2c3e50;stop-opacity:1" />
                  <stop offset="100%" style="stop-color:#000000;stop-opacity:1" />
                </linearGradient>
              </defs>
              <rect width="100%" height="100%" fill="url(#grad1)" />
              <rect x="0" y="0" width="800" height="400" fill="none" stroke="#ffffff" stroke-width="20" opacity="0.1" />
              <line x1="0" y1="0" x2="200" y2="200" stroke="#ffffff" stroke-width="2" opacity="0.1" />
              <text x="95%" y="90%" text-anchor="end" font-family="sans-serif" font-weight="900" font-size="80" fill="#ffffff" opacity="0.05">NEW</text>
            </svg>`),
      titleColor: '#ffffff',
      descriptionColor: '#d4d4d4',
      buttonColor: '#ffffff',
      buttonTextColor: '#000000',
      alignment: 'left'
    }
  }
];
