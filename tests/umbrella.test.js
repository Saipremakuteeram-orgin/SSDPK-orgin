import { describe, it, expect } from 'vitest';
import fs from 'fs';

const read = (p) => fs.readFileSync(p, 'utf8');
const locales = ['en', 'ta', 'hi', 'te', 'kn', 'ml'];
const en = JSON.parse(read('i18n/en.json'));
const getPath = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);

const NEW_KEYS = [
  'home.umbrella.eyebrow',
  'home.umbrella.tagline',
  'home.trustA.name',
  'home.trustA.tagline',
  'home.trustA.regLabel',
  'home.trustA.regValue',
  'home.trustA.dateLabel',
  'home.trustA.dateValue',
  'home.trustA.trusteesLabel',
  'home.trustA.trusteesValue',
  'home.trustA.officeLabel',
  'home.trustA.officeValue',
  'home.trustA.contactLabel',
  'home.trustA.contactValue',
  'bank.accountHolder',
  'bank.accountNumber',
  'bank.ifsc',
  'bank.bankBranch',
  'bank.giveOnline',
  'bank.scanToPay',
  'bank.trustA.holder',
  'bank.trustA.number',
  'bank.trustA.ifsc',
  'bank.trustA.bankBranch',
  'bank.trustB.holder',
  'bank.trustB.number',
  'bank.trustB.ifsc',
  'bank.trustB.bankBranch',
];

const BANK_PENDING_KEYS = [
  'bank.trustA.holder',
  'bank.trustA.number',
  'bank.trustA.ifsc',
  'bank.trustA.bankBranch',
  'bank.trustB.holder',
  'bank.trustB.number',
  'bank.trustB.ifsc',
  'bank.trustB.bankBranch',
];

describe('umbrella rebuild: legacy homepage sections removed', () => {
  it('index.html no longer contains any legacy section id', () => {
    const html = read('pages/index.html');
    [
      'id="what-is-sspk"',
      'id="how-we-serve"',
      'id="how-to-join"',
      'id="donation-impact"',
      'id="voices"',
      'id="comparison"',
      'id="faq"',
      'id="takeaways"',
    ].forEach((needle) => {
      expect(html).not.toContain(needle);
    });
  });
});

describe('umbrella rebuild: new structure and order inside main', () => {
  it('index.html contains hero, trust-a, trust-b, explore in that order within main', () => {
    const html = read('pages/index.html');
    const mainOpen = html.indexOf('<main');
    const hero = html.includes('id="hero"') ? html.indexOf('id="hero"') : html.indexOf('class="hero"');
    const trustA = html.indexOf('id="trust-a"');
    const trustB = html.indexOf('id="trust-b"');
    const explore = html.indexOf('id="explore"');
    const mainClose = html.indexOf('</main>');
    expect(mainOpen).toBeGreaterThan(-1);
    expect(hero).toBeGreaterThan(mainOpen);
    expect(trustA).toBeGreaterThan(hero);
    expect(trustB).toBeGreaterThan(trustA);
    expect(explore).toBeGreaterThan(trustB);
    expect(mainClose).toBeGreaterThan(explore);
  });
});

describe('umbrella rebuild: bank cards', () => {
  it('index.html contains both trust bank detail key sets and shared bank labels', () => {
    const html = read('pages/index.html');
    [
      'data-i18n="bank.trustA.holder"',
      'data-i18n="bank.trustA.number"',
      'data-i18n="bank.trustA.ifsc"',
      'data-i18n="bank.trustA.bankBranch"',
      'data-i18n="bank.trustB.holder"',
      'data-i18n="bank.trustB.number"',
      'data-i18n="bank.trustB.ifsc"',
      'data-i18n="bank.trustB.bankBranch"',
      'data-i18n="bank.accountNumber"',
      'data-i18n="bank.ifsc"',
      'data-i18n="bank.giveOnline"',
      'data-i18n="bank.scanToPay"',
    ].forEach((needle) => {
      expect(html).toContain(needle);
    });
  });

  it('both trust blocks link to the seva page for online giving', () => {
    const html = read('pages/index.html');
    const matches = html.match(/href="\/seva"/g) || [];
    expect(matches.length).toBeGreaterThanOrEqual(2);
  });
});

describe('umbrella rebuild: QR images', () => {
  it('index.html references both QR images and the files exist', () => {
    const html = read('pages/index.html');
    expect(html).toContain('src="/assets/bank/trust-a-qr.png"');
    expect(html).toContain('src="/assets/bank/trust-b-qr.png"');
    expect(fs.existsSync('assets/bank/trust-a-qr.png')).toBe(true);
    expect(fs.existsSync('assets/bank/trust-b-qr.png')).toBe(true);
  });
});

describe('umbrella rebuild: i18n resolution', () => {
  it('every data-i18n key in index.html resolves to a non-empty string in en.json', () => {
    const html = read('pages/index.html');
    const keys = [...html.matchAll(/data-i18n="([^"]+)"/g)].map((m) => m[1]);
    expect(keys.length).toBeGreaterThan(0);
    const missing = keys.filter((k) => typeof getPath(en, k) !== 'string' || getPath(en, k).trim() === '');
    expect(missing).toEqual([]);
  });
});

describe('umbrella rebuild: key parity for new key groups', () => {
  it('all new umbrella/bank keys are present and non-empty in all six locales', () => {
    for (const key of NEW_KEYS) {
      for (const l of locales) {
        const data = JSON.parse(read('i18n/' + l + '.json'));
        const value = getPath(data, key);
        expect(typeof value, `${key} in ${l}.json`).toBe('string');
        expect(value.trim(), `${key} in ${l}.json`).not.toBe('');
      }
    }
  });
});

describe('umbrella rebuild: PENDING guard', () => {
  it('all bank detail values in en.json still contain the PENDING placeholder', () => {
    for (const key of BANK_PENDING_KEYS) {
      const value = getPath(en, key);
      expect(typeof value, key).toBe('string');
      expect(value, key).toContain('PENDING');
    }
  });
});

describe('umbrella site additions', () => {
  it('index.html contains the Trust B identity, tagline, objectives, contact, images, and trust deed links', () => {
    const html = read('pages/index.html');
    expect(html).toContain('Sri Maha Periyava Dharma Samrakshana Prema Kuteeram Trust');
    expect(html).toContain('To uphold, protect and practice Dharma as a way of life through daily prayer, discipline, spiritual learning, service, compassion and community welfare.');
    expect(html).toContain('Vedic learning & pathashalas');
    expect(html).toContain('Temples, pujas & sacred observances');
    expect(html).toContain('Welfare & seva');
    expect(html).toContain('Gosamrakshana & cow welfare');
    expect(html).toContain('Heritage & dissemination');
    expect(html).toContain('srisaipremakuteeram@gmail.com');
    expect(html).toContain('99947 66383');
    expect(html).toContain('assets/2nd-trust/mahaperiyava logo.jpeg');
    expect(html).toContain('assets/2nd-trust/1.jpeg');
    expect(html).toContain('assets/2nd-trust/2.jpeg');
    expect(html).toContain('assets/2nd-trust/aadhisankar_!.jpeg');
    expect(html).toContain('assets/2nd-trust/aadhisankar_2.jpeg');
    expect(html).toContain('/trust-deed');
    expect(html).toContain('/privacy');
    expect(html).toContain('/terms');
    expect(html).toContain('data-i18n="home.trustB.name"');
    expect(html).toContain('data-i18n="home.trustB.tagline"');
    for (let i = 1; i <= 5; i++) {
      expect(html).toContain('data-i18n="home.trustB.objective' + i + '"');
      expect(html).toContain('data-i18n="home.trustB.objective' + i + 'Text"');
      expect(html).toContain('data-i18n="home.trustB.trustee' + i + '"');
    }
    expect(html).toContain('data-i18n="home.trustB.contactEmail"');
    expect(html).toContain('data-i18n="home.trustB.contactPhone"');
    expect(html).toContain('data-i18n="footer.trustDeedLink"');
  });

  it('trust-deed.html contains the deed facts', () => {
    const html = read('pages/trust-deed.html');
    expect(html).toContain('R/Pallavaram/Book-4/209/2026');
    expect(html).toContain('09/10/2026');
    expect(html).toContain('Kamala Street, Nehru Nagar, Chromepet, Chennai - 600 044');
    expect(html).toContain('srisaipremakuteeram@gmail.com');
    expect(html).toContain('99947 66383');
    expect(html).toContain('data-i18n="trustDeed.registrationNumber"');
    expect(html).toContain('data-i18n="trustDeed.registrationDate"');
    expect(html).toContain('data-i18n="trustDeed.officeAddress"');
    expect(html).toContain('data-i18n="trustDeed.corpus"');
    expect(html).toContain('data-i18n="trustDeed.indemnity"');
    expect(html).toContain('data-i18n="trustDeed.dissolution"');
  });

  it('vercel.json has /trust-deed rewrites', () => {
    const v = read('vercel.json');
    expect(v).toContain('/trust-deed');
    expect(v).toContain('/pages/trust-deed');
  });

  it('assets/2nd-trust files exist', () => {
    ['mahaperiyava logo.jpeg', '1.jpeg', '2.jpeg', 'aadhisankar_!.jpeg', 'aadhisankar_2.jpeg'].forEach((f) => {
      expect(fs.existsSync('assets/2nd-trust/' + f)).toBe(true);
    });
  });

  it('all i18n files contain the trust B and shared keys', () => {
    for (const l of locales) {
      const data = JSON.parse(read('i18n/' + l + '.json'));
      expect(data.home.trustB.name).toBeDefined();
      expect(data.home.trustB.tagline).toBeDefined();
      for (let i = 1; i <= 5; i++) {
        expect(data.home.trustB['objective' + i]).toBeDefined();
        expect(data.home.trustB['trustee' + i]).toBeDefined();
        expect(data.home.trustB['objective' + i + 'Text']).toBeDefined();
      }
      expect(data.home.trustB.contactEmail).toBeDefined();
      expect(data.home.trustB.contactPhone).toBeDefined();
      ['about', 'trustees', 'gallery', 'events', 'discourse', 'seva', 'contact'].forEach((k) => {
        expect(data.home.shared[k + 'Title']).toBeDefined();
        expect(data.home.shared[k + 'Text']).toBeDefined();
      });
      expect(data.trustDeed.registrationNumber).toBeDefined();
      expect(data.trustDeed.registrationDate).toBeDefined();
      expect(data.trustDeed.officeAddress).toBeDefined();
      expect(data.trustDeed.corpus).toBeDefined();
      expect(data.trustDeed.indemnity).toBeDefined();
      expect(data.trustDeed.dissolution).toBeDefined();
      expect(data.footer.trustNames).toBeDefined();
      expect(data.footer.trustDeedLink).toBeDefined();
    }
  });

  it('each page footer contains both trust names and the trust deed link', () => {
    const pages = ['index', 'about', 'events', 'gallery', 'dashboard', 'discourse', 'seva', 'trustees', 'contact', 'login', 'signup', 'reset-password', 'privacy', 'terms'];
    for (const p of pages) {
      const html = read('pages/' + p + '.html');
      expect(html).toContain('Sri Sai Dharma Samrakshana Prema Kuteeram');
      expect(html).toContain('Sri Maha Periyava Dharma Samrakshana Prema Kuteeram Trust');
      expect(html).toContain('/trust-deed');
      expect(html).toContain('data-i18n="footer.trustNames"');
      expect(html).toContain('data-i18n="footer.trustDeedLink"');
    }
  });
});
