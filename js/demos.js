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
          more: [['1044', 'Mia Chen', '310'], ['1045', 'Leo Rossi', '95'], ['1046', 'Sara Cohen', '720']],
          button: 'Run it again', first: 'The first run copies the whole table.', next: 'The next run brings only the new row.' },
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
          ui.stage.innerHTML = '<div class="demo-flow"><div class="demo-source">' + icon(s.icon) + '<strong>' + s.name + '</strong><button type="button" class="demo-act">' + s.button + '</button></div>' +
            '<span class="demo-dots" aria-hidden="true"></span><div class="demo-card"><p class="demo-title"><strong>' + s.table + '</strong><span></span></p><div class="demo-table"></div></div></div>';
          function draw(mark) {
            var shown = rows.slice(-4);
            ui.stage.querySelector('.demo-table').innerHTML = table(s.head, shown, shown.map(function (r) { return mark === undefined ? 'in' : r === mark ? 'new' : ''; }));
            ui.stage.querySelector('.demo-title span').textContent = rows.length + ' rows';
          }
          ui.stage.querySelector('.demo-act').addEventListener('click', function () {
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
      var money = function (v) { return v.toLocaleString('en-US', { minimumFractionDigits: 2 }); };
      var ui = frame(figure, 'Choose a layer', [['bronze', 'Bronze'], ['silver', 'Silver'], ['gold', 'Gold']], function (key) {
        var body = {
          bronze: function () {
            return table(['Customer', 'Region', 'Date', 'Amount'], [['jOHN  smith', 'north', '12/3/26', '1200,5'], ['jOHN  smith', 'north', '12/3/26', '1200,5'], ['ANNA lee', 'EAST', '4-12-26', '88'], ['omar Diaz', 'North', '2026.12.05', '640']], ['in', 'in bad', 'in', 'in']);
          },
          silver: function () {
            return table(['Customer', 'Region', 'Date', 'Amount'], [['John Smith', 'North', '2026-12-03', '1,200.50'], ['Anna Lee', 'East', '2026-12-04', '88.00'], ['Omar Diaz', 'North', '2026-12-05', '640.00']], ['in', 'in', 'in']);
          },
          gold: function () { return '<p class="demo-title"><strong>Sales by region</strong></p>' + bars([['North', 1840.5], ['East', 88]], 1840.5, money); }
        };
        var says = {
          bronze: 'Bronze keeps the data exactly as it arrived, even the duplicate row and the mixed formats.',
          silver: 'Silver removed the duplicate and put names, regions, dates and amounts into one format.',
          gold: 'Gold adds the clean rows up into a result people can use.'
        };
        var order = ['bronze', 'silver', 'gold'], at = order.indexOf(key);
        ui.stage.innerHTML = '<ol class="demo-steps" aria-hidden="true">' + order.map(function (k, i) {
          return '<li class="' + k + (i <= at ? ' on' : '') + '"></li>';
        }).join('') + '</ol><div class="demo-card layer-' + key + '">' + body[key]() + '</div>';
        ui.say(says[key]);
      });
      ui.choose('bronze');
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
