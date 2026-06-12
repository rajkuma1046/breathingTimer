/* ============================================================
   BREATHETIMER — app.js v5.0
   3 Color Modes • Starfield Canvas • Rebuilt ON/OFF Toggles
   Fullscreen • Share • Bell • Circle Click • FAQ Accordion
   ============================================================ */

// ---- State: Color Modes ----
const COLOR_MODES = ['cosmos', 'aurora', 'sunrise'];
const MODE_LABELS = { cosmos: '🌌', aurora: '🌊', sunrise: '☀️' };
const MODE_NAMES  = { cosmos: 'Cosmos', aurora: 'Aurora', sunrise: 'Sunrise' };

// ---- DOM: Root & Meta ----
const htmlEl   = document.documentElement;
const themeMeta = document.getElementById('theme-color-meta');

// ---- DOM: Header Buttons ----
const animBtn        = document.getElementById('anim-btn');
const fullscreenBtn  = document.getElementById('fullscreen-btn');
const fsExpandIcon   = document.getElementById('fs-expand-icon');
const fsCollapseIcon = document.getElementById('fs-collapse-icon');
const shareBtn       = document.getElementById('share-btn');
const bellBtn        = document.getElementById('bell-btn');
const bellOffIcon    = document.getElementById('bell-off-icon');
const bellOnIcon     = document.getElementById('bell-on-icon');
const statsBtn       = document.getElementById('stats-btn');
const colorModeBtn   = document.getElementById('color-mode-btn');
const modeBadge      = document.getElementById('mode-badge');

// ---- DOM: Stats Modal ----
const statsModal        = document.getElementById('stats-modal');
const closeStatsBtn     = document.getElementById('close-stats');
const statTotalSessions = document.getElementById('stat-total-sessions');
const statTotalMinutes  = document.getElementById('stat-total-minutes');
const historyList       = document.getElementById('history-list');

// ---- DOM: Config ----
const presetSelect       = document.getElementById('preset-select');
const customRatioGroup   = document.getElementById('custom-ratio-group');
const goalRadios         = document.querySelectorAll('input[name="goal-type"]');
const goalInputContainer = document.getElementById('goal-input-container');

// ---- DOM: Voice Sliders ----
const voiceVolumeSlider = document.getElementById('voice-volume');
const voiceRateSlider   = document.getElementById('voice-rate');
const voicePitchSlider  = document.getElementById('voice-pitch');
const volumeValSpan     = document.getElementById('volume-val');
const rateValSpan       = document.getElementById('rate-val');
const pitchValSpan      = document.getElementById('pitch-val');

// ---- DOM: ON/OFF Buttons (new design) ----
const voiceToggleBtn = document.getElementById('voice-toggle');
const soundToggleBtn = document.getElementById('sound-toggle');

// ---- DOM: Timer ----
const startBtn        = document.getElementById('start-btn');
const stopBtn         = document.getElementById('stop-btn');
const sosBtn          = document.getElementById('sos-btn');
const timerContainer  = document.getElementById('timer-wrapper');
const circle          = document.getElementById('breathing-circle');
const phaseText       = document.getElementById('phase-text');
const countdownText   = document.getElementById('countdown-text');
const instructionText = document.getElementById('instruction-text');
const roundTracker    = document.getElementById('round-tracker');
const timeTracker     = document.getElementById('time-tracker');

// ---- Timer State ----
let isRunning       = false;
let isPreparing     = false;
let prepSeconds     = 3;
let isSOS           = false;
let currentPhaseIndex = 0;
let timeRemainingInPhase = 0;
let currentRound    = 1;
let totalTimeElapsed = 0;
let timerInterval;
let audioCtx;
let notificationsEnabled = false;

// ---- Breathing Presets ----
const PRESETS = {
  box: { phases: [
    { name: 'INHALE', type: 'in',   duration: 4 },
    { name: 'HOLD',   type: 'hold', duration: 4 },
    { name: 'EXHALE', type: 'out',  duration: 4 },
    { name: 'HOLD',   type: 'hold', duration: 4 }
  ]},
  relax: { phases: [
    { name: 'INHALE', type: 'in',   duration: 4 },
    { name: 'HOLD',   type: 'hold', duration: 7 },
    { name: 'EXHALE', type: 'out',  duration: 8 }
  ]},
  calm: { phases: [
    { name: 'INHALE', type: 'in',   duration: 5 },
    { name: 'HOLD',   type: 'hold', duration: 20 },
    { name: 'EXHALE', type: 'out',  duration: 10 }
  ]},
  anulom: { phases: [
    { name: 'LEFT INHALE',  type: 'in',   duration: 4,  instruction: 'Close right nostril, inhale left' },
    { name: 'HOLD',         type: 'hold', duration: 16, instruction: 'Close both nostrils' },
    { name: 'RIGHT EXHALE', type: 'out',  duration: 8,  instruction: 'Open right nostril, exhale' },
    { name: 'RIGHT INHALE', type: 'in',   duration: 4,  instruction: 'Inhale right nostril' },
    { name: 'HOLD',         type: 'hold', duration: 16, instruction: 'Close both nostrils' },
    { name: 'LEFT EXHALE',  type: 'out',  duration: 8,  instruction: 'Open left nostril, exhale' }
  ]}
};

let currentConfig = {
  phases:       [...PRESETS.box.phases],
  goalType:     'infinite',
  goalValue:    5,
  voiceEnabled: true,
  soundEnabled: true,
  voiceVolume:  0.8,
  voiceRate:    0.9,
  voicePitch:   0.9
};

/* ============================================================
   STARFIELD CANVAS
============================================================ */
let starAnimFrame;
let starAnimRunning = true;

function initStarfield() {
  const canvas = document.getElementById('starfield');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let W, H, stars = [];
  const N = 75; // Reduced particle count for better performance

  // Pre-render star sprites for different color modes
  const starSprites = {};
  function createStarSprite(color) {
    const sCanvas = document.createElement('canvas');
    sCanvas.width = 32;
    sCanvas.height = 32;
    const sCtx = sCanvas.getContext('2d');
    
    // Draw beautiful radial glow
    const grad = sCtx.createRadialGradient(16, 16, 1.2, 16, 16, 15);
    grad.addColorStop(0, `rgba(${color}, 1)`);
    grad.addColorStop(0.12, `rgba(${color}, 0.95)`);
    grad.addColorStop(0.35, `rgba(${color}, 0.28)`);
    grad.addColorStop(1, `rgba(${color}, 0)`);
    
    sCtx.fillStyle = grad;
    sCtx.beginPath();
    sCtx.arc(16, 16, 16, 0, Math.PI * 2);
    sCtx.fill();
    return sCanvas;
  }

  starSprites.cosmos  = createStarSprite('220,200,255');
  starSprites.sunrise = createStarSprite('100,80,200');
  starSprites.aurora  = createStarSprite('255,255,255');

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
    buildStars();
  }

  function buildStars() {
    stars = Array.from({ length: N }, () => ({
      x:     Math.random() * W,
      y:     Math.random() * H,
      r:     Math.random() * 2.2 + 0.6,
      base:  Math.random() * 0.6 + 0.2,
      speed: Math.random() * 0.02 + 0.008,
      phase: Math.random() * Math.PI * 2,
      vx:    (Math.random() - 0.5) * 0.22,
      vy:    (Math.random() - 0.5) * 0.22
    }));
  }

  function draw(ts) {
    const t = ts / 1000;
    ctx.clearRect(0, 0, W, H);

    const mode      = htmlEl.getAttribute('data-colormode') || 'cosmos';
    const isPaused  = document.body.classList.contains('anim-paused');
    const alpha_max = mode === 'sunrise' ? 0.18 : (mode === 'cosmos' ? 0.75 : 0.5);
    const sprite    = starSprites[mode] || starSprites.aurora;

    stars.forEach(s => {
      // Drift star position
      if (!isPaused && starAnimRunning) {
        s.x += s.vx;
        s.y += s.vy;
        if (s.x < 0) s.x = W;
        if (s.x > W) s.x = 0;
        if (s.y < 0) s.y = H;
        if (s.y > H) s.y = 0;
      }

      const a = s.base * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase)) * alpha_max;
      
      // Paint pre-rendered sprite using GPU hardware-acceleration
      ctx.globalAlpha = a;
      const size = s.r * 6.5;
      ctx.drawImage(sprite, s.x - size / 2, s.y - size / 2, size, size);
    });

    ctx.globalAlpha = 1.0; // Reset alpha

    if (!isPaused && starAnimRunning) {
      starAnimFrame = requestAnimationFrame(draw);
    }
  }

  function start() {
    starAnimRunning = true;
    if (starAnimFrame) cancelAnimationFrame(starAnimFrame);
    starAnimFrame = requestAnimationFrame(draw);
  }

  function pause() {
    starAnimRunning = false;
    cancelAnimationFrame(starAnimFrame);
    ctx.clearRect(0, 0, W, H);
  }

  resize();
  window.addEventListener('resize', resize);
  start();

  // Expose for anim toggle
  window._starfieldStart = start;
  window._starfieldPause = pause;
}

/* ============================================================
   COLOR MODE (3-way cycle)
============================================================ */
function getCurrentMode() {
  return htmlEl.getAttribute('data-colormode') || 'cosmos';
}

function setColorMode(mode) {
  htmlEl.setAttribute('data-colormode', mode);
  localStorage.setItem('prana_colormode', mode);

  // Update meta theme-color
  const metas = { cosmos: '#0f0326', aurora: '#05091a', sunrise: '#ffecd2' };
  if (themeMeta) themeMeta.setAttribute('content', metas[mode] || metas.aurora);

  // Update color mode button badge
  if (modeBadge) modeBadge.textContent = MODE_LABELS[mode];
  if (colorModeBtn) {
    colorModeBtn.setAttribute('aria-label', `Color mode: ${MODE_NAMES[mode]} — click to change`);
    const label = colorModeBtn.querySelector('.btn-label');
    if (label) label.textContent = MODE_NAMES[mode];
  }
}

function cycleColorMode() {
  const cur  = getCurrentMode();
  const idx  = COLOR_MODES.indexOf(cur);
  const next = COLOR_MODES[(idx + 1) % COLOR_MODES.length];
  setColorMode(next);
  showToast(`${MODE_LABELS[next]} ${MODE_NAMES[next]} mode`);
}

/* ============================================================
   ANIMATION TOGGLE
============================================================ */
function toggleAnimation() {
  const paused = document.body.classList.toggle('anim-paused');
  if (animBtn) animBtn.classList.toggle('active', paused);
  localStorage.setItem('prana_anim_paused', paused);

  if (paused) {
    if (window._starfieldPause) window._starfieldPause();
    showToast('⏸ Background animation paused');
  } else {
    if (window._starfieldStart) window._starfieldStart();
    showToast('▶ Background animation playing');
  }
}

/* ============================================================
   FULLSCREEN
============================================================ */
function toggleFullscreen() {
  const enter = document.documentElement.requestFullscreen
    || document.documentElement.webkitRequestFullscreen;
  const exit = document.exitFullscreen || document.webkitExitFullscreen;

  if (!document.fullscreenElement && !document.webkitFullscreenElement) {
    enter.call(document.documentElement).catch(() =>
      showToast('Fullscreen not available here.')
    );
  } else {
    exit.call(document).catch(() => {});
  }
}

function updateFullscreenUI() {
  const isFS = !!(document.fullscreenElement || document.webkitFullscreenElement);
  if (fsExpandIcon)  fsExpandIcon.style.display  = isFS ? 'none'  : 'block';
  if (fsCollapseIcon) fsCollapseIcon.style.display = isFS ? 'block' : 'none';
  if (fullscreenBtn) fullscreenBtn.classList.toggle('active', isFS);
}

/* ============================================================
   SHARE
============================================================ */
async function shareApp() {
  const shareData = {
    title: 'BreathingTimer – Free Online Breathing & Pranayama Timer',
    text:  'Try this free breathing timer for Box Breathing, Nadi Shodhan & more!',
    url:   'https://breathingtimer.online/'
  };
  try {
    if (navigator.share) {
      await navigator.share(shareData);
    } else throw new Error('no share api');
  } catch (err) {
    if (err.name === 'AbortError') return;
    try {
      await navigator.clipboard.writeText(shareData.url);
      showToast('📋 Link copied to clipboard!');
    } catch { showToast('Share: ' + shareData.url, 5000); }
  }
}

/* ============================================================
   BELL / NOTIFICATIONS
============================================================ */
async function toggleNotifications() {
  if (!('Notification' in window)) {
    showToast('Notifications not supported in this browser.');
    return;
  }
  if (notificationsEnabled) {
    notificationsEnabled = false;
    localStorage.setItem('prana_notifications', 'false');
    if (bellBtn)     bellBtn.classList.remove('bell-active');
    if (bellOffIcon) bellOffIcon.style.display = 'block';
    if (bellOnIcon)  bellOnIcon.style.display  = 'none';
    showToast('🔕 Notifications disabled.');
    return;
  }
  const perm = await Notification.requestPermission();
  if (perm === 'granted') {
    notificationsEnabled = true;
    localStorage.setItem('prana_notifications', 'true');
    if (bellBtn)     bellBtn.classList.add('bell-active');
    if (bellOffIcon) bellOffIcon.style.display = 'none';
    if (bellOnIcon)  bellOnIcon.style.display  = 'block';
    showToast('🔔 Notifications enabled!');
    new Notification('BreathingTimer 🌬️', { body: "You'll be notified when sessions end.", icon: './favicon.png' });
  } else {
    showToast('Notification permission denied.');
  }
}

function fireSessionNotification() {
  if (notificationsEnabled && Notification.permission === 'granted') {
    new Notification('BreathingTimer 🌬️ Done!', {
      body: 'Your breathing session is complete. Well done! 🧘',
      icon: './favicon.png'
    });
  }
}

/* ============================================================
   TOAST
============================================================ */
let toastTimeout;
function showToast(msg, duration = 3000) {
  const toast    = document.getElementById('share-toast');
  const toastMsg = document.getElementById('share-toast-msg');
  if (!toast || !toastMsg) return;
  clearTimeout(toastTimeout);
  toastMsg.textContent = msg;
  toast.hidden = false;
  toastTimeout = setTimeout(() => { toast.hidden = true; }, duration);
}

/* ============================================================
   ON/OFF TOGGLE BUTTONS (new pill design)
============================================================ */
function initOnOffBtn(btn, defaultOn = true) {
  if (!btn) return;
  // Set initial state from saved or default
  const savedState = btn.getAttribute('data-state') || (defaultOn ? 'on' : 'off');
  updateOnOffBtn(btn, savedState);

  btn.addEventListener('click', () => {
    const cur  = btn.getAttribute('data-state');
    const next = cur === 'on' ? 'off' : 'on';
    updateOnOffBtn(btn, next);
    applySettings();
  });
}

function updateOnOffBtn(btn, state) {
  btn.setAttribute('data-state', state);
  btn.setAttribute('aria-pressed', state === 'on' ? 'true' : 'false');
  const textEl = btn.querySelector('.onoff-text');
  if (textEl) textEl.textContent = state === 'on' ? 'ON' : 'OFF';
}

function getOnOffState(btn) {
  return btn ? btn.getAttribute('data-state') === 'on' : true;
}

/* ============================================================
   FAQ ACCORDION
============================================================ */
function initFAQAccordion() {
  document.querySelectorAll('.faq-question').forEach(btn => {
    btn.addEventListener('click', () => {
      const item   = btn.closest('.faq-item');
      const isOpen = item.classList.contains('open');
      item.classList.toggle('open', !isOpen);
      btn.setAttribute('aria-expanded', String(!isOpen));
    });
  });
}

/* ============================================================
   SEARCH BAR
============================================================ */
function initSearch() {
  const searchInput   = document.getElementById('site-search');
  const searchResults = document.getElementById('search-results');
  if (!searchInput || !searchResults) return;

  const searchToggleBtn = document.getElementById('search-toggle-btn');
  const searchOverlay   = document.getElementById('header-search-overlay');
  const closeSearchBtn  = document.getElementById('close-search-btn');

  const hideSearch = () => {
    if (searchOverlay) searchOverlay.classList.add('hidden');
    searchInput.value = '';
    searchResults.hidden = true;
  };

  if (searchToggleBtn && searchOverlay) {
    searchToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      searchOverlay.classList.remove('hidden');
      searchInput.focus();
    });
  }

  if (closeSearchBtn) {
    closeSearchBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      hideSearch();
    });
  }

  const faqIndex = [];
  document.querySelectorAll('.faq-item').forEach(item => {
    const qBtn  = item.querySelector('.faq-question');
    if (!qBtn) return;
    const qText = Array.from(qBtn.childNodes)
      .filter(n => n.nodeType === 3)
      .map(n => n.textContent.trim())
      .join('');
    const aText = item.querySelector('.faq-answer p')?.textContent?.trim() || '';
    if (qText) faqIndex.push({ question: qText, answer: aText, element: item });
  });

  searchInput.addEventListener('input', () => {
    const q = searchInput.value.trim().toLowerCase();
    if (!q || q.length < 2) { searchResults.hidden = true; return; }

    const matches = faqIndex.filter(f =>
      f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q)
    ).slice(0, 7);

    if (!matches.length) { searchResults.hidden = true; return; }

    searchResults.innerHTML = matches.map((m, i) =>
      `<div class="search-result-item" data-i="${i}" tabindex="0" role="option">
        <span class="result-tag">FAQ</span>${m.question}
      </div>`
    ).join('');
    searchResults.hidden = false;

    searchResults.querySelectorAll('.search-result-item').forEach((el, i) => {
      const go = () => {
        const target = matches[i].element;
        target.classList.add('open');
        target.querySelector('.faq-question')?.setAttribute('aria-expanded', 'true');
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        hideSearch();
      };
      el.addEventListener('click',   go);
      el.addEventListener('keydown', e => e.key === 'Enter' && go());
    });
  });

  searchInput.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      hideSearch();
    }
  });

  document.addEventListener('click', e => {
    if (searchOverlay && !searchOverlay.contains(e.target) && (!searchToggleBtn || !searchToggleBtn.contains(e.target))) {
      hideSearch();
    }
  });
}

/* ============================================================
   UPDATE CUSTOM RATIO LABELS
============================================================ */
function updateCustomRatioLabels() {
  ['custom-inhale', 'custom-hold1', 'custom-exhale', 'custom-hold2'].forEach(id => {
    const input = document.getElementById(id);
    const label = document.getElementById(`${id}-val`);
    if (input && label) {
      label.textContent = `${input.value}s`;
    }
  });
}

/* ============================================================
   APPLY SETTINGS
============================================================ */
function applySettings() {
  const preset = presetSelect ? presetSelect.value : 'box';

  if (preset === 'custom') {
    const i  = parseInt(document.getElementById('custom-inhale')?.value) || 4;
    const h1 = parseInt(document.getElementById('custom-hold1')?.value)  || 0;
    const e  = parseInt(document.getElementById('custom-exhale')?.value) || 4;
    const h2 = parseInt(document.getElementById('custom-hold2')?.value)  || 0;
    currentConfig.phases = [{ name: 'INHALE', type: 'in', duration: i }];
    if (h1 > 0) currentConfig.phases.push({ name: 'HOLD', type: 'hold', duration: h1 });
    currentConfig.phases.push({ name: 'EXHALE', type: 'out', duration: e });
    if (h2 > 0) currentConfig.phases.push({ name: 'HOLD', type: 'hold', duration: h2 });
  } else if (PRESETS[preset]) {
    currentConfig.phases = [...PRESETS[preset].phases];
  }

  const goalType = document.querySelector('input[name="goal-type"]:checked')?.value || 'infinite';
  currentConfig.goalType = goalType;
  if (goalType !== 'infinite') {
    currentConfig.goalValue = parseInt(document.getElementById('goal-value')?.value) || 1;
  }

  // Read from new ON/OFF buttons
  currentConfig.voiceEnabled = getOnOffState(voiceToggleBtn);
  currentConfig.soundEnabled = getOnOffState(soundToggleBtn);

  if (voiceVolumeSlider) currentConfig.voiceVolume = parseFloat(voiceVolumeSlider.value) / 100;
  if (voiceRateSlider)   currentConfig.voiceRate   = parseFloat(voiceRateSlider.value);
  if (voicePitchSlider)  currentConfig.voicePitch  = parseFloat(voicePitchSlider.value);

  localStorage.setItem('prana_config', JSON.stringify(currentConfig));
  updateDisplayState();
}

function resetTimerState() {
  if (isRunning) stopTimer();
  currentRound     = 1;
  totalTimeElapsed = 0;
  updateDisplayState();
  if (circle) {
    circle.style.transition = 'none';
    circle.style.transform  = 'scale(1)';
    setTimeout(() => { if (circle) circle.style.transition = ''; }, 50);
  }
}

function updateDisplayState() {
  if (!isRunning) {
    if (phaseText)       phaseText.textContent       = 'READY';
    if (countdownText)   countdownText.textContent   = '--';
    if (instructionText) instructionText.textContent = 'Tap circle or press Start';
  }

  if (roundTracker) {
    if      (currentConfig.goalType === 'infinite') roundTracker.textContent = `Round ${currentRound} of ∞`;
    else if (currentConfig.goalType === 'rounds')   roundTracker.textContent = `Round ${currentRound} of ${currentConfig.goalValue}`;
    else                                            roundTracker.textContent = `Round ${currentRound}`;
  }

  if (timeTracker) {
    const mins = Math.floor(totalTimeElapsed / 60).toString().padStart(2, '0');
    const secs = (totalTimeElapsed % 60).toString().padStart(2, '0');
    if (currentConfig.goalType === 'time') {
      const gm = currentConfig.goalValue.toString().padStart(2, '0');
      timeTracker.textContent = `Session: ${mins}:${secs} / ${gm}:00`;
    } else {
      timeTracker.textContent = `Session: ${mins}:${secs}`;
    }
  }
}

/* ============================================================
   TIMER CORE
============================================================ */
function initAudio() {
  if (!audioCtx && currentConfig.soundEnabled) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  if (currentConfig.voiceEnabled && 'speechSynthesis' in window) {
    const u = new SpeechSynthesisUtterance('');
    u.volume = 0;
    window.speechSynthesis.speak(u);
  }
}

function startTimer() {
  if (isRunning) return;
  initAudio();
  isSOS = false; isRunning = true; isPreparing = true; prepSeconds = 3;

  if (startBtn) startBtn.disabled = true;
  if (sosBtn)   sosBtn.disabled   = true;
  if (stopBtn)  stopBtn.disabled  = false;
  if (timerContainer) timerContainer.classList.add('is-running');

  currentRound = 1; totalTimeElapsed = 0; currentPhaseIndex = 0;

  if (currentConfig.voiceEnabled && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    speak('Close your eyes and relax');
  }

  if (phaseText)       phaseText.textContent       = 'PREPARE';
  if (instructionText) instructionText.textContent = 'Close your eyes and relax';
  if (countdownText)   countdownText.textContent   = prepSeconds;

  if (circle) { circle.style.transition = 'transform 3s ease-out'; circle.style.transform = 'scale(1.2)'; }
  timerInterval = setInterval(tickPrep, 1000);
}

function tickPrep() {
  prepSeconds--;
  if (prepSeconds > 0) {
    if (countdownText) countdownText.textContent = prepSeconds;
    if (currentConfig.voiceEnabled && 'speechSynthesis' in window) speak(String(prepSeconds));
  } else {
    clearInterval(timerInterval);
    isPreparing = false;
    if (circle) { circle.style.transition = 'none'; circle.style.transform = 'scale(1)'; }
    setTimeout(() => {
      if (circle) circle.style.transition = '';
      startPhase();
      timerInterval = setInterval(tick, 1000);
    }, 50);
  }
}

function startSOSMode() {
  if (isRunning) return;
  initAudio();
  isSOS = true; isRunning = true; isPreparing = false;
  if (startBtn) startBtn.disabled = true;
  if (sosBtn)   sosBtn.disabled   = true;
  if (stopBtn)  stopBtn.disabled  = false;
  if (timerContainer) timerContainer.classList.add('is-running');

  window.originalConfig = currentConfig;
  currentConfig = {
    phases: [...PRESETS.box.phases], goalType: 'time', goalValue: 1,
    voiceEnabled: currentConfig.voiceEnabled, soundEnabled: currentConfig.soundEnabled,
    voiceVolume: currentConfig.voiceVolume, voiceRate: currentConfig.voiceRate, voicePitch: currentConfig.voicePitch
  };
  currentRound = 1; totalTimeElapsed = 0; currentPhaseIndex = 0;
  startPhase();
  timerInterval = setInterval(tick, 1000);
}

function stopTimer() {
  isRunning = false; isPreparing = false;
  clearInterval(timerInterval);
  if (startBtn) startBtn.disabled = false;
  if (sosBtn)   sosBtn.disabled   = false;
  if (stopBtn)  stopBtn.disabled  = true;
  if (timerContainer) timerContainer.classList.remove('is-running');
  if (circle)  { circle.style.transition = 'transform 0.5s ease'; circle.style.transform = 'scale(1)'; }
  if (totalTimeElapsed > 0) saveSession();
  if (isSOS && window.originalConfig) { currentConfig = window.originalConfig; isSOS = false; }
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  updateDisplayState();
}

function startPhase() {
  const phase = currentConfig.phases[currentPhaseIndex];
  timeRemainingInPhase = phase.duration;
  if (phaseText)       phaseText.textContent       = phase.name;
  if (instructionText) instructionText.textContent = phase.instruction || '';
  if (countdownText)   countdownText.textContent   = timeRemainingInPhase;

  if (circle) {
    circle.style.transition = `transform ${phase.duration}s linear`;
    if      (phase.type === 'in')  circle.style.transform = 'scale(2)';
    else if (phase.type === 'out') circle.style.transform = 'scale(1)';
  }

  if (currentConfig.voiceEnabled && 'speechSynthesis' in window) speak(phase.name.toLowerCase());
  if (currentConfig.soundEnabled && audioCtx) playChime(phase.type);
}

function tick() {
  totalTimeElapsed++; timeRemainingInPhase--;
  updateDisplayState();
  if (countdownText) countdownText.textContent = timeRemainingInPhase;

  if (currentConfig.goalType === 'time' && totalTimeElapsed >= currentConfig.goalValue * 60) {
    finishSession(); return;
  }

  if (timeRemainingInPhase <= 0) {
    currentPhaseIndex++;
    if (currentPhaseIndex >= currentConfig.phases.length) {
      currentPhaseIndex = 0; currentRound++;
      if (currentConfig.goalType === 'rounds' && currentRound > currentConfig.goalValue) {
        finishSession(); return;
      }
    }
    startPhase();
  } else if (currentConfig.voiceEnabled && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
    speak(String(timeRemainingInPhase), 0.15);
  }
}

function finishSession() {
  stopTimer();
  if (phaseText)       phaseText.textContent       = 'COMPLETE';
  if (countdownText)   countdownText.textContent   = '✓';
  if (instructionText) instructionText.textContent = 'Great job!';
  if (currentConfig.voiceEnabled && 'speechSynthesis' in window) speak('Session complete. Well done.');
  fireSessionNotification();
  showToast('🎉 Session complete! Great job!');
}

function speak(text, rateBoost = 0) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.volume = currentConfig.voiceVolume;
  u.rate   = currentConfig.voiceRate + rateBoost;
  u.pitch  = currentConfig.voicePitch;
  window.speechSynthesis.speak(u);
}

/* ============================================================
   AUDIO CHIME
============================================================ */
function playChime(type) {
  if (!audioCtx || audioCtx.state !== 'running') return;
  const osc = audioCtx.createOscillator();
  const g   = audioCtx.createGain();
  const freq = type === 'out' ? 342 : type === 'hold' ? 384 : 432;
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
  const v = 0.3 * currentConfig.voiceVolume;
  g.gain.setValueAtTime(0, audioCtx.currentTime);
  g.gain.linearRampToValueAtTime(v, audioCtx.currentTime + 0.1);
  g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 3);
  osc.connect(g); g.connect(audioCtx.destination);
  osc.start(); osc.stop(audioCtx.currentTime + 3);
}

/* ============================================================
   SESSION HISTORY
============================================================ */
function saveSession() {
  const history  = JSON.parse(localStorage.getItem('prana_history') || '[]');
  let presetName = presetSelect?.options[presetSelect.selectedIndex]?.text || 'Custom';
  if (isSOS) presetName = 'SOS (Box Breathing)';

  history.unshift({ id: Date.now(), date: new Date().toLocaleDateString(), duration: totalTimeElapsed, rounds: currentRound, preset: presetName });
  if (history.length > 50) history.pop();
  localStorage.setItem('prana_history', JSON.stringify(history));
}

function updateStatsUI() {
  const history = JSON.parse(localStorage.getItem('prana_history') || '[]');
  if (statTotalSessions) statTotalSessions.textContent = history.length;
  const totalSecs = history.reduce((acc, s) => acc + s.duration, 0);
  if (statTotalMinutes) statTotalMinutes.textContent = Math.floor(totalSecs / 60);

  // Analysis Elements
  const consistencyValEl = document.getElementById('stat-consistency-value');
  const streakValEl      = document.getElementById('stat-streak-value');
  const avgSessionEl     = document.getElementById('stat-avg-session');
  const favPatternEl     = document.getElementById('stat-favorite-pattern');
  const weeklyDiffEl     = document.getElementById('stat-weekly-diff');
  const trackerGridEl    = document.getElementById('weekly-tracker-grid');
  const breakdownContEl  = document.getElementById('preset-breakdown-container');

  if (!history.length) {
    if (consistencyValEl) consistencyValEl.textContent = 'Getting Started';
    if (streakValEl)      streakValEl.textContent      = '0-day streak';
    if (avgSessionEl)     avgSessionEl.textContent     = '0m 0s';
    if (favPatternEl)     favPatternEl.textContent     = 'No pattern yet';
    if (weeklyDiffEl) {
      weeklyDiffEl.textContent = 'No data for comparison';
      weeklyDiffEl.className = 'analysis-weekly-diff';
    }
    if (trackerGridEl) {
      trackerGridEl.innerHTML = '';
      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const today = new Date();
      for (let i = 6; i >= 0; i--) {
        const d = new Date(today.getTime() - i * 24 * 60 * 60 * 1000);
        const dayName = days[d.getDay()];
        const isToday = i === 0;
        const bubble = document.createElement('div');
        bubble.className = `tracker-day-bubble${isToday ? ' today' : ''}`;
        bubble.innerHTML = `<span class="day-label">${dayName}</span><span class="day-num">${d.getDate()}</span>`;
        trackerGridEl.appendChild(bubble);
      }
    }
    if (breakdownContEl) {
      breakdownContEl.innerHTML = '<div style="text-align:center;font-size:0.78rem;color:var(--text-muted);padding:0.5rem 0;">No practice distribution data yet</div>';
    }
    if (historyList) {
      historyList.innerHTML = '<li style="text-align:center;color:var(--text-muted);padding:1rem;">No sessions yet</li>';
    }
    return;
  }

  // 1. Calculate Streak using local date formatting to be timezone robust
  const formatDateStr = (d) => {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };

  const uniqueDates = Array.from(new Set(history.map(s => {
    return formatDateStr(new Date(s.id));
  }))).sort().reverse(); // descending order (latest first)

  let streak = 0;
  if (uniqueDates.length > 0) {
    const today = new Date();
    const todayStr = formatDateStr(today);
    const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
    const yesterdayStr = formatDateStr(yesterday);

    if (uniqueDates[0] === todayStr || uniqueDates[0] === yesterdayStr) {
      streak = 1;
      for (let i = 1; i < uniqueDates.length; i++) {
        const [y1, m1, d1] = uniqueDates[i - 1].split('-').map(Number);
        const [y2, m2, d2] = uniqueDates[i].split('-').map(Number);
        const date1 = new Date(y1, m1 - 1, d1);
        const date2 = new Date(y2, m2 - 1, d2);
        const diffDays = Math.round((date1.getTime() - date2.getTime()) / (24 * 60 * 60 * 1000));
        if (diffDays === 1) {
          streak++;
        } else {
          break;
        }
      }
    }
  }
  if (streakValEl) streakValEl.textContent = `${streak}-day streak`;

  // 2. Calculate Consistency Rating based on last 7 days
  const nowMs = Date.now();
  const uniqueLast7Days = new Set(history.filter(s => {
    return (nowMs - s.id) <= 7 * 24 * 60 * 60 * 1000;
  }).map(s => {
    return formatDateStr(new Date(s.id));
  }));
  const activeDaysInWeek = uniqueLast7Days.size;
  let consistencyText = 'Getting Started';
  if (activeDaysInWeek >= 5)      consistencyText = 'Elite 🏆';
  else if (activeDaysInWeek >= 3) consistencyText = 'Consistent 🧘';
  else if (activeDaysInWeek >= 1) consistencyText = 'Active 🌱';
  else                            consistencyText = 'Resting 💤';

  if (consistencyValEl) consistencyValEl.textContent = consistencyText;

  // 3. Time Spent Analysis (Average Session duration)
  const avgSecs = Math.round(totalSecs / history.length);
  const avgMins = Math.floor(avgSecs / 60);
  const avgSecRemainder = avgSecs % 60;
  if (avgSessionEl) {
    avgSessionEl.textContent = `${avgMins}m ${avgSecRemainder}s`;
  }

  // 4. Favorite Pattern
  const counts = {};
  history.forEach(s => {
    counts[s.preset] = (counts[s.preset] || 0) + 1;
  });
  let favorite = 'None';
  let maxCount = 0;
  for (const p in counts) {
    if (counts[p] > maxCount) {
      maxCount = counts[p];
      favorite = p;
    }
  }
  if (favorite.includes(' – ')) favorite = favorite.split(' – ')[0];
  if (favorite.includes(' ('))  favorite = favorite.split(' (')[0];
  if (favPatternEl) favPatternEl.textContent = `Fav: ${favorite}`;

  // 5. 7-Day Activity Tracker UI
  if (trackerGridEl) {
    trackerGridEl.innerHTML = '';
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const today = new Date();
    const todayStr = formatDateStr(today);
    
    // Check which dates in the last 7 days are in uniqueDates
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today.getTime() - i * 24 * 60 * 60 * 1000);
      const dStr = formatDateStr(d);
      const dayName = days[d.getDay()];
      const isToday = dStr === todayStr;
      const isPracticed = uniqueDates.includes(dStr);
      
      const bubble = document.createElement('div');
      bubble.className = `tracker-day-bubble${isPracticed ? ' active' : ''}${isToday ? ' today' : ''}`;
      bubble.title = `${isPracticed ? 'Practiced' : 'No session'} on ${d.toLocaleDateString()}`;
      bubble.innerHTML = `<span class="day-label">${dayName}</span><span class="day-num">${d.getDate()}</span>`;
      trackerGridEl.appendChild(bubble);
    }
  }

  // 6. Weekly Practice Comparison (last 7 days vs previous 7 days)
  if (weeklyDiffEl) {
    const oneWeekMs = 7 * 24 * 60 * 60 * 1000;
    const twoWeeksMs = 14 * 24 * 60 * 60 * 1000;
    
    const week1Secs = history
      .filter(s => (nowMs - s.id) <= oneWeekMs)
      .reduce((acc, s) => acc + s.duration, 0);
      
    const week2Secs = history
      .filter(s => {
        const diff = nowMs - s.id;
        return diff > oneWeekMs && diff <= twoWeeksMs;
      })
      .reduce((acc, s) => acc + s.duration, 0);

    if (week1Secs === 0 && week2Secs === 0) {
      weeklyDiffEl.textContent = 'No practice time yet';
      weeklyDiffEl.className = 'analysis-weekly-diff';
    } else if (week2Secs === 0) {
      weeklyDiffEl.textContent = '📈 First week of practice!';
      weeklyDiffEl.className = 'analysis-weekly-diff positive';
    } else {
      const diffPct = Math.round(((week1Secs - week2Secs) / week2Secs) * 100);
      if (diffPct > 0) {
        weeklyDiffEl.textContent = `📈 +${diffPct}% vs last week`;
        weeklyDiffEl.className = 'analysis-weekly-diff positive';
      } else if (diffPct < 0) {
        weeklyDiffEl.textContent = `📉 ${diffPct}% vs last week`;
        weeklyDiffEl.className = 'analysis-weekly-diff negative';
      } else {
        weeklyDiffEl.textContent = '⚡ Same practice time as last week';
        weeklyDiffEl.className = 'analysis-weekly-diff';
      }
    }
  }

  // 7. Preset breakdown percentage and bar rendering
  if (breakdownContEl) {
    breakdownContEl.innerHTML = '';
    const presetDurations = {};
    history.forEach(s => {
      presetDurations[s.preset] = (presetDurations[s.preset] || 0) + s.duration;
    });

    // Sort by duration descending
    const sortedPresets = Object.entries(presetDurations).sort((a, b) => b[1] - a[1]);

    sortedPresets.forEach(([preset, duration]) => {
      const percent = totalSecs > 0 ? Math.round((duration / totalSecs) * 100) : 0;
      const minsStr = duration >= 60 ? `${Math.floor(duration/60)}m ${duration%60}s` : `${duration}s`;
      
      const item = document.createElement('div');
      item.className = 'breakdown-item';
      item.innerHTML = `
        <div class="breakdown-header">
          <span class="breakdown-name">${preset}</span>
          <span class="breakdown-time">${percent}% (${minsStr})</span>
        </div>
        <div class="breakdown-bar-bg">
          <div class="breakdown-bar-fill" style="width: ${percent}%"></div>
        </div>
      `;
      breakdownContEl.appendChild(item);
    });
  }

  // 8. Inject history items
  if (historyList) {
    historyList.innerHTML = '';
    history.forEach(s => {
      const li   = document.createElement('li');
      const time = `${Math.floor(s.duration/60)}:${(s.duration%60).toString().padStart(2,'0')}`;
      li.innerHTML = `<div><strong>${s.preset}</strong><br><span style="font-size:.78rem;color:var(--text-muted)">${s.date} · ${s.rounds} rounds</span></div><div style="color:var(--accent-primary);font-weight:700">${time}</div>`;
      historyList.appendChild(li);
    });
  }
}

/* ============================================================
   LOAD PREFERENCES
============================================================ */
function loadPreferences() {
  // Color mode
  const savedMode = localStorage.getItem('prana_colormode') || 'cosmos';
  setColorMode(savedMode);

  // Animation paused
  if (localStorage.getItem('prana_anim_paused') === 'true') {
    document.body.classList.add('anim-paused');
    if (animBtn) animBtn.classList.add('active');
  }

  // Notifications
  notificationsEnabled = localStorage.getItem('prana_notifications') === 'true'
    && Notification && Notification.permission === 'granted';
  if (notificationsEnabled) {
    if (bellBtn)     bellBtn.classList.add('bell-active');
    if (bellOffIcon) bellOffIcon.style.display = 'none';
    if (bellOnIcon)  bellOnIcon.style.display  = 'block';
  }

  // Timer config
  const saved = localStorage.getItem('prana_config');
  if (saved) {
    try {
      const p = JSON.parse(saved);
      if (p.phases?.length) {
        currentConfig = { ...currentConfig, ...p };
        // Restore ON/OFF button states
        if (voiceToggleBtn) updateOnOffBtn(voiceToggleBtn, currentConfig.voiceEnabled ? 'on' : 'off');
        if (soundToggleBtn) updateOnOffBtn(soundToggleBtn, currentConfig.soundEnabled ? 'on' : 'off');

        if (voiceVolumeSlider) { voiceVolumeSlider.value = Math.round(currentConfig.voiceVolume * 100); if (volumeValSpan) volumeValSpan.textContent = `${voiceVolumeSlider.value}%`; }
        if (voiceRateSlider)   { voiceRateSlider.value   = currentConfig.voiceRate;   if (rateValSpan)   rateValSpan.textContent   = `${currentConfig.voiceRate}x`; }
        if (voicePitchSlider)  { voicePitchSlider.value  = currentConfig.voicePitch;  if (pitchValSpan)  pitchValSpan.textContent  = `${currentConfig.voicePitch}x`; }

        const presetKey = Object.keys(PRESETS).find(k => JSON.stringify(PRESETS[k].phases) === JSON.stringify(currentConfig.phases));
        if (presetKey && presetSelect) {
          presetSelect.value = presetKey;
        } else if (presetSelect) {
          presetSelect.value = 'custom';
          if (customRatioGroup) customRatioGroup.classList.remove('hidden');

          // Restore custom slider values and update their labels
          let iVal = 4, h1Val = 0, eVal = 4, h2Val = 0;
          const phases = currentConfig.phases || [];
          const inIdx = phases.findIndex(ph => ph.type === 'in');
          const outIdx = phases.findIndex(ph => ph.type === 'out');
          if (inIdx !== -1) {
            iVal = phases[inIdx].duration;
            const hold1Phase = phases.slice(inIdx + 1, outIdx).find(ph => ph.type === 'hold');
            if (hold1Phase) h1Val = hold1Phase.duration;
          }
          if (outIdx !== -1) {
            eVal = phases[outIdx].duration;
            const hold2Phase = phases.slice(outIdx + 1).find(ph => ph.type === 'hold');
            if (hold2Phase) h2Val = hold2Phase.duration;
          }

          const inEl = document.getElementById('custom-inhale');
          const h1El = document.getElementById('custom-hold1');
          const exEl = document.getElementById('custom-exhale');
          const h2El = document.getElementById('custom-hold2');
          if (inEl) inEl.value = iVal;
          if (h1El) h1El.value = h1Val;
          if (exEl) exEl.value = eVal;
          if (h2El) h2El.value = h2Val;
        }

        const gRadio = document.querySelector(`input[name="goal-type"][value="${currentConfig.goalType}"]`);
        if (gRadio) gRadio.checked = true;
        if (currentConfig.goalType !== 'infinite' && goalInputContainer) {
          goalInputContainer.classList.remove('hidden');
          const gv = document.getElementById('goal-value');
          if (gv) gv.value = currentConfig.goalValue;
        }
      }
    } catch (e) { console.error('Config load error:', e); }
  }
  updateCustomRatioLabels();
}

/* ============================================================
   EVENT LISTENERS
============================================================ */
function setupEventListeners() {
  // Color mode cycle
  if (colorModeBtn) colorModeBtn.addEventListener('click', cycleColorMode);

  // Animation
  if (animBtn) animBtn.addEventListener('click', toggleAnimation);

  // Fullscreen
  if (fullscreenBtn) fullscreenBtn.addEventListener('click', toggleFullscreen);
  document.addEventListener('fullscreenchange',       updateFullscreenUI);
  document.addEventListener('webkitfullscreenchange', updateFullscreenUI);

  // Share
  if (shareBtn) shareBtn.addEventListener('click', shareApp);

  // Bell
  if (bellBtn) bellBtn.addEventListener('click', toggleNotifications);

  // Stats
  if (statsBtn) {
    statsBtn.addEventListener('click', () => { updateStatsUI(); statsModal?.classList.remove('hidden'); });
  }
  if (closeStatsBtn) closeStatsBtn.addEventListener('click', () => statsModal?.classList.add('hidden'));
  if (statsModal) statsModal.addEventListener('click', e => { if (e.target === statsModal) statsModal.classList.add('hidden'); });

  // Clear History Modal Controls
  const clearHistoryBtn = document.getElementById('clear-history-btn');
  const clearConfirmOverlay = document.getElementById('clear-confirm-overlay');
  const cancelClearBtn = document.getElementById('cancel-clear-btn');
  const confirmClearBtn = document.getElementById('confirm-clear-btn');

  if (clearHistoryBtn && clearConfirmOverlay) {
    clearHistoryBtn.addEventListener('click', () => {
      clearConfirmOverlay.classList.remove('hidden');
    });
  }

  if (cancelClearBtn && clearConfirmOverlay) {
    cancelClearBtn.addEventListener('click', () => {
      clearConfirmOverlay.classList.add('hidden');
    });
  }

  if (confirmClearBtn && clearConfirmOverlay) {
    confirmClearBtn.addEventListener('click', () => {
      localStorage.removeItem('prana_history');
      clearConfirmOverlay.classList.add('hidden');
      updateStatsUI();
      showToast('🗑️ History cleared successfully.');
    });
  }

  // Preset
  if (presetSelect) {
    presetSelect.addEventListener('change', e => {
      customRatioGroup?.classList.toggle('hidden', e.target.value !== 'custom');
      applySettings(); resetTimerState();
    });
  }

  // Custom ratio inputs
  ['custom-inhale','custom-hold1','custom-exhale','custom-hold2'].forEach(id => {
    document.getElementById(id)?.addEventListener('input', () => {
      updateCustomRatioLabels();
      applySettings();
      resetTimerState();
    });
  });

  // Goal radios
  goalRadios.forEach(r => r.addEventListener('change', e => {
    goalInputContainer?.classList.toggle('hidden', e.target.value === 'infinite');
    applySettings(); resetTimerState();
  }));
  document.getElementById('goal-value')?.addEventListener('input', () => { applySettings(); resetTimerState(); });

  // Voice sliders
  voiceVolumeSlider?.addEventListener('input', e => { if (volumeValSpan) volumeValSpan.textContent = `${e.target.value}%`; applySettings(); });
  voiceRateSlider  ?.addEventListener('input', e => { if (rateValSpan)   rateValSpan.textContent   = `${e.target.value}x`; applySettings(); });
  voicePitchSlider ?.addEventListener('input', e => { if (pitchValSpan)  pitchValSpan.textContent  = `${e.target.value}x`; applySettings(); });

  // Timer buttons
  startBtn?.addEventListener('click', startTimer);
  stopBtn ?.addEventListener('click', stopTimer);
  sosBtn  ?.addEventListener('click', startSOSMode);

  // Circle click
  timerContainer?.addEventListener('click', () => isRunning ? stopTimer() : startTimer());

  // ON/OFF buttons — handled in initOnOffBtn()
}

/* ============================================================
   SERVICE WORKER
============================================================ */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js')
      .then(r => console.log('SW:', r.scope))
      .catch(e => console.warn('SW fail:', e));
  });
}

/* ============================================================
   BOOT
============================================================ */
function init() {
  // Init ON/OFF buttons before loading prefs
  initOnOffBtn(voiceToggleBtn, true);
  initOnOffBtn(soundToggleBtn, true);

  loadPreferences();
  setupEventListeners();
  updateDisplayState();
  updateStatsUI();
  initFAQAccordion();
  initSearch();
  initStarfield();

  // Onboarding Check & Initialization
  const isOnboarded = localStorage.getItem('prana_onboarded');
  const onboardingModal = document.getElementById('onboarding-modal');
  if (isOnboarded !== 'true' && onboardingModal) {
    onboardingModal.classList.remove('hidden');
  }

  const closeOnboarding = () => {
    localStorage.setItem('prana_onboarded', 'true');
    onboardingModal?.classList.add('hidden');
    initAudio();
  };

  document.getElementById('close-onboarding')?.addEventListener('click', closeOnboarding);
  document.getElementById('start-onboarding-btn')?.addEventListener('click', closeOnboarding);
  onboardingModal?.addEventListener('click', e => {
    if (e.target === onboardingModal) closeOnboarding();
  });

  // Handle URL preset param or Subdomain config
  const urlPreset = new URLSearchParams(location.search).get('preset');
  const subPreset = window.APP_SUBDOMAIN ? window.APP_SUBDOMAIN.preset : null;
  const finalPreset = subPreset || urlPreset;
  
  if (finalPreset && (PRESETS[finalPreset] || finalPreset === 'custom') && presetSelect) {
    presetSelect.value = finalPreset;
    if (finalPreset === 'custom' && customRatioGroup) {
      customRatioGroup.classList.remove('hidden');
    }
    applySettings();
  }
}

init();
