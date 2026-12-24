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
    var slow, why, drawn = null, tapped = false;

    function filmFailed(e) {
      clearTimeout(slow);
      tapped = false;
      label.textContent = 'Play the film';
      filmNote.querySelector('small').textContent = 'Code: ' + why + ' / ' + (e && e.message || e);
      filmNote.hidden = false;
    }
    // Some phones refuse every video file. The film is drawn by code, so draw it live there instead.
    function drawInstead(reason) {
      if (drawn) return;
      clearTimeout(slow);
      why = [reason, film.error ? film.error.code : 0, film.networkState, film.readyState].join('-');
      film.pause();
      drawn = drawnFilm(film, document.getElementById('film-bar'), function (playing) {
        filmPlay.hidden = playing;
        label.textContent = 'Play the film';
      });
      drawn.ready.then(function () {
        if (tapped) drawn.play(); else label.textContent = 'Play the film';
      }).catch(filmFailed);
    }
    // must run directly inside the tap: phones refuse to start sound otherwise
    function startFilm(at) {
      filmNote.hidden = true;
      label.textContent = 'Loading\u2026';
      tapped = true;
      if (!drawn && (film.error || film.networkState === 3)) drawInstead('error');
      if (drawn) {
        drawn.unlock();
        if (at !== undefined) drawn.seek(at);
        drawn.ready.then(drawn.play).catch(filmFailed);
        return;
      }
      clearTimeout(slow);
      slow = setTimeout(function () { drawInstead('slow'); }, 8000);
      if (at !== undefined) film.currentTime = at;
      var started = film.play();
      if (started) started.catch(function (e) { if (e.name !== 'AbortError') drawInstead(e.name); });
    }
    film.controls = false;
    filmPlay.hidden = false;
    // A link such as /?t=21#film (search results show these as key moments) starts the film there.
    var cue = Number(new URLSearchParams(location.search).get('t'));
    cue = cue > 0 && cue < 60 ? cue : undefined;
    filmPlay.addEventListener('click', function () { startFilm(cue); cue = undefined; });
    document.querySelectorAll('.chapters button').forEach(function (b) {
      b.addEventListener('click', function () { startFilm(Number(b.dataset.t)); });
    });
    film.addEventListener('playing', function () {
      clearTimeout(slow);
      if (drawn) { film.pause(); return; }
      filmPlay.hidden = true;
      film.controls = true;
    });
    // errors arrive on the last <source>, or on the video itself while it plays
    film.addEventListener('error', function () {
      if (film.error || film.networkState === 3) drawInstead('error');
    }, true);
  }

  // Plays the film without a video player: the pictures come from film/prooflix-products-film.html,
  // the narration from an uncompressed sound file. Without sound it still plays, silently.
  function drawnFilm(video, bar, onChange) {
    var END = 60, at = 0, playing = false, from = 0, source = null, sound = null, audio = null;
    var slider = bar.querySelector('input'), clock = bar.querySelector('span');
    var stop = bar.parentNode.querySelector('.film-pause');
    var view = document.createElement('iframe');
    view.className = 'film-drawn';
    view.title = video.getAttribute('aria-label');
    view.tabIndex = -1;

    function heard() { return source && audio.state === 'running'; }
    function tick() { return heard() ? audio.currentTime : performance.now() / 1000; }
    function show() {
      view.contentWindow.renderAt(at || playing ? Math.min(at, END - 0.01) : 44.2); // at rest, the same picture as the poster
      slider.value = at;
      clock.textContent = '0:' + ('0' + Math.floor(Math.min(at, 59))).slice(-2) + ' / 1:00';
    }
    function silence() {
      if (source) { source.onended = null; source.stop(); source = null; }
    }
    function begin() { // (re)starts sound and clock from `at`
      silence();
      if (sound && audio && audio.state === 'running') {
        source = audio.createBufferSource();
        source.buffer = sound;
        source.connect(audio.destination);
        source.start(0, at);
      }
      from = tick() - at;
    }
    function set(on) {
      playing = on;
      stop.hidden = !on;
      onChange(on);
    }
    function pause() { silence(); set(false); }
    function frame() {
      if (!playing) return;
      if (source && !heard()) { pause(); return; } // a call or another app took the sound
      if (!source && sound && audio.state === 'running') begin(); // the sound has just become available
      at = tick() - from;
      if (at >= END) { at = 0; pause(); show(); return; }
      show();
      requestAnimationFrame(frame);
    }
    function seek(t) {
      at = t;
      if (playing) begin();
      if (view.contentWindow && view.contentWindow.renderAt) show();
    }
    stop.addEventListener('click', pause);
    slider.addEventListener('input', function () { seek(Math.min(Number(slider.value), END - 0.1)); });

    var pictures = new Promise(function (done, fail) {
      view.onload = function () {
        if (!view.contentWindow.renderAt) { fail(new Error('pictures')); return; }
        video.hidden = true;
        bar.hidden = false;
        show();
        done();
      };
    });
    view.src = 'film/prooflix-products-film.html?render&v=6';
    video.parentNode.insertBefore(view, video);

    var bytes = fetch('assets/prooflix-film-voice.wav?v=6').then(function (r) {
      if (!r.ok) throw new Error('voice');
      return r.arrayBuffer();
    });
    bytes.catch(function () {});
    // 16-bit mono WAV, read by hand so that no decoder is involved
    function readSound() {
      return bytes.then(function (b) {
        var d = new DataView(b), p = 12, rate = 0;
        while (d.getUint32(p) !== 0x64617461) { // "data"
          if (d.getUint32(p) === 0x666d7420) rate = d.getUint32(p + 12, true); // "fmt "
          p += 8 + d.getUint32(p + 4, true);
        }
        var n = d.getUint32(p + 4, true) >> 1, buffer = audio.createBuffer(1, n, rate), out = buffer.getChannelData(0);
        for (var i = 0; i < n; i++) out[i] = d.getInt16(p + 8 + i * 2, true) / 32768;
        sound = buffer;
      }).catch(function () {});
    }
    return {
      ready: Promise.all([pictures, bytes.catch(function () {})]),
      unlock: function () {
        var Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        if (navigator.audioSession) navigator.audioSession.type = 'playback'; // heard even with the ring switch on silent
        if (!audio) { audio = new Audio(); readSound(); }
        audio.resume();
      },
      play: function () {
        if (playing) return;
        set(true);
        begin();
        requestAnimationFrame(frame);
      },
      seek: seek
    };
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
          // Count the request in Google Analytics, without any of the visitor's details.
          if (typeof window.gtag === 'function') window.gtag('event', 'generate_lead', { form_id: 'contact-form' });
          setStatus('Thanks, your request was sent. We will reply by email to arrange the demo.', 'ok');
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
