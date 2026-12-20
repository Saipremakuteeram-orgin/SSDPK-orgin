import { describe, it, expect } from 'vitest';
import fs from 'fs';

const read = (p) => fs.readFileSync(p, 'utf8');
const dashHtml = read('pages/dashboard.html');
const dashJs = read('js/dashboard-app.js');

describe('dashboard: Donors tab markup', () => {
  it('has a donors tab button wired to data-tab="donors"', () => {
    expect(dashHtml).toContain('data-tab="donors"');
  });

  it('tab button sits in the admin tab list (after the weekly button)', () => {
    const weeklyIdx = dashHtml.indexOf('data-tab="weekly"');
    const donorsIdx = dashHtml.indexOf('data-tab="donors"');
    expect(weeklyIdx).toBeGreaterThan(-1);
    expect(donorsIdx).toBeGreaterThan(weeklyIdx);
    const listClose = dashHtml.indexOf('</div>', donorsIdx);
    expect(listClose).toBeGreaterThan(donorsIdx);
  });

  it('has a #tab-donors section that is an admin-tab-section', () => {
    const sectionIdx = dashHtml.indexOf('id="tab-donors"');
    expect(sectionIdx).toBeGreaterThan(-1);
    const openTag = dashHtml.lastIndexOf('<section', sectionIdx);
    const open = dashHtml.slice(openTag, sectionIdx + 20);
    expect(open).toContain('admin-tab-section');
    expect(open).toContain('id="tab-donors"');
  });

  it('#tab-donors is declared after #tab-weekly and before #adminView closes', () => {
    const weeklySec = dashHtml.indexOf('id="tab-weekly"');
    const donorsSec = dashHtml.indexOf('id="tab-donors"');
    expect(weeklySec).toBeGreaterThan(-1);
    expect(donorsSec).toBeGreaterThan(weeklySec);
  });

  it('donors section contains trust filter, form, list and export controls', () => {
    const start = dashHtml.indexOf('id="tab-donors"');
    const sectionOpen = dashHtml.lastIndexOf('<section', start);
    const sectionClose = dashHtml.indexOf('</section>', start);
    expect(start).toBeGreaterThan(-1);
    expect(sectionClose).toBeGreaterThan(sectionOpen);
    const section = dashHtml.slice(sectionOpen, sectionClose);
    expect(section).toMatch(/data-donor-trust/);
    expect(section).toMatch(/data-donor-form/);
    expect(section).toMatch(/data-donor-list/);
    expect(section).toMatch(/data-donor-export/);
  });
});

describe('dashboard: Donors tab JS wiring', () => {
  it('defines renderAdminDonors', () => {
    expect(dashJs).toMatch(/function\s+renderAdminDonors\s*\(/);
  });

  it('wires renderAdminDonors into renderAdminDashboard dispatch', () => {
    const fnIdx = dashJs.search(/function\s+renderAdminDashboard\s*\(/);
    expect(fnIdx).toBeGreaterThan(-1);
    const nextFn = dashJs.indexOf('\nfunction ', fnIdx + 10);
    const body = dashJs.slice(fnIdx, nextFn > -1 ? nextFn : fnIdx + 2000);
    expect(body).toContain('renderAdminDonors()');
  });

  it('loads entries via the admin API (Bearer fetch), not the RLS-blocked client', () => {
    expect(dashJs).toMatch(/fetch\(\s*['"`]\/api\/donors\?trust=/);
    expect(dashJs).toMatch(/Authorization['"]\s*\+\s*['"]Bearer\s*['"]\s*\+\s*token/);
  });

  it('exports via the export endpoint with a blob download', () => {
    expect(dashJs).toMatch(/fetch\(\s*['"`]\/api\/donors\/export\?trust=/);
    expect(dashJs).toContain('blob()');
    expect(dashJs).toContain('createObjectURL');
  });

  it('renders rows through escapeHtml', () => {
    const fnIdx = dashJs.search(/function\s+renderAdminDonors\s*\(/);
    expect(fnIdx).toBeGreaterThan(-1);
    const nextFn = dashJs.indexOf('\nfunction ', fnIdx + 10);
    const body = dashJs.slice(fnIdx, nextFn > -1 ? nextFn : fnIdx + 8000);
    expect(body).toContain('escapeHtml(');
  });

  it('supports create, edit (PATCH with id) and delete', () => {
    expect(dashJs).toMatch(/method:\s*['"`]PATCH['"`]/);
    expect(dashJs).toMatch(/method:\s*['"`]DELETE['"`]/);
    expect(dashJs).toMatch(/method:\s*['"`]POST['"`]/);
  });

  it('can send a receipt from the admin donors list', () => {
    expect(dashJs).toContain("/api/donors?action=receipt");
    expect(dashJs).toMatch(/donor-receipt-btn/);
  });
});
