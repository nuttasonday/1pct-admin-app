// ==UserScript==
// @name         1% Admin – ส่ง Usage ของ Claude ไปที่แมวบนแดชบอร์ด
// @namespace    1pct-admin
// @version      1.0
// @description  อ่าน % Usage ของ Claude (บัญชีที่ล็อกอินใน Chrome) ทุก 10 นาที แล้วอัปเดตแมว Claude บนแดชบอร์ด 1% Admin
// @match        https://claude.ai/*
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
    key = (prompt('1% Admin: ใส่รหัส SECRET ของแดชบอร์ด (ครั้งเดียว)\n(ดูได้จาก Apps Script → ฟังก์ชัน showKeys)') || '').trim();
    if (key) GM_setValue('secret', key);
  }
  if (!key) return;

  async function getJSON(path) {
    const r = await fetch(path, { credentials: 'include' });
    if (!r.ok) throw new Error(path + ' → ' + r.status);
    return r.json();
  }

  async function run() {
    try {
      const orgs = await getJSON('/api/organizations');
      const org = (orgs.find(o => (o.capabilities || []).includes('chat')) || orgs[0]).uuid;
      const u = await getJSON('/api/organizations/' + org + '/usage');

      const s = u.five_hour || {};      // ลิมิตรอบ 5 ชั่วโมง
      const w = u.seven_day || {};      // ลิมิตรายสัปดาห์
      const used = Math.max(Number(s.utilization) || 0, Number(w.utilization) || 0);
      const left = Math.max(0, Math.min(100, Math.round(100 - used)));

      let reset = '';
      if (s.resets_at) reset = new Date(s.resets_at).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
      if (w.utilization != null) reset += (reset ? ' · ' : '') + 'สัปดาห์ใช้ ' + Math.round(w.utilization) + '%';

      const url = DASHBOARD + '?k=' + encodeURIComponent(key) + '&action=usage&tool=claude&left=' + left +
                  '&reset=' + encodeURIComponent(reset);
      GM_xmlhttpRequest({
        method: 'GET', url,
        onload: r => console.log('[1% Admin] ส่ง Usage แล้ว: เหลือ ' + left + '%', r.status),
        onerror: e => console.warn('[1% Admin] ส่งไม่สำเร็จ', e)
      });
    } catch (e) {
      console.warn('[1% Admin] อ่าน Usage ไม่ได้ (Claude อาจเปลี่ยนระบบ):', e);
    }
  }

  run();
  setInterval(run, EVERY_MIN * 60 * 1000);
})();
