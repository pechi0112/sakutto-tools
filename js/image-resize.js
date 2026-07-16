'use strict';

if (typeof document !== 'undefined') {
  document.addEventListener('DOMContentLoaded', function () {
    const dropZone = document.getElementById('drop-zone');
    const fileInput = document.getElementById('file-input');
    const controls = document.getElementById('resize-controls');
    const widthInput = document.getElementById('resize-width');
    const qualityInput = document.getElementById('quality-slider');
    const qualityLabel = document.getElementById('quality-label');
    const formatSelect = document.getElementById('format-select');
    const processBtn = document.getElementById('process-btn');
    const originalInfo = document.getElementById('original-info');
    const resultArea = document.getElementById('result-area');
    const presetBtns = document.querySelectorAll('.width-preset');

    let original = null; /* { img, name, size, type } */
    let resultUrl = null;

    function formatBytes(bytes) {
      if (bytes >= 1048576) { return (bytes / 1048576).toFixed(2) + ' MB'; }
      if (bytes >= 1024) { return (bytes / 1024).toFixed(1) + ' KB'; }
      return bytes + ' B';
    }

    function baseName(name) {
      const i = name.lastIndexOf('.');
      return i > 0 ? name.slice(0, i) : name;
    }

    function showError(msg) {
      resultArea.innerHTML = '<p class="result-error"></p>';
      resultArea.firstChild.textContent = msg;
    }

    function loadFile(file) {
      if (!file) { return; }
      if (!file.type || file.type.indexOf('image/') !== 0) {
        showError('画像ファイル（JPEG / PNG / WebP / GIF など）を選択してください。');
        return;
      }
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(url);
        original = { img: img, name: file.name, size: file.size, type: file.type };
        widthInput.value = String(img.naturalWidth);
        widthInput.max = String(Math.max(img.naturalWidth * 4, 10000));
        originalInfo.textContent = '元画像: ' + file.name + '（' +
          img.naturalWidth + '×' + img.naturalHeight + 'px / ' + formatBytes(file.size) + '）';
        controls.hidden = false;
        resultArea.innerHTML = '';
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        showError('画像の読み込みに失敗しました。別のファイルでお試しください。');
      };
      img.src = url;
    }

    /* ドラッグ&ドロップ */
    dropZone.addEventListener('click', function () { fileInput.click(); });
    dropZone.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        fileInput.click();
      }
    });
    dropZone.addEventListener('dragover', function (e) {
      e.preventDefault();
      dropZone.classList.add('dragover');
    });
    dropZone.addEventListener('dragleave', function () {
      dropZone.classList.remove('dragover');
    });
    dropZone.addEventListener('drop', function (e) {
      e.preventDefault();
      dropZone.classList.remove('dragover');
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        loadFile(e.dataTransfer.files[0]);
      }
    });
    fileInput.addEventListener('change', function () {
      if (fileInput.files && fileInput.files.length > 0) {
        loadFile(fileInput.files[0]);
      }
    });

    /* 品質スライダー表示・PNG時は無効化 */
    qualityInput.addEventListener('input', function () {
      qualityLabel.textContent = qualityInput.value + '%';
    });
    formatSelect.addEventListener('change', function () {
      const isPng = formatSelect.value === 'png';
      qualityInput.disabled = isPng;
      qualityLabel.textContent = isPng ? '—（PNGは可逆圧縮のため無効）' : qualityInput.value + '%';
    });

    presetBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        widthInput.value = btn.getAttribute('data-width');
      });
    });

    /* 変換処理 */
    processBtn.addEventListener('click', function () {
      if (!original) { return; }
      if (typeof gtag === 'function') { gtag('event', 'tool_use', { tool_name: 'image-resize', action: 'convert' }); }
      const targetW = Math.floor(parseFloat(widthInput.value));
      if (!isFinite(targetW) || targetW < 1 || targetW > 20000) {
        showError('幅は1〜20000pxの範囲で指定してください。');
        return;
      }
      const scale = targetW / original.img.naturalWidth;
      const targetH = Math.max(1, Math.round(original.img.naturalHeight * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');

      const format = formatSelect.value; /* jpeg / png / webp */
      const mime = 'image/' + format;
      if (format === 'jpeg') {
        /* JPEGは透過を持てないため白で塗る（透過PNG→JPEG時の黒背景化を防ぐ） */
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetW, targetH);
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(original.img, 0, 0, targetW, targetH);

      const quality = format === 'png' ? undefined : parseInt(qualityInput.value, 10) / 100;

      canvas.toBlob(function (blob) {
        if (!blob) {
          showError('変換に失敗しました。この形式（' + format.toUpperCase() + '）はお使いのブラウザが対応していない可能性があります。');
          return;
        }
        if (resultUrl) { URL.revokeObjectURL(resultUrl); }
        resultUrl = URL.createObjectURL(blob);
        const ext = format === 'jpeg' ? 'jpg' : format;
        const fileName = baseName(original.name) + '_' + targetW + 'px.' + ext;
        const saved = original.size > 0 ? Math.round((1 - blob.size / original.size) * 100) : 0;

        resultArea.innerHTML = '';

        const box = document.createElement('div');
        box.className = 'result-box';

        const line1 = document.createElement('div');
        line1.className = 'result-line';
        line1.innerHTML = '<span>変換後サイズ</span><span class="value">' + targetW + '×' + targetH + 'px / ' + formatBytes(blob.size) + '</span>';
        box.appendChild(line1);

        const line2 = document.createElement('div');
        line2.className = 'result-line';
        const savedText = saved >= 0 ? saved + '%削減' : (-saved) + '%増加';
        line2.innerHTML = '<span>元ファイルとの比較</span><span class="value">' + savedText + '</span>';
        box.appendChild(line2);

        const dl = document.createElement('a');
        dl.className = 'btn';
        dl.style.marginTop = '10px';
        dl.href = resultUrl;
        dl.download = fileName;
        dl.textContent = 'ダウンロード（' + fileName + '）';
        dl.addEventListener('click', function () {
          if (typeof gtag === 'function') { gtag('event', 'tool_use', { tool_name: 'image-resize', action: 'download' }); }
        });
        box.appendChild(dl);

        resultArea.appendChild(box);

        const preview = document.createElement('div');
        preview.className = 'preview-area';
        const img = document.createElement('img');
        img.src = resultUrl;
        img.alt = '変換後のプレビュー';
        preview.appendChild(img);
        resultArea.appendChild(preview);
      }, mime, quality);
    });
  });
}
