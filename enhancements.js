/* Vembu Karthick — enhancement layer.
   Case-file demos, ambient effects and small surprises.
   Loaded after script.js, which exposes window.vkPortfolio. */
document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  const vk = window.vkPortfolio;
  if (!vk) return;

  const $ = (selector, context = document) => context.querySelector(selector);
  const $$ = (selector, context = document) => Array.from(context.querySelectorAll(selector));
  const body = document.body;
  const reducedMotion = vk.reducedMotion;
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  function closeCommand() {
    const dialog = $('#commandDialog');
    if (dialog && dialog.open) dialog.close();
  }

  // --- Unlock lifecycle ------------------------------------------------------
  let unlockHandled = false;
  let visitCount = 1;

  try {
    visitCount = Number(localStorage.getItem('vk-visits') || 0) + 1;
    localStorage.setItem('vk-visits', String(visitCount));
  } catch (error) {
    visitCount = 1;
  }
  const visitLabel = $('#visitCount');
  if (visitLabel) visitLabel.textContent = `visit #${visitCount}`;

  function onUnlock() {
    if (unlockHandled) return;
    unlockHandled = true;
    if (visitCount > 1) {
      const message = visitCount === 2
        ? 'Welcome back. The session remembered you.'
        : visitCount === 5
          ? 'Five visits. At this point we should pair program.'
          : visitCount === 10
            ? 'Ten visits. Curiosity level: production-ready.'
            : `Welcome back · visit #${visitCount}`;
      setTimeout(() => vk.showToast(message, 4200), 2200);
    }
    armIdleTimer();
  }

  const unlockObserver = new MutationObserver(() => {
    if (vk.state.unlocked) onUnlock();
  });
  unlockObserver.observe(body, { attributes: true, attributeFilter: ['class'] });
  if (vk.state.unlocked) onUnlock();

  // --- Section rail ----------------------------------------------------------
  const sectionLabels = ['Home', 'Profile', 'Experience', 'Skills', 'Projects', 'Education', 'Connect'];
  const rail = document.createElement('nav');
  rail.className = 'section-rail';
  rail.setAttribute('aria-label', 'Section progress');
  vk.sectionIds.forEach((id, index) => {
    const link = document.createElement('a');
    link.href = `#${id}`;
    link.dataset.rail = id;
    link.setAttribute('aria-label', `Go to ${sectionLabels[index]}`);
    const number = document.createElement('span');
    number.textContent = String(index).padStart(2, '0');
    const label = document.createElement('b');
    label.textContent = sectionLabels[index];
    link.append(number, label);
    link.addEventListener('click', (event) => {
      event.preventDefault();
      vk.scrollToSection(id);
    });
    rail.appendChild(link);
  });
  body.appendChild(rail);

  function syncRail() {
    const label = $('#currentSection');
    const current = label ? label.textContent.trim() : 'home';
    $$('.section-rail a').forEach((link) => {
      const active = link.dataset.rail === current;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  const currentSectionLabel = $('#currentSection');
  if (currentSectionLabel) {
    new MutationObserver(syncRail).observe(currentSectionLabel, {
      childList: true,
      characterData: true,
      subtree: true
    });
  }
  syncRail();

  // --- Experience timeline mode ---------------------------------------------
  const timelineToggle = $('#timelineToggle');
  const experienceConsole = $('.experience-console');
  const jobPanels = $$('.experience-panel');
  const jobTabs = $$('.experience-tabs [role="tab"]');
  const commitHashes = ['a91f3c2', '7be04d1', '3c8e11a', '2c4f8a1'];

  jobPanels.forEach((panel, index) => {
    const meta = $('.job-meta', panel);
    if (!meta || $('.commit-hash', panel)) return;
    const hash = document.createElement('span');
    hash.className = 'commit-hash';
    hash.textContent = `commit ${commitHashes[index] || '0be11ac'}`;
    meta.appendChild(hash);
  });

  if (timelineToggle && experienceConsole) {
    timelineToggle.addEventListener('click', () => {
      const on = timelineToggle.getAttribute('aria-pressed') !== 'true';
      timelineToggle.setAttribute('aria-pressed', String(on));
      timelineToggle.textContent = on ? 'Back to tabs' : 'View as timeline';
      experienceConsole.classList.toggle('timeline-mode', on);
      if (on) {
        jobPanels.forEach((panel) => { panel.hidden = false; });
        vk.showToast('Timeline mode · every role, one history.');
      } else {
        const selected = $('.experience-tabs [aria-selected="true"]') || jobTabs[0];
        jobPanels.forEach((panel) => {
          panel.hidden = panel.id !== selected.getAttribute('aria-controls');
        });
      }
    });
  }

  // --- Project case files: live demos --------------------------------------
  const projectDialog = $('#projectDialog');
  const semanticDocs = [
    { title: 'Idempotent settlement design', text: 'Exactly-once effects with idempotency keys, ledger postings and retry-safe settlement.', tags: 'payment retry settlement idempotency' },
    { title: 'Envelope encryption with KMS', text: 'AES-GCM field encryption, KMS data keys, rotation and audit-friendly secret handling.', tags: 'encryption kms security aes pii' },
    { title: 'Temporal report exports', text: 'Durable workflows move heavy Excel and CSV exports away from the transactional path.', tags: 'temporal async reports clickhouse' },
    { title: 'Resumable multipart uploads', text: 'Chunked uploads, validation and callbacks keep multi-GB transfers reliable.', tags: 'upload resume chunks files' },
    { title: 'Rollout throttling with Redis', text: 'Controlled releases use Redis counters, upgrade pipelines and rollback alerts.', tags: 'redis rollout release throttling' }
  ];

  function renderSemanticResults(input) {
    const results = $('[data-semantic-results]', projectDialog);
    if (!results) return;
    const query = input.value.trim().toLowerCase();
    results.replaceChildren();
    if (!query) return;
    const terms = query.split(/\s+/).filter(Boolean);
    const matches = semanticDocs
      .map((doc) => {
        const haystack = `${doc.title} ${doc.text} ${doc.tags}`.toLowerCase();
        const hits = terms.filter((term) => haystack.includes(term)).length;
        return { doc, score: hits ? Math.min(0.98, 0.61 + hits * 0.14) : 0 };
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    if (!matches.length) {
      const empty = document.createElement('li');
      empty.className = 'demo-empty';
      empty.textContent = 'No close vectors. Try “payment”, “encryption” or “temporal”.';
      results.appendChild(empty);
      return;
    }

    matches.forEach(({ doc, score }) => {
      const item = document.createElement('li');
      const title = document.createElement('strong');
      title.textContent = doc.title;
      const detail = document.createElement('span');
      detail.textContent = doc.text;
      const similarity = document.createElement('b');
      similarity.textContent = score.toFixed(2);
      item.append(title, detail, similarity);
      results.appendChild(item);
    });
  }

  const crudResponses = [
    { endpoint: 'GET /api/users', body: '200 OK\n[\n  { "id": 1, "name": "Vembu" },\n  { "id": 2, "name": "Curious visitor" }\n]' },
    { endpoint: 'POST /api/users', body: '201 Created\n{ "id": 42, "status": "created", "password": "bcrypt$…" }' },
    { endpoint: 'POST /api/auth/login', body: '200 OK\n{ "token": "eyJhbGciOi…", "expires_in": 3600 }' },
    { endpoint: 'DELETE /api/users/42', body: '204 No Content\n// user removed · token revoked' }
  ];
  let crudIndex = 0;
  let scmCount = 0;
  let walletTimer = null;

  function clearWallet() {
    if (walletTimer) clearInterval(walletTimer);
    walletTimer = null;
  }

  if (projectDialog) {
    projectDialog.addEventListener('input', (event) => {
      if (event.target.matches('[data-semantic-query]')) renderSemanticResults(event.target);
    });

    projectDialog.addEventListener('click', (event) => {
      const crudButton = event.target.closest('[data-crud-send]');
      if (crudButton) {
        const response = crudResponses[crudIndex % crudResponses.length];
        crudIndex += 1;
        const endpoint = $('[data-crud-endpoint]', projectDialog);
        const output = $('[data-crud-output]', projectDialog);
        if (endpoint) endpoint.textContent = response.endpoint;
        if (output) output.textContent = response.body;
        vk.burstFrom(crudButton, 5);
      }

      const s3Button = event.target.closest('[data-s3-list]');
      if (s3Button) {
        const output = $('[data-s3-output]', projectDialog);
        if (output) {
          output.textContent = [
            '2026-12-11 09:41:02   1.8 MB  settlements/2026-12-11.csv',
            '2026-12-11 09:41:02   4.2 MB  reports/recon-summary.xlsx',
            '2026-12-11 09:41:02   612 KB  archive/audit-trail.json',
            '2026-12-11 09:41:02    88 KB  exports/pii-manifest.enc',
            '',
            '4 objects · 6.7 MB · region ap-south-1'
          ].join('\n');
        }
        vk.burstFrom(s3Button, 5);
      }

      const scmButton = event.target.closest('[data-scm-commit]');
      if (scmButton) {
        scmCount += 1;
        const output = $('[data-scm-output]', projectDialog);
        const hash = Math.random().toString(16).slice(2, 9);
        if (output) {
          const lines = output.textContent.split('\n').filter(Boolean);
          lines.unshift(`* ${hash} feat: interaction ${scmCount}`);
          if (scmCount % 3 === 0) lines.unshift(`| * ${Math.random().toString(16).slice(2, 9)} review: approved`);
          output.textContent = lines.slice(0, 7).join('\n');
        }
        vk.burstFrom(scmButton, 5);
      }

      const lockButton = event.target.closest('[data-lock-seconds]');
      if (lockButton) {
        clearWallet();
        const seconds = Number(lockButton.dataset.lockSeconds);
        const status = $('[data-wallet-status]', projectDialog);
        const unlock = $('[data-unlock]', projectDialog);
        const lockButtons = $$('[data-lock-seconds]', projectDialog);
        lockButtons.forEach((button) => { button.disabled = true; });
        if (unlock) unlock.disabled = true;
        const end = Date.now() + seconds * 1000;
        const tick = () => {
          const remaining = Math.max(0, (end - Date.now()) / 1000);
          if (status) status.textContent = `Locked · ${remaining.toFixed(1)}s remaining. The contract is patient.`;
          if (remaining <= 0) {
            clearWallet();
            lockButtons.forEach((button) => { button.disabled = false; });
            if (unlock) unlock.disabled = false;
            if (status) status.textContent = 'Lock expired. The assets are available.';
            vk.burstFrom(status, 10);
            vk.showToast('Time lock released. The chain kept its promise.');
          }
        };
        tick();
        walletTimer = setInterval(tick, 100);
      }

      const unlockButton = event.target.closest('[data-unlock]');
      if (unlockButton && !unlockButton.disabled) {
        const status = $('[data-wallet-status]', projectDialog);
        if (status) status.textContent = 'Released. Time was the only key.';
        vk.showToast('Assets unlocked. No private keys were harmed.');
        vk.burstFrom(unlockButton, 10);
      }
    });

    projectDialog.addEventListener('close', clearWallet);
  }

  // --- Learning loop ---------------------------------------------------------
  const loopButtons = $$('[data-loop]');
  const runLoopButton = $('#runLoop');
  const loopReadout = $('#loopReadout');
  const loopIteration = $('#loopIteration');
  let loopTimer = null;
  let loopStep = 0;
  let loopRuns = 0;

  function stopLoop(clearActive = true) {
    if (loopTimer) clearInterval(loopTimer);
    loopTimer = null;
    if (runLoopButton) {
      runLoopButton.textContent = 'Run loop';
      runLoopButton.setAttribute('aria-pressed', 'false');
    }
    if (clearActive) loopButtons.forEach((button) => button.classList.remove('active'));
  }

  function startLoop() {
    stopLoop(false);
    loopStep = 0;
    if (runLoopButton) {
      runLoopButton.textContent = 'Stop loop';
      runLoopButton.setAttribute('aria-pressed', 'true');
    }
    const tick = () => {
      const button = loopButtons[loopStep % loopButtons.length];
      loopButtons.forEach((item) => item.classList.toggle('active', item === button));
      if (loopReadout) loopReadout.textContent = button.dataset.loop;
      loopStep += 1;
      if (loopStep % loopButtons.length === 0) {
        loopRuns += 1;
        if (loopIteration) loopIteration.textContent = `iteration ${loopRuns}`;
        if (loopRuns === 3) {
          vk.showToast('Three iterations logged. The loop is now self-sustaining.', 4200);
        }
      }
    };
    tick();
    loopTimer = setInterval(tick, reducedMotion ? 1400 : 950);
  }

  if (runLoopButton) {
    runLoopButton.addEventListener('click', () => {
      if (loopTimer) stopLoop();
      else startLoop();
    });
  }

  loopButtons.forEach((button) => {
    button.addEventListener('click', () => {
      if (loopTimer) stopLoop();
      button.classList.add('active');
    });
  });

  // --- Transmission composer -------------------------------------------------
  const transmissionForm = $('#transmissionForm');
  const txMessage = $('#txMessage');
  const txCount = $('#txCount');
  const txSignal = $('#txSignal');

  if (txMessage) {
    txMessage.addEventListener('input', () => {
      const length = txMessage.value.length;
      if (txCount) txCount.textContent = `${length} / 600`;
      if (txSignal) {
        txSignal.textContent = length === 0
          ? 'signal: standby'
          : length < 40
            ? 'signal: weak'
            : length < 160
              ? 'signal: steady'
              : 'signal: strong';
        txSignal.dataset.strength = length === 0 ? 'idle' : length < 40 ? 'weak' : length < 160 ? 'steady' : 'strong';
      }
    });
  }

  if (transmissionForm) {
    transmissionForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const name = $('#txName') ? $('#txName').value.trim() : '';
      const message = txMessage ? txMessage.value.trim() : '';
      if (!message) {
        vk.showToast('The transmission is empty. Add a few words first.');
        if (txMessage) txMessage.focus();
        return;
      }
      const subject = `Portfolio transmission from ${name || 'a curious visitor'}`;
      const bodyText = `${message}\n\n— ${name || 'A curious visitor'}\nSent from vembu-karthick.github.io`;
      window.location.href = `mailto:t.vembukarthick@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyText)}`;
      vk.showToast('Transmission composed. Your mail client should open.', 4200);
      vk.burstFrom(transmissionForm, 10);
    });
  }

  // --- Surprise modes --------------------------------------------------------
  const matrixCanvas = $('#matrixRain');
  let matrixFrame = 0;
  let matrixStopTimer = 0;
  let matrixActive = false;

  function stopMatrix() {
    if (!matrixActive) return;
    matrixActive = false;
    cancelAnimationFrame(matrixFrame);
    clearTimeout(matrixStopTimer);
    if (matrixCanvas) matrixCanvas.hidden = true;
    body.classList.remove('matrix-active');
  }

  function startMatrix(duration = 8000) {
    if (reducedMotion) {
      vk.showToast('Matrix rain is disabled while reduced motion is on.');
      return;
    }
    if (!matrixCanvas || matrixActive) return;
    matrixActive = true;
    matrixCanvas.hidden = false;
    body.classList.add('matrix-active');
    const context = matrixCanvas.getContext('2d');
    if (!context) {
      stopMatrix();
      vk.showToast('Matrix rain is not supported in this browser.');
      return;
    }
    const width = window.innerWidth;
    const height = window.innerHeight;
    matrixCanvas.width = width;
    matrixCanvas.height = height;
    const fontSize = 16;
    const columns = Math.ceil(width / fontSize);
    const drops = Array.from({ length: columns }, () => Math.random() * -60);
    const glyphs = 'アイウエオカキクケコサシスセソ01<>/{}VK#$%';
    let last = 0;

    const draw = (now) => {
      if (!matrixActive) return;
      if (now - last > 52) {
        context.fillStyle = 'rgba(3, 10, 6, 0.16)';
        context.fillRect(0, 0, width, height);
        context.font = `${fontSize}px "Roboto Mono", monospace`;
        drops.forEach((drop, index) => {
          const char = glyphs[Math.floor(Math.random() * glyphs.length)];
          const x = index * fontSize;
          const y = drop * fontSize;
          context.fillStyle = Math.random() > 0.94 ? '#d6ffcd' : '#63d68a';
          context.fillText(char, x, y);
          drops[index] = y > height && Math.random() > 0.974 ? 0 : drop + 1;
        });
        last = now;
      }
      matrixFrame = requestAnimationFrame(draw);
    };
    matrixFrame = requestAnimationFrame(draw);
    matrixStopTimer = setTimeout(stopMatrix, duration);
    vk.showToast('Matrix rain · click the rain or press esc to exit.', 3600);
  }

  if (matrixCanvas) matrixCanvas.addEventListener('click', stopMatrix);

  const discoToggle = $('#discoToggle');

  function syncDiscoSwitch() {
    if (discoToggle) {
      discoToggle.setAttribute('aria-checked', String(body.classList.contains('disco')));
    }
  }

  function setDisco(on) {
    body.classList.toggle('disco', on);
    syncDiscoSwitch();
    if (on) {
      vk.showToast('Disco lights on. Flip the switch to turn them off.', 3200);
      if (!reducedMotion) {
        for (let i = 0; i < 4; i += 1) {
          setTimeout(() => vk.burst(
            80 + Math.random() * (window.innerWidth - 160),
            80 + Math.random() * (window.innerHeight * 0.5),
            8
          ), i * 180);
        }
      }
    } else {
      vk.showToast('Disco lights off.', 2200);
    }
  }

  function discoMode() {
    setDisco(true);
  }

  function toggleDisco() {
    setDisco(!body.classList.contains('disco'));
  }

  if (discoToggle) discoToggle.addEventListener('click', toggleDisco);
  syncDiscoSwitch();

  function zeroGravity() {
    vk.temporaryBodyClass('zero-g', 8000);
    vk.showToast('Zero gravity · 8 seconds. Watch the cards float.', 3200);
  }

  // Five quick clicks on the brand also count as a very good time.
  const brand = $('.topbar-brand');
  let brandClicks = 0;
  let brandTimer = 0;
  if (brand) {
    brand.addEventListener('click', () => {
      brandClicks += 1;
      clearTimeout(brandTimer);
      brandTimer = setTimeout(() => { brandClicks = 0; }, 2600);
      if (brandClicks === 5) {
        brandClicks = 0;
        discoMode();
      }
    });
  }

  // --- Guided tour -----------------------------------------------------------
  const tourFacts = {
    home: 'Home · the short version of who I am and what I build.',
    profile: 'Profile · the longer version, with the context that matters.',
    experience: 'Experience · switch to timeline mode for the full history.',
    skills: 'Skills · filter the stack and inspect a module.',
    projects: 'Projects · every case file contains a working miniature.',
    education: 'Education · run the learning loop three times.',
    connect: 'Connect · compose a transmission. The signal is listening.'
  };
  const tourBar = document.createElement('div');
  tourBar.className = 'tour-bar';
  tourBar.hidden = true;
  tourBar.innerHTML = '<span>guided_tour</span><strong id="tourSection">Home</strong><button type="button" id="tourStop">Stop · esc</button>';
  body.appendChild(tourBar);

  let tourTimer = null;
  let tourEndTimer = null;
  let tourIndex = 0;

  function stopTour(announce = true) {
    if (tourTimer) clearInterval(tourTimer);
    clearTimeout(tourEndTimer);
    tourTimer = null;
    tourEndTimer = null;
    tourBar.hidden = true;
    if (announce) vk.showToast('Tour ended. Explore at your own pace.');
  }

  function startTour() {
    if (tourTimer) {
      stopTour(false);
      return;
    }
    clearTimeout(tourEndTimer);
    tourIndex = 0;
    tourBar.hidden = false;
    const step = () => {
      const id = vk.sectionIds[tourIndex];
      vk.scrollToSection(id);
      const label = $('#tourSection');
      if (label) label.textContent = sectionLabels[tourIndex];
      vk.showToast(tourFacts[id], 3000);
      tourIndex += 1;
      if (tourIndex >= vk.sectionIds.length) {
        clearInterval(tourTimer);
        tourTimer = null;
        tourEndTimer = setTimeout(() => {
          tourEndTimer = null;
          tourBar.hidden = true;
          vk.showToast('Tour complete. The rest is up to you.', 4000);
        }, 3000);
      }
    };
    step();
    tourTimer = setInterval(step, 3400);
  }

  const tourStop = $('#tourStop');
  if (tourStop) tourStop.addEventListener('click', () => stopTour());

  // --- Command palette actions ----------------------------------------------
  const commandList = $('#commandList');
  if (commandList) {
    commandList.addEventListener('click', (event) => {
      const item = event.target.closest('[data-action]');
      if (!item) return;
      const actions = {
        matrix: () => startMatrix(8000),
        disco: discoMode,
        'zero-g': zeroGravity,
        tour: startTour
      };
      const action = actions[item.dataset.action];
      if (!action) return;
      closeCommand();
      setTimeout(action, 90);
    });
  }

  // --- Idle matrix and typed words -------------------------------------------
  let idleTimer = 0;
  function armIdleTimer() {
    clearTimeout(idleTimer);
    if (reducedMotion) return;
    idleTimer = setTimeout(() => {
      if (!vk.state.unlocked || document.hidden || document.querySelector('dialog[open]')) {
        armIdleTimer();
        return;
      }
      startMatrix(9000);
    }, 75000);
  }
  ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach((eventName) => {
    document.addEventListener(eventName, () => {
      if (vk.state.unlocked) armIdleTimer();
    }, { passive: true });
  });

  let typedWord = '';
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      stopMatrix();
      if (tourTimer || !tourBar.hidden) stopTour();
    }
    if (!vk.state.unlocked) return;
    const target = event.target;
    const inField = target && typeof target.closest === 'function'
      ? target.closest('input, textarea, select, [contenteditable="true"]')
      : false;
    if (inField || event.metaKey || event.ctrlKey || event.altKey) return;
    if (document.querySelector('dialog[open]')) return;

    if (event.key.length === 1) {
      typedWord = `${typedWord}${event.key.toLowerCase()}`.slice(-5);
      if (typedWord.endsWith('neo')) {
        typedWord = '';
        startMatrix(8000);
      } else if (typedWord === 'party') {
        typedWord = '';
        discoMode();
      }
    }
  });

  // --- "Do not press": a short haunted-breach scare ---------------------------
  const hauntOverlay = $('#hauntOverlay');
  const hauntClose = $('#hauntClose');
  const doNotPressButton = $('#doNotPress');
  let hauntActive = false;
  let hauntTimer = 0;
  let hauntAudio = null;

  function stopHauntAudio() {
    if (!hauntAudio) return;
    try {
      hauntAudio.ctx.close();
    } catch (error) {
      // The context may already be closed.
    }
    hauntAudio = null;
  }

  function startHauntAudio() {
    if (reducedMotion) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const context = new AudioContext();
      if (context.state === 'suspended') context.resume();
      const master = context.createGain();
      const now = context.currentTime;
      master.gain.setValueAtTime(0.0001, now);
      master.gain.exponentialRampToValueAtTime(0.045, now + 0.08);
      master.gain.exponentialRampToValueAtTime(0.0001, now + 4.6);
      master.connect(context.destination);

      const drone = context.createOscillator();
      drone.type = 'sawtooth';
      drone.frequency.setValueAtTime(55, now);
      drone.frequency.exponentialRampToValueAtTime(38, now + 4);
      drone.connect(master);
      drone.start(now);
      drone.stop(now + 4.7);

      const shriek = context.createOscillator();
      const shriekGain = context.createGain();
      shriek.type = 'square';
      shriek.frequency.setValueAtTime(830, now);
      shriek.frequency.exponentialRampToValueAtTime(120, now + 1.5);
      shriekGain.gain.value = 0.12;
      shriek.connect(shriekGain);
      shriekGain.connect(master);
      shriek.start(now);
      shriek.stop(now + 1.6);
      hauntAudio = { ctx: context };
    } catch (error) {
      hauntAudio = null;
    }
  }

  function closeHaunt(auto = false) {
    if (!hauntActive) return;
    hauntActive = false;
    clearTimeout(hauntTimer);
    body.classList.remove('haunted');
    if (hauntOverlay) hauntOverlay.hidden = true;
    stopHauntAudio();
    if (doNotPressButton) doNotPressButton.focus({ preventScroll: true });
    vk.showToast(auto ? 'Simulation ended. Nothing was accessed.' : 'Relax. It was only a simulation.', 4200);
  }

  function haunt() {
    if (hauntActive || !hauntOverlay) return;
    hauntActive = true;
    body.classList.add('haunted');
    hauntOverlay.hidden = false;
    startHauntAudio();
    if (hauntClose) setTimeout(() => hauntClose.focus({ preventScroll: true }), 350);
    clearTimeout(hauntTimer);
    hauntTimer = setTimeout(() => closeHaunt(true), 8500);
  }

  if (hauntClose) hauntClose.addEventListener('click', () => closeHaunt(false));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && hauntActive) closeHaunt(false);
  });
  window.vkHaunt = haunt;

  // --- Small ambient details -------------------------------------------------
  const originalTitle = document.title;
  document.addEventListener('visibilitychange', () => {
    if (!vk.state.unlocked) return;
    document.title = document.hidden ? 'Process still running… | VK' : originalTitle;
  });

});