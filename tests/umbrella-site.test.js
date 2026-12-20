import { describe, it, expect } from 'vitest';
import fs from 'fs';

const read = (p) => fs.readFileSync(p, 'utf8');
const locales = ['en', 'ta', 'hi', 'te', 'kn', 'ml'];
const en = JSON.parse(read('i18n/en.json'));
const getPath = (obj, k) => k.split('.').reduce((o, p) => (o == null ? undefined : o[p]), obj);

const pages = fs.readdirSync('pages').filter((f) => f.endsWith('.html'));
const NAV_OPEN = '<nav id="mainNav">';
const TRUST_A_LOGO = '/assets/brand/logo.webp';
const TRUST_B_LOGO = '/assets/2nd-trust/mahaperiyava logo.jpeg';

const navOf = (html) => {
  const start = html.indexOf(NAV_OPEN);
  const end = html.indexOf('</nav>', start);
  return start === -1 ? '' : html.slice(start, end);
};

const jpegSize = (buf) => {
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) break;
    const marker = buf[i + 1];
    const len = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    i += 2 + len;
  }
  return null;
};

describe('umbrella site: every page title names both trusts', () => {
  it.each(pages)('%s title contains Sri Sai Dharma and Maha Periyava', (p) => {
    const title = (read(`pages/${p}`).match(/<title>(.*?)<\/title>/) || [])[1] || '';
    expect(title).toContain('Sri Sai Dharma');
    expect(title).toContain('Maha Periyava');
  });
});

describe('umbrella site: no mojibake in any page', () => {
  it.each(pages)('%s has no broken UTF-8 sequences', (p) => {
    const html = read(`pages/${p}`);
    expect(html).not.toContain('â€');
    expect(html).not.toContain('Ã©');
    expect(html).not.toContain('Ã¡');
  });
});

describe('umbrella site: nav brand carries both logos on every page', () => {
  it.each(pages)('%s nav contains Trust A and Trust B logos', (p) => {
    const nav = navOf(read(`pages/${p}`));
    expect(nav).toContain(TRUST_A_LOGO);
    expect(nav).toContain(TRUST_B_LOGO);
  });
});

describe('umbrella site: trustees page covers both trusts', () => {
  const html = read('pages/trustees.html');

  it('has dedicated trust-a-section and trust-b-section', () => {
    expect(html).toContain('id="trust-a-section"');
    expect(html).toContain('id="trust-b-section"');
  });

  it('Trust B section wires name, registration, all 5 trustees, contact', () => {
    [
      'data-i18n="home.trustB.name"',
      'data-i18n="trustDeed.registrationNumber"',
      'data-i18n="home.trustB.trustee1"',
      'data-i18n="home.trustB.trustee2"',
      'data-i18n="home.trustB.trustee3"',
      'data-i18n="home.trustB.trustee4"',
      'data-i18n="home.trustB.trustee5"',
      'data-i18n="home.trustB.contactEmail"',
    ].forEach((needle) => expect(html).toContain(needle));
  });

  it('Trust A section keeps settlor and at least 12 trustee cards', () => {
    expect(html).toContain('Shri S. Govindaraj');
    const cards = html.match(/trustee-card/g) || [];
    expect(cards.length).toBeGreaterThanOrEqual(12);
  });
});

describe('umbrella site: contact and about carry Trust B content', () => {
  it('contact.html shows both trust names and Trust B contact email', () => {
    const html = read('pages/contact.html');
    expect(html).toContain('data-i18n="home.trustA.name"');
    expect(html).toContain('data-i18n="home.trustB.contactEmail"');
    expect(html).toContain('data-i18n="home.trustB.contactPhone"');
  });

  it('about.html shows all 5 Trust B objectives', () => {
    const html = read('pages/about.html');
    for (let i = 1; i <= 5; i++) {
      expect(html).toContain(`data-i18n="home.trustB.objective${i}"`);
      expect(html).toContain(`data-i18n="home.trustB.objective${i}Text"`);
    }
  });
});

describe('umbrella site: seva page has a trust selector', () => {
  const html = read('pages/seva.html');

  it('wires seva.trustLabel, seva.trustA, seva.trustB', () => {
    expect(html).toContain('data-i18n="seva.trustLabel"');
    expect(html).toContain('data-i18n="seva.trustA"');
    expect(html).toContain('data-i18n="seva.trustB"');
  });

  it('offers both trust choices via data-trust elements', () => {
    expect(html).toContain('data-trust="A"');
    expect(html).toContain('data-trust="B"');
  });

  it('QR tab can show either trust QR', () => {
    expect(html).toContain('/assets/bank/trust-a-qr.png');
    expect(html).toContain('/assets/bank/trust-b-qr.png');
  });
});

describe('umbrella site: i18n resolution and parity', () => {
  it('every data-i18n in all pages resolves non-empty in en.json', () => {
    const missing = [];
    pages.forEach((p) => {
      const html = read(`pages/${p}`);
      for (const m of html.matchAll(/data-i18n="([^"]+)"/g)) {
        const val = getPath(en, m[1]);
        if (typeof val !== 'string' || !val.trim()) missing.push(`${p}: ${m[1]}`);
      }
    });
    expect(missing).toEqual([]);
  });

  it('new seva trust keys exist non-empty in all 6 locales', () => {
    ['seva.trustLabel', 'seva.trustA', 'seva.trustB'].forEach((key) => {
      locales.forEach((loc) => {
        const data = JSON.parse(read(`i18n/${loc}.json`));
        const val = getPath(data, key);
        expect(typeof val, `${loc}:${key}`).toBe('string');
        expect(val.trim(), `${loc}:${key}`).not.toBe('');
      });
    });
  });

  it('trustees.pageSubtitle exists non-empty in all 6 locales', () => {
    locales.forEach((loc) => {
      const data = JSON.parse(read(`i18n/${loc}.json`));
      const val = getPath(data, 'trustees.pageSubtitle');
      expect(typeof val, `${loc}:trustees.pageSubtitle`).toBe('string');
      expect(val.trim(), `${loc}:trustees.pageSubtitle`).not.toBe('');
    });
  });
});

describe('umbrella site: Trust A brand assets regenerated', () => {
  const assets = [
    'assets/brand/logo.webp',
    'assets/brand/logo.jpg',
    'assets/brand/logo.avif',
    'assets/brand/favicon-16.png',
    'assets/brand/favicon-32.png',
    'assets/brand/apple-touch-icon.png',
    'assets/brand/share-image.jpg',
  ];

  it('all brand assets exist', () => {
    assets.forEach((a) => expect(fs.existsSync(a), a).toBe(true));
  });

  it('source folder 1st trust logo/ is gitignored', () => {
    expect(read('.gitignore')).toContain('1st trust logo/');
  });

  it('share-image.jpg is 1200x630', () => {
    const size = jpegSize(fs.readFileSync('assets/brand/share-image.jpg'));
    expect(size).toEqual({ width: 1200, height: 630 });
  });

  it('logo.webp bytes changed from the pre-swap asset (135446)', () => {
    const stat = fs.statSync('assets/brand/logo.webp');
    expect(stat.size).not.toBe(135446);
  });
});
