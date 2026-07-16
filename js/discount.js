'use strict';

/* 割引計算: 割引後価格（1円未満は四捨五入） */
function calcDiscount(price, ratePercent) {
  if (!isFinite(price) || price < 0 || !isFinite(ratePercent) || ratePercent < 0 || ratePercent > 100) {
    return { error: '価格は0以上、割引率は0〜100の範囲で入力してください。' };
  }
  const after = Math.round(price * (1 - ratePercent / 100));
  return { after: after, off: price - after };
}

/*
 * 消費税計算（1円未満は四捨五入。実際の店舗では切り捨て等の場合あり）
 *   direction 'add'    : 税抜 → 税込
 *   direction 'remove' : 税込 → 税抜
 */
function calcTax(amount, ratePercent, direction) {
  if (!isFinite(amount) || amount < 0) {
    return { error: '金額は0以上で入力してください。' };
  }
  const rate = ratePercent / 100;
  if (direction === 'add') {
    const total = Math.round(amount * (1 + rate));
    return { result: total, tax: total - amount, label: '税込価格' };
  }
  const net = Math.round(amount / (1 + rate));
  return { result: net, tax: amount - net, label: '税抜価格' };
}

function yen(n) {
  return n.toLocaleString('ja-JP') + '円';
}

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', function () {
    /* --- 割引計算 --- */
    const priceInput = document.getElementById('disc-price');
    const rateInput = document.getElementById('disc-rate');
    const discResult = document.getElementById('disc-result');
    const presetBtns = document.querySelectorAll('.disc-preset');

    function renderDiscount() {
      const price = parseFloat(priceInput.value);
      const rate = parseFloat(rateInput.value);
      if (priceInput.value === '' || rateInput.value === '') {
        discResult.innerHTML = '<span class="note-text">価格と割引率を入力すると自動で計算されます。</span>';
        return;
      }
      const r = calcDiscount(price, rate);
      if (r.error) {
        discResult.innerHTML = '<span class="result-error"></span>';
        discResult.firstChild.textContent = r.error;
        return;
      }
      discResult.innerHTML =
        '<div class="result-main">' + yen(r.after) + '</div>' +
        '<div class="result-line"><span>割引額</span><span class="value">−' + yen(r.off) + '</span></div>';
    }
    priceInput.addEventListener('input', renderDiscount);
    rateInput.addEventListener('input', renderDiscount);
    presetBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (typeof gtag === 'function') { gtag('event', 'tool_use', { tool_name: 'discount', action: 'preset' }); }
        rateInput.value = btn.getAttribute('data-rate');
        renderDiscount();
      });
    });
    renderDiscount();

    /* --- 消費税計算 --- */
    const taxAmount = document.getElementById('tax-amount');
    const taxResult = document.getElementById('tax-result');

    function getRadio(name) {
      const el = document.querySelector('input[name="' + name + '"]:checked');
      return el ? el.value : null;
    }

    function renderTax() {
      if (taxAmount.value === '') {
        taxResult.innerHTML = '<span class="note-text">金額を入力すると自動で計算されます。</span>';
        return;
      }
      const amount = parseFloat(taxAmount.value);
      const rate = parseFloat(getRadio('tax-rate'));
      const direction = getRadio('tax-direction');
      const r = calcTax(amount, rate, direction);
      if (r.error) {
        taxResult.innerHTML = '<span class="result-error"></span>';
        taxResult.firstChild.textContent = r.error;
        return;
      }
      taxResult.innerHTML =
        '<div class="result-main">' + r.label + ' ' + yen(r.result) + '</div>' +
        '<div class="result-line"><span>消費税額（' + rate + '%）</span><span class="value">' + yen(r.tax) + '</span></div>';
    }
    taxAmount.addEventListener('input', renderTax);
    document.querySelectorAll('input[name="tax-rate"], input[name="tax-direction"]').forEach(function (el) {
      el.addEventListener('change', renderTax);
    });
    renderTax();
  });
}

/* Node.js での検証用（ブラウザ動作には影響しない） */
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { calcDiscount: calcDiscount, calcTax: calcTax };
}
