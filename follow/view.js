(() => {
  'use strict';
  const K = globalThis.Kasumi;
  const $ = (id) => document.getElementById(id),
    $$ = (selector) => [...document.querySelectorAll(selector)];
  const { stamp, clamp } = K;
  const world = $('world');
  const params = new URLSearchParams(location.search);
  const clock = new K.Playback(
    K.leads.find((p) => p.id === params.get('person')) ?? K.leads[0],
    params.get('at'),
  );
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lens = { turn: 0, tilt: 0, zoom: 1, mode: 'follow' };
  let renderer,
    prev,
    request,
    drag,
    hidden = false,
    queued = false,
    gestureTimer,
    hideTimer,
    pointerButton,
    stopped = false;
  let activePopup = null,
    wasPlaying = false,
    resumeAfterDrag = false,
    lastIndex = -1,
    lastChapter = -1,
    lastIcon;
  let rows = [],
    portraits = {};
  const popups = {
    residents: 'choose',
    plan: 'schedule',
    speeds: 'rate',
    options: 'settings',
    meet: 'world',
  };
  function icon(id, name) {
    $(id)
      .querySelector('use')
      .setAttribute('href', '#' + name);
  }
  function text(id, value) {
    if ($(id).textContent !== value) $(id).textContent = value;
  }
  const pressed = (button, yes) => button.setAttribute('aria-pressed', String(yes));
  function current(button, yes) {
    if (yes) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  }
  function button(parent, label, callback) {
    const b = document.createElement('button');
    b.textContent = label;
    b.addEventListener('click', callback);
    parent.append(b);
    return b;
  }
  function format(t) {
    return stamp(t) + (t >= 86400 ? ' +1' : '');
  }
  function face(el, p) {
    el.dataset.id = p.id;
    el.style.backgroundImage = 'url(' + portraits[p.id] + ')';
    el.setAttribute('aria-hidden', 'true');
  }
  // Draw the picker portraits with the same heads as the scene, including glasses
  // and hairstyles. No copy of a second character library is needed.
  function portraitsFromScene() {
    renderer.resize(180, 180);
    const crop = document.createElement('canvas');
    crop.width = crop.height = 180;
    for (const p of K.leads) {
      const hero = K.sample(p, p.start + 2);
      Object.assign(hero, { x: 0, y: 0, z: 0, yaw: 0.17, t: 11 * 3600 });
      const frame = {
        hero,
        stage: 0,
        eye: [0, 1.075, 1.72],
        at: [0, 0, 1.587],
        fov: 0.555,
        indoors: 1,
        feet: [],
        lamps: [[-0.663, 0.76, 2.135, 3.6, [1.698, 1.461, 1.222]]],
        objects: [],
        put(name, model = K.id, tint = [1, 1, 1], actor = 0) {
          this.objects.push({ name, model, tint, actor });
        },
      };
      K.resident(frame, hero, 2);
      renderer.render(frame);
      crop.getContext('2d').drawImage(world, 0, 0);
      portraits[p.id] = crop.toDataURL('image/webp', 0.91);
    }
  }
  function populate() {
    const p = clock.person;
    text('name', p.id);
    text('job', p.job);
    face($('portrait'), p);
    $('choose').setAttribute('aria-label', 'Following ' + p.id + '. Choose a resident');
    text('planTitle', p.id + '’s day');
    text('planLabel', p.job + '  /  ' + p.unit);
    text(
      'span',
      stamp(p.start).slice(0, 5) + ' – ' + stamp(p.end).slice(0, 5) + (p.end >= 86400 ? ' +1' : ''),
    );
    for (const b of $$('#residents button')) pressed(b, b.dataset.person === p.id);
    const list = $('itinerary'),
      chapters = $('chapters'),
      markers = $('markers');
    list.replaceChildren();
    chapters.replaceChildren();
    markers.replaceChildren();
    rows = [];
    for (const [i, c] of p.chapters.entries()) {
      const b = button(chapters, c.name, () => {
        clock.seek(c.at);
        refresh();
      });
      b.title = c.name + ' · ' + format(c.at);
      b.setAttribute('aria-label', b.title);
      if (c.name === 'Return') b.className = 'return';
      if (i) {
        const dot = document.createElement('i');
        dot.style.left = (c.tour / p.duration) * 100 + '%';
        markers.append(dot);
      }
    }
    for (const [i, a] of p.log.entries()) {
      const c = p.chapters.find((c) => c.at === a.start);
      if (c) {
        const h = document.createElement('h3');
        h.textContent = c.name;
        list.append(h);
      }
      const b = button(list, a.title, () => {
        clock.seek(a.start);
        closePanel(false);
        refresh();
      });
      const time = document.createElement('time');
      time.textContent = stamp(a.start);
      b.prepend(time);
      b.title = format(a.start) + ' – ' + format(a.end);
      rows.push(b);
    }
    lastIndex = lastChapter = -1;
  }
  function makePicker() {
    for (const person of K.leads) {
      const b = button($('residents'), '', () => {
        const playing = clock.playing;
        clock.choose(person);
        clock.playing = playing;
        closePanel(false);
        resetCamera('follow');
        populate();
        refresh();
      });
      b.dataset.person = person.id;
      const picture = document.createElement('span');
      picture.className = 'face';
      face(picture, person);
      const id = document.createElement('span');
      id.className = 'identity';
      const name = document.createElement('strong');
      name.textContent = person.id;
      const job = document.createElement('small');
      job.textContent = person.job + ' · ' + person.unit;
      id.append(name, job);
      b.append(picture, id);
    }
  }
  function updatePlay() {
    const symbol = clock.ended ? 'back' : clock.playing ? 'pause' : 'start';
    const label = clock.ended ? 'Replay' : clock.playing ? 'Pause' : 'Play';
    if (lastIcon !== symbol) {
      icon('play', symbol);
      $('play').setAttribute('aria-label', label);
      $('play').title = label + ' (Space)';
      lastIcon = symbol;
    }
  }
  function draw() {
    if (stopped) return;
    const { time, person: p, stage } = clock;
    const frame = K.frameAt(p, time, { ...lens, stage });
    renderer.render(frame);
    const { hero } = frame;
    const i = clock.index,
      j = clock.section;
    if (i !== lastIndex || clock.ended) {
      for (const [n, row] of rows.entries()) current(row, n === i);
      text('task', hero.a.title);
      text('location', hero.a.zone);
      lastIndex = i;
    }
    if (j !== lastChapter) {
      for (const [n, b] of [...$('chapters').children].entries()) current(b, n === j);
      lastChapter = j;
    }
    if (hero.a.to !== undefined) text('location', 'Nami House  /  Lift  ·  ' + K.floorNumber(hero.z));
    if (activePopup === 'plan') K.routeMap($('map'), hero);
    text('walked', Math.round(hero.distance) + ' / ' + Math.round(p.distance) + ' m walked');
    text('clock', stamp(time));
    $('nextDay').hidden = time < 86400;
    $('prev').disabled = time <= p.start;
    $('next').disabled = clock.ended;
    const night = time < 22000 || time >= 66180;
    if ($('sky').dataset.period !== String(night)) {
      $('sky').dataset.period = String(night);
      icon('sky', night ? 'moon' : 'sun');
    }
    $('day').value = clock.fraction;
    $('day').setAttribute('aria-valuetext', format(time) + ' · ' + hero.a.title);
    $('track').style.setProperty('--played', clock.fraction * 100 + '%');
    updatePlay();
  }
  function loop(now) {
    queued = false;
    if (stopped) return;
    const dt = prev === undefined ? 0 : Math.min(0.12, Math.max(0, (now - prev) * 0.001));
    prev = now;
    clock.advance(dt);
    draw();
    if (clock.playing) queue();
  }
  function queue() {
    if (document.hidden || queued || stopped) return;
    queued = true;
    request = requestAnimationFrame(loop);
  }
  function refresh() {
    prev = undefined;
    queue();
    updatePlay();
  }
  function resize() {
    renderer.resize(world.clientWidth, world.clientHeight, window.devicePixelRatio || 1);
    refresh();
  }
  function closePanel(restore = true) {
    if (!activePopup) return;
    $(activePopup).hidden = true;
    $(popups[activePopup]).setAttribute('aria-expanded', 'false');
    if ((activePopup === 'plan' || activePopup === 'meet') && restore && wasPlaying && !clock.ended)
      clock.playing = true;
    activePopup = null;
    refresh();
  }
  function togglePanel(id) {
    const old = activePopup;
    closePanel();
    if (id === old) return;
    activePopup = id;
    $(id).hidden = false;
    $(popups[id]).setAttribute('aria-expanded', 'true');
    $('gesture').hidden = true;
    if (id === 'plan') {
      wasPlaying = clock.playing;
      clock.playing = false;
      $('target').value = stamp(clock.time);
      const row = rows[clock.index];
      $('itinerary').scrollTop =
        row.offsetTop - $('itinerary').offsetTop - $('itinerary').clientHeight * 0.28;
      $('close').focus();
    }
    refresh();
  }
  function meet(x, y) {
    closePanel();
    const state = renderer.pick(x, y);
    if (!state) return;
    const { person: p, a } = state;
    const box = $('meet'),
      join = $('join');
    wasPlaying = clock.playing;
    clock.playing = false;
    activePopup = 'meet';
    world.setAttribute('aria-expanded', 'true');
    text('theirName', p.id);
    text('theirJob', p.job + (p.unit ? '   ·   ' + p.unit : ''));
    text('theirTime', format(state.t));
    text('theirTask', a.title);
    join.hidden = !p.chapters;
    const current = p === clock.person;
    text('join', current ? 'See the day plan  →' : 'Follow ' + p.id + ' now  →');
    join.onclick = () => {
      closePanel();
      if (current) {
        togglePanel('plan');
        return;
      }
      const instant = clock.stage;
      clock.choose(p, state.t);
      clock.stage = instant;
      resetCamera('follow');
      populate();
      world.focus();
      refresh();
    };
    box.hidden = false;
    box.style.left =
      clamp(
        x + (x + box.offsetWidth + 20 > innerWidth ? -box.offsetWidth - 18 : 18),
        10,
        innerWidth - box.offsetWidth - 10,
      ) + 'px';
    box.style.top = clamp(y - box.offsetHeight * 0.5, 12, innerHeight - box.offsetHeight - 12) + 'px';
    $('dismiss').focus();
    refresh();
  }
  function setRate(rate) {
    for (const b of $$('#speeds button')) {
      const yes = b.dataset.rate === rate;
      pressed(b, yes);
      if (yes) text('pace', b.textContent);
    }
    clock.rate = rate;
    closePanel();
    refresh();
  }
  function setQuality(q) {
    for (const b of $$('[data-quality]')) pressed(b, b.dataset.quality === q);
    renderer.quality = q;
    resize();
  }
  function resetCamera(mode = lens.mode) {
    Object.assign(lens, { turn: 0, tilt: 0, zoom: 1, mode });
    for (const b of $$('[data-lens]')) pressed(b, b.dataset.lens === mode);
    $('reset').hidden = true;
    refresh();
  }
  function altered() {
    $('reset').hidden = false;
    $('gesture').hidden = true;
    queue();
  }
  function showControls(yes) {
    closePanel();
    hidden = !yes;
    $('ui').hidden = hidden;
    $('show').hidden = !hidden;
    if (hidden) world.focus();
    refresh();
  }
  function cancelGesture() {
    clearTimeout(gestureTimer);
    $('gesture').hidden = true;
  }
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      $('fullscreen').hidden = true;
    }
  }
  function bindControls() {
    for (const [id, trigger] of Object.entries(popups))
      if (id !== 'meet') $(trigger).onclick = () => togglePanel(id);
    for (const b of $$('[data-lens]')) b.onclick = () => resetCamera(b.dataset.lens);
    for (const b of $$('[data-quality]')) b.onclick = () => setQuality(b.dataset.quality);
    for (const b of $$('[data-rate]')) b.onclick = () => setRate(b.dataset.rate);
    $('reset').onclick = () => resetCamera();
    $('close').onclick = () => {
      $('schedule').focus();
      closePanel();
    };
    $('dismiss').onclick = () => {
      world.focus();
      closePanel();
    };
    $('prev').onclick = () => {
      clock.skip(-1);
      refresh();
    };
    $('next').onclick = () => {
      clock.skip(1);
      refresh();
    };
    $('play').onclick = () => {
      clock.toggle();
      refresh();
    };
    $('hide').onclick = () => showControls(false);
    $('show').onclick = () => showControls(true);
    $('fullscreen').hidden = !document.fullscreenEnabled;
    $('fullscreen').onclick = fullscreen;
    document.addEventListener('fullscreenchange', () => {
      icon('fullscreen', document.fullscreenElement ? 'exit' : 'full');
      $('fullscreen').setAttribute(
        'aria-label',
        document.fullscreenElement ? 'Exit full screen' : 'Full screen',
      );
      resize();
    });
    $('jump').onsubmit = (e) => {
      e.preventDefault();
      clock.seek(K.onDay(clock.person, $('target').value));
      closePanel(false);
      world.focus();
      refresh();
    };
    document.addEventListener(
      'pointerdown',
      (e) => {
        cancelGesture();
        pointerButton = e.target.closest('button,a');
        if (activePopup && !$(activePopup).contains(e.target) && !$(popups[activePopup]).contains(e.target))
          closePanel();
      },
      true,
    );
    const day = $('day');
    day.oninput = () => {
      clock.scrub(Number(day.value));
      refresh();
    };
    day.onpointerdown = () => {
      resumeAfterDrag = clock.playing;
      clock.playing = false;
      refresh();
    };
    const release = () => {
      if (resumeAfterDrag) {
        clock.playing = !clock.ended;
        resumeAfterDrag = false;
        refresh();
      }
    };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    day.onpointermove = (e) => {
      const rect = day.getBoundingClientRect(),
        pct = clamp((e.clientX - rect.left) / rect.width);
      const p = clock.person,
        t = K.timeAt(p, pct * p.duration),
        a = p.log[K.indexAt(p.log, t)];
      text('peek', format(t) + ' · ' + a.title);
      $('peek').hidden = false;
      const hw = $('peek').offsetWidth / 2;
      $('peek').style.left = clamp(rect.width * pct, hw, rect.width - hw) + 'px';
    };
    day.onpointerleave = () => {
      $('peek').hidden = true;
    };
    world.onpointerdown = (e) => {
      if (e.button !== 0) return;
      if (activePopup === 'meet') closePanel();
      drag = { x: e.clientX, y: e.clientY, turn: lens.turn, tilt: lens.tilt, id: e.pointerId, moved: false };
      world.setPointerCapture(e.pointerId);
    };
    world.onpointerup = (e) => {
      if (drag && e.pointerId === drag.id && !drag.moved && !hidden && e.detail < 2)
        meet(e.clientX, e.clientY);
      drag = null;
    };
    world.onlostpointercapture = () => {
      drag = null;
    };
    world.onpointermove = (e) => {
      if (hidden && !drag) {
        $('show').classList.add('reveal');
        clearTimeout(hideTimer);
        hideTimer = setTimeout(() => $('show').classList.remove('reveal'), 1300);
      }
      if (drag && e.pointerId === drag.id) {
        if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4) return;
        drag.moved = true;
        lens.turn = drag.turn - (e.clientX - drag.x) * 0.006;
        lens.tilt = clamp(drag.tilt + (e.clientY - drag.y) * 0.005, -1.12, 1.26);
        altered();
      }
    };
    world.ondblclick = () => {
      closePanel();
      resetCamera();
    };
    world.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        lens.zoom = clamp(
          lens.zoom * Math.exp(clamp(e.deltaY * (e.deltaMode ? 20 : 1), -300, 300) * 0.00114),
          0.52,
          2.8,
        );
        altered();
      },
      { passive: false },
    );
    document.addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const key = e.key.toLowerCase();
      if (key === 'escape') {
        if (activePopup) {
          $(popups[activePopup]).focus();
          closePanel();
        } else if (hidden) showControls(true);
        else resetCamera();
        return;
      }
      if (e.target.matches('input[type=time]')) return;
      // Chromium switches :focus-visible on before keydown. Remember how
      // focus arrived so Space after clicking a chapter plays that chapter.
      if (e.key === 'Tab') pointerButton = null;
      if (e.target.matches('button,a') && e.code === 'Space' && e.target !== pointerButton) return;
      if (e.code === 'Space') clock.toggle();
      else if (key === 'arrowleft' || key === 'arrowright')
        clock.skip(key === 'arrowleft' ? -1 : 1, e.shiftKey);
      else if (key === 'home') clock.seek(clock.person.start);
      else if (key === 'end') clock.seek(clock.person.end);
      else if (key === 'p' && !hidden) {
        togglePanel('plan');
        return;
      } else if (key === 'r') resetCamera();
      else if (key === 'h') showControls(hidden);
      else if (key === 'f') fullscreen();
      else if (['1', '2', '3'].includes(key)) resetCamera(['follow', 'trail', 'above'][Number(key) - 1]);
      else return;
      e.preventDefault();
      cancelGesture();
      closePanel(false);
      refresh();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        cancelAnimationFrame(request);
        queued = false;
        prev = undefined;
      } else refresh();
    });
    window.addEventListener('resize', resize);
    window.addEventListener('pagehide', () => {
      cancelAnimationFrame(request);
      queued = false;
    });
    window.addEventListener('pageshow', (e) => {
      if (e.persisted) refresh();
    });
    world.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      fail(new Error('The graphics device was reset. Waiting for it to recover.'));
    });
    world.addEventListener('webglcontextrestored', () => location.reload());
  }
  function fail(error) {
    stopped = true;
    console.error(error);
    text('status', error.message);
    $('ui').hidden = true;
    $('progress').hidden = true;
    $('loading').hidden = false;
  }
  async function start() {
    K.type = new K.TypeSheet();
    renderer = new K.Renderer(world);
    K.models((b) => renderer.add(b));
    text('status', 'Building the streets of District 09…');
    await renderer.prepare((fraction) => {
      $('progress').value = fraction;
    });
    portraitsFromScene();
    makePicker();
    populate();
    bindControls();
    setRate('1');
    setQuality(params.get('quality') === 'light' ? 'light' : 'high');
    resetCamera(['trail', 'above'].includes(params.get('camera')) ? params.get('camera') : 'follow');
    if (!reduce && params.get('paused') !== '1' && !clock.ended) clock.playing = true;
    draw();
    $('ui').hidden = false;
    $('loading').hidden = true;
    if (!reduce) {
      $('gesture').hidden = false;
      gestureTimer = setTimeout(cancelGesture, 5700);
    }
    refresh();
  }
  start().catch(fail);
})();
