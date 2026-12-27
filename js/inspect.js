// Jimmy's Auto Care — Interactive 6-Point Inspection Car + 10-Point Blueprint Sync + 3D Splatter Bursts
(() => {
  const $ = (s) => document.querySelector(s);
  const car = $('#car');
  const hint = $('#hint');
  const auto = $('#auto');
  const counterEl = $('#check-counter');
  const buttons = [...document.querySelectorAll('[data-do]')];
  const calmMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
  const isCalm = () => calmMQ.matches || Boolean(window.jimmyMotion && window.jimmyMotion.isPaused());
  const done = new Set();
  const NS = 'http://www.w3.org/2000/svg';
  let busy = false;
  let audio;

  const PALETTES = {
    lights:   [[1.00, 0.88, 0.42], [0.95, 0.62, 0.14], [0.98, 0.96, 0.86]],
    signals:  [[0.98, 0.68, 0.14], [0.94, 0.35, 0.10], [1.00, 0.88, 0.45]],
    wipers:   [[0.36, 0.72, 0.98], [0.16, 0.42, 0.82], [0.90, 0.96, 1.00]],
    horn:     [[0.94, 0.32, 0.12], [0.98, 0.74, 0.18], [1.00, 0.92, 0.76]],
    steering: [[0.94, 0.36, 0.12], [0.42, 0.68, 0.96], [0.94, 0.96, 1.00]],
    belt:     [[0.94, 0.35, 0.10], [0.96, 0.70, 0.14], [0.98, 0.94, 0.84]],
    passed:   [[0.16, 0.78, 0.46], [0.98, 0.78, 0.22], [0.92, 1.00, 0.95]]
  };

  function burst(key) {
    const pal = PALETTES[key];
    if (pal) window.dispatchEvent(new CustomEvent('jimmy:burst', { detail: { palette: pal } }));
  }

  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const say = (t) => { if (hint && hint.textContent !== t) hint.textContent = t; };
  const flash = (name, ms) => {
    if (!car) return;
    car.classList.remove(name);
    void car.getBoundingClientRect();
    car.classList.add(name);
    setTimeout(() => car.classList.remove(name), ms);
  };

  if (car) {
    const rays = $('#rays');
    if (rays && !rays.childElementCount) {
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        const b = a + Math.PI / 12;
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('d', `M320 222L${320 + 260 * Math.cos(a)} ${222 + 260 * Math.sin(a)}L${320 + 260 * Math.cos(b)} ${222 + 260 * Math.sin(b)}Z`);
        rays.append(p);
      }
    }
    const drops = $('#drops');
    if (drops && !drops.childElementCount) {
      for (let i = 0; i < 34; i++) {
        const c = document.createElementNS(NS, 'circle');
        c.setAttribute('cx', 196 + ((i * 0.618) % 1) * 250);
        c.setAttribute('cy', 78 + ((i * 0.755) % 1) * 108);
        c.setAttribute('r', 3 + (i % 3));
        drops.append(c);
      }
    }
  }

  function steer(n) {
    if (!car) return;
    $('#steer').setAttribute('transform', `rotate(${n * 80} 377 192)`);
    $('#wheelL').setAttribute('transform', `translate(${n * 9} 0) translate(125 405) skewY(${n * 9}) translate(-125 -405)`);
    $('#wheelR').setAttribute('transform', `translate(${n * 9} 0) translate(515 405) skewY(${n * 9}) translate(-515 -405)`);
  }

  function wipe(deg) {
    if (!car) return;
    $('#wipeA').setAttribute('transform', `translate(296 197) rotate(${deg})`);
    $('#wipeB').setAttribute('transform', `translate(404 197) rotate(${deg})`);
  }

  function run(ms, draw) {
    if (isCalm()) { draw(1); return Promise.resolve(); }
    return new Promise((end) => {
      const t0 = performance.now();
      requestAnimationFrame(function tick(t) {
        const k = Math.min(1, Math.max(0, (t - t0) / ms));
        draw(k);
        if (k < 1) requestAnimationFrame(tick);
        else end();
      });
    });
  }

  function beep() {
    try {
      audio ??= new AudioContext();
      audio.resume();
      const g = audio.createGain();
      const t = audio.currentTime;
      g.connect(audio.destination);
      g.gain.setValueAtTime(0, t);
      for (const at of [0, 0.28]) {
        g.gain.linearRampToValueAtTime(0.09, t + at + 0.02);
        g.gain.setValueAtTime(0.09, t + at + 0.18);
        g.gain.linearRampToValueAtTime(0, t + at + 0.22);
      }
      for (const f of [415, 523]) {
        const o = audio.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = f;
        o.connect(g);
        o.start(t);
        o.stop(t + 0.55);
      }
    } catch { /* visual horn waves still show */ }
  }

  const checks = {
    lights() { car.classList.add('lit'); return 'Headlights are on, all four.'; },
    signals() { car.classList.add('signal'); flash('blink', 3700); return 'Left and right both blink.'; },
    wipers() {
      car.classList.remove('dry');
      run(1300, (k) => {
        wipe(-84 + 104 * Math.abs(Math.sin(k * Math.PI)));
        if (k > 0.5) car.classList.add('dry');
      });
      return 'One sweep and the glass is clear.';
    },
    horn() { flash('honking', 700); beep(); return 'Beep beep. Loud and clear.'; },
    steering() {
      run(1500, (k) => steer(Math.sin(k * Math.PI * 2) * (1 - k * 0.3)));
      return 'Turns left and right with no slop.';
    },
    belt() { car.classList.add('belted'); return 'Click. The belt holds.'; }
  };

  function updateCounter() {
    if (counterEl) counterEl.textContent = `${done.size} / 6 PASSED`;
  }

  function mark(b) {
    b.classList.add('done');
    const sr = b.querySelector('.sr-only');
    if (sr) sr.textContent = ', checked';
    done.add(b.dataset.do);
    updateCounter();
  }

  function check(name) {
    const b = buttons.find((x) => x.dataset.do === name);
    const was = done.size;
    const line = checks[name]();
    burst(name);
    if (b) mark(b);
    if (done.size === 6 && was < 6) finish(line);
    else if (done.size < 6) say(`${line} ${6 - done.size} to go.`);
    else say(line);
  }

  async function finish(line) {
    say(line);
    if (auto) auto.textContent = 'Start over';
    await wait(isCalm() ? 0 : 1200);
    if (done.size < 6) return;
    car.classList.add('passed');
    burst('passed');
    say('Six for six. Now bring the real one to 93 S Robinson Ave.');
  }

  function reset() {
    done.clear();
    updateCounter();
    car.classList.remove('lit', 'signal', 'blink', 'dry', 'belted', 'passed', 'honking');
    buttons.forEach((b) => {
      b.classList.remove('done');
      const sr = b.querySelector('.sr-only');
      if (sr) sr.textContent = '';
    });
    wipe(-84);
    steer(0);
    if (auto) auto.textContent = 'Check it for me';
    say("You're the inspector. Hit the headlights.");
  }

  buttons.forEach((b) => b.addEventListener('click', () => { if (!busy) check(b.dataset.do); }));
  if (auto) {
    auto.addEventListener('click', async () => {
      if (busy) return;
      if (done.size === 6) return reset();
      busy = true;
      for (const name of Object.keys(checks)) {
        if (!done.has(name)) {
          check(name);
          await wait(isCalm() ? 240 : 1050);
        }
      }
      busy = false;
    });
  }

  if (car) {
    const parts = {
      '.lamps': 'lights', '.sigL': 'signals', '.sigR': 'signals',
      '#wipeA': 'wipers', '#wipeB': 'wipers', '#drops': 'wipers',
      '.badge': 'horn', '#wheelL': 'steering', '#wheelR': 'steering',
      '#steer': 'steering', '.belt-off': 'belt'
    };
    car.classList.add('playable');
    for (const [sel, name] of Object.entries(parts)) {
      const el = car.querySelector(sel);
      if (el) {
        el.dataset.part = name;
        el.addEventListener('click', () => { if (!busy) check(name); });
      }
    }

    const hero = $('.hero');
    if (hero) {
      hero.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse' || isCalm() || busy) return;
        const r = car.getBoundingClientRect();
        steer(Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / r.width)));
      }, { passive: true });
    }
  }

  // Interactive 10-Point Blueprint Highlighting (#inspection)
  const bpKeys = [...document.querySelectorAll('[data-bp-key]')];
  const bpItems = [...document.querySelectorAll('[data-bp-item]')];

  function selectBlueprint(idx) {
    bpKeys.forEach((g) => g.classList.toggle('is-active', g.dataset.bpKey === idx));
    bpItems.forEach((li) => li.classList.toggle('is-active', li.dataset.bpItem === idx));
  }

  bpItems.forEach((li) => {
    li.addEventListener('mouseenter', () => selectBlueprint(li.dataset.bpItem));
    li.addEventListener('click', () => selectBlueprint(li.dataset.bpItem));
  });
  bpKeys.forEach((g) => {
    g.addEventListener('mouseenter', () => selectBlueprint(g.dataset.bpKey));
    g.addEventListener('click', () => selectBlueprint(g.dataset.bpKey));
  });

  // Verified Live Newburgh, NY Hours (Mon-Fri 8:30-5, Sat 8:30-12, Sun Closed + major holidays)
  const now = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    weekday: 'short',
    hour: 'numeric',
    minute: 'numeric',
    hourCycle: 'h23'
  }).formatToParts(new Date());
  const part = (t) => now.find((p) => p.type === t).value;
  const mins = +part('hour') * 60 + +part('minute');
  const day = part('weekday');
  const shuts = day === 'Sun' ? 0 : day === 'Sat' ? 720 : 1020;
  const dateStr = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    month: 'numeric',
    day: 'numeric'
  }).format(new Date());
  const holiday = ['1/1', '7/4', '12/25'].includes(dateStr);
  const isOpen = !holiday && mins >= 510 && mins < shuts;

  const pill = $('#status-pill');
  const pillText = $('#status-text');
  if (pill && pillText) {
    pill.dataset.state = isOpen ? 'open' : 'closed';
    pillText.textContent = holiday ? 'Holiday · Call' : isOpen ? 'Open now' : 'Closed now';
  }
  const openInline = $('#open');
  if (openInline) {
    openInline.textContent = holiday ? 'Holiday today — call first.' : isOpen ? 'Open now on S Robinson Ave.' : 'Closed now — opens 8:30 AM Mon–Sat.';
  }
})();
