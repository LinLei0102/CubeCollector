/* Cube Collector 简体中文运行时：__t() 词条查询 + 设置面板内的语言切换项 */
(function () {
  'use strict';
  var KEY = 'CCO_LANG';
  var DEFAULT = 'zh';
  function lang() {
    try { return localStorage.getItem(KEY) || DEFAULT; } catch (e) { return DEFAULT; }
  }
  window.__CCO_LANG = lang;
  window.__t = function (s) {
    if (lang() === 'en') return s;
    var d = window.__CCO_ZH;
    if (!d) return s;
    var v = d[s];
    return (typeof v === 'string' && v) ? v : s;
  };
  window.setLang = function (l) {
    try { localStorage.setItem(KEY, l === 'en' ? 'en' : 'zh'); } catch (e) {}
    location.reload();
  };
  window.__CCO_STATS = function () {
    var d = window.__CCO_ZH || {};
    return { lang: lang(), entries: Object.keys(d).length };
  };
  function toggle() { window.setLang(lang() === 'zh' ? 'en' : 'zh'); }

  /* 中文字形回退：拉丁仍用游戏的 notosans 像素字体，CJK 走系统无衬线，避免落到宋体 */
  (function () {
    try {
      var st = document.createElement('style');
      st.id = 'cco-zh-font';
      st.textContent = [
        '@font-face{font-family:notosans;src:url(/media/fonts/notosansvariable.ttf);',
        'unicode-range:U+0000-2FF,U+2000-206F,U+20A0-20CF,U+2100-214F;}',
        '@font-face{font-family:notosans;',
        'src:local("Microsoft YaHei"),local("PingFang SC"),local("Noto Sans SC"),local("Source Han Sans SC"),local("Heiti SC");',
        'unicode-range:U+3000-303F,U+3400-4DBF,U+4E00-9FFF,U+F900-FAFF,U+FF00-FFEF;}',
        '@font-face{font-family:notosans;src:local("Microsoft YaHei"),local("PingFang SC");',
        'unicode-range:U+2018-201D,U+2026,U+00B7;}'
      ].join('');
      (document.head || document.documentElement).appendChild(st);
    } catch (e) {}
  })();

  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey && e.shiftKey && (e.key === 'L' || e.key === 'l')) { e.preventDefault(); toggle(); }
  });

  /* 把语言项塞进设置面板：克隆一个原生 settingitem，样式与交互完全一致 */
  var ROW_ID = 'cco-lang-setting';
  function injectRow() {
    if (document.getElementById(ROW_ID)) return;
    var content = document.querySelector('.settingspagecontent');
    if (!content) return;
    var sample = content.querySelector('.settingitem');
    if (!sample) return;
    var row = sample.cloneNode(true);
    row.id = ROW_ID;
    row.removeAttribute('data-v-' + '');
    var title = row.querySelector('.settingitemtitle');
    var desc = row.querySelector('.settingitemdesc');
    if (title) title.textContent = '语言 / Language';
    if (desc) desc.textContent = '切换界面语言。中英对照时可以切回英文查看原文，切换后会自动重新加载。';
    var inter = row.querySelector('.settingiteminteractableside');
    if (inter) {
      var btn = inter.querySelector('.booleansettingcontainer');
      if (!btn) {
        btn = document.createElement('div');
        btn.className = 'booleansettingcontainer';
        inter.appendChild(btn);
      }
      var radio = btn.querySelector('.booleanradiobutton');
      if (radio) radio.remove();
      var label = lang() === 'zh' ? '简体中文' : 'English';
      var flavor = btn.querySelector('.booleansettingflavor') || btn.firstElementChild || btn;
      flavor.textContent = label;
      /* 克隆下来的是 Vue 过渡的 v-enter-from 状态（opacity:0），手动置为结束态 */
      try {
        flavor.classList.remove('v-enter-from', 'v-enter-to', 'v-leave-from', 'v-leave-to');
        flavor.style.opacity = '0.2';
        flavor.style.transform = 'none';
      } catch (e) {}
      btn.style.cursor = 'pointer';
      btn.title = '点击切换 / Click to switch（Ctrl+Shift+L）';
      btn.onclick = function (ev) { ev.stopPropagation(); toggle(); };
    }
    content.insertBefore(row, content.firstChild);
  }

  /* 主标题补英文副标：中文名 + CUBE COLLECTOR */
  function titleSub() {
    var t = document.querySelector('.startscreentitle');
    if (!t || t.dataset.ccoSub) return;
    t.dataset.ccoSub = '1';
    var s = document.createElement('span');
    s.textContent = 'CUBE COLLECTOR';
    s.style.cssText = 'font-size:.3em;letter-spacing:.18em;opacity:.5;margin-left:.5em;vertical-align:middle;font-weight:600';
    t.appendChild(s);
  }

  function boot() {
    injectRow();
    titleSub();
    try { new MutationObserver(titleSub).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
    try {
      new MutationObserver(function () { injectRow(); })
        .observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();