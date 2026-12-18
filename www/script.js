const folderInput = document.getElementById('folderInput');
const searchInput = document.getElementById('searchInput');
const folderBar = document.getElementById('folderBar');
const trackList = document.getElementById('trackList');
const audio = document.getElementById('audioPlayer');

const nowTitle = document.getElementById('nowTitle');
const nowMeta = document.getElementById('nowMeta');
const playBtn = document.getElementById('playBtn');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const shuffleBtn = document.getElementById('shuffleBtn');
const repeatBtn = document.getElementById('repeatBtn');
const volBtn = document.getElementById('volBtn');
const volPanel = document.getElementById('volPanel');
const volSlider = document.getElementById('volSlider');
const volVal = document.getElementById('volVal');
const eqBtn = document.getElementById('eqBtn');
const eqPanel = document.getElementById('eqPanel');
const eqBandsEl = document.getElementById('eqBands');
const eqResetBtn = document.getElementById('eqReset');
const seekBar = document.getElementById('seekBar');
const curTime = document.getElementById('curTime');
const durTime = document.getElementById('durTime');

let tracks = [];
let selectedFolder = 'ALL';
let currentIndex = -1;
let isShuffle = false;
let isRepeat = false;
let isSeeking = false;

const EQ_BANDS = [
  { freq: 65, name: 'Bass', q: 0.9 },
  { freq: 240, name: 'عمق', q: 1.1 },
  { freq: 1100, name: 'صوت', q: 1.2 },
  { freq: 4200, name: 'حدة', q: 1.3 },
  { freq: 11000, name: 'نعومة', q: 0.9 }
];
let eqLevels = EQ_BANDS.map(() => 5);
let audioCtx = null;
let eqFilters = [];
let eqInputs = [];
let eqValueLabels = [];

const AUDIO_EXTS = ['.mp3', '.wav', '.ogg', '.m4a', '.aac', '.flac', '.opus', '.webm'];

const ICONS = {
  play: `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5-11-6.5z"/></svg>`,
  pause: `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>`,
  prev: `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M6 6h2v12H6zm3.5 6 8.5 6V6z"/></svg>`,
  next: `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>`,
  shuffle: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>`,
  repeat: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>`,
  volHigh: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`,
  volLow: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>`,
  volMute: `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`,
  folder: `<svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/></svg>`
};

function setPanelOpen(panel, btn, open) {
  panel.hidden = !open;
  panel.style.display = open ? (panel === volPanel ? 'flex' : 'block') : 'none';
  btn.setAttribute('aria-expanded', String(open));
  if (btn === volBtn) {
    btn.classList.toggle('on', open);
  }
}

function updateVolumeUI(lvl) {
  const level = Math.max(0, Math.min(100, Number(lvl)));
  audio.volume = level / 100;
  volVal.textContent = String(level);
  volSlider.value = String(level);

  if (level === 0) {
    volBtn.innerHTML = ICONS.volMute;
  } else if (level <= 50) {
    volBtn.innerHTML = ICONS.volLow;
  } else {
    volBtn.innerHTML = ICONS.volHigh;
  }
}

function renderControlIcons() {
  shuffleBtn.innerHTML = ICONS.shuffle;
  prevBtn.innerHTML = ICONS.prev;
  playBtn.innerHTML = audio.paused ? ICONS.play : ICONS.pause;
  nextBtn.innerHTML = ICONS.next;
  repeatBtn.innerHTML = ICONS.repeat;
}

const levelToGain = (lvl) => ((lvl - 5) / 5) * 24;

function initEQ() {
  if (audioCtx) return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;

  audioCtx = new Ctx();
  const source = audioCtx.createMediaElementSource(audio);

  eqFilters = EQ_BANDS.map((band, i) => {
    const filter = audioCtx.createBiquadFilter();
    filter.type = i === 0 ? 'lowshelf' : i === EQ_BANDS.length - 1 ? 'highshelf' : 'peaking';
    filter.frequency.value = band.freq;
    if (filter.type === 'peaking') filter.Q.value = band.q;
    filter.gain.value = levelToGain(eqLevels[i]);
    return filter;
  });

  const limiter = audioCtx.createDynamicsCompressor();
  limiter.threshold.value = -4;
  limiter.knee.value = 18;
  limiter.ratio.value = 6;
  limiter.attack.value = 0.004;
  limiter.release.value = 0.15;

  let prevNode = source;
  eqFilters.forEach((filter) => {
    prevNode.connect(filter);
    prevNode = filter;
  });
  prevNode.connect(limiter);
  limiter.connect(audioCtx.destination);
}

function updateEQIndicator() {
  const active = eqLevels.some((lvl) => lvl !== 5);
  eqBtn.classList.toggle('on', active);
}

function buildEQSliders() {
  eqBandsEl.innerHTML = '';
  eqInputs = [];
  eqValueLabels = [];

  EQ_BANDS.forEach((band, i) => {
    const wrap = document.createElement('div');
    wrap.className = 'eq-band';

    const valEl = document.createElement('span');
    valEl.className = 'eq-val';
    valEl.textContent = String(eqLevels[i]);

    const input = document.createElement('input');
    input.type = 'range';
    input.min = 0;
    input.max = 10;
    input.step = 1;
    input.value = eqLevels[i];
    input.setAttribute('aria-label', band.name);

    const label = document.createElement('span');
    label.className = 'eq-label';
    label.textContent = band.name;

    input.addEventListener('input', () => {
      initEQ();
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
      const lvl = Number(input.value);
      eqLevels[i] = lvl;
      valEl.textContent = String(lvl);
      if (eqFilters[i]) eqFilters[i].gain.value = levelToGain(lvl);
      updateEQIndicator();
    });

    wrap.append(valEl, input, label);
    eqBandsEl.appendChild(wrap);
    eqInputs.push(input);
    eqValueLabels.push(valEl);
  });
}

const formatTime = (sec) => {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
};

function resetProgressUI() {
  seekBar.min = 0;
  seekBar.max = 100;
  seekBar.value = 0;
  curTime.textContent = '0:00';
  durTime.textContent = '0:00';
}

function syncDuration() {
  if (Number.isFinite(audio.duration) && audio.duration > 0) {
    seekBar.max = audio.duration;
    durTime.textContent = formatTime(audio.duration);
  }
}

function isAudioFile(file) {
  if (file.type && file.type.startsWith('audio/')) return true;
  const lower = file.name.toLowerCase();
  return AUDIO_EXTS.some((ext) => lower.endsWith(ext));
}

function addFilesToLibrary(fileList, sourceLabel = 'مجلد') {
  const files = Array.from(fileList).filter(isAudioFile);
  if (files.length === 0) return;

  files.sort((a, b) => (a.webkitRelativePath || a.name).localeCompare(b.webkitRelativePath || b.name));

  files.forEach((file) => {
    const rel = file.webkitRelativePath || '';
    const folderName = rel.includes('/') ? rel.split('/')[0] : sourceLabel;
    tracks.push({
      name: file.name.replace(/\.[^/.]+$/, ''),
      folder: folderName,
      url: URL.createObjectURL(file)
    });
  });

  renderFolders();
  renderTracks();
  if (currentIndex === -1 && tracks.length > 0) {
    playTrack(0);
  }
}

function renderFolders() {
  const map = new Map();
  tracks.forEach((t) => {
    map.set(t.folder, (map.get(t.folder) || 0) + 1);
  });

  if (map.size === 0) {
    folderBar.hidden = true;
    folderBar.innerHTML = '';
    return;
  }

  folderBar.hidden = false;
  folderBar.innerHTML = '';

  const allChip = document.createElement('button');
  allChip.type = 'button';
  allChip.className = 'folder-chip' + (selectedFolder === 'ALL' ? ' active' : '');
  allChip.textContent = `الكل (${tracks.length})`;
  allChip.onclick = () => {
    selectedFolder = 'ALL';
    renderFolders();
    renderTracks();
  };
  folderBar.appendChild(allChip);

  map.forEach((count, folderName) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'folder-chip' + (selectedFolder === folderName ? ' active' : '');
    chip.textContent = `${folderName} (${count})`;
    chip.onclick = () => {
      selectedFolder = folderName;
      renderFolders();
      renderTracks();
    };
    folderBar.appendChild(chip);
  });
}

function renderTracks() {
  const query = searchInput.value.trim().toLowerCase();
  trackList.innerHTML = '';

  const filtered = tracks
    .map((t, i) => ({ ...t, index: i }))
    .filter((t) => {
      const folderOk = selectedFolder === 'ALL' || t.folder === selectedFolder;
      const searchOk = t.name.toLowerCase().includes(query) || t.folder.toLowerCase().includes(query);
      return folderOk && searchOk;
    });

  if (filtered.length === 0) {
    trackList.innerHTML = `
      <div class="empty-state">
        <label class="empty-folder-btn" for="folderInput" title="اختيار مجلد صوتي">
          ${ICONS.folder}
        </label>
        <p>${tracks.length === 0 ? 'مكتبتك فاضية حالياً' : 'مفيش نتائج مطابقة للبحث'}</p>
        <small>${tracks.length === 0 ? 'اضغط على أيقونة المجلد لاختيار ملفاتك الصوتية' : 'جرب كلمة تانية أو ارجع لتبويب الكل'}</small>
      </div>`;
    return;
  }

  filtered.forEach((t, idx) => {
    const row = document.createElement('div');
    row.className = 'track-item' + (t.index === currentIndex ? ' active' : '');
    row.innerHTML = `
      <div class="track-num">${t.index === currentIndex ? ICONS.play : idx + 1}</div>
      <div class="track-name">${t.name}</div>
      <span class="track-folder">${t.folder}</span>
    `;
    row.onclick = () => playTrack(t.index);
    trackList.appendChild(row);
  });
}

function playTrack(index) {
  if (!tracks[index]) return;
  initEQ();
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();

  currentIndex = index;
  const track = tracks[index];

  resetProgressUI();
  audio.loop = isRepeat;
  audio.src = track.url;
  audio.load();
  nowTitle.textContent = track.name;
  nowMeta.textContent = track.folder || 'مجلد';

  audio.play()
    .then(() => renderControlIcons())
    .catch(() => renderControlIcons());

  renderTracks();
}

folderInput.addEventListener('change', (e) => {
  addFilesToLibrary(e.target.files, 'مجلد');
  e.target.value = '';
});

searchInput.addEventListener('input', renderTracks);

playBtn.addEventListener('click', () => {
  if (!audio.src) return;
  initEQ();
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();

  if (audio.paused) {
    audio.play().then(renderControlIcons).catch(() => {});
  } else {
    audio.pause();
    renderControlIcons();
  }
});

function getNextIndex() {
  if (tracks.length === 0) return -1;
  if (!isShuffle || tracks.length === 1) {
    return (currentIndex + 1) % tracks.length;
  }
  let rand = Math.floor(Math.random() * tracks.length);
  if (rand === currentIndex) rand = (rand + 1) % tracks.length;
  return rand;
}

nextBtn.addEventListener('click', () => {
  const nextIdx = getNextIndex();
  if (nextIdx !== -1) playTrack(nextIdx);
});

prevBtn.addEventListener('click', () => {
  if (tracks.length === 0) return;
  if (audio.currentTime > 3) {
    audio.currentTime = 0;
    return;
  }
  playTrack((currentIndex - 1 + tracks.length) % tracks.length);
});

shuffleBtn.addEventListener('click', () => {
  isShuffle = !isShuffle;
  shuffleBtn.classList.toggle('on', isShuffle);
  shuffleBtn.setAttribute('aria-pressed', String(isShuffle));
});

repeatBtn.addEventListener('click', () => {
  isRepeat = !isRepeat;
  audio.loop = isRepeat;
  repeatBtn.classList.toggle('on', isRepeat);
  repeatBtn.setAttribute('aria-pressed', String(isRepeat));
});

volBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  const isOpen = !volPanel.hidden;
  setPanelOpen(eqPanel, eqBtn, false);
  setPanelOpen(volPanel, volBtn, !isOpen);
});

volSlider.addEventListener('input', () => {
  updateVolumeUI(volSlider.value);
});

eqBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  const isOpen = !eqPanel.hidden;
  setPanelOpen(volPanel, volBtn, false);
  setPanelOpen(eqPanel, eqBtn, !isOpen);
});

eqResetBtn.addEventListener('click', () => {
  eqLevels = EQ_BANDS.map(() => 5);
  eqInputs.forEach((input, i) => {
    input.value = 5;
    eqValueLabels[i].textContent = '5';
    if (eqFilters[i]) eqFilters[i].gain.value = 0;
  });
  updateEQIndicator();
});

document.addEventListener('click', (e) => {
  if (!eqPanel.hidden && !eqPanel.contains(e.target) && !eqBtn.contains(e.target)) {
    setPanelOpen(eqPanel, eqBtn, false);
  }
  if (!volPanel.hidden && !volPanel.contains(e.target) && !volBtn.contains(e.target)) {
    setPanelOpen(volPanel, volBtn, false);
  }
});

audio.addEventListener('loadedmetadata', syncDuration);
audio.addEventListener('durationchange', syncDuration);

audio.addEventListener('timeupdate', () => {
  syncDuration();
  if (isSeeking) return;
  const max = Number(seekBar.max) || 0;
  const cur = Math.min(audio.currentTime, max || audio.currentTime);
  seekBar.value = cur;
  curTime.textContent = formatTime(cur);
});

audio.addEventListener('play', renderControlIcons);
audio.addEventListener('pause', renderControlIcons);

audio.addEventListener('ended', () => {
  if (isRepeat) {
    audio.currentTime = 0;
    audio.play().then(renderControlIcons).catch(() => {});
  } else {
    audio.pause();
    audio.currentTime = 0;
    seekBar.value = 0;
    curTime.textContent = '0:00';
    renderControlIcons();
  }
});

seekBar.addEventListener('pointerdown', () => { isSeeking = true; });
seekBar.addEventListener('pointerup', () => { isSeeking = false; });
seekBar.addEventListener('change', () => { isSeeking = false; });

seekBar.addEventListener('input', () => {
  const val = Number(seekBar.value);
  curTime.textContent = formatTime(val);
  if (Number.isFinite(audio.duration)) {
    audio.currentTime = Math.min(val, audio.duration);
  }
});

buildEQSliders();
updateEQIndicator();
updateVolumeUI(100);
setPanelOpen(volPanel, volBtn, false);
setPanelOpen(eqPanel, eqBtn, false);
renderControlIcons();
resetProgressUI();
