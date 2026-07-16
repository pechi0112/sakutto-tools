'use strict';

const CHAR_SETS = {
  lower: 'abcdefghijklmnopqrstuvwxyz',
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  digits: '0123456789',
  symbols: '!#$%&()*+,-./:;<=>?@[]^_{|}~'
};

/* 見間違えやすい文字（紛らわしい文字を除外オプション用） */
const AMBIGUOUS = 'Il1O0o';

function removeAmbiguous(str) {
  return str.split('').filter(function (c) {
    return AMBIGUOUS.indexOf(c) === -1;
  }).join('');
}

/*
 * 暗号学的に安全な乱数で 0 以上 max 未満の整数を返す。
 * 2^32 を max で割った剰余の偏り（モジュロバイアス）を避けるため、
 * 偏りが出る範囲の値は捨てて引き直す（棄却サンプリング）。
 */
function secureRandomInt(max) {
  const buf = new Uint32Array(1);
  const limit = Math.floor(4294967296 / max) * max;
  do {
    crypto.getRandomValues(buf);
  } while (buf[0] >= limit);
  return buf[0] % max;
}

/*
 * パスワードを1つ生成する。
 * 選択した文字種すべてが最低1文字含まれるまで生成し直す
 * （長さが文字種数より少ない場合はそのまま返す）。
 */
function generatePassword(length, pools) {
  const all = pools.join('');
  for (let attempt = 0; attempt < 100; attempt++) {
    let out = '';
    for (let i = 0; i < length; i++) {
      out += all.charAt(secureRandomInt(all.length));
    }
    if (length < pools.length) {
      return out;
    }
    const containsAll = pools.every(function (pool) {
      return out.split('').some(function (c) { return pool.indexOf(c) !== -1; });
    });
    if (containsAll) {
      return out;
    }
  }
  return null;
}

/* 強度の目安（エントロピー: bit数 = 長さ × log2(文字種の総数)） */
function entropyBits(length, poolSize) {
  return Math.round(length * Math.log2(poolSize));
}

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', function () {
    const lengthInput = document.getElementById('pw-length');
    const lengthLabel = document.getElementById('pw-length-label');
    const countSelect = document.getElementById('pw-count');
    const chkLower = document.getElementById('chk-lower');
    const chkUpper = document.getElementById('chk-upper');
    const chkDigits = document.getElementById('chk-digits');
    const chkSymbols = document.getElementById('chk-symbols');
    const chkNoAmbiguous = document.getElementById('chk-no-ambiguous');
    const genBtn = document.getElementById('pw-generate-btn');
    const list = document.getElementById('pw-list');
    const strengthInfo = document.getElementById('pw-strength');

    lengthInput.addEventListener('input', function () {
      lengthLabel.textContent = lengthInput.value;
    });

    function copyText(text, btn) {
      function done() {
        const original = btn.textContent;
        btn.textContent = 'コピーしました';
        setTimeout(function () { btn.textContent = original; }, 1200);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { fallback(); });
      } else {
        fallback();
      }
      function fallback() {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch (e) { /* 何もしない */ }
        document.body.removeChild(ta);
        done();
      }
    }

    genBtn.addEventListener('click', function () {
      if (typeof gtag === 'function') { gtag('event', 'tool_use', { tool_name: 'password', action: 'generate' }); }
      const length = parseInt(lengthInput.value, 10);
      const count = parseInt(countSelect.value, 10);

      const pools = [];
      if (chkLower.checked) { pools.push(CHAR_SETS.lower); }
      if (chkUpper.checked) { pools.push(CHAR_SETS.upper); }
      if (chkDigits.checked) { pools.push(CHAR_SETS.digits); }
      if (chkSymbols.checked) { pools.push(CHAR_SETS.symbols); }

      list.innerHTML = '';
      strengthInfo.textContent = '';

      if (pools.length === 0) {
        const li = document.createElement('li');
        li.innerHTML = '<span class="result-error">文字の種類を1つ以上選択してください。</span>';
        list.appendChild(li);
        return;
      }

      const effectivePools = chkNoAmbiguous.checked ? pools.map(removeAmbiguous) : pools;
      const poolSize = effectivePools.join('').length;

      for (let i = 0; i < count; i++) {
        const pw = generatePassword(length, effectivePools);
        if (pw === null) {
          const li = document.createElement('li');
          li.innerHTML = '<span class="result-error">パスワードを生成できませんでした。長さを増やすか文字の種類を減らして、もう一度お試しください。</span>';
          list.appendChild(li);
          break;
        }
        const li = document.createElement('li');
        const span = document.createElement('span');
        span.className = 'pw-text';
        span.textContent = pw;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn-sub';
        btn.textContent = 'コピー';
        btn.addEventListener('click', function () { copyText(pw, btn); });
        li.appendChild(span);
        li.appendChild(btn);
        list.appendChild(li);
      }

      const bits = entropyBits(length, poolSize);
      let grade;
      if (bits >= 90) { grade = '非常に強い'; }
      else if (bits >= 70) { grade = '強い'; }
      else if (bits >= 50) { grade = '普通'; }
      else { grade = '弱い（長さや文字種を増やすことを推奨）'; }
      strengthInfo.textContent = '強度の目安: 約' + bits + 'ビット（' + grade + '）';
    });
  });
}

/* Node.js での検証用（ブラウザ動作には影響しない） */
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { generatePassword: generatePassword, entropyBits: entropyBits, removeAmbiguous: removeAmbiguous, CHAR_SETS: CHAR_SETS };
}
