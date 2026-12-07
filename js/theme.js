(function(){
  var MOON='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/></svg>',SUN='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg>';
  function isDark(){var t=root.getAttribute("data-theme");return t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches}
  function syncTheme(){var d=isDark(),b=$("themeBtn");b.setAttribute("aria-pressed",d);b.setAttribute("aria-label",d?"Switch to light mode":"Switch to dark mode");b.innerHTML=d?SUN:MOON}
  $("themeBtn").onclick=function(){root.setAttribute("data-theme",isDark()?"light":"dark");syncTheme()};
  syncTheme();
})();
