'use strict';

/*
 * 元号データ。改元は「日付単位」で正確に判定する。
 *   明治: 1868-10-23 〜 1912-07-29
 *   大正: 1912-07-30 〜 1926-12-24
 *   昭和: 1926-12-25 〜 1989-01-07
 *   平成: 1989-01-08 〜 2019-04-30
 *   令和: 2019-05-01 〜
 */
const ERAS = [
  { name: '令和', start: { y: 2019, m: 5, d: 1 }, end: null },
  { name: '平成', start: { y: 1989, m: 1, d: 8 }, end: { y: 2019, m: 4, d: 30 } },
  { name: '昭和', start: { y: 1926, m: 12, d: 25 }, end: { y: 1989, m: 1, d: 7 } },
  { name: '大正', start: { y: 1912, m: 7, d: 30 }, end: { y: 1926, m: 12, d: 24 } },
  { name: '明治', start: { y: 1868, m: 10, d: 23 }, end: { y: 1912, m: 7, d: 29 } }
];

function dateKey(y, m, d) {
  return y * 10000 + m * 100 + d;
}

function isValidDate(y, m, d) {
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

/* 西暦の年月日 → 和暦 */
function seirekiToWareki(y, m, d) {
  if (!isValidDate(y, m, d)) {
    return { error: '存在しない日付です。年月日を確認してください。' };
  }
  const key = dateKey(y, m, d);
  for (let i = 0; i < ERAS.length; i++) {
    const e = ERAS[i];
    if (key >= dateKey(e.start.y, e.start.m, e.start.d)) {
      const n = y - e.start.y + 1;
      return {
        era: e.name,
        year: n,
        display: e.name + (n === 1 ? '元' : String(n)) + '年'
      };
    }
  }
  return { error: '明治より前（1868年10月22日以前）の日付には対応していません。' };
}

/* 和暦（元号＋年）→ 西暦。境界年は「その元号として存在するか」を年数の範囲で検証する */
function warekiToSeireki(eraName, n) {
  let era = null;
  for (let i = 0; i < ERAS.length; i++) {
    if (ERAS[i].name === eraName) { era = ERAS[i]; break; }
  }
  if (!era) {
    return { error: '元号を選択してください。' };
  }
  if (!isFinite(n) || n < 1 || n !== Math.floor(n)) {
    return { error: '年は1以上の整数で入力してください。' };
  }
  const maxYear = era.end ? (era.end.y - era.start.y + 1) : null;
  if (maxYear !== null && n > maxYear) {
    return { error: era.name + 'は' + maxYear + '年までです（' + era.name + maxYear + '年 = 西暦' + (era.start.y + maxYear - 1) + '年）。' };
  }
  const y = era.start.y + n - 1;

  const notes = [];
  if (n === 1 && !(era.start.m === 1 && era.start.d === 1)) {
    notes.push(era.name + '元年は' + era.start.y + '年' + era.start.m + '月' + era.start.d + '日から始まります（それ以前は前の元号）。');
  }
  if (era.end && n === maxYear) {
    notes.push(era.name + maxYear + '年は' + era.end.y + '年' + era.end.m + '月' + era.end.d + '日までです（それ以降は次の元号）。');
  }
  return { year: y, display: '西暦' + y + '年', notes: notes };
}

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', function () {
    /* --- 西暦 → 和暦 --- */
    const yearInput = document.getElementById('seireki-year');
    const monthSelect = document.getElementById('seireki-month');
    const daySelect = document.getElementById('seireki-day');
    const toWarekiBtn = document.getElementById('to-wareki-btn');
    const warekiResult = document.getElementById('wareki-result');

    for (let m = 1; m <= 12; m++) {
      const opt = document.createElement('option');
      opt.value = String(m);
      opt.textContent = m + '月';
      monthSelect.appendChild(opt);
    }
    for (let d = 1; d <= 31; d++) {
      const opt = document.createElement('option');
      opt.value = String(d);
      opt.textContent = d + '日';
      daySelect.appendChild(opt);
    }
    const today = new Date();
    yearInput.value = String(today.getFullYear());
    monthSelect.value = String(today.getMonth() + 1);
    daySelect.value = String(today.getDate());

    function showToWareki() {
      const y = parseInt(yearInput.value, 10);
      const m = parseInt(monthSelect.value, 10);
      const d = parseInt(daySelect.value, 10);
      if (!isFinite(y)) {
        warekiResult.innerHTML = '<span class="result-error">西暦年を入力してください。</span>';
        return;
      }
      const r = seirekiToWareki(y, m, d);
      if (r.error) {
        warekiResult.innerHTML = '<span class="result-error"></span>';
        warekiResult.firstChild.textContent = r.error;
      } else {
        warekiResult.innerHTML = '';
        const main = document.createElement('div');
        main.className = 'result-main';
        main.textContent = y + '年' + m + '月' + d + '日 は 「' + r.display + '」';
        warekiResult.appendChild(main);
      }
    }
    toWarekiBtn.addEventListener('click', showToWareki);
    toWarekiBtn.addEventListener('click', function () {
      if (typeof gtag === 'function') { gtag('event', 'tool_use', { tool_name: 'wareki', action: 'to_wareki' }); }
    });

    /* --- 和暦 → 西暦 --- */
    const eraSelect = document.getElementById('era-select');
    const eraYearInput = document.getElementById('era-year');
    const toSeirekiBtn = document.getElementById('to-seireki-btn');
    const seirekiResult = document.getElementById('seireki-result');

    ERAS.forEach(function (e) {
      const opt = document.createElement('option');
      opt.value = e.name;
      opt.textContent = e.name;
      eraSelect.appendChild(opt);
    });
    eraSelect.value = '令和';

    toSeirekiBtn.addEventListener('click', function () {
      if (typeof gtag === 'function') { gtag('event', 'tool_use', { tool_name: 'wareki', action: 'to_seireki' }); }
      const n = parseInt(eraYearInput.value, 10);
      const r = warekiToSeireki(eraSelect.value, n);
      if (r.error) {
        seirekiResult.innerHTML = '<span class="result-error"></span>';
        seirekiResult.firstChild.textContent = r.error;
      } else {
        seirekiResult.innerHTML = '';
        const main = document.createElement('div');
        main.className = 'result-main';
        main.textContent = eraSelect.value + (n === 1 ? '元' : n) + '年 は 「' + r.display + '」';
        seirekiResult.appendChild(main);
        r.notes.forEach(function (t) {
          const p = document.createElement('p');
          p.className = 'note-text';
          p.textContent = '※ ' + t;
          seirekiResult.appendChild(p);
        });
      }
    });
  });
}

/* Node.js での検証用（ブラウザ動作には影響しない） */
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { seirekiToWareki: seirekiToWareki, warekiToSeireki: warekiToSeireki, ERAS: ERAS };
}
