(() => {
  "use strict";

  const state = {
    scenarios: [],
    audioMap: new Map(),
    durations: {},
    statuses: {},
    playCounts: {},
    activeId: null,
    lastPlayedId: null,
    tickTimer: null,
    error: null,
  };

  const els = {
    title: document.getElementById("app-title"),
    grid: document.getElementById("scenarios-grid"),
    banner: document.getElementById("banner"),
    globalStatus: document.getElementById("global-status"),
    globalStatusText: document.getElementById("global-status-text"),
    replayLastBtn: document.getElementById("replay-last-btn"),
    stopAllBtn: document.getElementById("stop-all-btn"),
    footerDisclaimer: document.getElementById("footer-disclaimer"),
  };

  function statusLabel(rawStatus) {
    if (rawStatus === "playing") return "Playing";
    if (rawStatus === "completed") return "Completed";
    return "Ready";
  }

  function formatSeconds(sec) {
    if (typeof sec !== "number" || !Number.isFinite(sec) || sec < 0) return "";
    return `${sec.toFixed(1)}s`;
  }

  function showBanner(message) {
    if (!message) {
      els.banner.classList.add("hidden");
      els.banner.textContent = "";
      return;
    }
    els.banner.textContent = message;
    els.banner.classList.remove("hidden");
  }

  function clearTickTimer() {
    if (state.tickTimer) {
      clearInterval(state.tickTimer);
      state.tickTimer = null;
    }
  }

  function getActiveAudio() {
    if (state.activeId === null) return null;
    return state.audioMap.get(String(state.activeId)) || null;
  }

  function stopPlayback() {
    const activeId = state.activeId;
    const audio = getActiveAudio();
    clearTickTimer();
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    state.activeId = null;
    if (activeId !== null) {
      state.statuses[String(activeId)] = "ready";
    }
    state.error = null;
    renderStatus();
  }

  function finishPlayback(scenarioId, completed) {
    const sid = String(scenarioId);
    if (String(state.activeId) !== sid) return;
    clearTickTimer();
    const audio = state.audioMap.get(sid);
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    state.activeId = null;
    state.statuses[sid] = completed ? "completed" : "ready";
    if (completed) {
      state.playCounts[sid] = (state.playCounts[sid] || 0) + 1;
    }
    renderStatus();
  }

  function playScenario(scenarioId) {
    // Strictly prevent overlapping audio playback.
    if (state.activeId !== null) return;
    const sid = String(scenarioId);
    const audio = state.audioMap.get(sid);
    if (!audio) return;

    state.error = null;
    state.activeId = scenarioId;
    state.lastPlayedId = scenarioId;
    state.statuses[sid] = "playing";
    audio.currentTime = 0;

    clearTickTimer();
    state.tickTimer = setInterval(renderStatus, 100);
    renderStatus();

    audio.play().catch((err) => {
      state.error = `Could not play audio: ${err.message}`;
      finishPlayback(scenarioId, false);
    });
  }

  function preloadScenarioAudio(scenario) {
    const sid = String(scenario.id);
    const audio = new Audio(`./audio/${scenario.audio_file}`);
    audio.preload = "auto";

    audio.addEventListener("loadedmetadata", () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        state.durations[sid] = audio.duration;
        renderStatus();
      }
    });

    audio.addEventListener("ended", () => finishPlayback(scenario.id, true));

    audio.addEventListener("error", () => {
      if (String(state.activeId) === sid) {
        state.error = `Failed to load ./audio/${scenario.audio_file}`;
        finishPlayback(scenario.id, false);
      }
    });

    state.audioMap.set(sid, audio);
    state.statuses[sid] = "ready";
    state.playCounts[sid] = 0;
  }

  function buildScenarioCards() {
    els.grid.innerHTML = "";

    state.scenarios.forEach((scenario) => {
      const sid = String(scenario.id);
      const card = document.createElement("section");
      card.className = "scenario-card";
      card.dataset.scenarioId = sid;

      const header = document.createElement("div");
      header.className = "card-header";

      const titleWrap = document.createElement("div");
      const label = document.createElement("div");
      label.className = "scenario-label";
      label.textContent = scenario.label || `Scenario ${sid}`;
      const title = document.createElement("h2");
      title.className = "scenario-title";
      title.textContent = scenario.title || "";
      titleWrap.appendChild(label);
      titleWrap.appendChild(title);

      const badge = document.createElement("span");
      badge.className = "status-badge status-ready";
      badge.dataset.role = "badge";
      const dot = document.createElement("span");
      dot.className = "status-dot";
      dot.setAttribute("aria-hidden", "true");
      const badgeText = document.createElement("span");
      badgeText.dataset.role = "badge-text";
      badgeText.textContent = "Ready";
      badge.appendChild(dot);
      badge.appendChild(badgeText);

      header.appendChild(titleWrap);
      header.appendChild(badge);

      const dialogueGroup = document.createElement("div");
      dialogueGroup.className = "dialogue-group";

      const riderBox = document.createElement("div");
      riderBox.className = "dialogue-box rider";
      const riderRole = document.createElement("span");
      riderRole.className = "dialogue-role";
      riderRole.textContent = "Rider dialogue";
      const riderText = document.createElement("p");
      riderText.className = "dialogue-text";
      riderText.textContent = `\u201C${scenario.rider_dialogue}\u201D`;
      riderBox.appendChild(riderRole);
      riderBox.appendChild(riderText);

      const speakerBox = document.createElement("div");
      speakerBox.className = "dialogue-box speaker";
      const speakerRole = document.createElement("span");
      speakerRole.className = "dialogue-role";
      speakerRole.textContent = "Speaker response";
      const speakerText = document.createElement("p");
      speakerText.className = "dialogue-text";
      speakerText.textContent = `\u201C${scenario.speaker_response}\u201D`;
      speakerBox.appendChild(speakerRole);
      speakerBox.appendChild(speakerText);

      dialogueGroup.appendChild(riderBox);
      dialogueGroup.appendChild(speakerBox);

      const metaRow = document.createElement("div");
      metaRow.className = "meta-row";

      const metaLeft = document.createElement("span");
      metaLeft.dataset.role = "meta-left";
      metaLeft.textContent = scenario.audio_file;
      metaRow.appendChild(metaLeft);

      if (scenario.scripted_note) {
        const pill = document.createElement("span");
        pill.className = "scripted-pill";
        pill.textContent = scenario.scripted_note;
        metaRow.appendChild(pill);
      }

      const actions = document.createElement("div");
      actions.className = "card-actions";

      const playBtn = document.createElement("button");
      playBtn.type = "button";
      playBtn.className = "btn btn-play";
      playBtn.dataset.role = "play-btn";
      playBtn.textContent = "Play";
      playBtn.addEventListener("click", () => playScenario(scenario.id));

      const stopBtn = document.createElement("button");
      stopBtn.type = "button";
      stopBtn.className = "btn btn-stop card-stop-btn";
      stopBtn.dataset.role = "stop-btn";
      stopBtn.textContent = "Stop";
      stopBtn.addEventListener("click", stopPlayback);

      actions.appendChild(playBtn);
      actions.appendChild(stopBtn);

      const progressTrack = document.createElement("div");
      progressTrack.className = "progress-track";
      const progressFill = document.createElement("div");
      progressFill.className = "progress-fill";
      progressFill.dataset.role = "progress";
      progressTrack.appendChild(progressFill);

      card.appendChild(header);
      card.appendChild(dialogueGroup);
      card.appendChild(metaRow);
      card.appendChild(actions);
      card.appendChild(progressTrack);

      els.grid.appendChild(card);
    });
  }

  function renderStatus() {
    const isPlaying = state.activeId !== null;
    els.globalStatus.classList.toggle("status-playing", isPlaying);
    els.globalStatus.classList.toggle("status-ready", !isPlaying);
    els.globalStatusText.textContent = isPlaying ? `Playing Scenario ${state.activeId}` : "Ready";

    els.stopAllBtn.disabled = !isPlaying;
    els.replayLastBtn.disabled = isPlaying || state.lastPlayedId === null;
    showBanner(state.error);

    state.scenarios.forEach((scenario) => {
      const sid = String(scenario.id);
      const card = els.grid.querySelector(`[data-scenario-id="${sid}"]`);
      if (!card) return;

      const cardStatus = state.statuses[sid] || "ready";
      const isThisPlaying = isPlaying && String(state.activeId) === sid;
      const plays = state.playCounts[sid] || 0;
      const duration = state.durations[sid];
      const audio = state.audioMap.get(sid);

      card.classList.toggle("is-playing", cardStatus === "playing");
      card.classList.toggle("is-completed", cardStatus === "completed");

      const badge = card.querySelector('[data-role="badge"]');
      const badgeText = card.querySelector('[data-role="badge-text"]');
      badge.className = `status-badge status-${cardStatus}`;
      badgeText.textContent = statusLabel(cardStatus);

      const playBtn = card.querySelector('[data-role="play-btn"]');
      const stopBtn = card.querySelector('[data-role="stop-btn"]');
      const progress = card.querySelector('[data-role="progress"]');
      const metaLeft = card.querySelector('[data-role="meta-left"]');

      if (isThisPlaying) {
        playBtn.textContent = "Playing\u2026";
        playBtn.className = "btn btn-play";
        playBtn.disabled = true;
        stopBtn.disabled = false;
      } else if (cardStatus === "completed") {
        playBtn.textContent = "Replay";
        playBtn.className = "btn btn-replay";
        playBtn.disabled = isPlaying;
        stopBtn.disabled = true;
      } else {
        playBtn.textContent = "Play";
        playBtn.className = "btn btn-play";
        playBtn.disabled = isPlaying;
        stopBtn.disabled = true;
      }

      const durPart = typeof duration === "number" ? `Duration: ${formatSeconds(duration)}` : scenario.audio_file;
      if (isThisPlaying && audio && typeof duration === "number" && duration > 0) {
        const elapsed = Math.min(duration, Math.max(0, audio.currentTime || 0));
        progress.style.width = `${((elapsed / duration) * 100).toFixed(1)}%`;
        metaLeft.textContent = `${formatSeconds(elapsed)} / ${formatSeconds(duration)}`;
      } else if (cardStatus === "completed") {
        progress.style.width = "100%";
        metaLeft.textContent = plays > 0 ? `${durPart} \u00B7 Played ${plays}\u00D7` : durPart;
      } else {
        progress.style.width = "0%";
        metaLeft.textContent = plays > 0 ? `${durPart} \u00B7 Played ${plays}\u00D7` : durPart;
      }
    });
  }

  async function init() {
    els.stopAllBtn.addEventListener("click", stopPlayback);
    els.replayLastBtn.addEventListener("click", () => {
      if (state.lastPlayedId !== null) {
        playScenario(state.lastPlayedId);
      }
    });

    try {
      const resp = await fetch("./scenarios.json", { cache: "no-store" });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const payload = await resp.json();
      state.scenarios = payload.scenarios || [];
      if (payload.app_title) {
        els.title.textContent = payload.app_title;
        document.title = payload.app_title;
      }
      if (payload.disclaimer) {
        els.footerDisclaimer.textContent = `Pre-generated Piper audio (en_US-lessac-medium). ${payload.disclaimer}`;
      }
      state.scenarios.forEach(preloadScenarioAudio);
      buildScenarioCards();
      renderStatus();
    } catch (err) {
      const errCard = document.createElement("div");
      errCard.className = "loading-card";
      errCard.textContent = `Failed to load scenarios: ${err.message}`;
      els.grid.innerHTML = "";
      els.grid.appendChild(errCard);
    }
  }

  init();
})();
