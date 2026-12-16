import fs from "fs";
import path from "path";

// Helper to write SVG file
function writeSvg(relPath, content) {
  const fullPath = path.join(process.cwd(), "public", relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content.trim(), "utf8");
  console.log("Created:", relPath);
}

// 1. HERO BACKGROUND (Realistic architectural civic government center)
const heroBgSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" width="100%" height="100%">
  <defs>
    <linearGradient id="skyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#0b2038"/>
      <stop offset="40%" stop-color="#14365d"/>
      <stop offset="70%" stop-color="#1d4d7a"/>
      <stop offset="100%" stop-color="#2a6595"/>
    </linearGradient>
    <linearGradient id="buildingGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#182c44"/>
      <stop offset="50%" stop-color="#263f5c"/>
      <stop offset="100%" stop-color="#1c334d"/>
    </linearGradient>
    <linearGradient id="pillarGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#d6e0ea"/>
      <stop offset="50%" stop-color="#ffffff"/>
      <stop offset="100%" stop-color="#b8c8d8"/>
    </linearGradient>
    <linearGradient id="glassGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#3b78a8" stop-opacity="0.8"/>
      <stop offset="100%" stop-color="#123450" stop-opacity="0.9"/>
    </linearGradient>
    <linearGradient id="plazaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#24374a"/>
      <stop offset="100%" stop-color="#0e1b29"/>
    </linearGradient>
    <radialGradient id="sunGlow" cx="75%" cy="35%" r="60%">
      <stop offset="0%" stop-color="#e9c882" stop-opacity="0.35"/>
      <stop offset="50%" stop-color="#1d4d7a" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <!-- Sky -->
  <rect width="1920" height="1080" fill="url(#skyGrad)"/>
  <rect width="1920" height="1080" fill="url(#sunGlow)"/>
  
  <!-- Distant Cityscape Silhouettes -->
  <path d="M0,720 L150,710 L280,680 L350,680 L420,700 L560,670 L680,690 L850,660 L980,680 L1150,650 L1300,680 L1500,670 L1700,690 L1920,680 L1920,800 L0,800 Z" fill="#0f233a" opacity="0.6"/>

  <!-- Main Civic Building Facade -->
  <rect x="200" y="320" width="1520" height="460" fill="url(#buildingGrad)" rx="6"/>
  <!-- Grand Pediment Roof -->
  <polygon points="150,320 960,180 1770,320" fill="#1b3450"/>
  <polygon points="200,320 960,200 1720,320" fill="#254366"/>
  
  <!-- Architectural Frieze -->
  <rect x="180" y="310" width="1560" height="35" fill="#325378"/>
  <rect x="220" y="315" width="1480" height="8" fill="#d9b96d" opacity="0.7"/>

  <!-- Grand Pillars -->
  <g fill="url(#pillarGrad)">
    <rect x="320" y="345" width="48" height="420" rx="4"/>
    <rect x="460" y="345" width="48" height="420" rx="4"/>
    <rect x="600" y="345" width="48" height="420" rx="4"/>
    <rect x="740" y="345" width="48" height="420" rx="4"/>
    <rect x="880" y="345" width="48" height="420" rx="4"/>
    <rect x="990" y="345" width="48" height="420" rx="4"/>
    <rect x="1130" y="345" width="48" height="420" rx="4"/>
    <rect x="1270" y="345" width="48" height="420" rx="4"/>
    <rect x="1410" y="345" width="48" height="420" rx="4"/>
    <rect x="1550" y="345" width="48" height="420" rx="4"/>
  </g>

  <!-- Large Glass Windows behind Pillars -->
  <g fill="url(#glassGrad)">
    <rect x="380" y="370" width="70" height="180" rx="3"/>
    <rect x="520" y="370" width="70" height="180" rx="3"/>
    <rect x="660" y="370" width="70" height="180" rx="3"/>
    <rect x="800" y="370" width="70" height="180" rx="3"/>
    <rect x="1050" y="370" width="70" height="180" rx="3"/>
    <rect x="1190" y="370" width="70" height="180" rx="3"/>
    <rect x="1330" y="370" width="70" height="180" rx="3"/>
    <rect x="1470" y="370" width="70" height="180" rx="3"/>

    <rect x="380" y="580" width="70" height="170" rx="3"/>
    <rect x="520" y="580" width="70" height="170" rx="3"/>
    <rect x="660" y="580" width="70" height="170" rx="3"/>
    <rect x="800" y="580" width="70" height="170" rx="3"/>
    <rect x="1050" y="580" width="70" height="170" rx="3"/>
    <rect x="1190" y="580" width="70" height="170" rx="3"/>
    <rect x="1330" y="580" width="70" height="170" rx="3"/>
    <rect x="1470" y="580" width="70" height="170" rx="3"/>
  </g>

  <!-- Center Portal / Grand Entrance -->
  <rect x="930" y="540" width="60" height="225" fill="#0b1b2b" rx="4"/>
  <rect x="910" y="530" width="100" height="14" fill="#d9b96d"/>

  <!-- Podium Steps -->
  <polygon points="120,765 1800,765 1860,820 60,820" fill="#2c425a"/>
  <polygon points="60,820 1860,820 1920,880 0,880" fill="#1e3246"/>

  <!-- Plaza Ground Floor -->
  <rect x="0" y="880" width="1920" height="200" fill="url(#plazaGrad)"/>

  <!-- Flagpole & Indonesian National Flag -->
  <line x1="960" y1="190" x2="960" y2="40" stroke="#d5e2ed" stroke-width="4"/>
  <rect x="962" y="45" width="90" height="28" fill="#e52d27"/>
  <rect x="962" y="73" width="90" height="28" fill="#ffffff"/>

  <!-- Vignette Lighting Overlay -->
  <radialGradient id="vignette" cx="50%" cy="50%" r="70%">
    <stop offset="40%" stop-color="#000000" stop-opacity="0"/>
    <stop offset="100%" stop-color="#051220" stop-opacity="0.85"/>
  </radialGradient>
  <rect width="1920" height="1080" fill="url(#vignette)"/>
</svg>`;

// 2. HERO SERVICE HALL (Public service counter with citizens & officers)
const serviceHallSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" width="100%" height="100%">
  <defs>
    <linearGradient id="hallWall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#f0f4f8"/>
      <stop offset="100%" stop-color="#d9e2ec"/>
    </linearGradient>
    <linearGradient id="counterWood" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#102a43"/>
      <stop offset="70%" stop-color="#176b87"/>
      <stop offset="100%" stop-color="#0b1d30"/>
    </linearGradient>
    <linearGradient id="floorGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#bcccdc"/>
      <stop offset="100%" stop-color="#829ab1"/>
    </linearGradient>
  </defs>
  <!-- Wall -->
  <rect width="1200" height="520" fill="url(#hallWall)"/>
  
  <!-- Ceiling Light Panels -->
  <rect x="150" y="20" width="260" height="30" fill="#ffffff" rx="4" opacity="0.9"/>
  <rect x="470" y="20" width="260" height="30" fill="#ffffff" rx="4" opacity="0.9"/>
  <rect x="790" y="20" width="260" height="30" fill="#ffffff" rx="4" opacity="0.9"/>

  <!-- Information Queue Display on Wall -->
  <rect x="420" y="90" width="360" height="110" fill="#0b1b2b" rx="8" stroke="#d9b96d" stroke-width="3"/>
  <text x="600" y="130" fill="#d9b96d" font-family="sans-serif" font-size="16" font-weight="bold" text-anchor="middle" letter-spacing="2">LOKET PELAYANAN ADMINDUK</text>
  <text x="600" y="175" fill="#38bdf8" font-family="sans-serif" font-size="34" font-weight="900" text-anchor="middle">NOMOR ANTREAN: A-042</text>

  <!-- Service Counters -->
  <rect x="0" y="440" width="1200" height="140" fill="url(#counterWood)"/>
  <rect x="0" y="430" width="1200" height="18" fill="#d9b96d"/>

  <!-- Acrylic Dividers -->
  <rect x="220" y="320" width="16" height="110" fill="#ffffff" opacity="0.35" rx="2"/>
  <rect x="520" y="320" width="16" height="110" fill="#ffffff" opacity="0.35" rx="2"/>
  <rect x="820" y="320" width="16" height="110" fill="#ffffff" opacity="0.35" rx="2"/>

  <!-- Computer Monitors on Counter -->
  <rect x="100" y="350" width="90" height="65" fill="#1f2937" rx="4"/>
  <rect x="105" y="355" width="80" height="52" fill="#0284c7" opacity="0.8"/>
  <rect x="140" y="415" width="10" height="15" fill="#4b5563"/>

  <rect x="400" y="350" width="90" height="65" fill="#1f2937" rx="4"/>
  <rect x="405" y="355" width="80" height="52" fill="#0284c7" opacity="0.8"/>
  <rect x="440" y="415" width="10" height="15" fill="#4b5563"/>

  <rect x="700" y="350" width="90" height="65" fill="#1f2937" rx="4"/>
  <rect x="705" y="355" width="80" height="52" fill="#0284c7" opacity="0.8"/>
  <rect x="740" y="415" width="10" height="15" fill="#4b5563"/>

  <rect x="1000" y="350" width="90" height="65" fill="#1f2937" rx="4"/>
  <rect x="1005" y="355" width="80" height="52" fill="#0284c7" opacity="0.8"/>
  <rect x="1040" y="415" width="10" height="15" fill="#4b5563"/>

  <!-- Floor -->
  <rect x="0" y="580" width="1200" height="220" fill="url(#floorGrad)"/>

  <!-- Waiting Chairs in Foreground -->
  <g fill="#102a43" opacity="0.85">
    <rect x="120" y="650" width="110" height="90" rx="12"/>
    <rect x="260" y="650" width="110" height="90" rx="12"/>
    <rect x="400" y="650" width="110" height="90" rx="12"/>
    <rect x="680" y="650" width="110" height="90" rx="12"/>
    <rect x="820" y="650" width="110" height="90" rx="12"/>
    <rect x="960" y="650" width="110" height="90" rx="12"/>
  </g>

  <!-- Ambient Shadow Overlay -->
  <rect width="1200" height="800" fill="#0a192f" opacity="0.12"/>
</svg>`;

// 3. FOOTER BACKGROUND (Dusk architectural view with illuminated facade)
const footerBgSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 600" width="100%" height="100%">
  <defs>
    <linearGradient id="nightSky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#050e18"/>
      <stop offset="60%" stop-color="#091b2c"/>
      <stop offset="100%" stop-color="#102a43"/>
    </linearGradient>
    <radialGradient id="lampGlow" cx="50%" cy="80%" r="50%">
      <stop offset="0%" stop-color="#e9c882" stop-opacity="0.3"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1920" height="600" fill="url(#nightSky)"/>
  <rect width="1920" height="600" fill="url(#lampGlow)"/>

  <!-- Architectural Silhouette with Illuminated Windows -->
  <g fill="#061320" opacity="0.85">
    <rect x="100" y="150" width="380" height="400" rx="4"/>
    <rect x="520" y="100" width="880" height="450" rx="6"/>
    <polygon points="500,100 960,30 1420,100" fill="#071728"/>
    <rect x="1440" y="150" width="380" height="400" rx="4"/>
  </g>

  <!-- Warm Illuminated Windows -->
  <g fill="#f59e0b" opacity="0.65">
    <rect x="580" y="150" width="40" height="60" rx="2"/>
    <rect x="660" y="150" width="40" height="60" rx="2"/>
    <rect x="740" y="150" width="40" height="60" rx="2"/>
    <rect x="820" y="150" width="40" height="60" rx="2"/>
    <rect x="1060" y="150" width="40" height="60" rx="2"/>
    <rect x="1140" y="150" width="40" height="60" rx="2"/>
    <rect x="1220" y="150" width="40" height="60" rx="2"/>
    <rect x="1300" y="150" width="40" height="60" rx="2"/>

    <rect x="580" y="250" width="40" height="60" rx="2"/>
    <rect x="660" y="250" width="40" height="60" rx="2"/>
    <rect x="740" y="250" width="40" height="60" rx="2"/>
    <rect x="820" y="250" width="40" height="60" rx="2"/>
    <rect x="1060" y="250" width="40" height="60" rx="2"/>
    <rect x="1140" y="250" width="40" height="60" rx="2"/>
    <rect x="1220" y="250" width="40" height="60" rx="2"/>
    <rect x="1300" y="250" width="40" height="60" rx="2"/>
  </g>

  <!-- Ground Plaza & Reflection -->
  <rect x="0" y="520" width="1920" height="80" fill="#040b12"/>
</svg>`;

// 4. HELP SECTION BACKGROUND (Welcoming civic assistance desk)
const helpBgSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 600" width="100%" height="100%">
  <defs>
    <linearGradient id="helpGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#091d30"/>
      <stop offset="40%" stop-color="#102a43"/>
      <stop offset="80%" stop-color="#176b87"/>
      <stop offset="100%" stop-color="#0b1b2b"/>
    </linearGradient>
    <radialGradient id="deskLight" cx="30%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#e9c882" stop-opacity="0.25"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1920" height="600" fill="url(#helpGrad)"/>
  <rect width="1920" height="600" fill="url(#deskLight)"/>
  
  <!-- Architectural Ambient Shapes -->
  <circle cx="200" cy="300" r="450" fill="#176b87" opacity="0.15"/>
  <circle cx="1600" cy="400" r="500" fill="#0284c7" opacity="0.12"/>
  <line x1="0" y1="500" x2="1920" y2="500" stroke="#d9b96d" stroke-width="2" opacity="0.3"/>
</svg>`;

// 5. OFFICIAL LEADERSHIP PORTRAIT PLACEHOLDERS (Formal portrait framing)
function makePortraitSvg(title, subtitle) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" width="100%" height="100%">
  <defs>
    <linearGradient id="portraitBg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#162e4a"/>
      <stop offset="50%" stop-color="#0d1f33"/>
      <stop offset="100%" stop-color="#081422"/>
    </linearGradient>
    <radialGradient id="faceLight" cx="50%" cy="35%" r="45%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.15"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <!-- Background -->
  <rect width="600" height="800" fill="url(#portraitBg)"/>
  <rect width="600" height="800" fill="url(#faceLight)"/>

  <!-- Dignified Portrait Silhouette -->
  <!-- Shoulders / Suit -->
  <path d="M120,800 C140,640 220,540 300,540 C380,540 460,640 480,800 Z" fill="#08121d"/>
  
  <!-- Shirt & Tie -->
  <polygon points="265,540 300,680 335,540" fill="#ffffff" opacity="0.95"/>
  <polygon points="288,570 300,740 312,570" fill="#a82d2d"/>

  <!-- Neck -->
  <rect x="270" y="440" width="60" height="110" fill="#d2ab80" rx="8"/>

  <!-- Head Silhouette -->
  <ellipse cx="300" cy="340" rx="95" ry="125" fill="#e0b88f"/>

  <!-- Hair / Peci -->
  <path d="M205,330 C200,210 250,180 300,180 C350,180 400,210 395,330 C380,240 360,220 300,220 C240,220 220,240 205,330 Z" fill="#111827"/>
  <!-- Peci Option Shape (Formal Indonesian Headwear) -->
  <rect x="210" y="180" width="180" height="75" rx="10" fill="#0f172a"/>

  <!-- Official Badge Pin on Left Lapel -->
  <circle cx="230" cy="630" r="12" fill="#d9b96d"/>

  <!-- Bottom Title Plate Overlay -->
  <rect x="40" y="680" width="520" height="90" rx="8" fill="#05101a" opacity="0.92" stroke="#d9b96d" stroke-width="1.5"/>
  <text x="300" y="718" fill="#ffffff" font-family="sans-serif" font-size="20" font-weight="bold" text-anchor="middle">${title}</text>
  <text x="300" y="746" fill="#d9b96d" font-family="sans-serif" font-size="14" font-weight="600" text-anchor="middle" letter-spacing="1">${subtitle}</text>
</svg>`;
}

// 6. NEWS THUMBNAILS
function makeNewsSvg(title, tag) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="100%" height="100%">
  <defs>
    <linearGradient id="newsGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#102a43"/>
      <stop offset="100%" stop-color="#1e4f7a"/>
    </linearGradient>
  </defs>
  <rect width="800" height="500" fill="url(#newsGrad)"/>
  
  <!-- Geometric Editorial Accent -->
  <rect x="40" y="40" width="720" height="420" rx="8" fill="#ffffff" opacity="0.06" stroke="#ffffff" stroke-width="1" stroke-opacity="0.2"/>
  <circle cx="680" cy="120" r="140" fill="#176b87" opacity="0.25"/>
  <circle cx="160" cy="380" r="100" fill="#d9b96d" opacity="0.15"/>

  <!-- Category Tag -->
  <rect x="70" y="70" width="130" height="32" rx="4" fill="#d9b96d"/>
  <text x="135" y="91" fill="#091d30" font-family="sans-serif" font-size="13" font-weight="bold" text-anchor="middle" letter-spacing="1">${tag}</text>

  <!-- Title Text -->
  <text x="70" y="240" fill="#ffffff" font-family="sans-serif" font-size="26" font-weight="bold">${title}</text>
  <text x="70" y="280" fill="#94a3b8" font-family="sans-serif" font-size="16">Dokumentasi Resmi Pelayanan Disdukcapil Kota Serang</text>
  <line x1="70" y1="320" x2="300" y2="320" stroke="#d9b96d" stroke-width="3"/>
</svg>`;
}

// 7. GALLERY THUMBNAILS
function makeGallerySvg(title) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="100%" height="100%">
  <defs>
    <linearGradient id="galGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0d2338"/>
      <stop offset="100%" stop-color="#174169"/>
    </linearGradient>
  </defs>
  <rect width="800" height="600" fill="url(#galGrad)"/>
  <rect x="30" y="30" width="740" height="540" rx="8" fill="none" stroke="#ffffff" stroke-width="1" stroke-opacity="0.2"/>
  <circle cx="400" cy="270" r="80" fill="#176b87" opacity="0.3"/>
  <text x="400" y="440" fill="#ffffff" font-family="sans-serif" font-size="22" font-weight="bold" text-anchor="middle">${title}</text>
  <text x="400" y="475" fill="#d9b96d" font-family="sans-serif" font-size="14" font-weight="600" text-anchor="middle">DOKUMENTASI KEGIATAN KOTA SERANG</text>
</svg>`;
}

// Write files
writeSvg("images/hero/hero-bg.svg", heroBgSvg);
writeSvg("images/hero/service-hall.svg", serviceHallSvg);
writeSvg("images/footer/footer-bg.svg", footerBgSvg);
writeSvg("images/help/help-bg.svg", helpBgSvg);

writeSvg("images/leadership/walikota.svg", makePortraitSvg("Pj. WALI KOTA SERANG", "PEMERINTAH KOTA SERANG"));
writeSvg("images/leadership/wakil-walikota.svg", makePortraitSvg("WAKIL WALI KOTA SERANG", "PEMERINTAH KOTA SERANG"));
writeSvg("images/leadership/kepala-dinas.svg", makePortraitSvg("KEPALA DISDUKCAPIL", "KOTA SERANG"));

writeSvg("images/news/news-1.svg", makeNewsSvg("PELAYANAN JEMPUT BOLA", "PELAYANAN"));
writeSvg("images/news/news-2.svg", makeNewsSvg("AKTIVASI IKD DIGITAL", "INOVASI"));
writeSvg("images/news/news-3.svg", makeNewsSvg("TERPADU KEPENDUDUKAN", "KEGIATAN"));

writeSvg("images/gallery/gallery-1.svg", makeGallerySvg("Loket Pelayanan Administrasi"));
writeSvg("images/gallery/gallery-2.svg", makeGallerySvg("Perekaman KTP-el Keliling"));
writeSvg("images/gallery/gallery-3.svg", makeGallerySvg("Sosialisasi Kependudukan"));

console.log("All photo-based assets created successfully.");
