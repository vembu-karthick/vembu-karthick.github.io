document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  const $ = (selector, context = document) => context.querySelector(selector);
  const $$ = (selector, context = document) => Array.from(context.querySelectorAll(selector));

  const body = document.body;
  const terminalContainer = $('#terminalContainer');
  const terminalOutput = $('#terminalOutput');
  const terminalForm = $('#terminalForm');
  const userInput = $('#userInput');
  const bioContainer = $('#bioContainer');
  const toast = $('#toast');
  const portrait = $('#portrait');
  const projectDialog = $('#projectDialog');
  const commandDialog = $('#commandDialog');

  const reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const finePointer = !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
  const sectionIds = ['home', 'profile', 'experience', 'skills', 'projects', 'education', 'connect'];

  const state = {
    unlocked: false,
    opening: false,
    portraitClicks: 0,
    currentSection: 'home'
  };

  let toastTimer;
  let overdriveTimer;
  let revealObserver;
  let sectionObserver;

  function showToast(message, duration = 2800) {
    if (!toast) return;
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add('show');
    toastTimer = setTimeout(() => toast.classList.remove('show'), duration);
  }

  function burst(x, y, count = 7) {
    if (reducedMotion || document.hidden) return;
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < count; i += 1) {
      const particle = document.createElement('span');
      const angle = Math.random() * Math.PI * 2;
      const distance = 24 + Math.random() * 70;
      const size = 3 + Math.random() * 6;
      particle.className = 'reaction-particle';
      particle.setAttribute('aria-hidden', 'true');
      particle.style.left = `${x}px`;
      particle.style.top = `${y}px`;
      particle.style.setProperty('--dx', `${Math.cos(angle) * distance}px`);
      particle.style.setProperty('--dy', `${Math.sin(angle) * distance - 24}px`);
      particle.style.setProperty('--size', `${size}px`);
      particle.style.setProperty('--particle-life', `${560 + Math.random() * 420}ms`);
      fragment.appendChild(particle);
      setTimeout(() => particle.remove(), 1100);
    }
    body.appendChild(fragment);
  }

  function burstFrom(element, count = 7) {
    if (!element) return;
    const box = element.getBoundingClientRect();
    burst(box.left + box.width / 2, box.top + box.height / 2, count);
  }

  function activateOverdrive(duration = 0, announce = true) {
    clearTimeout(overdriveTimer);
    body.classList.add('overdrive');
    if (announce) showToast('Overdrive engaged · reactor output increased');
    burst(window.innerWidth / 2, window.innerHeight / 2, 18);
    if (duration > 0) {
      overdriveTimer = setTimeout(() => body.classList.remove('overdrive'), duration);
    }
  }

  function toggleOverdrive() {
    if (body.classList.contains('overdrive')) {
      clearTimeout(overdriveTimer);
      body.classList.remove('overdrive');
      showToast('Overdrive disengaged');
      return;
    }
    activateOverdrive(0);
  }

  // --- Terminal gate: only "vembu karthick" and "help" are accepted ----------
  function appendTerminalLine(text, className = 'text', icon = 'resources/heisenberg_icon_color_square.png') {
    if (!terminalOutput || !terminalForm) return;
    const line = document.createElement('div');
    const image = document.createElement('img');
    const content = document.createElement('span');
    line.className = 'line line-new';
    image.src = icon;
    image.alt = '';
    image.className = 'icon';
    content.className = className;
    content.textContent = text;
    line.append(image, content);
    terminalOutput.insertBefore(line, terminalForm);
    terminalOutput.scrollTop = terminalOutput.scrollHeight;
  }

  function showPortfolio() {
    if (state.unlocked || !bioContainer) return;
    state.unlocked = true;
    if (terminalContainer) terminalContainer.classList.add('hidden');
    bioContainer.classList.remove('hidden');
    body.classList.remove('intro-active');
    body.classList.add('motion-enabled');
    window.scrollTo(0, 0);
    bioContainer.focus({ preventScroll: true });

    requestAnimationFrame(() => {
      bioContainer.classList.add('visible');
      setupSectionReveals();
      setupScrollSpy();
      updateScrollProgress();
      revealInViewport();
    });

    setTimeout(() => {
      if (state.unlocked) {
        showToast('Field note: open a case file and try the learning loop.', 5200);
      }
    }, 18000);
  }

  function unlockPortfolio() {
    if (state.opening) return;
    state.opening = true;
    if (userInput) userInput.disabled = true;
    const delay = reducedMotion ? 80 : 360;
    const steps = [
      "You're goddamn right.",
      'Mounting /home/vembu ............ done',
      'Loading secure systems .......... done',
      'Starting curiosity engine ....... online'
    ];
    steps.forEach((message, index) => {
      setTimeout(() => appendTerminalLine(message), index * delay);
    });
    setTimeout(() => {
      if (!terminalContainer || reducedMotion) {
        showPortfolio();
        return;
      }
      let finished = false;
      const finish = (event) => {
        if (event && (event.target !== terminalContainer || event.propertyName !== 'opacity')) return;
        if (finished) return;
        finished = true;
        clearTimeout(fallback);
        terminalContainer.removeEventListener('transitionend', finish);
        showPortfolio();
      };
      const fallback = setTimeout(finish, 750);
      terminalContainer.addEventListener('transitionend', finish);
      terminalContainer.classList.add('fade-out');
    }, steps.length * delay + 180);
  }

  if (terminalForm && userInput && terminalOutput) {
    const walterIcon = 'resources/heisenberg_icon_color_square.png';
    const userIcon = 'resources/person_icon_color.png';
    const terminalEcho = $('#terminalEcho');
    const terminalReplies = {
      walter: 'I am the one who knocks.',
      heisenberg: 'Say my name.',
      jesse: 'Yo, yo, yo! 1-4-8, 3 to the 3 to the 6 to the 9, representing the ABQ. What up, biatch? Leave it at the tone!',
      gus: 'I hide in plain sight, same as you.'
    };
    const terminalCommands = ['vembu karthick', 'walter', 'heisenberg', 'jesse', 'gus', 'clear'];

    let failedAttempts = 0;
    let idleHintTimer = 0;
    let idleHintShown = false;

    function syncTerminalEcho() {
      if (terminalEcho) terminalEcho.textContent = userInput.value;
    }

    function armIdleHint() {
      clearTimeout(idleHintTimer);
      if (idleHintShown || state.opening || state.unlocked) return;
      idleHintTimer = setTimeout(() => {
        if (idleHintShown || state.opening || state.unlocked) return;
        idleHintShown = true;
        appendTerminalLine('Need the key? Type help.', 'text muted-line', walterIcon);
      }, 14000);
    }

    function appendTerminalCommands() {
      const line = document.createElement('div');
      const image = document.createElement('img');
      const wrap = document.createElement('div');
      const label = document.createElement('span');
      const chips = document.createElement('div');
      line.className = 'line line-new';
      image.src = walterIcon;
      image.alt = '';
      image.className = 'icon';
      wrap.className = 'terminal-commands';
      label.className = 'terminal-commands-label';
      label.textContent = 'Choose a name:';
      chips.className = 'terminal-chips';

      terminalCommands.forEach((command) => {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'terminal-chip';
        chip.dataset.command = command;
        chip.textContent = command;
        chip.addEventListener('click', () => {
          if (state.opening) return;
          appendTerminalLine(command, 'text-input-history', userIcon);
          executeTerminalCommand(command);
          if (!state.opening) userInput.focus({ preventScroll: true });
        });
        chips.appendChild(chip);
      });

      wrap.append(label, chips);
      line.append(image, wrap);
      terminalOutput.insertBefore(line, terminalForm);
      terminalOutput.scrollTop = terminalOutput.scrollHeight;
    }

    function executeTerminalCommand(raw) {
      const command = raw.trim().toLowerCase().replace(/\s+/g, ' ');
      if (!command) return;
      armIdleHint();

      if (command === 'vembu karthick') {
        clearTimeout(idleHintTimer);
        unlockPortfolio();
      } else if (command === 'help') {
        failedAttempts = 0;
        appendTerminalCommands();
      } else if (command === 'clear') {
        window.location.reload();
      } else if (Object.prototype.hasOwnProperty.call(terminalReplies, command)) {
        failedAttempts = 0;
        appendTerminalLine(terminalReplies[command], 'text', walterIcon);
      } else {
        failedAttempts += 1;
        const response = command.length > 18 ? 'You sure about that?' : 'You sure?';
        appendTerminalLine(response, 'terminal-error', walterIcon);
        if (failedAttempts === 2) {
          appendTerminalLine('Stuck? Type help.', 'text muted-line', walterIcon);
        } else if (failedAttempts === 4) {
          appendTerminalLine('Help shows every name this terminal answers to.', 'text muted-line', walterIcon);
        }
      }
    }

    userInput.addEventListener('input', syncTerminalEcho);
    terminalForm.addEventListener('submit', (event) => {
      event.preventDefault();
      if (state.opening) return;
      const raw = userInput.value;
      userInput.value = '';
      syncTerminalEcho();
      if (!raw.trim()) return;
      appendTerminalLine(raw, 'text-input-history', userIcon);
      executeTerminalCommand(raw);
    });

    armIdleHint();

    terminalContainer.addEventListener('click', (event) => {
      if (!event.target.closest('a, button, input, select, textarea') && !userInput.disabled) {
        userInput.focus({ preventScroll: true });
      }
    });

    body.classList.add('motion-enabled');
    if (finePointer && !reducedMotion) userInput.focus({ preventScroll: true });
  }

  // --- Scroll progress, navigation and section reveals -----------------------
  function updateScrollProgress() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    document.documentElement.style.setProperty('--progress', ratio.toFixed(4));
  }

  let scrollQueued = false;
  function scheduleScrollWork() {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(() => {
      scrollQueued = false;
      updateScrollProgress();
      if (state.unlocked) updateCurrentSection();
    });
  }
  window.addEventListener('scroll', scheduleScrollWork, { passive: true });
  window.addEventListener('resize', scheduleScrollWork, { passive: true });

  function updateCurrentSection() {
    const marker = window.scrollY + window.innerHeight * 0.32;
    let current = 'home';
    sectionIds.forEach((id) => {
      const section = document.getElementById(id);
      if (!section) return;
      const top = section.getBoundingClientRect().top + window.scrollY;
      if (top <= marker) current = id;
    });
    if (current === state.currentSection) return;
    state.currentSection = current;
    $$('[data-nav]').forEach((link) => {
      if (link.classList.contains('section-nav') || !link.matches('.section-nav a')) return;
      if (link.dataset.nav === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
      link.classList.toggle('active', link.dataset.nav === current);
    });
    const label = $('#currentSection');
    if (label) label.textContent = current;
  }

  function setupScrollSpy() {
    if (sectionObserver || !('IntersectionObserver' in window)) return;
    sectionObserver = new IntersectionObserver(() => updateCurrentSection(), { threshold: [0, 0.2, 0.6] });
    sectionIds.forEach((id) => {
      const section = document.getElementById(id);
      if (section) sectionObserver.observe(section);
    });
  }

  function scrollToSection(id) {
    const section = document.getElementById(id);
    if (!section) return;
    section.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    state.currentSection = id;
    $$('.section-nav a').forEach((link) => {
      const active = link.dataset.nav === id;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    const label = $('#currentSection');
    if (label) label.textContent = id;
  }

  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[data-nav]');
    if (!link || !state.unlocked) return;
    event.preventDefault();
    scrollToSection(link.dataset.nav);
  });

  const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%/\\';

  function scrambleText(element) {
    if (!element || element.dataset.scrambled === '1' || reducedMotion) return;
    element.dataset.scrambled = '1';
    const word = element.textContent.trim();
    if (!word) return;
    const width = element.getBoundingClientRect().width;
    element.style.minWidth = `${width}px`;
    element.setAttribute('aria-label', word);
    const started = performance.now();
    const duration = 600;
    const frame = (now) => {
      const progress = Math.min(1, (now - started) / duration);
      const settled = Math.floor(progress * word.length);
      let output = '';
      for (let i = 0; i < word.length; i += 1) {
        output += i < settled || word[i] === ' '
          ? word[i]
          : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      }
      element.textContent = output;
      if (progress < 1) requestAnimationFrame(frame);
      else {
        element.textContent = word;
        element.style.minWidth = '';
        element.removeAttribute('aria-label');
      }
    };
    requestAnimationFrame(frame);
  }

  function animateCount(node) {
    if (!node || node.dataset.counted === '1') return;
    node.dataset.counted = '1';
    const target = Number(node.dataset.count);
    const suffix = node.dataset.suffix || '';
    if (!Number.isFinite(target)) return;
    if (reducedMotion) {
      node.textContent = `${target}${suffix}`;
      return;
    }
    const started = performance.now();
    const tick = (now) => {
      const progress = Math.min(1, (now - started) / 1100);
      const eased = 1 - Math.pow(1 - progress, 3);
      node.textContent = `${Math.round(target * eased)}${suffix}`;
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function onSectionRevealed(section) {
    const heading = $('.section-heading h2', section);
    if (heading) scrambleText(heading);
    if (section.id === 'home') $$('.stat-value[data-count]', section).forEach(animateCount);
  }

  function revealInViewport() {
    const height = window.innerHeight || document.documentElement.clientHeight;
    $$('.portfolio-section.reveal:not(.in-view)').forEach((section) => {
      const box = section.getBoundingClientRect();
      if (box.top < height * 0.92 && box.bottom > 0) {
        section.classList.add('in-view');
        onSectionRevealed(section);
      }
    });
  }

  function setupSectionReveals() {
    const sections = $$('.portfolio-section');
    if (reducedMotion || !('IntersectionObserver' in window)) {
      sections.forEach((section) => {
        section.classList.add('reveal', 'in-view');
        onSectionRevealed(section);
      });
      return;
    }
    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in-view');
        onSectionRevealed(entry.target);
        revealObserver.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -7% 0px', threshold: 0.08 });

    sections.forEach((section) => {
      section.classList.add('reveal');
      revealObserver.observe(section);
    });
  }

  // Pointer lamp and small click reactions.
  if (bioContainer && finePointer && !reducedMotion) {
    bioContainer.addEventListener('pointermove', (event) => {
      const box = bioContainer.getBoundingClientRect();
      bioContainer.style.setProperty('--mx', `${event.clientX - box.left}px`);
      bioContainer.style.setProperty('--my', `${event.clientY - box.top}px`);
    }, { passive: true });

    bioContainer.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || event.target.closest('a, button, input, select, textarea, summary')) return;
      burst(event.clientX, event.clientY, 5);
    });
  }

  // --- Experience tabs -------------------------------------------------------
  const jobTabs = $$('.experience-tabs [role="tab"]');

  function activateJob(tab, moveFocus = false) {
    if (!tab) return;
    jobTabs.forEach((candidate) => {
      const selected = candidate === tab;
      candidate.setAttribute('aria-selected', String(selected));
      candidate.tabIndex = selected ? 0 : -1;
      const panel = document.getElementById(candidate.getAttribute('aria-controls'));
      if (panel) panel.hidden = !selected;
    });
    if (moveFocus) tab.focus();
    const panel = document.getElementById(tab.getAttribute('aria-controls'));
    if (panel && !reducedMotion && panel.animate) {
      panel.animate([
        { opacity: 0, transform: 'translateY(7px)' },
        { opacity: 1, transform: 'translateY(0)' }
      ], { duration: 300, easing: 'ease-out' });
    }
    $$('.domain-chip').forEach((chip) => {
      chip.classList.toggle('active', chip.dataset.domainTarget === tab.id);
    });
  }

  $$('.domain-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const tab = document.getElementById(chip.dataset.domainTarget);
      if (tab) activateJob(tab, true);
    });
  });

  jobTabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activateJob(tab));
    tab.addEventListener('keydown', (event) => {
      let next = index;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % jobTabs.length;
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + jobTabs.length) % jobTabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = jobTabs.length - 1;
      else return;
      event.preventDefault();
      activateJob(jobTabs[next], true);
    });
  });

  // --- Skill inspector and secret stack combination --------------------------
  function inspectSkill(token) {
    const name = $('#skillName');
    const description = $('#skillDescription');
    const command = $('#skillCommand');
    if (name) name.textContent = token.dataset.skill;
    if (description) description.textContent = token.dataset.description;
    if (command) command.textContent = `$ stack --inspect ${token.dataset.skill.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    $$('.skill-token').forEach((item) => item.classList.toggle('inspecting', item === token));
  }

  $$('.skill-token').forEach((token) => {
    token.setAttribute('aria-pressed', 'false');
    token.addEventListener('mouseenter', () => inspectSkill(token));
    token.addEventListener('focus', () => inspectSkill(token));
    token.addEventListener('click', () => {
      inspectSkill(token);
      token.setAttribute('aria-pressed', 'true');
      burstFrom(token, 4);
    });
  });

  $$('[data-filter]').forEach((button) => {
    button.addEventListener('click', () => {
      const filter = button.dataset.filter;
      $$('[data-filter]').forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
      $$('.skill-token').forEach((token) => {
        token.hidden = filter !== 'all' && token.dataset.category !== filter;
      });
    });
  });

  // --- Project filtering, tilt and case files --------------------------------
  $$('[data-project-filter]').forEach((button) => {
    button.addEventListener('click', () => {
      const filter = button.dataset.projectFilter;
      $$('[data-project-filter]').forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
      $$('.project-card').forEach((card, index) => {
        const categories = card.dataset.category.split(' ');
        const show = filter === 'all' || categories.includes(filter);
        card.hidden = !show;
        if (show && !reducedMotion && card.animate) {
          card.animate([
            { opacity: 0, transform: 'translateY(10px) scale(0.98)' },
            { opacity: 1, transform: 'translateY(0) scale(1)' }
          ], { duration: 320, delay: Math.min(index, 4) * 45, easing: 'ease-out' });
        }
      });
    });
  });

  if (finePointer && !reducedMotion) {
    $$('.project-card').forEach((card) => {
      card.addEventListener('pointermove', (event) => {
        if (card.hidden) return;
        const box = card.getBoundingClientRect();
        const px = (event.clientX - box.left) / box.width;
        const py = (event.clientY - box.top) / box.height;
        card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
        card.style.transform = `perspective(760px) rotateX(${((0.5 - py) * 4).toFixed(2)}deg) rotateY(${((px - 0.5) * 5).toFixed(2)}deg) translateY(-3px)`;
      }, { passive: true });
      card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    });
  }

  function openDialog(dialog) {
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  }

  function closeDialog(dialog) {
    if (!dialog) return;
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
  }

  $$('.project-card').forEach((card) => {
    const openButton = $('.case-open', card);
    if (!openButton) return;
    openButton.addEventListener('click', () => {
      const template = document.getElementById(card.dataset.template);
      const content = $('#projectDialogContent');
      if (!template || !content) return;
      content.replaceChildren(template.content.cloneNode(true));
      openDialog(projectDialog);
      burstFrom(openButton, 7);
    });
  });

  $$('[data-close-dialog]').forEach((button) => {
    button.addEventListener('click', () => closeDialog(document.getElementById(button.dataset.closeDialog)));
  });

  $$('dialog').forEach((dialog) => {
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      const inside = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
      if (!inside) closeDialog(dialog);
    });
  });

  // --- Education loop --------------------------------------------------------
  $$('[data-loop]').forEach((button) => {
    button.addEventListener('click', () => {
      $$('[data-loop]').forEach((item) => item.classList.toggle('active', item === button));
      const readout = $('#loopReadout');
      if (readout) readout.textContent = button.dataset.loop;
      burstFrom(button, 5);
    });
  });

  // --- Portrait and other small surprises -----------------------------------
  function temporaryBodyClass(className, duration = 3600) {
    body.classList.remove(className);
    void body.offsetWidth;
    body.classList.add(className);
    setTimeout(() => body.classList.remove(className), duration);
  }

  function portraitSurprise() {
    state.portraitClicks += 1;
    const mode = (state.portraitClicks - 1) % 4;
    if (mode === 0) {
      activateOverdrive(3800, false);
      showToast('You found the reactor switch.');
    } else if (mode === 1) {
      temporaryBodyClass('blueprint', 4200);
      showToast('Blueprint mode. The system has layers.');
    } else if (mode === 2) {
      temporaryBodyClass('glitching', 700);
      showToast('Visual glitch contained. Probably.');
    } else {
      temporaryBodyClass('zero-g', 4200);
      showToast('Zero-g deployed to selected interface components.');
    }
    burstFrom(portrait, 16);
    if (state.portraitClicks === 10) showToast('Ten clicks. The portrait is now slightly concerned.', 4000);
  }

  if (portrait) portrait.addEventListener('click', portraitSurprise);

  const nameBanner = $('#nameBanner');
  if (nameBanner) {
    nameBanner.addEventListener('dblclick', () => {
      temporaryBodyClass('glitching', 800);
      const messages = [
        'Secure by design. Curious by default.',
        'There is no cloud. Just someone else\'s computer.',
        'The happy path is only the beginning.'
      ];
      const message = messages[Math.floor(Math.random() * messages.length)];
      showToast('Banner decrypted.');
    });
  }

  function shipIt() {
    activateOverdrive(5500, false);
    showToast('SHIP IT. Curiosity deployed.', 4000);
    for (let i = 0; i < 5; i += 1) {
      setTimeout(() => burst(Math.random() * window.innerWidth, 80 + Math.random() * window.innerHeight * 0.5, 10), i * 100);
    }
  }

  const doNotPress = $('#doNotPress');
  if (doNotPress) {
    doNotPress.addEventListener('click', () => {
      if (typeof window.vkHaunt === 'function') {
        window.vkHaunt();
      } else {
        temporaryBodyClass('forbidden', 1800);
        showToast('You were explicitly told not to do that.', 3600);
      }
    });
  }

  // --- Copy, print and local clock ------------------------------------------
  async function copyEmail() {
    const email = 't.vembukarthick@gmail.com';
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(email);
      } else {
        const field = document.createElement('textarea');
        field.value = email;
        field.setAttribute('readonly', '');
        field.style.position = 'fixed';
        field.style.opacity = '0';
        body.appendChild(field);
        field.select();
        const copied = document.execCommand('copy');
        field.remove();
        if (!copied) throw new Error('Copy failed');
      }
      showToast('Email copied. Channel ready.');
      burstFrom($('#copyEmail'), 8);
    } catch (error) {
      showToast(`Copy unavailable. Email: ${email}`, 5000);
    }
  }

  const copyButton = $('#copyEmail');
  if (copyButton) copyButton.addEventListener('click', copyEmail);
  function updateClock() {
    const clock = $('#localTime');
    if (!clock) return;
    try {
      clock.textContent = `${new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
      }).format(new Date())} IST`;
    } catch (error) {
      clock.textContent = 'Asia/Kolkata';
    }
  }
  updateClock();
  setInterval(updateClock, 1000);

  // --- Quick-jump command palette -------------------------------------------
  const commandSearch = $('#commandSearch');
  const commandItems = $$('.command-item');
  const commandEmpty = $('#commandEmpty');

  function filterCommands() {
    if (!commandSearch) return;
    const query = commandSearch.value.trim().toLowerCase();
    let visible = 0;
    commandItems.forEach((item) => {
      const haystack = `${item.textContent} ${item.dataset.search || ''}`.toLowerCase();
      item.hidden = !haystack.includes(query);
      if (!item.hidden) visible += 1;
    });
    if (commandEmpty) commandEmpty.hidden = visible !== 0;
  }

  function openCommand() {
    if (!state.unlocked) return;
    if (commandSearch) commandSearch.value = '';
    filterCommands();
    openDialog(commandDialog);
    setTimeout(() => commandSearch && commandSearch.focus(), 40);
  }

  const commandOpen = $('#commandOpen');
  if (commandOpen) commandOpen.addEventListener('click', openCommand);
  if (commandSearch) {
    commandSearch.addEventListener('input', filterCommands);
    commandSearch.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        const first = commandItems.find((item) => !item.hidden);
        if (first) first.focus();
      } else if (event.key === 'Enter') {
        const first = commandItems.find((item) => !item.hidden);
        if (first) {
          event.preventDefault();
          first.click();
        }
      }
    });
  }

  const commandList = $('#commandList');
  if (commandList) {
    commandList.addEventListener('keydown', (event) => {
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
      const visible = commandItems.filter((item) => !item.hidden);
      const current = visible.indexOf(document.activeElement);
      if (!visible.length) return;
      event.preventDefault();
      let next = current;
      if (event.key === 'ArrowDown') next = (current + 1 + visible.length) % visible.length;
      if (event.key === 'ArrowUp') next = (current - 1 + visible.length) % visible.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = visible.length - 1;
      visible[next].focus();
    });

    commandList.addEventListener('click', (event) => {
      const item = event.target.closest('.command-item');
      if (!item) return;
      if (item.dataset.go) {
        closeDialog(commandDialog);
        setTimeout(() => scrollToSection(item.dataset.go), 60);
      } else if (item.dataset.action === 'overdrive') {
        closeDialog(commandDialog);
        toggleOverdrive();
      } else if (item.dataset.action === 'copy') {
        closeDialog(commandDialog);
        copyEmail();
      }
    });
  }

  // --- Keyboard exploration --------------------------------------------------
  const konami = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let konamiIndex = 0;
  let typed = '';

  document.addEventListener('keydown', (event) => {
    const target = event.target;
    const inField = target && typeof target.closest === 'function'
      ? target.closest('input, textarea, select, [contenteditable="true"]')
      : false;

    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (commandDialog && commandDialog.open) closeDialog(commandDialog);
      else openCommand();
      return;
    }

    if (!state.unlocked || inField || (commandDialog && commandDialog.open)) return;

    if (!event.metaKey && !event.ctrlKey && !event.altKey && /^[1-7]$/.test(event.key)) {
      event.preventDefault();
      scrollToSection(sectionIds[Number(event.key) - 1]);
      return;
    }

    if (!event.metaKey && !event.ctrlKey && !event.altKey && event.key.toLowerCase() === 'o') {
      event.preventDefault();
      toggleOverdrive();
      return;
    }

    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    konamiIndex = key === konami[konamiIndex] ? konamiIndex + 1 : (key === konami[0] ? 1 : 0);
    if (konamiIndex === konami.length) {
      konamiIndex = 0;
      activateOverdrive(0);
      temporaryBodyClass('konami-shift', 5000);
      showToast('Konami accepted. Unlimited continues—within reason.', 4200);
    }

    if (event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
      typed = `${typed}${event.key.toLowerCase()}`.slice(-6);
      if (typed === 'shipit') {
        typed = '';
        shipIt();
      }
    }
  });

  // Native dialog Esc handling is enough; this also resets the command search.
  if (commandDialog) commandDialog.addEventListener('close', () => {
    if (commandSearch) commandSearch.value = '';
    filterCommands();
  });

  // Public surface for the enhancement layer.
  window.vkPortfolio = {
    state,
    sectionIds,
    reducedMotion,
    finePointer,
    showToast,
    burst,
    burstFrom,
    activateOverdrive,
    toggleOverdrive,
    temporaryBodyClass,
    scrollToSection,
    portraitSurprise,
    shipIt,
    openCommand
  };

  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || '');
  const shortcut = $('#commandShortcut');
  if (shortcut && !isMac) shortcut.textContent = 'Ctrl K';

  updateScrollProgress();

  // A note for people who inspect the console.
  console.log(
    '%c VK %c The front door has one key. Inside, try the portrait, the Konami code, or type "shipit".',
    'background:#a5d5a0;color:#061008;padding:2px 6px;border-radius:3px;font-weight:bold',
    'color:#6fe0f2'
  );
});