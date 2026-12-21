// High Scores board: Supabase-backed top-score list and the initials modal.
// Self-contained; main.js supplies score formatting and receives modal-close events.

const SUPABASE_URL = 'https://ldkgodxalwuvkqygchns.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imxka2dvZHhhbHd1dmtxeWdjaG5zIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk3NzEyNTgsImV4cCI6MjA4NTM0NzI1OH0.PZ3rbRZCfwzniQgq5RiZ9cikPNvdYwr9uGYNwN6xQKY';
const TABLE = 'keyfire_leaderboard';
const SUBMIT_RPC = 'submit_keyfire_score';
const SCORE_FIELD = 'score';
// Bumped whenever the board is reset after a gameplay change; lists saved under
// older keys are from old rules and are removed on load.
const CACHE_KEY = 'keyfireLeaderboardCacheV16';
const OLD_CACHE_KEYS = ['keyfireLeaderboardCacheV1', 'keyfireLeaderboardCacheV2', 'keyfireLeaderboardCacheV3', 'keyfireLeaderboardCacheV4', 'keyfireLeaderboardCacheV5', 'keyfireLeaderboardCacheV6', 'keyfireLeaderboardCacheV7', 'keyfireLeaderboardCacheV8', 'keyfireLeaderboardCacheV9', 'keyfireLeaderboardCacheV10', 'keyfireLeaderboardCacheV11', 'keyfireLeaderboardCacheV12', 'keyfireLeaderboardCacheV13', 'keyfireLeaderboardCacheV14', 'keyfireLeaderboardCacheV15'];
const BOARD_SIZE = 10;
const MIN_SCORE = 1;
// Matches the server check (keyfire_score_range).
const MAX_SCORE = 200000;
const HIGHLIGHT_MS = 6000;
// The run ends mid-word, so the letters still being typed are let go by before the box takes any.
const INITIALS_FOCUS_DELAY_MS = 700;

export function createLeaderboard({ formatScore, onModalClose = () => {} }) {
  const scoreList = document.getElementById('kfScoreList');
  const statusEl = document.getElementById('kfLeaderboardStatus');
  const modal = document.getElementById('kfInitialsModal');
  const initialsInput = document.getElementById('kfInitialsInput');
  const errorEl = document.getElementById('kfInitialsError');
  const submitButton = document.getElementById('kfSubmitInitials');
  const skipButton = document.getElementById('kfSkipInitials');
  const modalScore = document.getElementById('kfModalScore');

  let client = null;
  let topScores = [];
  let recentSubmission = null;
  let pendingScore = 0;
  let isSubmitting = false;
  let dialogRun = 0; // goes up when a dialog closes, so a late reply cannot touch the next one
  let lastFocused = null;

  function initClient() {
    if (client) return client;
    try {
      const sb = window.supabase;
      if (sb && typeof sb.createClient === 'function') {
        client = sb.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
      }
    } catch (e) {
      console.warn('Supabase init failed:', e);
    }
    return client;
  }

  function restHeaders() {
    return {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
    };
  }

  function loadCache() {
    try {
      for (const key of OLD_CACHE_KEYS) localStorage.removeItem(key);
      const raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && Array.isArray(parsed.scores) ? parsed : null;
    } catch { return null; }
  }

  function saveCache(scores) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ scores: scores || [], savedAt: Date.now() }));
    } catch {}
  }

  function setStatus(text) {
    if (statusEl) statusEl.textContent = text;
  }

  function sanitizeScore(value) {
    const n = Math.round(Number(value));
    if (!Number.isFinite(n) || n < MIN_SCORE || n > MAX_SCORE) return null;
    return n;
  }

  function normalizeScores(entries) {
    return (entries || []).map((e) => {
      const val = sanitizeScore(e[SCORE_FIELD]);
      return val === null ? null : { initials: e.initials, score: val };
    }).filter(Boolean);
  }

  function registerRecentSubmission(initials, score) {
    recentSubmission = { initials: initials.toUpperCase(), score, expiresAt: Date.now() + HIGHLIGHT_MS };
    // Draw the board again once the highlight has run out, so it clears.
    window.setTimeout(renderTopScores, HIGHLIGHT_MS + 50);
  }

  function isRecentSubmission(entry) {
    if (!recentSubmission) return false;
    if (Date.now() > recentSubmission.expiresAt) { recentSubmission = null; return false; }
    return !!entry && entry.initials === recentSubmission.initials && entry.score === recentSubmission.score;
  }

  function mergeRecentSubmission(entries) {
    if (!recentSubmission) return entries || [];
    if (Date.now() > recentSubmission.expiresAt) { recentSubmission = null; return entries || []; }
    const list = Array.isArray(entries) ? [...entries] : [];
    if (!list.some(isRecentSubmission)) {
      list.push({ initials: recentSubmission.initials, score: recentSubmission.score });
    }
    list.sort((a, b) => b.score - a.score);
    return list.slice(0, BOARD_SIZE);
  }

  function isSameBoard(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (a[i].initials !== b[i].initials || Number(a[i].score) !== Number(b[i].score)) return false;
    }
    return true;
  }

  // Until the board is full any score makes it; after that it must beat the last place.
  function isHighScore(score) {
    const ranked = rankedScores();
    return ranked.length < BOARD_SIZE ? score >= MIN_SCORE : score > ranked[BOARD_SIZE - 1].score;
  }

  async function fetchTopScoresRest() {
    const url = new URL(`${SUPABASE_URL}/rest/v1/${TABLE}`);
    url.searchParams.set('select', `initials,${SCORE_FIELD}`);
    url.searchParams.set('order', `${SCORE_FIELD}.desc`);
    url.searchParams.set('limit', String(BOARD_SIZE));
    const response = await fetch(url.toString(), { method: 'GET', headers: restHeaders() });
    if (!response.ok) throw new Error(`REST fetch failed: ${response.status}`);
    return response.json();
  }

  async function submitScoreRest(initials, score) {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${SUBMIT_RPC}`, {
      method: 'POST',
      headers: { ...restHeaders(), Prefer: 'return=minimal' },
      body: JSON.stringify({ initials: initials.toUpperCase(), score }),
    });
    if (!response.ok) throw new Error(`RPC insert failed: ${response.status}`);
    return true;
  }

  function applyFetched(fetched) {
    const cached = normalizeScores(loadCache()?.scores || []);
    const merged = mergeRecentSubmission(fetched);
    if (!isSameBoard(merged, topScores) || topScores.length === 0) {
      topScores = merged;
      renderTopScores();
    }
    if (!isSameBoard(fetched, cached)) saveCache(fetched);
    setStatus('Live');
  }

  async function fetchTopScores() {
    // The client library loads before this module; without it (blocked, offline) use REST.
    const active = initClient();
    try {
      if (active) {
        const { data, error } = await active
          .from(TABLE)
          .select(`initials, ${SCORE_FIELD}`)
          .order(SCORE_FIELD, { ascending: false })
          .limit(BOARD_SIZE);
        if (error) throw error;
        applyFetched(normalizeScores(data || []));
      } else {
        applyFetched(normalizeScores(await fetchTopScoresRest()));
      }
    } catch (err) {
      console.warn('Supabase fetch failed, retrying with REST:', err);
      try {
        applyFetched(normalizeScores(await fetchTopScoresRest()));
      } catch (restErr) {
        console.error('Leaderboard fetch failed:', restErr);
        setStatus('Offline');
        if (topScores.length === 0) renderTopScores();
      }
    }
  }

  // The REST path is used only when the client library never loaded. After a
  // failed client.rpc the insert may still have landed server-side, so retrying
  // through REST could store the score twice.
  async function submitScore(initials, score) {
    const active = initClient();
    try {
      if (active) {
        const { error } = await active.rpc(SUBMIT_RPC, { initials: initials.toUpperCase(), score });
        if (error) throw error;
      } else {
        await submitScoreRest(initials, score);
      }
      registerRecentSubmission(initials, score);
      topScores = mergeRecentSubmission(topScores);
      renderTopScores();
      saveCache(topScores);
      setTimeout(() => fetchTopScores(), 800);
      return true;
    } catch (err) {
      console.error('Score submit failed:', err);
      return false;
    }
  }

  function rankedScores() {
    return [...topScores].sort((a, b) => b.score - a.score).slice(0, BOARD_SIZE);
  }

  // The display font has no equal-width digits, so each digit gets a cell of its own.
  function digitCell(character) {
    if (!/\d/.test(character)) return character;
    const cell = document.createElement('span');
    cell.className = 'kf-digit';
    cell.textContent = character;
    return cell;
  }

  function renderTopScores() {
    if (!scoreList) return;
    scoreList.innerHTML = '';
    const ranked = rankedScores();
    if (ranked.length === 0) {
      scoreList.innerHTML = '<li class="kf-loading">No scores yet. Be the first!</li>';
      return;
    }
    ranked.forEach((entry) => {
      const li = document.createElement('li');
      if (isRecentSubmission(entry)) li.classList.add('kf-highlight');
      const initialsSpan = document.createElement('span');
      initialsSpan.className = 'kf-initials';
      initialsSpan.textContent = entry.initials;
      const scoreSpan = document.createElement('span');
      scoreSpan.className = 'kf-score-val';
      const scoreText = formatScore(entry.score);
      scoreSpan.append(...[...scoreText].map(digitCell));
      li.setAttribute('aria-label', `${entry.initials}, ${scoreText}`);
      li.append(initialsSpan, scoreSpan);
      scoreList.appendChild(li);
    });
  }

  function renderLoading() {
    if (scoreList) scoreList.innerHTML = '<li class="kf-loading">Loading…</li>';
  }

  function isModalOpen() {
    return Boolean(modal && !modal.hidden);
  }

  function showModal(score) {
    if (!modal || !initialsInput || !submitButton || !modalScore) return;
    if (isModalOpen()) return;
    lastFocused = document.activeElement;
    pendingScore = score;
    modalScore.textContent = formatScore(score);
    initialsInput.value = '';
    if (errorEl) errorEl.textContent = '';
    submitButton.disabled = false;
    submitButton.textContent = 'Submit Score';
    modal.hidden = false;
    setTimeout(() => { if (isModalOpen()) initialsInput.focus(); }, INITIALS_FOCUS_DELAY_MS);
  }

  function hideModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    dialogRun += 1;
    isSubmitting = false;
    if (lastFocused && lastFocused.isConnected && typeof lastFocused.focus === 'function') {
      lastFocused.focus({ preventScroll: true });
    }
    lastFocused = null;
    onModalClose();
  }

  function trapFocus(event) {
    if (event.key !== 'Tab' || !isModalOpen()) return;
    const items = [initialsInput, submitButton, skipButton].filter((el) => el && !el.disabled);
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    } else if (!modal.contains(document.activeElement)) {
      event.preventDefault();
      first.focus();
    }
  }

  async function handleSubmit() {
    if (isSubmitting || !initialsInput || !submitButton) return;
    const initials = initialsInput.value.trim().toUpperCase();
    if (!/^[A-Z0-9]{3}$/.test(initials)) {
      if (errorEl) errorEl.textContent = 'Enter exactly 3 letters or numbers';
      initialsInput.focus();
      return;
    }
    const sanitized = sanitizeScore(pendingScore);
    if (sanitized === null) {
      if (errorEl) errorEl.textContent = 'Score could not be submitted.';
      return;
    }
    isSubmitting = true;
    submitButton.disabled = true;
    submitButton.textContent = 'Submitting…';
    const run = dialogRun;
    const success = await submitScore(initials, sanitized);
    if (run !== dialogRun) return;
    if (success) {
      hideModal();
    } else {
      if (errorEl) errorEl.textContent = 'Failed to submit. Try again.';
      isSubmitting = false;
      submitButton.disabled = false;
    }
    submitButton.textContent = 'Submit Score';
  }

  // Offer the score entry if it would place on the board. A duplicate call while
  // the modal is open is ignored.
  function handleScore(finalScore) {
    const sanitized = sanitizeScore(finalScore);
    if (sanitized === null || isModalOpen()) return;
    if (isHighScore(sanitized)) showModal(sanitized);
  }

  function init() {
    initClient();
    const cached = loadCache();
    if (cached && cached.scores.length > 0) {
      topScores = mergeRecentSubmission(normalizeScores(cached.scores));
      renderTopScores();
    } else {
      renderLoading();
    }
    fetchTopScores();
    if (initialsInput) {
      // Changing the text under an input method repeats its letters, so wait until it is done.
      initialsInput.addEventListener('compositionend', () => initialsInput.dispatchEvent(new Event('input')));
      initialsInput.addEventListener('input', (event) => {
        if (event.isComposing) return;
        event.target.value = event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3);
        if (errorEl) errorEl.textContent = '';
      });
      initialsInput.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' && !event.isComposing) {
          event.preventDefault();
          event.stopPropagation();
          handleSubmit();
        }
      });
    }
    if (submitButton) submitButton.addEventListener('click', handleSubmit);
    if (skipButton) skipButton.addEventListener('click', hideModal);
    if (modal) modal.addEventListener('keydown', trapFocus);
  }

  return { init, handleScore, hideModal, isModalOpen };
}
