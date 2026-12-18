(function () {
  'use strict';

  var root = document.documentElement;

  /* Theme */
  var themeButton = document.getElementById('theme-toggle');
  var themeMeta = document.getElementById('theme-color-meta');
  var barColors = { light: '#FFFFFF', dark: '#0A0A0A' };

  function applyTheme(theme) {
    var other = theme === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', theme);
    themeMeta.setAttribute('content', barColors[theme]);
    themeButton.textContent = other.charAt(0).toUpperCase() + other.slice(1);
    themeButton.setAttribute('aria-label', 'Switch to ' + other + ' theme');
  }

  function toggleTheme() {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.classList.add('theme-transition');
    applyTheme(next);
    try { localStorage.setItem('theme', next); } catch (e) {}
    setTimeout(function () { root.classList.remove('theme-transition'); }, 300);
  }

  applyTheme(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
  themeButton.addEventListener('click', toggleTheme);

  // Follow the system setting until the visitor picks a theme themselves
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function (e) {
    var saved;
    try { saved = localStorage.getItem('theme'); } catch (err) {}
    if (!saved) applyTheme(e.matches ? 'dark' : 'light');
  });

  /* Email. The address is not in the page source: the link carries it XORed
     with a random key, as hex (the key bytes, then as many encrypted bytes).
     It is decoded and the mailto: href set here, so harvesters reading the raw
     HTML find neither the address nor a mailto: link. */
  var emailLink = document.getElementById('email-link');
  var emailBytes = emailLink.dataset.email.match(/../g).map(function (h) { return parseInt(h, 16); });
  var emailKey = emailBytes.splice(0, emailBytes.length / 2);
  var email = new TextDecoder().decode(new Uint8Array(emailBytes.map(function (b, i) { return b ^ emailKey[i]; })));
  emailLink.href = 'mailto:' + email;
  emailLink.textContent = email;

  /* Copy email */
  var copyButton = document.getElementById('copy-email');
  if (navigator.clipboard && navigator.clipboard.writeText) {
    copyButton.hidden = false;
    copyButton.addEventListener('click', function () {
      navigator.clipboard.writeText(email).then(function () {
        copyButton.textContent = 'Copied';
        setTimeout(function () { copyButton.textContent = 'Copy'; }, 1500);
      });
    });
  }

  /* Sections: index highlight */
  var sections = Array.prototype.slice.call(document.querySelectorAll('main > section'));
  var indexLinks = sections.map(function (s) {
    return document.querySelector('.index a[href="#' + s.id + '"]');
  });

  function markCurrent() {
    var line = window.innerHeight * 0.35;
    var current = 0;
    sections.forEach(function (s, i) {
      if (s.getBoundingClientRect().top <= line) current = i;
    });
    var atBottom = window.scrollY > 0 &&
      window.innerHeight + window.scrollY >= root.scrollHeight - 2;
    if (atBottom) current = sections.length - 1;
    indexLinks.forEach(function (a, i) {
      if (!a) return;
      if (i === current) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }

  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; markCurrent(); });
  }, { passive: true });
  window.addEventListener('resize', markCurrent);
  markCurrent();

  /* News: show only the most recent entries until expanded */
  var NEWS_VISIBLE = 5;
  var newsSection = document.getElementById('news');
  var newsRows = Array.prototype.slice.call(document.getElementById('news-table').tBodies[0].rows);
  var newsExtra = newsRows.slice(NEWS_VISIBLE);
  var newsMore = document.getElementById('news-more');

  function setNewsExpanded(expanded) {
    newsExtra.forEach(function (row) { row.hidden = !expanded; });
    newsMore.setAttribute('aria-expanded', String(expanded));
    newsMore.textContent = expanded ? 'Show fewer' : 'Show all ' + newsRows.length;
    markCurrent();
  }

  if (newsExtra.length) {
    newsMore.hidden = false;
    setNewsExpanded(false);
    newsMore.addEventListener('click', function () {
      var expanded = newsMore.getAttribute('aria-expanded') !== 'true';
      setNewsExpanded(expanded);
      // After collapsing, bring the section back if its top has scrolled away
      if (!expanded && newsSection.getBoundingClientRect().top < 0) {
        newsSection.scrollIntoView();
      }
    });
  }
})();
