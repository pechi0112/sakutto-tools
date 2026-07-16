'use strict';

/* SNS別の文字数上限（2026年時点の一般的な仕様。変更される場合あり） */
const SNS_LIMITS = [
  { name: 'X（旧Twitter）ポスト', limit: 140, note: '無料アカウントの場合。半角英数字のみなら280字、Premiumは最大2.5万字' },
  { name: 'Instagram キャプション', limit: 2200, note: '' },
  { name: 'Instagram プロフィール', limit: 150, note: '' },
  { name: 'YouTube タイトル', limit: 100, note: '' },
  { name: 'LINE ステータスメッセージ', limit: 500, note: '一覧画面には先頭の約24文字のみ表示' }
];

/* サロゲートペア（絵文字など）を1文字として数えるためコードポイント単位でカウント */
function countCodePoints(str) {
  return Array.from(str).length;
}

function analyzeText(raw) {
  const text = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const total = countCodePoints(text);
  const noNewline = countCodePoints(text.replace(/\n/g, ''));
  const noSpace = countCodePoints(text.replace(/\s/g, ''));
  const lines = text === '' ? 0 : text.split('\n').length;
  const pages = noNewline === 0 ? 0 : Math.ceil(noNewline / 400);
  return { total: total, noNewline: noNewline, noSpace: noSpace, lines: lines, pages: pages };
}

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', function () {
    const input = document.getElementById('text-input');
    const statTotal = document.getElementById('stat-total');
    const statNoNewline = document.getElementById('stat-no-newline');
    const statNoSpace = document.getElementById('stat-no-space');
    const statLines = document.getElementById('stat-lines');
    const statPages = document.getElementById('stat-pages');
    const snsBody = document.getElementById('sns-table-body');
    const clearBtn = document.getElementById('clear-btn');

    function render() {
      const r = analyzeText(input.value);
      statTotal.textContent = r.total.toLocaleString('ja-JP');
      statNoNewline.textContent = r.noNewline.toLocaleString('ja-JP');
      statNoSpace.textContent = r.noSpace.toLocaleString('ja-JP');
      statLines.textContent = r.lines.toLocaleString('ja-JP');
      statPages.textContent = r.pages.toLocaleString('ja-JP');

      snsBody.innerHTML = '';
      SNS_LIMITS.forEach(function (s) {
        const remain = s.limit - r.total;
        const tr = document.createElement('tr');

        const tdName = document.createElement('td');
        tdName.textContent = s.name;
        tr.appendChild(tdName);

        const tdLimit = document.createElement('td');
        tdLimit.className = 'num';
        tdLimit.textContent = s.limit.toLocaleString('ja-JP') + '字';
        tr.appendChild(tdLimit);

        const tdRemain = document.createElement('td');
        tdRemain.className = 'num ' + (remain < 0 ? 'over' : 'within');
        tdRemain.textContent = remain < 0
          ? (-remain).toLocaleString('ja-JP') + '字超過'
          : '残り' + remain.toLocaleString('ja-JP') + '字';
        tr.appendChild(tdRemain);

        const tdNote = document.createElement('td');
        tdNote.textContent = s.note;
        tr.appendChild(tdNote);

        snsBody.appendChild(tr);
      });
    }

    input.addEventListener('input', render);
    clearBtn.addEventListener('click', function () {
      if (typeof gtag === 'function') { gtag('event', 'tool_use', { tool_name: 'moji-count', action: 'clear' }); }
      input.value = '';
      render();
      input.focus();
    });
    render();
  });
}

/* Node.js での検証用（ブラウザ動作には影響しない） */
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { analyzeText: analyzeText, countCodePoints: countCodePoints };
}
