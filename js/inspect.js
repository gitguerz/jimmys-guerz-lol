// Jimmy's Auto Care: you're the inspector. Six buttons work six parts of the car.
const $ = s => document.querySelector(s);                              // short way to grab one element
const car = $('#car'), hint = $('#hint'), auto = $('#auto');           // the drawing, the hint line, the helper button
const buttons = [...document.querySelectorAll('[data-do]')];           // the six checks
const calm = matchMedia('(prefers-reduced-motion: reduce)');           // did the visitor ask for less motion?
const done = new Set();                                                // which checks are finished
const NS = 'http://www.w3.org/2000/svg';                               // needed to make SVG shapes
let busy = false, audio;                                               // auto-check running? and the sound engine

const wait = ms => new Promise(r => setTimeout(r, ms));                // pause helper
const say = t => { if (hint.textContent !== t) hint.textContent = t; }; // only write new text, so screen readers don't repeat
const flash = (name, ms) => { car.classList.remove(name); void car.getBoundingClientRect(); car.classList.add(name); setTimeout(() => car.classList.remove(name), ms); }; // turn a look on for a moment

for (let i = 0; i < 12; i++) {                                         // twelve sunburst rays
  const a = i * Math.PI / 6, b = a + Math.PI / 12, p = document.createElementNS(NS, 'path'); // start angle, end angle, new shape
  p.setAttribute('d', `M320 222L${320 + 260 * Math.cos(a)} ${222 + 260 * Math.sin(a)}L${320 + 260 * Math.cos(b)} ${222 + 260 * Math.sin(b)}Z`); // one wedge
  $('#rays').append(p);                                                // add it
}
for (let i = 0; i < 34; i++) {                                         // raindrops on the windshield
  const c = document.createElementNS(NS, 'circle');                    // one drop
  c.setAttribute('cx', 196 + (i * 0.618 % 1) * 250);                          // spread across the glass
  c.setAttribute('cy', 78 + (i * 0.755 % 1) * 108);                           // and down it
  c.setAttribute('r', 3 + i % 3);                                      // three sizes
  $('#drops').append(c);                                               // add it
}

function steer(n) {                                                    // n goes from -1 (left) to 1 (right)
  $('#steer').setAttribute('transform', `rotate(${n * 80} 377 192)`);  // turn the steering wheel
  $('#wheelL').setAttribute('transform', `translate(${n * 9} 0) translate(125 405) skewY(${n * 9}) translate(-125 -405)`); // turn a front wheel
  $('#wheelR').setAttribute('transform', `translate(${n * 9} 0) translate(515 405) skewY(${n * 9}) translate(-515 -405)`); // and the other
}
function wipe(deg) {                                                   // set both wipers to an angle
  $('#wipeA').setAttribute('transform', `translate(296 197) rotate(${deg})`); // left one
  $('#wipeB').setAttribute('transform', `translate(404 197) rotate(${deg})`); // right one
}
function run(ms, draw) {                                               // play a short animation: draw gets 0 to 1
  if (calm.matches) { draw(1); return Promise.resolve(); }             // less motion: jump to the end
  return new Promise(end => {                                          // finishes when the time is up
    const t0 = performance.now();                                      // start time
    requestAnimationFrame(function tick(t) {                           // every frame
      const k = Math.min(1, Math.max(0, (t - t0) / ms));               // how far along
      draw(k);                                                         // draw this moment
      if (k < 1) requestAnimationFrame(tick); else end();              // keep going or stop
    });
  });
}
function beep() {                                                      // two-note car horn
  try {                                                                // sound can be blocked, so be ready
    audio ??= new AudioContext();                                      // start the sound engine once
    audio.resume();                                                    // wake it up
    const g = audio.createGain(), t = audio.currentTime;               // volume control and the time now
    g.connect(audio.destination);                                      // send it to the speakers
    g.gain.setValueAtTime(0, t);                                       // start silent
    for (const at of [0, .28]) { g.gain.linearRampToValueAtTime(.09, t + at + .02); g.gain.setValueAtTime(.09, t + at + .18); g.gain.linearRampToValueAtTime(0, t + at + .22); } // beep, beep, kept quiet
    for (const f of [415, 523]) { const o = audio.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(g); o.start(t); o.stop(t + .55); } // the two notes
  } catch { /* no sound: the drawn waves still show the horn */ }
}

const checks = {                                                       // what each button does, and what the hint says
  lights() { car.classList.add('lit'); return 'Headlights are on, all four.'; },
  signals() { car.classList.add('signal'); flash('blink', 3700); return 'Left and right both blink.'; },
  wipers() { car.classList.remove('dry'); run(1300, k => { wipe(-84 + 104 * Math.abs(Math.sin(k * Math.PI))); if (k > .5) car.classList.add('dry'); }); return 'One sweep and the glass is clear.'; },
  horn() { flash('honking', 700); beep(); return 'Beep beep. Loud and clear.'; },
  steering() { run(1500, k => steer(Math.sin(k * Math.PI * 2) * (1 - k * .3))); return 'Turns left and right with no slop.'; },
  belt() { car.classList.add('belted'); return 'Click. The belt holds.'; }
};

function mark(b) {                                                     // tick a button
  b.classList.add('done');                                             // draws the tick
  b.querySelector('.sr-only').textContent = ', checked';               // screen readers hear it too
  done.add(b.dataset.do);                                              // remember it
}
function check(name) {                                                 // run one check
  const b = buttons.find(x => x.dataset.do === name), was = done.size; // its button, and how many were done before
  const line = checks[name]();                                         // work the part
  mark(b);                                                             // tick it
  if (done.size === 6 && was < 6) finish(line);                        // that was the last one
  else if (done.size < 6) say(`${line} ${6 - done.size} to go.`);      // or keep counting
  else say(line);                                                      // playing around after the pass
}
async function finish(line) {                                          // all six work
  say(line);                                                           // finish the thought first
  auto.textContent = 'Start over';                                     // the helper becomes a reset
  await wait(calm.matches ? 0 : 1300);                                 // let the last part play out
  if (done.size < 6) return;                                           // they hit start over in the meantime
  car.classList.add('passed');                                         // sunburst, hop and badge
  say('Six for six. Now bring in the real one.');                      // the pitch
}
function reset() {                                                     // back to the start
  done.clear();                                                        // forget everything
  car.classList.remove('lit', 'signal', 'blink', 'dry', 'belted', 'passed', 'honking'); // car back to parked
  buttons.forEach(b => { b.classList.remove('done'); b.querySelector('.sr-only').textContent = ''; }); // boxes empty
  wipe(-84); steer(0);                                                 // wipers down, wheels straight
  auto.textContent = 'Check it for me';                                // helper is back
  say("You're the inspector. Hit the headlights.");              // first hint again
}

buttons.forEach(b => b.addEventListener('click', () => { if (!busy) check(b.dataset.do); })); // the six buttons
auto.addEventListener('click', async () => {                           // the helper button
  if (busy) return;                                                    // already running
  if (done.size === 6) return reset();                                 // start over
  busy = true;                                                         // one at a time
  for (const name of Object.keys(checks)) if (!done.has(name)) { check(name); await wait(calm.matches ? 300 : 1100); } // do whatever is left, in order
  busy = false;                                                        // finished
});

const parts = { '.lamps': 'lights', '.sigL': 'signals', '.sigR': 'signals', '#wipeA': 'wipers', '#wipeB': 'wipers', '#drops': 'wipers', '.badge': 'horn', '#wheelL': 'steering', '#wheelR': 'steering', '#steer': 'steering', '.belt-off': 'belt' }; // parts of the drawing you can click; the buttons do the same for everyone else
car.classList.add('playable');                                         // show a hand cursor on them
for (const [sel, name] of Object.entries(parts)) { const el = car.querySelector(sel); el.dataset.part = name; el.addEventListener('click', () => { if (!busy) check(name); }); } // hook them up

const hero = $('.hero');                                               // the front wheels follow your mouse
hero.addEventListener('pointermove', e => {                            // when the mouse moves
  if (e.pointerType !== 'mouse' || calm.matches || busy) return;       // mouse only, and only if motion is fine
  const r = car.getBoundingClientRect();                               // where the car is
  steer(Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / r.width))); // steer toward the pointer
});

const now = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()); // the time in Newburgh
const part = t => now.find(p => p.type === t).value;                   // read one piece of it
const mins = +part('hour') * 60 + +part('minute'), day = part('weekday'); // minutes since midnight, and the day
const shuts = day === 'Sun' ? 0 : day === 'Sat' ? 720 : 1020;          // closing time: none, noon or 5 PM
const date = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', month: 'numeric', day: 'numeric' }).format(new Date()); // today, like 12/25
const holiday = ['1/1', '7/4', '12/25'].includes(date);                // days a shop is likely shut whatever the listing says
$('#open').textContent = holiday ? 'Holiday today, so call first.' : mins >= 510 && mins < shuts ? 'Open now.' : 'Closed now.'; // opens 8:30
