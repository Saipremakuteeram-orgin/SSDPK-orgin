import { describe, it, expect } from 'vitest';
import fs from 'fs';

const read = (p) => fs.readFileSync(p, 'utf8');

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

  it('index.html places Trust B and the shared sections inside main, Trust B first', () => {
    const html = read('pages/index.html');
    const mainOpen = html.indexOf('<main');
    const trustB = html.indexOf('id="trust-b"');
    const shared = html.indexOf('data-i18n="home.shared.aboutTitle"');
    const mainClose = html.indexOf('</main>');
    expect(mainOpen).toBeGreaterThan(-1);
    expect(trustB).toBeGreaterThan(mainOpen);
    expect(shared).toBeGreaterThan(trustB);
    expect(mainClose).toBeGreaterThan(shared);
    ['about', 'trustees', 'gallery', 'events', 'discourse', 'seva', 'contact'].forEach((k) => {
      expect(html).toContain('data-i18n="home.shared.' + k + 'Title"');
      expect(html).toContain('data-i18n="home.shared.' + k + 'Text"');
    });
    expect(html).toContain('href="about.html"');
    expect(html).toContain('href="trustees.html"');
    expect(html).toContain('href="discourse.html"');
    expect(html).toContain('href="contact.html"');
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

  it('all i18n files contain the new keys', () => {
    const locales = ['en', 'ta', 'hi', 'te', 'kn', 'ml'];
    for (const l of locales) {
      const data = JSON.parse(read('i18n/' + l + '.json'));
      expect(data.home.trustB.name).toBeDefined();
      expect(data.home.trustB.tagline).toBeDefined();
      for (let i = 1; i <= 5; i++) {
        expect(data.home.trustB['objective' + i]).toBeDefined();
        expect(data.home.trustB['trustee' + i]).toBeDefined();
      }
      expect(data.home.trustB.contactEmail).toBeDefined();
      expect(data.home.trustB.contactPhone).toBeDefined();
      for (let i = 1; i <= 5; i++) {
        expect(data.home.trustB['objective' + i + 'Text']).toBeDefined();
      }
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
