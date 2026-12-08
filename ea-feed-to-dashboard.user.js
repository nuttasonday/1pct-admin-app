// ==UserScript==
// @name         1% Admin – ส่งผลงาน EA จากเว็บ 1percentis.com เข้าแดชบอร์ด
// @namespace    1pct-admin
// @version      1.1
// @description  อ่านฟีดไม้ที่ปิดแล้วของ EA ทุกตัว (master-four) จากหน้าสมาชิก ทุก 30 นาที แล้วส่งเข้าแท็บ "สรุป EA" ของแดชบอร์ด 1% Admin
// @match        https://www.1percentis.com/*
// @match        https://1percentis.com/*
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @connect      script.google.com
// @connect      script.googleusercontent.com
// ==/UserScript==

(function () {
  'use strict';
  const DASHBOARD = 'https://script.google.com/macros/s/AKfycbxTro_-q3ChW56Jn0k9EeucU9KOgsUHf8KPvlZryybS23qSI8AZgT6kE0-FYQlQ-bu2/exec';
  const EVERY_MIN = 30;

  // รหัส SECRET ถามครั้งเดียว แล้วเก็บไว้ใน Tampermonkey ของเครื่องนี้
  let key = GM_getValue('secret', '');
  if (!key) {
    key = (prompt('1% Admin (EA): ใส่รหัส SECRET ของแดชบอร์ด (ครั้งเดียว)\n(ดูได้จาก Apps Script → ฟังก์ชัน showWebhooks หลัง k=)') || '').trim();
    if (key) GM_setValue('secret', key);
  }
  if (!key) return;

  async function run() {
    try {
      const r = await fetch('/api/mt5/master-four', { credentials: 'include', cache: 'no-store' });
      if (!r.ok) throw new Error('master-four → ' + r.status + ' (ล็อกอินหน้าสมาชิกอยู่หรือเปล่า)');
      const j = await r.json();
      const deals = (j.deals || []).map(d => ({ id: d.id, system: d.system, time: d.time, profit: d.profit }));
      let ports = [];
      try {
        const m = await fetch('/api/mt5/master-profit', { credentials: 'include', cache: 'no-store' }).then(x => x.json());
        ports = (m.ports || []).map(p => ({ name: p.name, currency: p.currency, totals: p.totals, daily: p.daily, days: m.days, yearly: p.yearly, yearDays0: (m.year_days || [])[0] }));
      } catch (e) { console.warn('[1% Admin] อ่าน master-profit ไม่ได้', e); }
      if (!deals.length && !ports.length) return console.log('[1% Admin] ฟีด EA ว่าง');
      GM_xmlhttpRequest({
        method: 'POST',
        url: DASHBOARD + '?src=ea&k=' + encodeURIComponent(key),
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        data: JSON.stringify({ deals, ports }),
        onload: x => console.log('[1% Admin] ส่งผลงาน EA แล้ว ' + deals.length + ' ไม้', x.status, (x.responseText || '').slice(0, 120)),
        onerror: e => console.warn('[1% Admin] ส่งไม่สำเร็จ', e)
      });
    } catch (e) {
      console.warn('[1% Admin] อ่านฟีด EA ไม่ได้:', e);
    }
  }

  run();
  setInterval(run, EVERY_MIN * 60 * 1000);
})();
