/* ==========================================================================
   The Table: page interactions
   Nav, scroll reveals, 60-minute clock, role-aware interest form, FAQ.
   ========================================================================== */
(function () {
  'use strict';

  document.documentElement.classList.add('js');

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ------------------------------------------------------------------
     1. Header: scrolled state + mobile menu
     ------------------------------------------------------------------ */
  var header = $('.site-header');
  var toggle = $('.nav__toggle');
  var menu = $('#primary-nav');

  function onScroll() { header.classList.toggle('is-scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  function setMenu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    header.classList.toggle('nav-open', open);
    document.body.classList.toggle('no-scroll', open);
  }
  toggle.addEventListener('click', function () { setMenu(toggle.getAttribute('aria-expanded') !== 'true'); });
  menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && header.classList.contains('nav-open')) { setMenu(false); toggle.focus(); }
  });
  var desktop = window.matchMedia('(min-width: 900px)');
  (desktop.addEventListener ? desktop.addEventListener.bind(desktop, 'change') : desktop.addListener.bind(desktop))(function (e) {
    if (e.matches) setMenu(false);
  });

  /* ------------------------------------------------------------------
     2. Active nav link follows the section in view
     ------------------------------------------------------------------ */
  var navLinks = $$('[data-nav-link]');
  if ('IntersectionObserver' in window) {
    var navIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var key = entry.target.getAttribute('data-nav');
        navLinks.forEach(function (a) {
          var on = a.getAttribute('data-nav-link') === key;
          a.classList.toggle('is-active', on);
          if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    $$('[data-nav]').forEach(function (s) { navIO.observe(s); });

    // Clear highlight while the hero is in view
    var hero = $('.hero');
    new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) navLinks.forEach(function (a) { a.classList.remove('is-active'); a.removeAttribute('aria-current'); });
    }, { rootMargin: '-45% 0px -50% 0px' }).observe(hero);
  }

  /* ------------------------------------------------------------------
     3. Reveal on scroll
     ------------------------------------------------------------------ */
  var revealEls = $$('[data-reveal]');
  function finishReveal(el) {
    // Hand control back to the element's own styles (hover lifts etc.)
    setTimeout(function () { el.removeAttribute('data-reveal'); }, 900 + (parseInt(el.style.getPropertyValue('--d'), 10) || 0));
  }
  if ('IntersectionObserver' in window && !reduceMotion.matches) {
    // Hide sections only once this script is running, so a failed load never leaves them invisible
    document.documentElement.classList.add('reveal-on');
    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        finishReveal(entry.target);
        revealIO.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach(function (el) { revealIO.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); el.removeAttribute('data-reveal'); });
  }

  /* ------------------------------------------------------------------
     4. Ticker: duplicate the list for a seamless loop
     ------------------------------------------------------------------ */
  var tickerTrack = $('.ticker__track');
  if (tickerTrack) {
    var clone = tickerTrack.firstElementChild.cloneNode(true);
    clone.setAttribute('aria-hidden', 'true');
    tickerTrack.appendChild(clone);
  }

  /* ------------------------------------------------------------------
     5. The 60-minute clock
     ------------------------------------------------------------------ */
  var steps = $$('[data-step]');
  var clock = $('[data-clock]');
  if (clock && steps.length) {
    var segs = $$('[data-seg]', clock);
    var hand = $('[data-clock-hand]', clock);
    var rangeEl = $('[data-clock-range]', clock);
    var durEl = $('[data-clock-dur]', clock);
    var ticks = $('[data-clock-ticks]', clock);
    var playBtn = $('[data-play-hour]');
    var activeStep = 0;
    var handTurns = 0;   // keeps the hand sweeping clockwise across loops
    var lastAngle = 0;

    // Minute ticks + quarter-hour labels
    var NS = 'http://www.w3.org/2000/svg';
    for (var m = 0; m < 60; m++) {
      var a = (m / 60) * Math.PI * 2 - Math.PI / 2;
      var major = m % 5 === 0;
      var r1 = major ? 98 : 100, r2 = 104;
      var line = document.createElementNS(NS, 'line');
      line.setAttribute('x1', 110 + Math.cos(a) * r1); line.setAttribute('y1', 110 + Math.sin(a) * r1);
      line.setAttribute('x2', 110 + Math.cos(a) * r2); line.setAttribute('y2', 110 + Math.sin(a) * r2);
      if (major) line.setAttribute('class', 'major');
      ticks.appendChild(line);
      if (m % 15 === 0) {
        var t = document.createElementNS(NS, 'text');
        var lr = (m === 15 || m === 45) ? 121 : 114;   // side labels sit wider than the ticks
        t.setAttribute('x', 110 + Math.cos(a) * lr); t.setAttribute('y', 110 + Math.sin(a) * lr);
        t.textContent = m === 0 ? '0:00' : '0:' + m;
        ticks.appendChild(t);
      }
    }

    function fmt(min) { return min === 60 ? '1:00' : '0:' + String(min).padStart(2, '0'); }

    function setStep(i) {
      activeStep = i;
      steps.forEach(function (step, j) {
        var on = j === i;
        step.classList.toggle('is-active', on);
        $('.step__btn', step).setAttribute('aria-expanded', String(on));
      });
      segs.forEach(function (seg, j) {
        seg.classList.toggle('is-active', j === i);
        seg.classList.toggle('is-past', j < i);
      });
      var start = +steps[i].getAttribute('data-start');
      var end = +steps[i].getAttribute('data-end');
      var angle = ((start + end) / 2) * 6;
      if (angle < lastAngle - 1) handTurns += 1;   // wrapped past 12 → keep going clockwise
      lastAngle = angle;
      hand.style.setProperty('--angle', (angle + handTurns * 360) + 'deg');
      rangeEl.textContent = fmt(start) + '–' + fmt(end);
      durEl.textContent = (end - start) + ' min';
    }

    steps.forEach(function (step, i) {
      $('.step__btn', step).addEventListener('click', function () { stopHour(); setStep(i); });
    });
    segs.forEach(function (seg) {
      seg.addEventListener('click', function () { stopHour(); setStep(+seg.getAttribute('data-seg')); });
    });

    // "Play the hour": walk through each block once
    var hourTimer = 0;
    function stopHour() {
      clearInterval(hourTimer); hourTimer = 0;
      playBtn.setAttribute('aria-pressed', 'false');
      $('span', playBtn).textContent = 'Play the hour';
    }
    playBtn.setAttribute('aria-pressed', 'false');
    playBtn.addEventListener('click', function () {
      if (hourTimer) { stopHour(); return; }
      playBtn.setAttribute('aria-pressed', 'true');
      $('span', playBtn).textContent = 'Stop';
      var i = 0;
      setStep(0);
      hourTimer = setInterval(function () {
        i += 1;
        if (i >= steps.length) { stopHour(); return; }
        setStep(i);
      }, 2600);
    });

    setStep(0);
  }

  /* ------------------------------------------------------------------
     6. Interest form (role tabs, validation, submit, confirmation)
     ------------------------------------------------------------------ */
  var ROLES = {
    student: {
      affiliation: 'School & grade',
      affiliationPh: 'e.g. AITE, 10th grade',
      message: 'A topic or question for the table',
      messagePh: 'e.g. Why does the late bus stop running in November?',
      submit: 'Join the pilot',
      next: [
        'We email you the date and room for the next forum at AITE.',
        'Show up after the last bell. Bring a friend if you want; there’s food.'
      ],
      successTitle: 'You’re at the table.',
      successBody: 'We’ll email you the date and room for the next forum. Bring a friend if you like. There’s food.'
    },
    anon: {
      submit: 'Submit anonymously',
      next: [
        'Your question goes in with no name attached.',
        'If a moderator reads it aloud, the answer goes in that forum’s written recap.'
      ],
      successTitle: 'Question received.',
      successBody: 'No name attached. A student moderator may read it aloud at an upcoming forum, and the answer will show up in the recap.'
    },
    official: {
      affiliation: 'Your office & town',
      affiliationPh: 'e.g. Board of Representatives, Stamford',
      message: 'What are you working on that students should weigh in on?',
      messagePh: 'e.g. the parks budget, bus routes…',
      submit: 'Accept the invite',
      next: [
        'A student organizer follows up with proposed dates.',
        'Before the forum, you get the run-of-show and the topics students plan to raise.',
        'Afterward, a written recap lists what was discussed and what you agreed to look into.'
      ],
      successTitle: 'Thank you. Your seat is saved.',
      successBody: 'A student organizer will follow up with dates and the topics students plan to raise.'
    },
    chapter: {
      affiliation: 'School & town',
      affiliationPh: 'e.g. Norwalk High School, Norwalk',
      message: 'Tell us about your team (or just you)',
      messagePh: 'Who’s involved and which officials you’d want to invite…',
      submit: 'Request the toolkit',
      next: [
        'We send you the Chapter-in-a-Box toolkit.',
        'We set up a call to plan your first forum, and your town goes on the county roadmap.'
      ],
      successTitle: 'Request received.',
      successBody: 'We’ll send the Chapter-in-a-Box toolkit and set up a call to plan your first forum.'
    }
  };

  var form = $('#join-form');
  if (form) {
    var tabs = $$('.role-tab');
    var panel = $('#join-panel');
    var roleInput = form.elements.role;
    var anonInput = $('[data-anon-input]', form);
    var anonWrap = $('[data-student-only]', form);
    var affLabel = $('[data-label="affiliation"]', form);
    var affOpt = $('[data-opt-affiliation]', form);
    var msgLabel = $('[data-label="message"]', form);
    var submitBtn = $('[data-submit]', form);
    var submitLabel = $('[data-submit-label]', form);
    var formError = $('[data-form-error]', form);
    var nextList = $('[data-next-list]');
    var success = $('[data-success]');
    var successTitle = $('[data-success-title]');
    var successBody = $('[data-success-body]');
    var counter = $('#f-message-count');
    var MAX_MSG = 600;
    var role = 'student';
    var attempted = false;

    var fields = {
      name: form.elements.name,
      email: form.elements.email,
      affiliation: form.elements.affiliation,
      message: form.elements.message
    };

    function isAnon() { return role === 'student' && anonInput.checked; }
    function copyKey() { return isAnon() ? 'anon' : role; }

    function renderRole() {
      var cfg = ROLES[role];
      var anon = isAnon();
      var c = ROLES[copyKey()];
      roleInput.value = role;
      anonWrap.hidden = role !== 'student';
      $$('[data-hide-anon]', form).forEach(function (el) { el.hidden = anon; });
      affLabel.textContent = cfg.affiliation;
      affOpt.hidden = !anon;
      fields.affiliation.placeholder = cfg.affiliationPh;
      msgLabel.textContent = anon ? 'Your question' : cfg.message;
      fields.message.placeholder = anon ? 'Ask anything about Stamford. Nobody will know it was you.' : cfg.messagePh;
      submitLabel.textContent = c.submit;
      nextList.innerHTML = '';
      c.next.forEach(function (txt) {
        var li = document.createElement('li'); li.textContent = txt; nextList.appendChild(li);
      });
      if (attempted) validate();
    }

    function selectRole(next, opts) {
      opts = opts || {};
      if (!ROLES[next] || next === 'anon') return;
      role = next;
      tabs.forEach(function (t) {
        var on = t.getAttribute('data-role') === role;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        if (on) panel.setAttribute('aria-labelledby', t.id);
      });
      if (typeof opts.anon === 'boolean') anonInput.checked = opts.anon && role === 'student';
      if (!success.hidden) showForm();
      renderRole();
      if (opts.focusTab) $('.role-tab[aria-selected="true"]').focus();
    }

    // Tabs: click + arrow keys
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { selectRole(t.getAttribute('data-role')); });
      t.addEventListener('keydown', function (e) {
        var dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
        if (e.key === 'Home') dir = -i; else if (e.key === 'End') dir = tabs.length - 1 - i;
        if (!dir) return;
        e.preventDefault();
        var n = (i + dir + tabs.length) % tabs.length;
        selectRole(tabs[n].getAttribute('data-role'), { focusTab: true });
      });
    });
    anonInput.addEventListener('change', renderRole);

    // Any link that targets the form can preselect a role
    $$('[data-role-link]').forEach(function (a) {
      a.addEventListener('click', function () {
        selectRole(a.getAttribute('data-role-link'), { anon: a.hasAttribute('data-anon') });
      });
    });

    // Deep links: #join-official, #join-chapter, #join-student, #ask
    function fromHash() {
      var h = location.hash.replace('#', '');
      var map = { 'join-student': ['student', false], 'join-official': ['official', false], 'join-chapter': ['chapter', false], 'ask': ['student', true] };
      if (map[h]) {
        selectRole(map[h][0], { anon: map[h][1] });
        var target = $('#join');
        if (target) target.scrollIntoView();
      }
    }
    window.addEventListener('hashchange', fromHash);

    // Character counter
    function updateCount() {
      var len = fields.message.value.length;
      counter.textContent = len + ' / ' + MAX_MSG;
      counter.classList.toggle('is-over', len > MAX_MSG);
    }
    fields.message.addEventListener('input', updateCount);

    // Validation
    var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    function setError(key, msg) {
      var input = fields[key];
      var wrap = input.closest('.field');
      var err = $('#' + input.id + '-err');
      wrap.classList.toggle('has-error', !!msg);
      if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
      err.textContent = msg || '';
    }

    function validate() {
      var anon = isAnon();
      var v = {
        name: fields.name.value.trim(),
        email: fields.email.value.trim(),
        affiliation: fields.affiliation.value.trim(),
        message: fields.message.value.trim()
      };
      var errors = {};
      if (!anon) {
        if (!v.name) errors.name = 'Add your name so we know who’s coming.';
        else if (v.name.length < 2) errors.name = 'That name looks a little short.';
        if (!v.email) errors.email = 'We need an email to follow up.';
        else if (!EMAIL_RE.test(v.email)) errors.email = 'That email doesn’t look right. Check for typos.';
        if (!v.affiliation) {
          errors.affiliation = role === 'official' ? 'Which office and town do you represent?'
            : role === 'chapter' ? 'Which school and town is this for?'
            : 'Which school are you at?';
        }
      }
      if (!v.message) errors.message = anon ? 'Write your question first.' : role === 'official' ? 'Give us a topic or two so students can prepare.' : 'Give us at least one line.';
      else if (v.message.length < 10) errors.message = 'A little more detail helps (10+ characters).';
      else if (v.message.length > MAX_MSG) errors.message = 'Keep it under ' + MAX_MSG + ' characters.';

      Object.keys(fields).forEach(function (k) { setError(k, errors[k]); });
      return errors;
    }

    Object.keys(fields).forEach(function (k) {
      fields[k].addEventListener('input', function () { if (attempted) validate(); });
      fields[k].addEventListener('blur', function () { if (attempted) validate(); });
    });

    // Submission. Set data-endpoint on the form (e.g. a Formspree URL) to go live.
    var isLocal = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.protocol === 'file:';
    var notConnected = !form.getAttribute('data-endpoint') && !isLocal;
    if (notConnected) {
      // Say so before anyone starts typing
      var notice = document.createElement('p');
      notice.className = 'form__error';
      notice.textContent = 'Sign-ups aren’t switched on yet. Please check back soon.';
      form.insertBefore(notice, form.firstChild);
      submitBtn.disabled = true;
    }

    function send(payload) {
      var endpoint = form.getAttribute('data-endpoint');
      if (!endpoint) {
        if (!isLocal) return Promise.reject(Object.assign(new Error('No form endpoint configured'), { notConnected: true }));
        return new Promise(function (resolve) {
          setTimeout(function () {
            console.info('[The Table] Demo mode: no form endpoint set. Payload:', payload);
            resolve();
          }, 800);
        });
      }
      return fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload)
      }).then(function (res) {
        if (!res.ok) throw new Error('Request failed with status ' + res.status);
      });
    }

    function setLoading(on) {
      submitBtn.disabled = on;
      submitBtn.classList.toggle('is-loading', on);
      submitBtn.setAttribute('aria-busy', String(on));
      submitLabel.textContent = on ? 'Sending…' : ROLES[copyKey()].submit;
    }

    function showSuccess() {
      var c = ROLES[copyKey()];
      successTitle.textContent = c.successTitle;
      successBody.textContent = c.successBody;
      form.hidden = true;
      success.hidden = false;
      success.focus({ preventScroll: true });
    }

    function showForm() {
      success.hidden = true;
      form.hidden = false;
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      attempted = true;
      formError.textContent = '';
      var errors = validate();
      var firstBad = Object.keys(fields).filter(function (k) { return errors[k]; })[0];
      if (firstBad) { fields[firstBad].focus(); return; }

      // Honeypot tripped: quietly pretend it worked
      if (form.elements.website.value) { showSuccess(); return; }

      var anon = isAnon();
      var payload = {
        role: role,
        anonymous: anon,
        name: anon ? '' : fields.name.value.trim(),
        email: anon ? '' : fields.email.value.trim(),
        affiliation: fields.affiliation.value.trim(),
        message: fields.message.value.trim(),
        page: location.href.split('#')[0],
        submittedAt: new Date().toISOString()
      };

      setLoading(true);
      send(payload).then(function () {
        setLoading(false);
        showSuccess();
        form.reset();
        attempted = false;
        updateCount();
      }).catch(function (err) {
        console.error(err);
        setLoading(false);
        formError.textContent = err && err.notConnected
          ? 'Sign-ups aren’t switched on yet, so this didn’t send. Please check back soon.'
          : 'Something went wrong sending that. Check your connection and try again.';
      });
    });

    $('[data-reset]').addEventListener('click', function () {
      showForm();
      renderRole();
      fields[isAnon() ? 'message' : 'name'].focus();
    });

    renderRole();
    updateCount();
    fromHash();
  }

  /* ------------------------------------------------------------------
     7. "Bring a friend" share / copy link
     ------------------------------------------------------------------ */
  $$('[data-share]').forEach(function (btn) {
    var label = $('[data-share-label]', btn);
    var original = label.textContent;
    btn.addEventListener('click', function () {
      var url = location.href.split('#')[0] + '#join-student';
      var data = { title: 'The Table', text: 'Come to The Table with me: a student-run forum with local officials, right after school.', url: url };
      if (navigator.share) {
        navigator.share(data).catch(function () {});
        return;
      }
      var done = function () {
        label.textContent = 'Link copied';
        btn.classList.add('is-copied');
        setTimeout(function () { label.textContent = original; btn.classList.remove('is-copied'); }, 2200);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, function () { window.prompt('Copy this link:', url); });
      else window.prompt('Copy this link:', url);
    });
  });

  /* ------------------------------------------------------------------
     8. FAQ: animated <details> (falls back to native behavior)
     ------------------------------------------------------------------ */
  $$('.faq__item').forEach(function (d) {
    var summary = $('summary', d);
    var body = $('.faq__answer', d);
    var anim = null;
    summary.addEventListener('click', function (e) {
      if (reduceMotion.matches || !body.animate) return;
      e.preventDefault();
      if (anim) anim.cancel();
      if (d.open) {
        anim = body.animate([{ height: body.offsetHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 260, easing: 'ease-in' });
        anim.onfinish = function () { d.open = false; anim = null; };
      } else {
        d.open = true;
        anim = body.animate([{ height: '0px', opacity: 0 }, { height: body.offsetHeight + 'px', opacity: 1 }], { duration: 340, easing: 'cubic-bezier(.2,.7,.2,1)' });
        anim.onfinish = function () { anim = null; };
      }
    });
  });
})();
