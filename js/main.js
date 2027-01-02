/* DINNA landing page: small progressive enhancements. The page works without this file. */
(() => {
  // Show the 620 € price or not. The owner decides later; preview both with ?cena=da or ?cena=ne.
  const SHOW_PRICE = false;
  const WHATSAPP = '381637522789';

  const q = new URLSearchParams(location.search).get('cena');
  const showPrice = q === 'da' ? true : q === 'ne' ? false : SHOW_PRICE;
  document.querySelectorAll('[data-price-on]').forEach((el) => { el.hidden = !showPrice; });
  document.querySelectorAll('[data-price-off]').forEach((el) => { el.hidden = showPrice; });

  // Header: one lime element per screen. The header button appears only after the hero
  // and while no other lime element (buttons, the lime step, the lime underline) is on screen.
  const header = document.querySelector('[data-header]');
  const headerCta = document.querySelector('[data-header-cta]');
  const limes = document.querySelectorAll('[data-lime]');
  const onScreen = new Set();
  const update = () => {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 4);
    if (headerCta) headerCta.classList.toggle('is-visible', onScreen.size === 0 && window.scrollY > 160);
  };
  if (headerCta && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? onScreen.add(e.target) : onScreen.delete(e.target)));
      update();
    }, { rootMargin: '-64px 0px 0px 0px' });
    limes.forEach((el) => io.observe(el));
  } else if (headerCta) {
    headerCta.classList.add('is-visible');
  }
  window.addEventListener('scroll', update, { passive: true });
  update();

  // Her midnight messages arrive one by one as she scrolls to them; Tara types before she answers.
  // Without JS, or with reduced motion, every message is simply there.
  const thread = document.querySelector('[data-thread]');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (thread && !calm && 'IntersectionObserver' in window) {
    thread.classList.add('is-armed');
    const queue = [];
    let busy = false;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const next = async () => {
      if (busy) return;
      busy = true;
      while (queue.length) {
        const msg = queue.shift();
        if (msg.hasAttribute('data-typing')) {
          msg.classList.add('is-typing', 'is-in');
          await wait(1300);
          msg.classList.remove('is-typing');
          await wait(650);
        } else {
          msg.classList.add('is-in');
          await wait(msg.classList.contains('msg--tara') ? 900 : 280);
        }
      }
      busy = false;
    };
    const msgs = [...thread.querySelectorAll('.msg')];
    let queuedUpTo = -1; // messages always arrive in order, even when she scrolls up from below
    const seen = new IntersectionObserver((entries) => {
      entries.filter((e) => e.isIntersecting).forEach((e) => {
        const i = msgs.indexOf(e.target);
        while (queuedUpTo < i) { queuedUpTo += 1; seen.unobserve(msgs[queuedUpTo]); queue.push(msgs[queuedUpTo]); }
      });
      next();
    }, { rootMargin: '0px 0px -18% 0px', threshold: 0.6 });
    msgs.forEach((m) => seen.observe(m));
  }

  // Video slot: the welcome video is not shot yet, so the button says so instead of doing nothing.
  const frame = document.querySelector('[data-video]');
  const play = document.querySelector('[data-video-play]');
  const note = document.querySelector('[data-video-note]');
  if (frame && play && note) {
    play.addEventListener('click', () => {
      frame.classList.add('is-pending');
      note.textContent = 'Video snimamo uskoro. Do tada, piši Tari na WhatsApp.';
    });
  }

  // Testimonials: the video is fetched only when she presses play. Only one speaks at a time, and when
  // one ends its cover comes back. Without this file the browser's own controls are there instead.
  const voices = [...document.querySelectorAll('[data-voice]')].map((el) => ({
    el, video: el.querySelector('video'), play: el.querySelector('[data-voice-play]'), note: el.querySelector('[data-voice-note]'),
  }));
  voices.forEach(({ el, video, play, note }) => {
    // A phone keeps its player controls lit until she taps somewhere else. So after a touch they step
    // aside by themselves, and a tap on the video brings them back. While it is paused or in full screen,
    // and with a mouse or a keyboard, they are left to the browser.
    let touch = false;
    let timer = 0;
    const keyed = (node) => { try { return node.matches(':focus-visible'); } catch (err) { return false; } };
    const hideSoon = (ms = 2500) => {
      clearTimeout(timer);
      if (!touch) return;
      timer = setTimeout(() => {
        const full = document.fullscreenElement === video || video.webkitDisplayingFullscreen;
        if (!video.paused && !full && !keyed(video)) video.controls = false;
      }, ms);
    };
    const showControls = () => { video.controls = true; hideSoon(); };
    el.addEventListener('pointerdown', (e) => {
      touch = e.pointerType !== 'mouse';
      if (video.controls) hideSoon(8000); // her finger is on the controls, maybe on the timeline
    }, true);
    ['pointerup', 'pointercancel'].forEach((type) => el.addEventListener(type, () => { if (video.controls) hideSoon(); }, true));
    ['play', 'seeked', 'fullscreenchange', 'webkitendfullscreen'].forEach((type) => video.addEventListener(type, () => { if (video.controls) hideSoon(); }));
    video.addEventListener('click', () => { if (!video.controls && el.classList.contains('is-playing')) showControls(); });

    const rest = () => {
      const hadFocus = document.activeElement === video;
      clearTimeout(timer);
      el.classList.remove('is-loading', 'is-playing', 'is-speaking');
      video.controls = false;
      if (hadFocus) play.focus({ preventScroll: true });
    };
    video.controls = false;
    play.addEventListener('click', () => {
      note.textContent = '';
      el.classList.add('is-loading');
      if (video.error) video.load();
      video.play().catch((err) => {
        if (err.name === 'AbortError') return; // the other one was started meanwhile
        rest();
        note.textContent = 'Video se nije učitao. Proveri internet i pritisni ponovo.';
      });
    });
    video.addEventListener('play', () => voices.forEach((v) => { if (v.video !== video) { v.video.pause(); v.el.classList.remove('is-loading'); } }));
    video.addEventListener('playing', () => {
      const first = !el.classList.contains('is-playing');
      el.classList.remove('is-loading');
      el.classList.add('is-playing', 'is-speaking');
      if (!first) return; // it also fires after a jump or a slow connection: nothing new to show then
      showControls();
      if (document.activeElement === play && (!touch || keyed(play))) video.focus({ preventScroll: true });
    });
    video.addEventListener('pause', () => {
      el.classList.remove('is-speaking');
      if (el.classList.contains('is-playing')) video.controls = true; // so she can go on
    });
    video.addEventListener('ended', () => {
      if (document.fullscreenElement === video) document.exitFullscreen();
      if (video.webkitDisplayingFullscreen) video.webkitExitFullscreen();
      rest();
      video.currentTime = 0;
    });
  });

  // Section headings: the bold word is set like a poster. Each word gets its own line, sized to
  // fill the column (never smaller than its CSS size, never above --poster-max), and is split into
  // letters for its section's entrance. The heading keeps its full text for screen readers.
  const posters = [...document.querySelectorAll('.h2__big')];
  posters.forEach((big) => {
    const h2 = big.closest('h2');
    const lead = h2 && h2.querySelector('.h2__lead');
    if (h2) h2.setAttribute('aria-label', [lead && lead.textContent, big.textContent].filter(Boolean).map((t) => t.trim()).join(' '));
    const words = big.textContent.trim().split(/\s+/);
    big.textContent = '';
    let n = 0;
    words.forEach((word, l) => {
      const line = document.createElement('span');
      line.className = 'h2__line';
      line.dataset.text = word;
      line.setAttribute('aria-hidden', 'true');
      line.style.setProperty('--l', l);
      [...word].forEach((c) => {
        const ch = document.createElement('span');
        ch.className = c === '?' ? 'h2__ch h2__ch--q' : 'h2__ch';
        ch.textContent = c;
        // a fixed scatter: in "zajednica." the letters fly in from here and come together
        const k = n + 1;
        ch.style.setProperty('--i', n++);
        ch.style.setProperty('--sx', (((k * 37) % 23) / 11 - 1).toFixed(2));
        ch.style.setProperty('--sy', (((k * 53) % 19) / 9.5 - 1).toFixed(2));
        ch.style.setProperty('--sr', ((k * 71) % 120) - 60);
        line.append(ch);
      });
      big.append(line);
    });
  });
  const fitPosters = () => {
    posters.forEach((big) => {
      const cs = getComputedStyle(big);
      const min = parseFloat(cs.fontSize);
      const max = parseFloat(cs.getPropertyValue('--poster-max')) || min * 2;
      const room = parseFloat(cs.getPropertyValue('--poster-room')) || 0.94;
      const avail = big.clientWidth * room;
      big.querySelectorAll('.h2__line').forEach((line) => {
        line.style.fontSize = '';
        const w = line.offsetWidth;
        if (!w) return;
        line.style.fontSize = `${Math.max(min, Math.min(max, (min * avail) / w)).toFixed(1)}px`;
      });
    });
  };
  fitPosters();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitPosters);
  let fitQueued = false;
  window.addEventListener('resize', () => {
    if (fitQueued) return;
    fitQueued = true;
    requestAnimationFrame(() => { fitQueued = false; fitPosters(); });
  });

  // Section motion: each part arrives in its own way as she reaches it (see "Motion" in dinna.css).
  // Content is visible by default; motion is only switched on with JS and without reduced motion.
  if (!calm && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('motion');
    // Hero headline: split into letters for the entrance; the heading keeps its text for screen readers.
    const title = document.querySelector('.hero__title');
    if (title) {
      title.setAttribute('aria-label', title.textContent.replace(/\s+/g, ' ').trim());
      title.querySelectorAll('.hero__title-soft, .hero__title-big').forEach((line) => {
        const text = line.textContent.trim();
        const big = line.classList.contains('hero__title-big');
        line.textContent = '';
        line.style.setProperty('--c', (text.length - 1) / 2);
        [...text].forEach((c, i) => {
          if (c === ' ') { line.append(' '); return; }
          const ch = document.createElement('span');
          ch.className = 'ch';
          ch.setAttribute('aria-hidden', 'true');
          ch.style.setProperty('--i', i);
          if (big) {
            ['ch__a', 'ch__b'].forEach((cls) => {
              const half = document.createElement('span');
              half.className = cls;
              half.textContent = c;
              ch.append(half);
            });
          } else {
            ch.textContent = c;
          }
          line.append(ch);
        });
      });
    }
    // The hero sentence comes in word by word (the words stay real text).
    const sub = document.querySelector('.hero__sub');
    if (sub) {
      let n = 0;
      const words = (node) => {
        [...node.childNodes].forEach((child) => {
          if (child.nodeType === 1) { words(child); return; }
          if (child.nodeType !== 3 || !child.textContent.trim()) return;
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(part); return; }
            const w = document.createElement('span');
            w.className = 'w';
            w.style.setProperty('--i', n++);
            w.textContent = part;
            frag.append(w);
          });
          child.replaceWith(frag);
        });
      };
      words(sub);
    }
    document.querySelectorAll('[data-reveal] li').forEach((li) => {
      li.style.setProperty('--i', [...li.parentElement.children].indexOf(li));
    });
    document.querySelectorAll('[data-reveal] > details').forEach((d, i) => d.style.setProperty('--i', i));
    const reveal = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        reveal.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0 });
    document.querySelectorAll('[data-reveal], [data-seal]').forEach((el) => reveal.observe(el));

    // Tara walks in from the side once a good part of her spot is on screen, and never before her
    // photo is ready. Off to the side a lazy photo would load too late, so it is fetched after the page.
    const taras = [...document.querySelectorAll('[data-enter]')];
    const fetchTaras = () => taras.forEach((el) => { el.querySelector('img').loading = 'eager'; });
    if (document.readyState === 'complete') fetchTaras();
    else window.addEventListener('load', fetchTaras);
    const enter = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        enter.unobserve(e.target);
        const img = e.target.querySelector('img');
        img.loading = 'eager';
        img.decode().catch(() => {}).then(() => e.target.classList.add('is-in'));
      });
    }, { threshold: 0.4 });
    taras.forEach((el) => enter.observe(el));

    // Runs fn once now, then once a frame while she scrolls with el near the screen.
    const whileNear = (el, fn) => {
      let queued = false;
      let near = false;
      const run = () => { queued = false; fn(); };
      const queue = () => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(run);
      };
      new IntersectionObserver((entries) => {
        near = entries[0].isIntersecting;
        if (near) queue();
      }, { rootMargin: '50% 0px' }).observe(el);
      window.addEventListener('scroll', () => { if (near) queue(); }, { passive: true });
      window.addEventListener('resize', queue);
      fn();
    };

    // The community road lights up while she scrolls through it: a wire runs along the line
    // and each lamp switches on when the wire reaches it (and off again when she scrolls back).
    const road = document.querySelector('[data-road]');
    if (road) {
      const steps = [...road.querySelectorAll('.road__step')];
      const dots = steps.map((step) => step.querySelector('.road__dot'));
      const across = window.matchMedia('(min-width: 960px)');
      const light = () => {
        const box = road.getBoundingClientRect();
        const centers = dots.map((dot) => {
          const r = dot.getBoundingClientRect();
          return across.matches ? r.left + r.width / 2 - box.left : r.top + r.height / 2 - box.top;
        });
        const from = centers[0];
        const len = centers[centers.length - 1] - from;
        const vh = window.innerHeight;
        // phone: the wire follows a line at 60% of the screen; computer: the row lights up
        // while it travels from 80% to 45% of the screen.
        const p = across.matches
          ? (vh * 0.8 - box.top) / (vh * 0.35)
          : (vh * 0.6 - box.top - from) / len;
        const done = Math.min(1, Math.max(0, p));
        road.style.setProperty('--wire-from', `${from}px`);
        road.style.setProperty('--wire-len', `${len}px`);
        road.style.setProperty('--p', done.toFixed(3));
        steps.forEach((step, i) => step.classList.toggle('is-lit', p >= 0 && done >= (centers[i] - from) / len - 0.001));
      };
      road.classList.add('is-wired');
      whileNear(road, light);
    }

    // Off her back: each chore's switch flips from "ti" to "mi" once its row passes 62% of the screen.
    const chores = document.querySelector('[data-chores]');
    if (chores) {
      const rows = [...chores.children];
      chores.classList.add('is-wired');
      whileNear(chores, () => {
        const line = window.innerHeight * 0.62;
        rows.forEach((row) => {
          const r = row.getBoundingClientRect();
          row.classList.toggle('is-ours', r.top + r.height / 2 < line);
        });
      });
    }

    // The first month: the line fills down to 60% of the screen, every step it reaches lights up,
    // a soft card slides to the step she is on, and the last step turns lime once the line gets there.
    const plan = document.querySelector('[data-steps]');
    if (plan) {
      const items = [...plan.querySelectorAll('.step')];
      plan.classList.add('is-wired');
      whileNear(plan, () => {
        const box = plan.getBoundingClientRect();
        const centers = items.map((li) => {
          const dot = getComputedStyle(li, '::before');
          return li.offsetTop + parseFloat(dot.top) + parseFloat(dot.height) / 2;
        });
        const from = centers[0];
        const len = centers[centers.length - 1] - from;
        const p = (window.innerHeight * 0.6 - box.top - from) / len;
        const done = Math.min(1, Math.max(0, p));
        let now = -1;
        items.forEach((li, i) => {
          const lit = p >= 0 && done >= (centers[i] - from) / len - 0.001;
          li.classList.toggle('is-lit', lit);
          if (lit) now = i;
        });
        items.forEach((li, i) => li.classList.toggle('is-now', i === now));
        plan.style.setProperty('--wire-from', `${from}px`);
        plan.style.setProperty('--wire-len', `${len}px`);
        plan.style.setProperty('--p', done.toFixed(3));
        if (now >= 0) {
          const li = items[now];
          const cs = getComputedStyle(li);
          const top = parseFloat(cs.paddingTop);
          plan.style.setProperty('--card-y', `${li.offsetTop + top - 16}px`);
          plan.style.setProperty('--card-h', `${li.offsetHeight - top - parseFloat(cs.paddingBottom) + 32}px`);
        }
        plan.classList.toggle('has-now', now >= 0 && now < items.length - 1);
      });
    }

    // The seal's ring turns only while it is on screen.
    const spin = new IntersectionObserver((entries) => {
      entries.forEach((e) => e.target.classList.toggle('is-spinning', e.isIntersecting));
    });
    document.querySelectorAll('[data-seal]').forEach((el) => spin.observe(el));

    // Tara types her line in the form card before it shows.
    const bubble = document.querySelector('[data-bubble]');
    if (bubble) {
      bubble.classList.add('is-typing');
      const said = new IntersectionObserver((entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        said.disconnect();
        setTimeout(() => bubble.classList.remove('is-typing'), 1200);
      }, { threshold: 0.8 });
      said.observe(bubble);
    }
  }

  document.querySelector('.hero__title')?.classList.add('is-split');
  document.querySelector('.hero')?.classList.add('is-ready');

  // Links like "Želim u zajednicu >" preselect what she is interested in on the form.
  document.querySelectorAll('[data-interest]').forEach((link) => {
    link.addEventListener('click', () => {
      const radio = document.querySelector(`input[name="zanima"][value="${link.dataset.interest}"]`);
      if (radio) radio.checked = true;
    });
  });

  // Form: goes straight into the DINNA software (data-endpoint). If that fails, or the
  // endpoint is empty, she gets WhatsApp to Tara with the message already written.
  const form = document.querySelector('[data-form]');
  if (form) {
    const status = form.querySelector('[data-form-status]');
    const required = [
      [form.elements.ime, document.getElementById('f-name-err')],
      [form.elements.telefon, document.getElementById('f-phone-err')],
      [form.elements.mejl, document.getElementById('f-mail-err')],
    ];
    const check = (input, err) => {
      const value = input.value.trim();
      const ok = input.type === 'email' ? /^[^@\s<>",;]+@[^@\s<>",;]+\.[^@\s<>",;.]{2,}$/.test(value) : value.length > (input.type === 'tel' ? 5 : 1);
      input.setAttribute('aria-invalid', ok ? 'false' : 'true');
      err.hidden = ok;
      return ok;
    };
    required.forEach(([input, err]) => input.addEventListener('blur', () => { if (input.value) check(input, err); }));

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const bad = required.filter(([input, err]) => !check(input, err));
      if (bad.length) { bad[0][0].focus(); return; }

      const v = (name) => form.elements[name].value.trim();
      const interest = (form.querySelector('input[name="zanima"]:checked') || {}).value || 'Marketing saradnja';
      const ask = {
        'Marketing saradnja': 'Želim besplatan razgovor o marketingu.',
        Zajednica: 'Zanima me DINNA zajednica, javi mi kad krene.',
        'Nisam sigurna': 'Želim besplatan razgovor, još nisam sigurna šta mi treba.',
      }[interest];
      const lines = [`Zdravo Tara, ja sam ${v('ime')}. ${ask}`, `Telefon: ${v('telefon')}`, `Mejl: ${v('mejl')}`];
      if (v('instagram')) lines.push(`Instagram ili sajt: ${v('instagram')}`);
      if (v('poruka')) lines.push(`Najteže mi je: ${v('poruka')}`);
      const whatsapp = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(lines.join('\n'))}`;

      const { endpoint, key } = form.dataset;
      if (!endpoint) {
        window.open(whatsapp, '_blank', 'noopener');
        status.textContent = 'Otvorio se WhatsApp sa tvojom porukom. Samo pritisni pošalji.';
        return;
      }
      if (form.dataset.sending) return; // a second tap while the first is on its way
      form.dataset.sending = '1';
      const button = form.querySelector('[type="submit"]');
      button.setAttribute('aria-disabled', 'true');
      status.textContent = 'Šaljem…';
      // Which ad brought her: Meta adds these to the link
      const tags = {};
      new URLSearchParams(location.search).forEach((value, name) => {
        if (/^(utm_(source|medium|campaign|content|term)|fbclid)$/.test(name)) tags[name] = value.slice(0, 250);
      });
      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', apikey: key },
          signal: AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined,
          body: JSON.stringify({ p_ime: v('ime'), p_telefon: v('telefon'), p_email: v('mejl'), p_instagram: v('instagram'), p_zanima: interest, p_poruka: v('poruka'), p_oznake: tags, p_zamka: v('zamka') }),
        });
        if (!res.ok) throw new Error(res.status);
        form.reset();
        status.textContent = 'Stiglo je. Tara ti se javlja uskoro.';
      } catch {
        const link = document.createElement('a');
        link.href = whatsapp;
        link.target = '_blank';
        link.rel = 'noopener';
        link.textContent = 'Pošalji je Tari na WhatsApp';
        status.replaceChildren('Poruka nije prošla, ali je već napisana. ', link, '.');
      } finally {
        delete form.dataset.sending;
        button.removeAttribute('aria-disabled');
        // On phones the answer would otherwise sit just below the screen
        status.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }
    });
  }
})();
