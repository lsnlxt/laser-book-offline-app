(function () {
  'use strict';

  var ACTIVE_KEY = 'lzr_offline_license_v1';
  var PHONE_KEY = 'lzr_offline_phone_v1';
  var form = document.getElementById('activateForm');
  var phoneEl = document.getElementById('phone');
  var codeEl = document.getElementById('code');
  var btn = document.getElementById('submitBtn');
  var statusEl = document.getElementById('status');
  var installBox = document.getElementById('installBox');

  function setStatus(text, kind) {
    statusEl.textContent = text || '';
    statusEl.className = 'status' + (kind ? ' ' + kind : '');
  }

  function getActive() {
    try { return localStorage.getItem(ACTIVE_KEY) === '1'; } catch (e) { return false; }
  }

  function goBook() {
    location.replace('book/index.html');
  }

  function normalizePhone(value) {
    var digits = String(value || '').replace(/\D/g, '');
    if (digits.length === 13 && digits.slice(0, 2) === '86') digits = digits.slice(2);
    if (digits.length === 14 && digits.slice(0, 3) === '086') digits = digits.slice(3);
    return digits;
  }

  function validPhone(digits) {
    return /^1[3-9]\d{9}$/.test(digits);
  }

  function normalizeCode(value) {
    return String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  }

  function codeIsValid(normalized) {
    var hashes = window.LZR_LICENSE_HASHES || [];
    var hash = window.lzrSha256Hex(normalized);
    for (var i = 0; i < hashes.length; i++) {
      if (hashes[i] === hash) return true;
    }
    return false;
  }

  function saveActivation(phone, hash) {
    localStorage.setItem(ACTIVE_KEY, '1');
    localStorage.setItem(PHONE_KEY, phone);
    localStorage.setItem('lzr_offline_license_hash_v1', hash);
    localStorage.setItem('lzr_offline_activated_at_v1', new Date().toISOString());
  }

  function isPwaScene() {
    if (!('serviceWorker' in navigator)) return false;
    if (location.protocol !== 'https:' && location.protocol !== 'http:') return false;
    var local = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (local) {
      // Local preview must opt in: index.html?sw=1
      return new URLSearchParams(location.search).get('sw') === '1';
    }
    return true;
  }

  function showContinue() {
    var b = document.getElementById('continueBtn');
    if (!b) {
      b = document.createElement('button');
      b.id = 'continueBtn';
      b.type = 'button';
      b.className = 'linkbtn';
      b.textContent = '离线缓存未完成，仍要先进入（需要联网阅读）';
      form.appendChild(b);
      b.addEventListener('click', function () {
        try {
          saveActivation(window.__lzrPendingPhone, window.__lzrPendingHash);
        } catch (e) {
          setStatus('无法保存激活状态；请关闭无痕浏览后重试。', '');
          return;
        }
        goBook();
      });
    }
    b.style.display = 'block';
  }

  function hideContinue() {
    var b = document.getElementById('continueBtn');
    if (b) b.style.display = 'none';
  }

  function cacheContentWithServiceWorker() {
    setStatus('正在准备离线内容，请保持联网并稍候（约 200MB）…', 'info');
    return navigator.serviceWorker.register('sw.js').then(function (reg) {
      return navigator.serviceWorker.ready.then(function () {
        return new Promise(function (resolve) {
          var settled = false;
          var timer = null;
          function finish(ok) {
            if (settled) return;
            settled = true;
            if (timer) clearTimeout(timer);
            navigator.serviceWorker.removeEventListener('message', onMessage);
            resolve(ok);
          }
          function onMessage(ev) {
            var d = ev.data || {};
            if (d.type === 'LZR_CACHE_PROGRESS') {
              setStatus('正在缓存离线内容：' + d.done + ' / ' + d.total + ' 个文件…', 'info');
            } else if (d.type === 'LZR_CACHE_DONE') {
              setStatus('离线内容已就绪，正在进入…', 'ok');
              finish(true);
            } else if (d.type === 'LZR_CACHE_ERROR') {
              setStatus('离线缓存失败：' + (d.error || '未知错误'), '');
              finish(false);
            }
          }
          navigator.serviceWorker.addEventListener('message', onMessage);
          var sw = navigator.serviceWorker.controller || reg.active;
          if (!sw) {
            setStatus('离线缓存服务尚未就绪。', '');
            return finish(false);
          }
          sw.postMessage({ type: 'LZR_CACHE_ALL' });
          timer = setTimeout(function () {
            setStatus('离线缓存耗时较长；请保持联网，稍后可重新打开本页继续缓存。', '');
            finish(false);
          }, 30 * 60 * 1000);
        });
      });
    }).catch(function (err) {
      setStatus('离线缓存启动失败：' + (err && err.message ? err.message : err) + '。', '');
      return false;
    });
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (btn.disabled) return;
    hideContinue();
    var phone = normalizePhone(phoneEl.value);
    var code = normalizeCode(codeEl.value);
    if (!phone) { setStatus('请输入手机号。'); phoneEl.focus(); return; }
    if (!validPhone(phone)) { setStatus('请输入 11 位中国大陆手机号（可带 +86）。'); phoneEl.focus(); return; }
    if (!code) { setStatus('请输入激活码。'); codeEl.focus(); return; }
    if (code.length < 12) { setStatus('激活码格式不正确，请检查是否输入完整。'); codeEl.focus(); return; }
    var hash = window.lzrSha256Hex(code);
    if (!codeIsValid(code)) { setStatus('激活码不正确，请检查是否与购买时发放的激活码一致。'); codeEl.focus(); return; }

    window.__lzrPendingPhone = phone;
    window.__lzrPendingHash = hash;
    btn.disabled = true;
    btn.textContent = '正在校验…';
    installBox.style.display = 'block';
    setStatus('激活码有效。', 'ok');

    if (!isPwaScene()) {
      try {
        saveActivation(phone, hash);
      } catch (e) {
        btn.disabled = false;
        btn.textContent = '验证并进入';
        setStatus('无法保存激活状态；请关闭无痕浏览后重试。', '');
        return;
      }
      goBook();
      return;
    }

    cacheContentWithServiceWorker().then(function (cached) {
      if (cached) {
        try { saveActivation(phone, hash); } catch (e) { /* cache ok but storage failed; report below */ }
        goBook();
        return;
      }
      btn.disabled = false;
      btn.textContent = '验证并进入';
      setStatus(statusEl.textContent + ' 你仍可先进入；但完全离线阅读需要成功缓存所有内容。', '');
      showContinue();
    });
  });

  if (getActive()) {
    goBook();
  } else if (/iPhone|iPad|iPod/.test(navigator.userAgent)) {
    installBox.style.display = 'block';
  }
})();

