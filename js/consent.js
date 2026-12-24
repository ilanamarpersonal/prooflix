// Google Analytics loads only after the visitor accepts. The choice is kept in localStorage,
// and any [data-cookie-settings] button opens the banner again so it can be changed.
(function () {
  var GA_ID = 'G-2PSJWVWRZ0';
  var KEY = 'prooflix-analytics-consent';
  var banner = null;
  var opener = null;

  function read() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function save(choice) { try { localStorage.setItem(KEY, choice); } catch (e) { /* asked again on the next page */ } }

  function startAnalytics() {
    window['ga-disable-' + GA_ID] = false;
    if (window.gtag) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID);
    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(script);
  }

  function stopAnalytics() {
    window['ga-disable-' + GA_ID] = true;
    // Google sets its cookies on the widest domain it can, so clear each possible one
    var parts = location.hostname.split('.');
    var domains = [''];
    for (var i = 0; i < parts.length - 1; i++) domains.push('; domain=.' + parts.slice(i).join('.'));
    document.cookie.split(';').forEach(function (pair) {
      var name = pair.split('=')[0].trim();
      if (!/^_ga(_|$)/.test(name)) return;
      domains.forEach(function (d) { document.cookie = name + '=; max-age=0; path=/' + d; });
    });
  }

  function close() {
    if (banner) banner.remove();
    banner = null;
    if (opener) opener.focus();
    opener = null;
  }

  function choose(choice) {
    save(choice);
    if (choice === 'accepted') startAnalytics(); else stopAnalytics();
    close();
  }

  function open() {
    if (banner) return;
    banner = document.createElement('section');
    banner.className = 'consent';
    banner.tabIndex = -1;
    banner.setAttribute('aria-label', 'Cookie choice');
    banner.innerHTML = '<p>Can we use Google Analytics cookies to see how people use this site? ' +
      'The site works the same either way. <a class="text-link" href="/privacy">Privacy</a></p>' +
      '<div class="consent-actions"><button type="button" class="btn btn-ghost btn-sm" data-choice="declined">Decline</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-choice="accepted">Accept</button></div>';
    banner.addEventListener('click', function (e) {
      var button = e.target.closest('[data-choice]');
      if (button) choose(button.getAttribute('data-choice'));
    });
    document.body.insertBefore(banner, document.body.firstChild);
  }

  document.querySelectorAll('[data-cookie-settings]').forEach(function (button) {
    button.addEventListener('click', function () {
      open();
      opener = button;
      banner.focus();
    });
  });

  var choice = read();
  if (choice === 'accepted') startAnalytics();
  else stopAnalytics();
  if (choice !== 'accepted' && choice !== 'declined') open();
})();
