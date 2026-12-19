// The interactive examples in "What each product does". Each <figure data-demo="..."> gets a row of
// buttons, a stage that answers to them, and one line of text that says what just happened.
(function () {
  var ICONS = {
    db: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3"/>',
    change: '<path d="M4 9a8 8 0 0 1 14-3l2 2M20 4v4h-4M20 15a8 8 0 0 1-14 3l-2-2M4 20v-4h4"/>',
    stream: '<path d="M3 8c3-3 6 3 9 0s6 3 9 0M3 13c3-3 6 3 9 0s6 3 9 0M3 18c3-3 6 3 9 0s6 3 9 0"/>',
    cloud: '<path d="M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9.5a4.3 4.3 0 0 1-.5 8.5z"/>',
    file: '<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>'
  };
  function icon(name) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[name] + '</svg>'; }

  function table(head, rows, marks) {
    return '<table><thead><tr>' + head.map(function (h) { return '<th scope="col">' + h + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r, i) {
        return '<tr class="' + ((marks && marks[i]) || '') + '" style="--i:' + i + '">' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table>';
  }
  function bars(rows, max, unit, pick) {
    return '<div class="demo-bars">' + rows.map(function (r, i) {
      var tag = pick ? 'button type="button" data-bar="' + i + '"' : 'div';
      return '<' + tag + ' class="demo-bar"><span>' + r[0] + '</span><i style="--w:' + (r[1] / max * 100) + '%"></i><b>' + unit(r[1]) + '</b></' + tag.split(' ')[0] + '>';
    }).join('') + '</div>';
  }

  // Builds the frame and calls show(key) for the chosen button
  function frame(figure, label, options, show) {
    figure.innerHTML = '<div class="demo-tabs" role="group" aria-label="' + label + '">' + options.map(function (o) {
      return '<button type="button" data-key="' + o[0] + '" aria-pressed="false">' + o[1] + '</button>';
    }).join('') + '</div><div class="demo-stage"></div><p class="demo-says" role="status"></p><figcaption>Interactive example with sample data</figcaption>';
    var tabs = figure.querySelectorAll('.demo-tabs button');
    function choose(key) {
      tabs.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.key === key)); });
      show(key);
    }
    tabs.forEach(function (b) { b.addEventListener('click', function () { choose(b.dataset.key); }); });
    figure.addEventListener('click', function () { figure.classList.add('touched'); }); // the buttons stop glowing
    figure.hidden = false;
    return {
      stage: figure.querySelector('.demo-stage'),
      say: function (text) { figure.querySelector('.demo-says').textContent = text; },
      choose: choose
    };
  }

  var demos = {
    ingestion: function (figure) {
      var SOURCES = {
        db: { icon: 'db', name: 'Your database', table: 'orders', head: ['Order', 'Customer', 'Amount'], rows: [['1041', 'John Smith', '1,200'], ['1042', 'Anna Lee', '88'], ['1043', 'Omar Diaz', '640']],
          first: 'The first run copies the whole table. After that, each run brings only new and changed rows.' },
        change: { icon: 'change', name: 'Live changes', table: 'orders', head: ['Order', 'Customer', 'Status'], rows: [['1041', 'John Smith', 'New'], ['1042', 'Anna Lee', 'New'], ['1043', 'Omar Diaz', 'New']],
          states: ['New', 'Paid', 'Shipped'], button: 'Change a row in the source', first: 'Your copy is the same as the source.', next: 'The row changed in the source, and your copy followed.' },
        stream: { icon: 'stream', name: 'Kafka topic', table: 'sensor_events', head: ['Time', 'Sensor', 'Value'], rows: [['10:01', 'Tank A', '71'], ['10:02', 'Tank B', '64'], ['10:03', 'Tank A', '73']],
          more: [['10:04', 'Tank B', '66'], ['10:05', 'Tank A', '78'], ['10:06', 'Tank B', '61']],
          button: 'Send an event', first: 'Events are read continuously and stored as a table.', next: 'The new event is already in the table.' },
        cloud: { icon: 'cloud', name: 'Cloud storage', table: 'sales', head: ['File', 'Region', 'Sales'], rows: [['mon.parquet', 'North', '540'], ['mon.parquet', 'East', '310']],
          more: [['tue.parquet', 'North', '565'], ['wed.parquet', 'East', '290'], ['thu.parquet', 'North', '610']],
          button: 'Add a file', first: 'Files load from your cloud storage account.', next: 'The new file was found and loaded.' },
        file: { icon: 'file', name: 'Shared folder', table: 'suppliers', head: ['Supplier', 'City', 'Rating'], rows: [['Acme Parts', 'Lyon', '4.6'], ['Nordic Steel', 'Oslo', '4.8']],
          more: [['Blue Valve', 'Porto', '4.3'], ['Delta Seals', 'Turin', '4.7'], ['Iron Works', 'Leeds', '4.1']],
          button: 'Drop a CSV file', first: 'Files are picked up from a folder.', next: 'The CSV file became a new row in the table.' }
      };
      var ui = frame(figure, 'Choose where the data comes from',
        [['db', 'Database'], ['change', 'Live changes'], ['stream', 'Kafka'], ['cloud', 'Cloud storage'], ['file', 'Files']],
        function (key) {
          var s = SOURCES[key], rows = s.rows.map(function (r) { return r.slice(); }), step = 0;
          ui.stage.innerHTML = '<div class="demo-flow"><div class="demo-source">' + icon(s.icon) + '<strong>' + s.name + '</strong>' + (s.button ? '<button type="button" class="demo-act">' + s.button + '</button>' : '') + '</div>' +
            '<span class="demo-dots" aria-hidden="true"></span><div class="demo-card"><p class="demo-title"><strong>' + s.table + '</strong><span></span></p><div class="demo-table"></div></div></div>';
          function draw(mark) {
            var shown = rows.slice(-4);
            ui.stage.querySelector('.demo-table').innerHTML = table(s.head, shown, shown.map(function (r) { return mark === undefined ? 'in' : r === mark ? 'new' : ''; }));
            ui.stage.querySelector('.demo-title span').textContent = rows.length + ' rows';
          }
          var act = ui.stage.querySelector('.demo-act');
          if (act) act.addEventListener('click', function () {
            var row;
            if (s.states) {
              row = rows[step % rows.length];
              row[2] = s.states[(s.states.indexOf(row[2]) + 1) % s.states.length];
            } else {
              row = s.more[step % s.more.length].slice();
              if (step >= s.more.length) { rows = s.rows.slice(); step = 0; row = s.more[0].slice(); } // start over
              rows.push(row);
            }
            step++;
            draw(row);
            ui.say(s.next);
          });
          draw();
          ui.say(s.first);
        });
      ui.choose('db');
    },

    pipelines: function (figure) {
      // Each row as it arrived and as it should be. misread: its amount when the number format is not fixed
      var ROWS = [
        { raw: ['jOHN  smith', 'north', '12/3/26', '1200,5'], clean: ['John Smith', 'North', '2026-12-03', '1,200.50'], misread: 12005, value: 1200.5 },
        { raw: ['jOHN  smith', 'north', '12/3/26', '1200,5'], clean: ['John Smith', 'North', '2026-12-03', '1,200.50'], misread: 12005, value: 1200.5, copy: true },
        { raw: ['ANNA lee', 'EAST', '4-12-26', '88'], clean: ['Anna Lee', 'East', '2026-12-04', '88.00'], misread: 88, value: 88 },
        { raw: ['omar Diaz', 'North', '2026.12.05', '640'], clean: ['Omar Diaz', 'North', '2026-12-05', '640.00'], misread: 640, value: 640 }
      ];
      var HEAD = ['Customer', 'Region', 'Date', 'Amount'];
      var STEPS = [
        ['copy', 'Remove duplicates', 'The second John Smith row was the same order twice, so it is gone.', 'The same order is in the table twice again.'],
        ['text', 'Fix names', 'Names and regions are now written the same way.', 'Names and regions are written in different ways again.'],
        ['date', 'One date format', 'Every date now has the same format.', 'Dates are in three different formats again.'],
        ['num', 'One number format', 'Every amount is now a proper number.', 'The amount 1200,5 can be misread as 12005 again.']
      ];
      var FIXED_BY = ['text', 'text', 'date', 'num'];
      var WRONG = [
        'This name has mixed capital letters or extra spaces. Silver fixes that.',
        'The same region is spelled in different ways. Silver writes it one way.',
        'Dates arrived in three different formats. Silver uses one.',
        'A comma is used as the decimal point, so 1200,5 could be read as 12005. Silver makes it a proper number.'
      ];
      var on = { copy: false, text: false, date: false, num: false }, cleaned = false, running = false, timer = null, view = 'region', layer;
      var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      var money = function (v) { return v.toLocaleString('en-US', { minimumFractionDigits: 2 }); };
      function stop() { clearTimeout(timer); running = false; }
      function off() { return STEPS.filter(function (s) { return !on[s[0]]; }); }
      function all() { stop(); STEPS.forEach(function (s) { on[s[0]] = true; }); }
      function rows() { return ROWS.filter(function (r) { return !(r.copy && on.copy); }); }
      function cell(r, c) { return on[FIXED_BY[c]] ? r.clean[c] : r.raw[c]; }

      function bronze(box) {
        box.innerHTML = table(HEAD, ROWS.map(function (r) {
          return r.raw.map(function (v, c) {
            var messy = c < 3 ? v !== r.clean[c] : v.indexOf(',') > 0;
            return messy || r.copy ? '<button type="button" class="demo-raw" aria-pressed="false" data-why="' + (r.copy ? 'copy' : c) + '">' + v + '</button>' : v;
          });
        }), ROWS.map(function (r) { return r.copy ? 'in bad' : 'in'; }));
        box.querySelectorAll('.demo-raw').forEach(function (b) {
          b.addEventListener('click', function () {
            box.querySelectorAll('.demo-raw').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
            ui.say(b.dataset.why === 'copy' ? 'This row arrived twice. Bronze keeps it, and silver removes it.' : WRONG[b.dataset.why]);
          });
        });
        ui.say('Bronze keeps the data exactly as it arrived. Press a marked value to see what is wrong with it.');
      }

      function silver(box) {
        box.innerHTML = '<div class="demo-fixes" role="group" aria-label="Cleaning steps">' + STEPS.map(function (s) {
          return '<button type="button" data-step="' + s[0] + '">' + s[1] + '</button>';
        }).join('') + '</div><div class="demo-table"></div>';
        function draw(changed) {
          box.querySelectorAll('[data-step]').forEach(function (b) { b.setAttribute('aria-pressed', String(on[b.dataset.step])); });
          box.querySelector('.demo-table').innerHTML = table(HEAD, rows().map(function (r) {
            return HEAD.map(function (h, c) {
              return '<span class="' + (on[FIXED_BY[c]] ? 'demo-ok' : 'demo-raw') + (FIXED_BY[c] === changed ? ' flash' : '') + '">' + cell(r, c) + '</span>';
            });
          }), rows().map(function (r) { return r.copy ? 'bad' : ''; }));
        }
        function set(step, value) {
          on[step[0]] = value;
          draw(step[0]);
          ui.say(value ? step[2] : step[3]);
        }
        box.querySelectorAll('[data-step]').forEach(function (b, i) {
          b.addEventListener('click', function () { stop(); set(STEPS[i], !on[STEPS[i][0]]); });
        });
        function done() { ui.say(off().length ? 'Some cleaning steps are off. Look at gold to see what that does to the result.' : 'The data is clean. Switch a step off, then look at gold.'); }
        if (cleaned || still) { if (!cleaned) all(); cleaned = true; draw(); done(); return; }
        // The first visit: the steps run one after the other
        cleaned = running = true;
        draw();
        ui.say('The pipeline is cleaning the data\u2026');
        (function next(i) {
          timer = setTimeout(function () {
            if (i === STEPS.length) { stop(); return done(); }
            set(STEPS[i], true);
            next(i + 1);
          }, i ? 1200 : 600);
        })(0);
      }

      function gold(box) {
        if (!cleaned) { all(); cleaned = true; }
        var by = view === 'region' ? 1 : 2, groups = [], missing = off();
        // dates don't change a total by region, and names don't change a total by day
        var harmful = missing.filter(function (s) { return s[0] !== (view === 'region' ? 'date' : 'text'); });
        rows().forEach(function (r) {
          var name = cell(r, by), v = on.num ? r.value : r.misread, g = groups.filter(function (x) { return x[0] === name; })[0];
          if (!g) groups.push(g = [name, 0, []]);
          g[1] += v;
          g[2].push([cell(r, 0), v]);
        });
        box.innerHTML = '<div class="demo-title"><strong>Sales by ' + view + '</strong><button type="button" class="demo-link">Show by ' + (view === 'region' ? 'day' : 'region') + '</button></div>' +
          bars(groups, Math.max.apply(null, groups.map(function (g) { return g[1]; })), money, true) + '<p class="demo-records" hidden></p>' +
          (missing.length ? '<button type="button" class="demo-act demo-repair">Turn on every cleaning step</button>' : '');
        box.classList.toggle('wrong', harmful.length > 0);
        box.querySelector('.demo-link').addEventListener('click', function () { view = view === 'region' ? 'day' : 'region'; gold(box); box.querySelector('.demo-link').focus({ preventScroll: true }); });
        if (missing.length) box.querySelector('.demo-repair').addEventListener('click', function () { all(); gold(box); box.querySelector('.demo-link').focus({ preventScroll: true }); });
        box.querySelectorAll('.demo-bar').forEach(function (b) {
          b.setAttribute('aria-pressed', 'false');
          b.addEventListener('click', function () {
            var g = groups[b.dataset.bar], list = box.querySelector('.demo-records');
            box.querySelectorAll('.demo-bar').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
            list.hidden = false;
            list.innerHTML = g[2].map(function (r) { return '<span>' + r[0] + ': <b>' + money(r[1]) + '</b></span>'; }).join('');
          });
        });
        ui.say(harmful.length ? 'This result can\u2019t be trusted. Still off in silver: ' + harmful.map(function (s) { return s[1].toLowerCase(); }).join(', ') + '.' :
          missing.length ? 'These totals are right, but one cleaning step is still off: ' + missing[0][1].toLowerCase() + '.' :
          'Gold adds the clean rows up into a result people can use. Press a bar to see its rows.');
      }

      var order = ['bronze', 'silver', 'gold'], show = { bronze: bronze, silver: silver, gold: gold };
      var ui = frame(figure, 'Choose a layer', [['bronze', 'Bronze'], ['silver', 'Silver'], ['gold', 'Gold']], function (key) {
        if (running) all(); // left while the steps were still running: finish them
        var at = order.indexOf(key);
        ui.stage.innerHTML = '<ol class="demo-steps" aria-hidden="true">' + order.map(function (k, i) {
          return '<li class="' + k + (i <= at ? ' on' : '') + '"></li>';
        }).join('') + '</ol><div class="demo-card layer-' + key + '"></div>';
        layer = key;
        show[key](ui.stage.querySelector('.demo-card'));
      });
      ui.choose('bronze');

      // While nobody touches it, the image moves from layer to layer by itself, but only when it is on screen
      if (still || !window.IntersectionObserver) return;
      var auto = true, visible = false, turn = null, says = figure.querySelector('.demo-says');
      var play = document.createElement('button');
      play.type = 'button';
      play.className = 'demo-play';
      figure.querySelector('.demo-tabs').appendChild(play);
      function go(key) {
        clearTimeout(turn);
        if (key === 'bronze') { stop(); cleaned = false; STEPS.forEach(function (s) { on[s[0]] = false; }); }
        var wait = key === 'bronze' ? 3000 : key === 'gold' ? 4500 : cleaned ? 3000 : 7400; // silver: the four steps take 5.4 s
        ui.choose(key);
        turn = setTimeout(function () { go(order[(order.indexOf(key) + 1) % 3]); }, wait);
      }
      function setAuto(value) {
        auto = value;
        clearTimeout(turn);
        play.setAttribute('aria-label', auto ? 'Pause the automatic movement' : 'Play the layers automatically');
        play.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (auto ? 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z' : 'M8 5l11 7-11 7z') + '"/></svg>';
        says.setAttribute('aria-live', auto ? 'off' : 'polite'); // don't read every step aloud
      }
      play.addEventListener('click', function () { setAuto(!auto); if (auto) go('bronze'); });
      function touched(e) { if (auto && !play.contains(e.target)) setAuto(false); }
      figure.addEventListener('pointerdown', touched, true);
      figure.addEventListener('click', touched, true);
      figure.addEventListener('focusin', touched);
      setAuto(true);
      new IntersectionObserver(function (entries) {
        var now = entries[entries.length - 1].isIntersecting;
        if (now === visible) return;
        visible = now;
        clearTimeout(turn);
        if (auto && visible) go(layer);
      }, { threshold: 0.4 }).observe(figure);
    },

    insights: function (figure) {
      var ASK = {
        region: { q: 'Which region sold the most this month?', a: 'North sold the most: 540.', rows: [['North', 540, [220, 200, 120]], ['East', 310, [150, 100, 60]], ['West', 190, [90, 60, 40]]] },
        product: { q: 'What are our top products?', a: 'Filter 20 mm leads with 420.', rows: [['Filter 20 mm', 420, [180, 140, 100]], ['Valve A4', 310, [160, 90, 60]], ['Seal kit', 190, [80, 70, 40]]] }
      };
      var LIMIT = 100;
      function ask(d) {
        ui.stage.innerHTML = '<p class="demo-question">' + d.q + '</p><div class="demo-card"><p class="demo-title"><strong>' + d.a + '</strong></p>' +
          bars(d.rows, d.rows[0][1], String, true) + '<p class="demo-records" hidden></p></div>';
        ui.say('Press a bar to see the records behind the number.');
        ui.stage.querySelectorAll('.demo-bar').forEach(function (b) {
          b.setAttribute('aria-pressed', 'false');
          b.addEventListener('click', function () {
            var r = d.rows[b.dataset.bar], box = ui.stage.querySelector('.demo-records');
            ui.stage.querySelectorAll('.demo-bar').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
            box.hidden = false;
            box.innerHTML = r[2].map(function (v, i) { return '<span>Order ' + (1041 + b.dataset.bar * 3 + i) + ': <b>' + v + '</b></span>'; }).join('');
            ui.say(r[0] + ': ' + r[2].join(' + ') + ' = ' + r[1] + '. Every number leads back to its records.');
          });
        });
      }
      function rule() {
        ui.stage.innerHTML = '<div class="demo-card"><label class="demo-range"><span>Stock of Filter 20 mm: <b></b></span><input type="range" min="0" max="300" step="5" value="180"></label>' +
          '<p class="demo-rule"><em>Rule</em> When stock falls below ' + LIMIT + '</p><ul class="demo-outcome"><li>Marked for reorder</li><li>Supply team notified</li></ul></div>';
        var input = ui.stage.querySelector('input'), was;
        function draw() {
          var low = input.value < LIMIT;
          ui.stage.querySelector('.demo-range b').textContent = input.value;
          if (low === was) return;
          was = low;
          ui.stage.querySelector('.demo-card').classList.toggle('fired', low);
          ui.say(low ? 'The rule was met, so Prooflix acted on its own.' : 'Move the stock below ' + LIMIT + ' and see what happens.');
        }
        input.addEventListener('input', draw);
        draw();
      }
      var ui = frame(figure, 'Ask a question or try a rule', [['region', 'Sales by region'], ['product', 'Top products'], ['rule', 'Try a rule']], function (key) {
        if (key === 'rule') rule(); else ask(ASK[key]);
      });
      ui.choose('region');
    },

    system: function (figure) {
      var STATES = {
        ok: { cpu: 46, mem: 64, runs: 12 },
        fail: { cpu: 46, mem: 64, runs: 11, alert: 'Pipeline daily_sales failed' },
        cpu: { cpu: 94, mem: 71, runs: 12, alert: 'CPU is above the limit of 85%' }
      };
      var channels = [['Email', true], ['Slack', true], ['Microsoft Teams', false], ['Webhook', false]], now;
      function list(names) { return names.length < 2 ? names.join('') : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1]; }
      function draw() {
        var s = STATES[now], on = channels.filter(function (c) { return c[1]; }).map(function (c) { return c[0]; });
        [['cpu', s.cpu, s.cpu + '%', s.cpu > 85], ['mem', s.mem, s.mem + '%', false], ['runs', s.runs / 12 * 100, s.runs + '/12', s.runs < 12]].forEach(function (m) {
          var row = ui.stage.querySelector('[data-meter="' + m[0] + '"]');
          row.querySelector('i').style.setProperty('--w', m[1] + '%');
          row.querySelector('b').textContent = m[2];
          row.classList.toggle('bad', m[3]);
        });
        var alert = ui.stage.querySelector('.demo-alert');
        alert.textContent = s.alert || 'No open alerts';
        alert.classList.toggle('bad', !!s.alert);
        ui.stage.querySelectorAll('.demo-channels button').forEach(function (b, i) {
          b.setAttribute('aria-pressed', String(channels[i][1]));
          b.querySelector('span').textContent = !channels[i][1] ? 'Off' : s.alert ? 'Sent' : 'On';
        });
        ui.say(!s.alert ? 'Everything is running. Choose a problem above, and switch channels on or off.' :
          on.length ? 'The alert went out by ' + list(on) + '.' : 'All channels are off, so the alert is only recorded.');
      }
      var ui = frame(figure, 'Choose what happens', [['ok', 'All running'], ['fail', 'A pipeline fails'], ['cpu', 'CPU too high']], function (key) { now = key; draw(); });
      ui.stage.innerHTML = '<div class="demo-two"><div class="demo-card"><p class="demo-title"><strong>Real-time observability</strong></p><div class="demo-bars">' +
        [['cpu', 'CPU'], ['mem', 'Memory'], ['runs', 'Pipelines']].map(function (m) { return '<div class="demo-bar meter" data-meter="' + m[0] + '"><span>' + m[1] + '</span><i></i><b></b></div>'; }).join('') +
        '</div><p class="demo-alert"></p></div><div class="demo-card"><p class="demo-title"><strong>Notify by</strong></p><div class="demo-channels">' +
        channels.map(function (c) { return '<button type="button">' + c[0] + '<span></span></button>'; }).join('') + '</div></div></div>';
      ui.stage.querySelectorAll('.demo-channels button').forEach(function (b, i) {
        b.addEventListener('click', function () { channels[i][1] = !channels[i][1]; draw(); });
      });
      ui.choose('ok');
    }
  };

  document.querySelectorAll('[data-demo]').forEach(function (f) { demos[f.dataset.demo](f); });
})();
