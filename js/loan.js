'use strict';

/*
 * 元利均等返済の計算
 *   principal        : 借入額（円）
 *   annualRatePercent: 年利（%）
 *   years            : 返済期間（年）
 * 月利 r = 年利 / 12、返済回数 n = 年数 × 12 として
 *   毎月返済額 = 借入額 × r × (1+r)^n ÷ ((1+r)^n − 1)
 * 金利が0%の場合は単純に 借入額 ÷ 返済回数（除算エラー回避のため分岐）。
 */
function calcLoan(principal, annualRatePercent, years) {
  if (!isFinite(principal) || principal <= 0) {
    return { error: '借入額は0より大きい値を入力してください。' };
  }
  if (!isFinite(annualRatePercent) || annualRatePercent < 0 || annualRatePercent > 50) {
    return { error: '年利は0〜50%の範囲で入力してください。' };
  }
  if (!isFinite(years) || years < 1 || years > 100) {
    return { error: '返済期間は1〜100年の範囲で入力してください。' };
  }
  const n = Math.round(years * 12);
  const r = annualRatePercent / 100 / 12;

  let monthlyRaw;
  if (r === 0) {
    monthlyRaw = principal / n;
  } else {
    const pow = Math.pow(1 + r, n);
    monthlyRaw = principal * r * pow / (pow - 1);
  }
  const monthly = Math.round(monthlyRaw);
  const total = monthly * n;
  return {
    monthly: monthly,
    total: total,
    interest: total - principal,
    months: n
  };
}

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', function () {
    const principalInput = document.getElementById('loan-principal');
    const rateInput = document.getElementById('loan-rate');
    const yearsInput = document.getElementById('loan-years');
    const calcBtn = document.getElementById('loan-calc-btn');
    const resultBox = document.getElementById('loan-result');

    function render() {
      const man = parseFloat(principalInput.value);
      const rate = parseFloat(rateInput.value);
      const years = parseFloat(yearsInput.value);
      if (principalInput.value === '' || rateInput.value === '' || yearsInput.value === '') {
        resultBox.innerHTML = '<span class="result-error">借入額・年利・返済期間をすべて入力してください。</span>';
        return;
      }
      const r = calcLoan(man * 10000, rate, years);
      if (r.error) {
        resultBox.innerHTML = '<span class="result-error"></span>';
        resultBox.firstChild.textContent = r.error;
        return;
      }
      resultBox.innerHTML =
        '<div class="result-main">毎月の返済額 ' + r.monthly.toLocaleString('ja-JP') + '円</div>' +
        '<div class="result-line"><span>返済回数</span><span class="value">' + r.months.toLocaleString('ja-JP') + '回</span></div>' +
        '<div class="result-line"><span>総返済額</span><span class="value">' + r.total.toLocaleString('ja-JP') + '円</span></div>' +
        '<div class="result-line"><span>利息総額</span><span class="value">' + r.interest.toLocaleString('ja-JP') + '円</span></div>' +
        '<p class="note-text">※ 毎月返済額を1円単位に四捨五入して総額を計算した概算値です。実際のローンでは端数調整・ボーナス払い・手数料等により金額が変わります。</p>';
    }
    calcBtn.addEventListener('click', render);
    calcBtn.addEventListener('click', function () {
      if (typeof gtag === 'function') { gtag('event', 'tool_use', { tool_name: 'loan', action: 'calculate' }); }
    });
  });
}

/* Node.js での検証用（ブラウザ動作には影響しない） */
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { calcLoan: calcLoan };
}
