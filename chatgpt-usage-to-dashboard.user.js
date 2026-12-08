// ==UserScript==
// @name         1% Admin – ส่ง Usage ของ ChatGPT ไปที่แมวบนแดชบอร์ด
// @namespace    1pct-admin
// @version      1.0
// @description  อ่าน % โควตาของ ChatGPT (บัญชีที่ล็อกอินใน Chrome) ทุก 10 นาที แล้วอัปเดตแมว ChatGPT บนแดชบอร์ด 1% Admin
// @match        https://chatgpt.com/*
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @connect      script.google.com
// @connect      script.googleusercontent.com
// ==/UserScript==

(function () {
  'use strict';
  const DASHBOARD = 'https://script.google.com/macros/s/AKfycbxTro_-q3ChW56Jn0k9EeucU9KOgsUHf8KPvlZryybS23qSI8AZgT6kE0-FYQlQ-bu2/exec';
  const EVERY_MIN = 10;

  // รหัส SECRET ถามครั้งเดียว แล้วเก็บไว้ใน Tampermonkey ของเครื่องนี้
  let key = GM_getValue('secret', '');
  if (!key) {
    key = (prompt('1% Admin (ChatGPT): ใส่รหัส SECRET ของแดชบอร์ด (ครั้งเดียว)\n(ดูได้จาก Apps Script → ฟังก์ชัน showWebhooks หลัง k=)') || '').trim();
    if (key) GM_setValue('secret', key);
  }
  if (!key) return;

  function when(sec) {
    if (!sec && sec !== 0) return '';
    const d = new Date(Date.now() + sec * 1000);
    if (sec < 86400) return d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
    return d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });
  }

  async function run() {
    try {
      const s = await fetch('/api/auth/session', { credentials: 'include' }).then(r => r.json());
      if (!s || !s.accessToken) throw new Error('ยังไม่ได้ล็อกอิน ChatGPT');
      const r = await fetch('/backend-api/wham/usage', {
        credentials: 'include', headers: { Authorization: 'Bearer ' + s.accessToken }
      });
      if (!r.ok) throw new Error('wham/usage → ' + r.status);
      const u = await r.json();
      const rl = u.rate_limit || {};
      const wins = [rl.primary_window, rl.secondary_window].filter(Boolean);
      let used = Math.max(0, ...wins.map(w => Number(w.used_percent) || 0));
      if (rl.limit_reached) used = 100;
      const left = Math.max(0, Math.min(100, Math.round(100 - used)));

      // หน้าต่างที่ใช้ไปมากสุด = ตัวที่จะรีเซ็ตแล้วแมวฟื้น
      const top = wins.slice().sort((a, b) => (b.used_percent || 0) - (a.used_percent || 0))[0];
      let reset = top ? 'รีเซ็ต ' + when(top.reset_after_seconds) : '';
      if (u.plan_type) reset += (reset ? ' · ' : '') + 'แพ็กเกจ ' + u.plan_type;

      const url = DASHBOARD + '?k=' + encodeURIComponent(key) + '&action=usage&tool=chatgpt&left=' + left +
                  '&reset=' + encodeURIComponent(reset);
      GM_xmlhttpRequest({
        method: 'GET', url,
        onload: x => console.log('[1% Admin] ส่ง Usage ChatGPT แล้ว: เหลือ ' + left + '%', x.status),
        onerror: e => console.warn('[1% Admin] ส่งไม่สำเร็จ', e)
      });
    } catch (e) {
      console.warn('[1% Admin] อ่าน Usage ChatGPT ไม่ได้ (ChatGPT อาจเปลี่ยนระบบ):', e);
    }
  }

  run();
  setInterval(run, EVERY_MIN * 60 * 1000);
})();
