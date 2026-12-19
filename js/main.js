(function () {
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    nav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }
  var film = document.getElementById('film-video');
  var filmPlay = document.getElementById('film-play');
  var filmNote = document.getElementById('film-error');
  if (film && filmPlay && filmNote) {
    var label = filmPlay.querySelector('span');
    var slow, wanted, tapped = false;
    var copy = ''; // second route: '' not used, 'loading' fetching the file, 'ready' playing the fetched file
    var trail = []; // what failed, shown as a short code
    function filmFailed() {
      clearTimeout(slow);
      tapped = false;
      label.textContent = 'Play the film';
      filmNote.querySelector('small').textContent = 'Code: ' + trail.join(' / ');
      filmNote.hidden = false;
    }
    function state(reason) {
      return [reason, film.error ? film.error.code : 0, film.networkState, film.readyState].join('-');
    }
    function watchSlow() {
      clearTimeout(slow);
      slow = setTimeout(function () { routeFailed('slow'); }, 8000);
    }
    function routeFailed(reason) {
      if (copy === 'loading') return;
      trail.push(state(reason) + (film.error && film.error.message ? ' ' + film.error.message.slice(0, 80) : ''));
      if (copy) filmFailed(); else fetchCopy();
    }
    function play() {
      watchSlow();
      var started = film.play();
      if (started) started.catch(function (e) {
        if (e.name === 'NotAllowedError') { // the tap is too long ago: ask for another
          clearTimeout(slow);
          tapped = false;
          label.textContent = 'Ready, tap to play';
        } else if (e.name !== 'AbortError' && !film.error && film.networkState !== 3) routeFailed(e.name);
      });
    }
    // some phones refuse to stream the film, so download it whole and play that copy
    function fetchCopy() {
      clearTimeout(slow);
      copy = 'loading';
      fetch(filmNote.querySelector('a').href).then(function (r) {
        trail.push('http' + r.status);
        if (!r.ok) throw new Error('status');
        return r.blob();
      }).then(function (b) {
        trail.push(b.size + 'b');
        copy = 'ready';
        film.src = URL.createObjectURL(new Blob([b], { type: 'video/mp4' }));
        film.load();
        if (wanted !== undefined) film.currentTime = wanted;
        if (tapped) play();
      }).catch(function (e) {
        copy = '';
        trail.push('fetch ' + e.name);
        filmFailed();
      });
    }
    // must run directly inside the tap: phones refuse to start a film with sound otherwise
    function startFilm(at) {
      filmNote.hidden = true;
      label.textContent = 'Loading\u2026';
      tapped = true;
      if (at !== undefined) wanted = at;
      if (copy === 'loading') return; // plays when the copy arrives
      if (!copy && film.networkState === 3) { trail = []; fetchCopy(); return; }
      if (film.error) { trail = []; film.load(); }
      if (at !== undefined) film.currentTime = at;
      play();
    }
    film.controls = false;
    filmPlay.hidden = false;
    filmPlay.addEventListener('click', function () { startFilm(); });
    document.querySelectorAll('.chapters button').forEach(function (b) {
      b.addEventListener('click', function () { startFilm(Number(b.dataset.t)); });
    });
    film.addEventListener('playing', function () {
      clearTimeout(slow);
      filmPlay.hidden = true;
      filmNote.hidden = true;
      film.controls = true;
    });
    // errors arrive on the last <source>, or on the video itself while it plays
    film.addEventListener('error', function () {
      if (film.error || film.networkState === 3) routeFailed('error');
    }, true);
  }
  var form = document.getElementById('contact-form');
  if (form) {
    var status = form.querySelector('.form-status');
    var button = form.querySelector('button[type="submit"]');
    var key = form.querySelector('input[name="access_key"]');
    function setStatus(text, kind) {
      status.textContent = text;
      status.className = 'form-status' + (kind ? ' ' + kind : '');
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var invalid = false;
      form.querySelectorAll('input[required], input[type="email"]').forEach(function (el) {
        var bad = !el.checkValidity();
        el.setAttribute('aria-invalid', bad ? 'true' : 'false');
        if (bad) invalid = true;
      });
      if (invalid) { setStatus('Please enter your name and a valid email address.', 'err'); return; }
      if (!key || !key.value || key.value.indexOf('YOUR_') === 0) {
        setStatus('The contact form is not configured yet. Please try again later.', 'err');
        return;
      }
      if (form.querySelector('input[name="botcheck"]').checked) return;
      var data = {};
      new FormData(form).forEach(function (v, k) { if (k !== 'botcheck') data[k] = v; });
      button.disabled = true;
      setStatus('Sending\u2026');
      fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(data)
      }).then(function (r) { return r.json(); }).then(function (res) {
        if (res && res.success) {
          form.reset();
          setStatus('Thanks, your message was sent. We will get back to you by email.', 'ok');
        } else {
          setStatus((res && res.message) || 'Something went wrong. Please try again.', 'err');
        }
      }).catch(function () {
        setStatus('Could not send right now. Please try again in a moment.', 'err');
      }).finally(function () { button.disabled = false; });
    });
  }
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();
