'use strict';

/*
 * 単位変換の定義。
 * 長さは「メートル」、重さは「キログラム」を基準単位とし、
 * 値 × factor で基準単位に換算してから目的の単位へ変換する。
 * 温度は式が線形変換のため個別に扱う。
 */
const UNIT_CATEGORIES = {
  length: {
    label: '長さ',
    units: [
      { id: 'mm', name: 'ミリメートル (mm)', factor: 0.001 },
      { id: 'cm', name: 'センチメートル (cm)', factor: 0.01 },
      { id: 'm', name: 'メートル (m)', factor: 1 },
      { id: 'km', name: 'キロメートル (km)', factor: 1000 },
      { id: 'in', name: 'インチ (in)', factor: 0.0254 },
      { id: 'ft', name: 'フィート (ft)', factor: 0.3048 },
      { id: 'yd', name: 'ヤード (yd)', factor: 0.9144 },
      { id: 'mi', name: 'マイル (mi)', factor: 1609.344 }
    ],
    defaultFrom: 'cm',
    defaultTo: 'in'
  },
  weight: {
    label: '重さ',
    units: [
      { id: 'mg', name: 'ミリグラム (mg)', factor: 0.000001 },
      { id: 'g', name: 'グラム (g)', factor: 0.001 },
      { id: 'kg', name: 'キログラム (kg)', factor: 1 },
      { id: 't', name: 'トン (t)', factor: 1000 },
      { id: 'oz', name: 'オンス (oz)', factor: 0.028349523125 },
      { id: 'lb', name: 'ポンド (lb)', factor: 0.45359237 }
    ],
    defaultFrom: 'kg',
    defaultTo: 'lb'
  },
  temp: {
    label: '温度',
    units: [
      { id: 'c', name: '摂氏 (℃)' },
      { id: 'f', name: '華氏 (℉)' },
      { id: 'k', name: 'ケルビン (K)' }
    ],
    defaultFrom: 'c',
    defaultTo: 'f'
  }
};

function tempToCelsius(value, unit) {
  if (unit === 'c') { return value; }
  if (unit === 'f') { return (value - 32) * 5 / 9; }
  return value - 273.15; /* k */
}

function tempFromCelsius(c, unit) {
  if (unit === 'c') { return c; }
  if (unit === 'f') { return c * 9 / 5 + 32; }
  return c + 273.15; /* k */
}

function convertUnit(category, fromId, toId, value) {
  if (!isFinite(value)) {
    return { error: '数値を入力してください。' };
  }
  const cat = UNIT_CATEGORIES[category];
  if (!cat) {
    return { error: '不明なカテゴリです。' };
  }
  if (category === 'temp') {
    return { value: tempFromCelsius(tempToCelsius(value, fromId), toId) };
  }
  let from = null;
  let to = null;
  cat.units.forEach(function (u) {
    if (u.id === fromId) { from = u; }
    if (u.id === toId) { to = u; }
  });
  if (!from || !to) {
    return { error: '単位を選択してください。' };
  }
  return { value: value * from.factor / to.factor };
}

/* 有効数字10桁で丸め、末尾の0を除いて表示用に整形する */
function formatNumber(v) {
  if (v === 0) { return '0'; }
  if (!isFinite(v)) { return '-'; }
  if (Math.abs(v) >= 1e15 || Math.abs(v) < 1e-9) {
    return v.toExponential(6);
  }
  const rounded = parseFloat(v.toPrecision(10));
  return String(rounded);
}

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', function () {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const fromSelect = document.getElementById('unit-from');
    const toSelect = document.getElementById('unit-to');
    const valueInput = document.getElementById('unit-value');
    const swapBtn = document.getElementById('unit-swap-btn');
    const resultBox = document.getElementById('unit-result');
    let currentCategory = 'length';

    function fillSelects() {
      const cat = UNIT_CATEGORIES[currentCategory];
      fromSelect.innerHTML = '';
      toSelect.innerHTML = '';
      cat.units.forEach(function (u) {
        const o1 = document.createElement('option');
        o1.value = u.id;
        o1.textContent = u.name;
        fromSelect.appendChild(o1);
        const o2 = document.createElement('option');
        o2.value = u.id;
        o2.textContent = u.name;
        toSelect.appendChild(o2);
      });
      fromSelect.value = cat.defaultFrom;
      toSelect.value = cat.defaultTo;
    }

    function unitName(id) {
      const cat = UNIT_CATEGORIES[currentCategory];
      for (let i = 0; i < cat.units.length; i++) {
        if (cat.units[i].id === id) { return cat.units[i].name; }
      }
      return id;
    }

    function render() {
      if (valueInput.value === '') {
        resultBox.innerHTML = '<span class="note-text">数値を入力すると自動で変換されます。</span>';
        return;
      }
      const v = parseFloat(valueInput.value);
      const r = convertUnit(currentCategory, fromSelect.value, toSelect.value, v);
      if (r.error) {
        resultBox.innerHTML = '<span class="result-error"></span>';
        resultBox.firstChild.textContent = r.error;
        return;
      }
      resultBox.innerHTML = '';
      const main = document.createElement('div');
      main.className = 'result-main';
      main.textContent = formatNumber(r.value);
      const sub = document.createElement('div');
      sub.className = 'note-text';
      sub.textContent = valueInput.value + ' ' + unitName(fromSelect.value) + ' = ' + formatNumber(r.value) + ' ' + unitName(toSelect.value);
      resultBox.appendChild(main);
      resultBox.appendChild(sub);
    }

    tabBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        currentCategory = btn.getAttribute('data-category');
        tabBtns.forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        fillSelects();
        render();
      });
    });

    swapBtn.addEventListener('click', function () {
      if (typeof gtag === 'function') { gtag('event', 'tool_use', { tool_name: 'unit', action: 'swap' }); }
      const tmp = fromSelect.value;
      fromSelect.value = toSelect.value;
      toSelect.value = tmp;
      render();
    });

    fromSelect.addEventListener('change', render);
    toSelect.addEventListener('change', render);
    valueInput.addEventListener('input', render);

    fillSelects();
    render();
  });
}

/* Node.js での検証用（ブラウザ動作には影響しない） */
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { convertUnit: convertUnit, formatNumber: formatNumber, UNIT_CATEGORIES: UNIT_CATEGORIES };
}
