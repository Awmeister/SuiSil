/* ============================================================
   SUICIDE SILENCE — Interaktiv App Logik
   ============================================================ */

(function () {
  const DATA = window.SS_DATA;
  if (!DATA) return;

  const state = {
    selectedMemberId: DATA.members[0].id,
    activeEra: 'current',
    albumFilter: 'all',
    selectedAlbumId: 'the-cleansing',
    heroTrackIndex: 0,
    heroIsPlaying: false,
    discoTrackLabel: 'Unanswered',
    discoPreviewUrl: DATA.trackPreviews['unanswered'],
    discoIsPlaying: false,
    quizIndex: 0,
    quizScore: 0,
    quizAnswered: false
  };

  function formatTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  /* ------------------------------------------------------------
     1. HERO: 3D TILT, ORBIT COVERS & INTEGRERET LYDAFSPILLER
     ------------------------------------------------------------ */
  function updateHeroAudioUI() {
    const track = DATA.heroTracks[state.heroTrackIndex] || DATA.heroTracks[0];
    const album = DATA.discography.find((a) => a.id === track.albumId) || DATA.discography[3];
    const coverSlot = document.getElementById('hero-player-cover');
    const nowPlaying = document.getElementById('hero-now-playing');
    const albumEl = document.getElementById('hero-player-album');
    const cardEl = document.getElementById('hero-player-card');
    const playBtn = document.getElementById('hero-play-btn');
    const ytLink = document.getElementById('hero-yt-link');
    const statusEl = document.getElementById('hero-player-status');

    if (coverSlot && album) coverSlot.innerHTML = window.createAlbumCoverHTML(album, 120);
    if (nowPlaying) nowPlaying.textContent = track.title;
    if (albumEl) albumEl.textContent = track.album;
    if (cardEl) cardEl.classList.toggle('is-playing', state.heroIsPlaying);
    if (playBtn) playBtn.textContent = state.heroIsPlaying ? '❚❚' : '▶';
    if (ytLink) ytLink.href = buildYouTubeTrackUrl(track.title, track.album);
    if (statusEl) statusEl.textContent = state.heroIsPlaying ? 'AFSPILLER NU' : '30 SEK PREVIEW';
  }

  function renderHeroQuicklist() {
    const list = document.getElementById('hero-quicklist');
    if (!list) return;

    list.innerHTML = DATA.heroTracks
      .map(
        (t, idx) => {
          const isCurrent = idx === state.heroTrackIndex;
          const showPause = isCurrent && state.heroIsPlaying;
          return `
      <button
        type="button"
        class="quick-row ${isCurrent ? 'is-playing' : ''}"
        data-hero-track="${idx}"
      >
        <span class="q-num">${String(idx + 1).padStart(2, '0')}</span>
        <div>
          <strong>${t.title}</strong>
          <small>${t.album}</small>
        </div>
        <span class="q-play" aria-hidden="true">${showPause ? '❚❚' : '▶'}</span>
      </button>
    `;
        }
      )
      .join('');

    list.querySelectorAll('.quick-row').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.heroTrack);
        const track = DATA.heroTracks[idx];
        const audio = document.getElementById('hero-audio');
        const discoAudio = document.getElementById('disco-audio');
        if (!track || !audio) return;

        if (discoAudio && !discoAudio.paused) discoAudio.pause();

        if (idx === state.heroTrackIndex && !audio.paused) {
          audio.pause();
          return;
        }

        if (idx !== state.heroTrackIndex || !audio.src) {
          state.heroTrackIndex = idx;
          audio.src = track.previewUrl;
        }
        audio.play().catch(() => {});
        updateHeroAudioUI();
        renderHeroQuicklist();
      });
    });
  }

  function initHeroAudioPlayer() {
    const audio = document.getElementById('hero-audio');
    const playBtn = document.getElementById('hero-play-btn');
    const progressWrap = document.getElementById('hero-progress-wrap');
    const progressFill = document.getElementById('hero-progress-fill');
    const timeEl = document.getElementById('hero-time');
    if (!audio) return;

    audio.src = DATA.heroTracks[state.heroTrackIndex].previewUrl;

    if (playBtn) {
      playBtn.addEventListener('click', () => {
        const discoAudio = document.getElementById('disco-audio');
        if (discoAudio && !discoAudio.paused) discoAudio.pause();
        if (audio.paused) {
          audio.play().catch(() => {});
        } else {
          audio.pause();
        }
      });
    }

    if (progressWrap) {
      progressWrap.addEventListener('click', (e) => {
        if (!audio.duration) return;
        const r = progressWrap.getBoundingClientRect();
        const pct = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
        audio.currentTime = pct * audio.duration;
      });
    }

    audio.addEventListener('play', () => {
      state.heroIsPlaying = true;
      updateHeroAudioUI();
      renderHeroQuicklist();
    });
    audio.addEventListener('pause', () => {
      state.heroIsPlaying = false;
      updateHeroAudioUI();
      renderHeroQuicklist();
    });
    audio.addEventListener('ended', () => {
      state.heroIsPlaying = false;
      if (progressFill) progressFill.style.width = '0%';
      if (timeEl) timeEl.textContent = `0:00 / ${formatTime(audio.duration || 30)}`;
      updateHeroAudioUI();
      renderHeroQuicklist();
    });
    audio.addEventListener('loadedmetadata', () => {
      if (timeEl) timeEl.textContent = `${formatTime(audio.currentTime)} / ${formatTime(audio.duration || 30)}`;
    });
    audio.addEventListener('timeupdate', () => {
      const dur = audio.duration || 30;
      const pct = Math.min(100, (audio.currentTime / dur) * 100);
      if (progressFill) progressFill.style.width = `${pct.toFixed(1)}%`;
      if (progressWrap) progressWrap.setAttribute('aria-valuenow', String(Math.round(pct)));
      if (timeEl) timeEl.textContent = `${formatTime(audio.currentTime)} / ${formatTime(dur)}`;
    });

    updateHeroAudioUI();
  }

  function initHero() {
    const orbitIds = ['the-cleansing', 'no-time-to-bleed', 'the-black-crown', 'graceless'];
    orbitIds.forEach((id, i) => {
      const slot = document.getElementById(`orbit-art-${i + 1}`);
      const album = DATA.discography.find((a) => a.id === id);
      if (slot && album) {
        slot.innerHTML = window.createAlbumCoverHTML(album, 100 + i);
      }
    });

    initHeroAudioPlayer();
    renderHeroQuicklist();

    document.querySelectorAll('.orbit-card[data-album]').forEach((card) => {
      card.addEventListener('click', () => {
        jumpToAlbum(card.getAttribute('data-album'));
      });
    });

    const stage = document.getElementById('hero-stage');
    const device = document.getElementById('hero-device');
    if (stage && device) {
      stage.addEventListener('mousemove', (e) => {
        const rect = stage.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        device.style.transform = `perspective(900px) rotateY(${x * 9}deg) rotateX(${-y * 7}deg)`;
      });
      stage.addEventListener('mouseleave', () => {
        device.style.transform = 'perspective(900px) rotateY(0deg) rotateX(0deg)';
      });
    }
  }

  /* ------------------------------------------------------------
     2. TIMELINE & HORISONTAL MEDLEMSRÆKKE
     ------------------------------------------------------------ */
  function renderTimeline() {
    const container = document.getElementById('band-timeline');
    if (!container) return;
    container.innerHTML = DATA.timeline
      .map(
        (item) => `
      <article class="timeline-card">
        <span class="timeline-year">${item.year}</span>
        <h3>${item.title}</h3>
        <p>${item.text}</p>
      </article>
    `
      )
      .join('');
  }

  function renderMemberStrip() {
    const strip = document.getElementById('member-strip');
    if (!strip) return;
    strip.innerHTML = DATA.members
      .map(
        (m) => `
      <button
        type="button"
        class="strip-avatar ${m.id === state.selectedMemberId ? 'is-selected' : ''}"
        data-member-id="${m.id}"
        role="option"
        aria-selected="${m.id === state.selectedMemberId}"
      >
        <div class="strip-portrait">${window.createMemberAvatarHTML(m)}</div>
        <span>${m.shortName}</span>
        <small>${m.years}</small>
      </button>
    `
      )
      .join('');

    strip.querySelectorAll('.strip-avatar').forEach((btn) => {
      btn.addEventListener('click', () => {
        selectMember(btn.dataset.memberId, true);
      });
    });
  }

  /* ------------------------------------------------------------
     3. VINYL SPLIT: NUVÆRENDE vs TIDLIGERE MEDLEMMER
     ------------------------------------------------------------ */
  function selectMember(memberId, scrollToSection) {
    const member = DATA.members.find((m) => m.id === memberId);
    if (!member) return;
    state.selectedMemberId = member.id;
    state.activeEra = member.era;
    renderMemberStrip();
    renderVinylSection();

    if (scrollToSection) {
      const target = document.getElementById('medlemmer');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function renderVinylSection() {
    const stage = document.getElementById('vinyl-stage');
    const watermark = document.getElementById('vinyl-watermark');
    const kicker = document.getElementById('vinyl-kicker');
    const heading = document.getElementById('vinyl-heading');
    const sub = document.getElementById('vinyl-sub');
    const spotlight = document.getElementById('member-spotlight');
    const grid = document.getElementById('member-cards-grid');

    if (!stage || !spotlight || !grid) return;

    stage.setAttribute('data-era', state.activeEra);
    document.querySelectorAll('.vinyl-tab').forEach((tab) => {
      tab.classList.toggle('is-active', tab.dataset.era === state.activeEra);
    });

    const filtered = DATA.members.filter((m) => m.era === state.activeEra);
    if (!filtered.some((m) => m.id === state.selectedMemberId)) {
      state.selectedMemberId = filtered[0].id;
    }
    const activeMember = filtered.find((m) => m.id === state.selectedMemberId) || filtered[0];

    if (state.activeEra === 'current') {
      watermark.textContent = 'BESÆTNING';
      kicker.textContent = 'AKTIV LINEUP · 2026';
      heading.textContent = 'De Nuværende Kræfter';
      sub.textContent = 'Efter Chris Garzas afsked i november 2026 består Suicide Silences aktive lineup af disse fire musikere.';
    } else {
      watermark.textContent = 'IKONER';
      kicker.textContent = 'TIDLIGERE MEDLEMMER OG GRUNDLÆGGERE';
      heading.textContent = 'Arven og De Tidligere Medlemmer';
      sub.textContent = 'Mændene, der byggede fundamentet fra Riverside-undergrunden til globale festivalscener.';
    }

    spotlight.innerHTML = `
      <div class="spotlight-top">
        <div class="spotlight-avatar">${window.createMemberAvatarHTML(activeMember)}</div>
        <div>
          <h3>${activeMember.name}</h3>
          <div class="spotlight-role">${activeMember.role} · ${activeMember.years}</div>
        </div>
      </div>
      <p class="spotlight-bio">${activeMember.bio}</p>
      <div class="spotlight-facts">
        ${activeMember.facts.map((f) => `<span class="fact-tag">${f}</span>`).join('')}
      </div>
    `;

    grid.innerHTML = filtered
      .map(
        (m) => `
      <button type="button" class="member-card ${m.id === activeMember.id ? 'is-selected' : ''}" data-card-member="${m.id}">
        <div class="member-card-head">
          <div class="member-card-img">${window.createMemberAvatarHTML(m)}</div>
          <div>
            <h4>${m.name}</h4>
            <small>${m.role} (${m.years})</small>
          </div>
        </div>
        <p>${m.bio}</p>
      </button>
    `
      )
      .join('');

    grid.querySelectorAll('.member-card').forEach((card) => {
      card.addEventListener('click', () => {
        state.selectedMemberId = card.dataset.cardMember;
        renderMemberStrip();
        renderVinylSection();
      });
    });
  }

  function initVinylTabs() {
    document.querySelectorAll('.vinyl-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        state.activeEra = tab.dataset.era;
        renderVinylSection();
      });
    });
  }

  /* ------------------------------------------------------------
     4. DISCOGRAPHY: PREVIEW + TRACKLIST + ACCORDION
     ------------------------------------------------------------ */
  function buildYouTubeTrackUrl(track, albumTitle) {
    const q = encodeURIComponent(`Suicide Silence ${track} ${albumTitle}`);
    return `https://www.youtube.com/results?search_query=${q}`;
  }

  function buildSpotifySearchUrl(query) {
    return `https://open.spotify.com/search/${encodeURIComponent('Suicide Silence ' + query)}`;
  }

  function normTrackKey(name) {
    return name
      .toLowerCase()
      .replace(/f\*\*k/g, 'fuck')
      .replace(/’/g, "'")
      .replace(/\s*\(.*?\)/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  function getPreviewForTrack(trackName, album) {
    const key = normTrackKey(trackName);
    if (DATA.trackPreviews[key]) return DATA.trackPreviews[key];
    for (let i = 0; i < album.tracks.length; i += 1) {
      const fallbackUrl = DATA.trackPreviews[normTrackKey(album.tracks[i])];
      if (fallbackUrl) return fallbackUrl;
    }
    return DATA.heroTracks[0].previewUrl;
  }

  function renderAlbumPreview(autoplay = false) {
    const preview = document.getElementById('album-preview');
    if (!preview) return;
    const index = DATA.discography.findIndex((a) => a.id === state.selectedAlbumId);
    const album = DATA.discography[index >= 0 ? index : 0];
    const activeLabel = state.discoTrackLabel || album.tracks[0] || album.title;
    const activePreviewUrl = state.discoPreviewUrl || getPreviewForTrack(activeLabel, album);

    preview.innerHTML = `
      <div class="preview-head">
        <div class="preview-cover">${window.createAlbumCoverHTML(album, index >= 0 ? index : 0)}</div>
        <div>
          <span class="preview-badge">${album.typeLabel} · ${album.year}</span>
          <h3 class="preview-title">${album.title}</h3>
          <div class="preview-meta">${album.releaseDate} · ${album.label}</div>
        </div>
      </div>
      <p class="preview-summary">${album.summary}</p>
      <div class="audio-player-card audio-player-card-disco" id="disco-player-card">
        <div class="audio-player-top">
          <div class="audio-meta">
            <strong id="disco-now-playing">${activeLabel}</strong>
            <span>${album.title} (${album.year})</span>
            <div class="audio-eq" aria-hidden="true">
              <span></span><span></span><span></span><span></span>
            </div>
          </div>
        </div>
        <div class="audio-controls-row">
          <button type="button" class="audio-play-btn" id="disco-play-btn" aria-label="Afspil eller pause">▶</button>
          <div class="audio-progress-wrap" id="disco-progress-wrap" role="slider" aria-label="Spol i nummeret" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0">
            <div class="audio-progress-fill" id="disco-progress-fill"></div>
          </div>
          <span class="audio-time" id="disco-time">0:00 / 0:30</span>
        </div>
        <div class="audio-footer-row">
          <span class="audio-source-tag">30 sek officiel lydpreview</span>
          <a href="${buildYouTubeTrackUrl(activeLabel, album.title)}" target="_blank" rel="noopener noreferrer" class="audio-yt-ext">Se på YouTube ↗</a>
        </div>
        <audio id="disco-audio" preload="metadata" src="${activePreviewUrl}"></audio>
      </div>
      <div class="preview-links">
        <a href="${buildSpotifySearchUrl(album.title)}" target="_blank" rel="noopener noreferrer" class="btn-pill btn-pill-red">Søg album på Spotify</a>
        <a href="${buildYouTubeTrackUrl(album.title, 'full album')}" target="_blank" rel="noopener noreferrer" class="btn-pill btn-pill-metal">Hele albummet på YouTube ↗</a>
      </div>
      <h4 class="tracklist-title">Tracklist (${album.tracks.length} numre — klik ▶ for at lytte)</h4>
      <ol class="tracklist">
        ${album.tracks
          .map((track, idx) => {
            const isActive = track === activeLabel;
            const hasOwnPreview = Boolean(DATA.trackPreviews[normTrackKey(track)]);
            return `
          <li class="track-item ${isActive ? 'is-active-track' : ''}">
            <span class="track-num">${String(idx + 1).padStart(2, '0')}</span>
            <span>${track}</span>
            <span class="track-actions">
              <button type="button" class="track-link js-play-preview" data-track="${track.replace(/"/g, '&quot;')}" title="${hasOwnPreview ? 'Afspil 30 sek preview' : 'Afspil album-preview'}">▶</button>
              <a class="track-link" href="${buildYouTubeTrackUrl(track, album.title)}" target="_blank" rel="noopener noreferrer" title="Find på YouTube">YT</a>
              <a class="track-link" href="${buildSpotifySearchUrl(track)}" target="_blank" rel="noopener noreferrer" title="Find på Spotify">SP</a>
            </span>
          </li>
        `;
          })
          .join('')}
      </ol>
    `;

    const audio = document.getElementById('disco-audio');
    const cardEl = document.getElementById('disco-player-card');
    const playBtn = document.getElementById('disco-play-btn');
    const progressWrap = document.getElementById('disco-progress-wrap');
    const progressFill = document.getElementById('disco-progress-fill');
    const timeEl = document.getElementById('disco-time');

    if (audio) {
      const syncDiscoState = (playing) => {
        state.discoIsPlaying = playing;
        if (cardEl) cardEl.classList.toggle('is-playing', playing);
        if (playBtn) playBtn.textContent = playing ? '❚❚' : '▶';
      };

      if (playBtn) {
        playBtn.addEventListener('click', () => {
          const heroAudio = document.getElementById('hero-audio');
          if (heroAudio && !heroAudio.paused) heroAudio.pause();
          if (audio.paused) {
            audio.play().catch(() => {});
          } else {
            audio.pause();
          }
        });
      }

      if (progressWrap) {
        progressWrap.addEventListener('click', (e) => {
          if (!audio.duration) return;
          const r = progressWrap.getBoundingClientRect();
          const pct = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
          audio.currentTime = pct * audio.duration;
        });
      }

      audio.addEventListener('play', () => syncDiscoState(true));
      audio.addEventListener('pause', () => syncDiscoState(false));
      audio.addEventListener('ended', () => {
        syncDiscoState(false);
        if (progressFill) progressFill.style.width = '0%';
        if (timeEl) timeEl.textContent = `0:00 / ${formatTime(audio.duration || 30)}`;
      });
      audio.addEventListener('loadedmetadata', () => {
        if (timeEl) timeEl.textContent = `${formatTime(audio.currentTime)} / ${formatTime(audio.duration || 30)}`;
      });
      audio.addEventListener('timeupdate', () => {
        const dur = audio.duration || 30;
        const pct = Math.min(100, (audio.currentTime / dur) * 100);
        if (progressFill) progressFill.style.width = `${pct.toFixed(1)}%`;
        if (progressWrap) progressWrap.setAttribute('aria-valuenow', String(Math.round(pct)));
        if (timeEl) timeEl.textContent = `${formatTime(audio.currentTime)} / ${formatTime(dur)}`;
      });

      if (autoplay) {
        const heroAudio = document.getElementById('hero-audio');
        if (heroAudio && !heroAudio.paused) heroAudio.pause();
        audio.play().catch(() => {});
      }
    }

    preview.querySelectorAll('.js-play-preview').forEach((btn) => {
      btn.addEventListener('click', () => {
        const trackName = btn.dataset.track;
        state.discoTrackLabel = trackName;
        state.discoPreviewUrl = getPreviewForTrack(trackName, album);
        renderAlbumPreview(true);
      });
    });
  }

  function selectAlbum(albumId) {
    const album = DATA.discography.find((a) => a.id === albumId);
    if (!album) return;
    state.selectedAlbumId = albumId;
    const firstPlayable = album.tracks[1] || album.tracks[0] || album.title;
    state.discoTrackLabel = firstPlayable;
    state.discoPreviewUrl = getPreviewForTrack(firstPlayable, album);
  }

  function renderDiscographyAccordion() {
    const list = document.getElementById('disco-accordion');
    if (!list) return;

    const items =
      state.albumFilter === 'all'
        ? DATA.discography
        : DATA.discography.filter((a) => a.type === state.albumFilter);

    list.innerHTML = items
      .map((album) => {
        const isOpen = album.id === state.selectedAlbumId;
        return `
        <article class="acc-item ${isOpen ? 'is-open' : ''}" data-album-id="${album.id}">
          <button type="button" class="acc-trigger" aria-expanded="${isOpen}">
            <div class="acc-title-wrap">
              <span class="acc-year">${album.year}</span>
              <div>
                <span class="acc-title">${album.title}</span>
                <span class="acc-subtitle">${album.typeLabel} · ${album.tracks.length} numre · ${album.label}</span>
              </div>
            </div>
            <span class="acc-plus" aria-hidden="true">+</span>
          </button>
          <div class="acc-panel">
            <div class="acc-panel-inner">
              <div class="acc-panel-content">
                <p style="margin:0 0 0.65rem">${album.summary}</p>
                <div style="display:flex;flex-wrap:wrap;gap:0.5rem;">
                  <a href="${buildSpotifySearchUrl(album.title)}" target="_blank" rel="noopener noreferrer" class="track-link">Åbn på Spotify ↗</a>
                  <a href="${buildYouTubeTrackUrl(album.title, '')}" target="_blank" rel="noopener noreferrer" class="track-link">Åbn på YouTube ↗</a>
                </div>
              </div>
            </div>
          </div>
        </article>
      `;
      })
      .join('');

    list.querySelectorAll('.acc-trigger').forEach((btn) => {
      btn.addEventListener('click', () => {
        const parent = btn.closest('.acc-item');
        const id = parent.dataset.albumId;
        selectAlbum(id);
        renderDiscographyAccordion();
        renderAlbumPreview();
      });
    });
  }

  function initDiscographyFilters() {
    document.querySelectorAll('.filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.albumFilter = btn.dataset.filter;
        document.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('is-active'));
        btn.classList.add('is-active');

        const visible =
          state.albumFilter === 'all'
            ? DATA.discography
            : DATA.discography.filter((a) => a.type === state.albumFilter);
        if (visible.length && !visible.some((a) => a.id === state.selectedAlbumId)) {
          selectAlbum(visible[0].id);
        }
        renderDiscographyAccordion();
        renderAlbumPreview();
      });
    });
  }

  function jumpToAlbum(albumId) {
    state.albumFilter = 'all';
    selectAlbum(albumId);
    document.querySelectorAll('.filter-btn').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.filter === 'all');
    });
    renderDiscographyAccordion();
    renderAlbumPreview();
    const discoEl = document.getElementById('discography');
    if (discoEl) discoEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ------------------------------------------------------------
     5. TRIVIA ACCORDION & INTERAKTIV QUIZ
     ------------------------------------------------------------ */
  function renderTriviaAccordion() {
    const list = document.getElementById('trivia-accordion');
    if (!list) return;

    list.innerHTML = DATA.trivia
      .map(
        (item, idx) => `
      <article class="acc-item ${idx === 0 ? 'is-open' : ''}" data-trivia-index="${idx}">
        <button type="button" class="acc-trigger" aria-expanded="${idx === 0}">
          <div class="acc-title-wrap">
            <span class="acc-year">${item.tag}</span>
            <span class="acc-title">${item.title}</span>
          </div>
          <span class="acc-plus" aria-hidden="true">+</span>
        </button>
        <div class="acc-panel">
          <div class="acc-panel-inner">
            <div class="acc-panel-content">${item.body}</div>
          </div>
        </div>
      </article>
    `
      )
      .join('');

    list.querySelectorAll('.acc-trigger').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = btn.closest('.acc-item');
        const willOpen = !item.classList.contains('is-open');
        item.classList.toggle('is-open', willOpen);
        btn.setAttribute('aria-expanded', String(willOpen));
      });
    });
  }

  let triviaHighlightTimer = 0;

  function openTriviaFact(index) {
    const list = document.getElementById('trivia-accordion');
    if (!list) return;
    const item = list.querySelector(`.acc-item[data-trivia-index="${index}"]`);
    if (!item) return;

    item.classList.add('is-open');
    const trigger = item.querySelector('.acc-trigger');
    if (trigger) trigger.setAttribute('aria-expanded', 'true');

    list.querySelectorAll('.acc-item.is-highlighted').forEach((el) => {
      el.classList.remove('is-highlighted');
    });
    item.classList.add('is-highlighted');
    window.clearTimeout(triviaHighlightTimer);
    triviaHighlightTimer = window.setTimeout(() => {
      item.classList.remove('is-highlighted');
    }, 1800);

    item.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function initTriviaFloatButtons() {
    document.querySelectorAll('.float-beam-btn[data-trivia-index]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const index = Number(btn.dataset.triviaIndex);
        if (!Number.isNaN(index)) {
          openTriviaFact(index);
        }
      });
    });
  }

  function renderQuiz() {
    const body = document.getElementById('quiz-body');
    const progressEl = document.getElementById('quiz-progress');
    const scoreEl = document.getElementById('quiz-score');
    if (!body || !progressEl || !scoreEl) return;

    const total = DATA.quiz.length;
    scoreEl.textContent = String(state.quizScore);

    if (state.quizIndex >= total) {
      progressEl.textContent = `${total} / ${total}`;
      const pct = Math.round((state.quizScore / total) * 100);
      let verdict = 'Du har stadig lidt deathcore at indhente!';
      if (pct >= 85) verdict = 'Ægte Riverside Deathcore-Mester!';
      else if (pct >= 50) verdict = 'Solid viden om Suicide Silence!';

      body.innerHTML = `
        <div class="quiz-result">
          <span class="vinyl-kicker">QUIZ GENNEMFØRT</span>
          <h4>${state.quizScore} ud af ${total} rigtige (${pct}%)</h4>
          <p style="color:var(--text-dim);margin:0 0 1.4rem;">${verdict}</p>
          <button type="button" class="btn-pill btn-pill-red" id="quiz-restart">Prøv quizzen igen</button>
        </div>
      `;
      document.getElementById('quiz-restart').addEventListener('click', () => {
        state.quizIndex = 0;
        state.quizScore = 0;
        state.quizAnswered = false;
        renderQuiz();
      });
      return;
    }

    const q = DATA.quiz[state.quizIndex];
    progressEl.textContent = `${state.quizIndex + 1} / ${total}`;
    state.quizAnswered = false;

    body.innerHTML = `
      <p class="quiz-question">${q.q}</p>
      <div class="quiz-options">
        ${q.options
          .map(
            (opt, idx) => `
          <button type="button" class="quiz-opt" data-opt="${idx}">${opt}</button>
        `
          )
          .join('')}
      </div>
      <div id="quiz-feedback-slot"></div>
    `;

    body.querySelectorAll('.quiz-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.quizAnswered) return;
        state.quizAnswered = true;
        const chosen = Number(btn.dataset.opt);
        const isCorrect = chosen === q.answer;
        if (isCorrect) state.quizScore += 1;
        scoreEl.textContent = String(state.quizScore);

        body.querySelectorAll('.quiz-opt').forEach((o, i) => {
          o.disabled = true;
          if (i === q.answer) o.classList.add('is-correct');
          else if (i === chosen && !isCorrect) o.classList.add('is-wrong');
        });

        const slot = document.getElementById('quiz-feedback-slot');
        slot.innerHTML = `
          <div class="quiz-feedback">
            <p><strong>${isCorrect ? 'Korrekt!' : 'Forkert!'}</strong> ${q.explain}</p>
            <button type="button" class="btn-pill btn-pill-red" id="quiz-next">
              ${state.quizIndex + 1 < total ? 'Næste spørgsmål →' : 'Se resultat'}
            </button>
          </div>
        `;
        document.getElementById('quiz-next').addEventListener('click', () => {
          if (document.activeElement && typeof document.activeElement.blur === 'function') {
            document.activeElement.blur();
          }
          state.quizIndex += 1;
          renderQuiz();
        });
      });
    });
  }

  /* ------------------------------------------------------------
     6. TUMBLING PILL PIT
     ------------------------------------------------------------ */
  function renderPillPit() {
    const pit = document.getElementById('pill-pit');
    if (!pit) return;
    pit.innerHTML = DATA.pills
      .map(
        (pill) => `
      <button type="button" class="tumble-pill ${pill.red ? 'is-red' : ''}" data-album="${pill.albumId}">
        ${pill.label}
      </button>
    `
      )
      .join('');

    pit.querySelectorAll('.tumble-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        jumpToAlbum(btn.dataset.album);
      });
    });
  }

  /* ------------------------------------------------------------
     7. NAVIGATION, MODAL & SCROLL REVEAL
     ------------------------------------------------------------ */
  function initUIControls() {
    const navToggle = document.getElementById('nav-toggle');
    const mobileNav = document.getElementById('mobile-nav');
    if (navToggle && mobileNav) {
      navToggle.addEventListener('click', () => {
        const isHidden = mobileNav.hasAttribute('hidden');
        if (isHidden) {
          mobileNav.removeAttribute('hidden');
          navToggle.setAttribute('aria-expanded', 'true');
        } else {
          mobileNav.setAttribute('hidden', '');
          navToggle.setAttribute('aria-expanded', 'false');
        }
      });
      mobileNav.querySelectorAll('a').forEach((a) => {
        a.addEventListener('click', () => {
          mobileNav.setAttribute('hidden', '');
          navToggle.setAttribute('aria-expanded', 'false');
        });
      });
    }

    const modal = document.getElementById('player-modal');
    const openBtns = [
      document.getElementById('open-player-modal'),
      document.getElementById('footer-open-player')
    ];
    const closeBtn = document.getElementById('close-player-modal');

    openBtns.forEach((btn) => {
      if (btn && modal) {
        btn.addEventListener('click', () => modal.removeAttribute('hidden'));
      }
    });

    if (closeBtn && modal) {
      closeBtn.addEventListener('click', () => modal.setAttribute('hidden', ''));
      modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.setAttribute('hidden', '');
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !modal.hasAttribute('hidden')) {
          modal.setAttribute('hidden', '');
        }
      });
    }

    const bridgeBtn = document.getElementById('bridge-scroll-top');
    if (bridgeBtn) {
      bridgeBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    const reveals = document.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.1 }
      );
      reveals.forEach((el) => observer.observe(el));
    } else {
      reveals.forEach((el) => el.classList.add('is-visible'));
    }
  }

  /* ------------------------------------------------------------
     8. BORDER BEAM PANEL (Motiq spring-physics twin comets)
     ------------------------------------------------------------ */
  function initBorderBeamPanels() {
    const panels = document.querySelectorAll('.border-beam-panel');
    if (!panels.length) return;

    const mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    const PARKED_ANGLE = 40;
    const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

    class BeamSpring {
      constructor(value, k, d) {
        this.x = value;
        this.v = 0;
        this.target = value;
        this.k = k;
        this.d = d;
      }
      step(dt) {
        const a = this.k * (this.target - this.x) - this.d * this.v;
        this.v += a * dt;
        this.x += this.v * dt;
        return this.x;
      }
    }

    panels.forEach((panel) => {
      const seed = Number(panel.dataset.beamSeed || 1);
      const idleSpeed = 42;
      const hoverSpeed = 240;
      const startAngle = (((seed * 137.508) % 360) + 360) % 360;
      const spring = new BeamSpring(idleSpeed, 30, 11);
      let angle = startAngle;
      let onScreen = true;
      let tabVisible = document.visibilityState !== 'hidden';
      let raf = 0;
      let last = 0;

      const paint = (deg) => {
        const norm = (((deg % 360) + 360) % 360).toFixed(2);
        panel.style.setProperty('--mk-beam-a', `${norm}deg`);
      };

      const isReduced = () => Boolean(mq && mq.matches);

      const syncLoop = () => {
        const staticMode = isReduced();
        const paused = !onScreen || !tabVisible;
        panel.setAttribute('data-motion', staticMode ? 'static' : 'animated');
        panel.setAttribute('data-paused', paused ? 'true' : 'false');

        if (staticMode) {
          if (raf) {
            cancelAnimationFrame(raf);
            raf = 0;
          }
          angle = PARKED_ANGLE;
          spring.x = spring.target = idleSpeed;
          spring.v = 0;
          paint(PARKED_ANGLE);
          return;
        }

        if (paused) {
          if (raf) {
            cancelAnimationFrame(raf);
            raf = 0;
          }
          last = 0;
          return;
        }

        if (!raf) {
          last = 0;
          const frame = (now) => {
            if (!last) last = now;
            const dt = clamp((now - last) / 1000, 0, 0.05);
            last = now;
            angle += spring.step(dt) * dt;
            paint(angle);
            raf = requestAnimationFrame(frame);
          };
          raf = requestAnimationFrame(frame);
        }
      };

      panel.addEventListener('pointerenter', () => { spring.target = hoverSpeed; });
      panel.addEventListener('pointerleave', () => { spring.target = idleSpeed; });
      panel.addEventListener('focus', () => { spring.target = hoverSpeed; });
      panel.addEventListener('blur', () => { spring.target = idleSpeed; });

      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver(
          (entries) => {
            onScreen = entries.some((e) => e.isIntersecting);
            syncLoop();
          },
          { threshold: 0.05 }
        );
        io.observe(panel);
      }

      document.addEventListener('visibilitychange', () => {
        tabVisible = document.visibilityState !== 'hidden';
        syncLoop();
      });

      if (mq && typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', syncLoop);
      }

      paint(startAngle);
      syncLoop();
    });
  }

  /* ------------------------------------------------------------
     9. FOOTER SKULL EXPLOSION GIF
     ------------------------------------------------------------ */
  function initSkullExplosion() {
    const trigger = document.getElementById('skull-trigger');
    const gif = document.getElementById('skull-explosion-gif');
    if (!trigger || !gif) return;

    const GIF_DURATION_MS = 2940;
    let hideTimer = 0;

    trigger.addEventListener('click', () => {
      if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = 0;
      }

      gif.hidden = false;
      gif.src = `assets/effects/explosion.gif?t=${Date.now()}`;

      hideTimer = setTimeout(() => {
        gif.hidden = true;
        gif.removeAttribute('src');
        hideTimer = 0;
      }, GIF_DURATION_MS);
    });
  }

  /* ------------------------------------------------------------
     10. 3D PERSPECTIVE GALLERY (20 bandbilleder + Lightbox)
     ------------------------------------------------------------ */
  function initPerspectiveGallery() {
    const section = document.getElementById('galleri');
    const stage = document.getElementById('gallery-stage');
    const prevBtn = document.getElementById('gallery-prev');
    const nextBtn = document.getElementById('gallery-next');
    const counter = document.getElementById('gallery-counter');
    const lightbox = document.getElementById('gallery-lightbox');
    const lbImg = document.getElementById('lightbox-img');
    const lbTitle = document.getElementById('lightbox-title');
    const lbSub = document.getElementById('lightbox-subtitle');
    const lbCount = document.getElementById('lightbox-count');
    const lbClose = document.getElementById('lightbox-close');
    const lbPrev = document.getElementById('lightbox-prev');
    const lbNext = document.getElementById('lightbox-next');

    const items = DATA.gallery || [];
    if (!section || !stage || !items.length) return;

    let active = Math.floor(items.length / 2);
    let pos = active;
    let target = active;
    const clamp = (n) => Math.max(0, Math.min(items.length - 1, n));

    stage.innerHTML = items
      .map(
        (it, i) => `
      <div class="gallery-card-wrap" data-gal-idx="${i}">
        <button
          type="button"
          class="gallery-card-btn"
          aria-label="${it.title}, ${it.subtitle}"
          aria-current="${i === active}"
        >
          <img src="${it.src}" alt="${it.title} — ${it.subtitle}" class="gallery-card-img" />
          <span aria-hidden="true" class="gallery-card-stripes"></span>
          <span aria-hidden="true" class="gallery-card-sheen"></span>
          <span class="gallery-card-caption">
            <span class="gallery-card-title">${it.title}</span>
            <span class="gallery-card-sub">${it.subtitle}</span>
          </span>
        </button>
      </div>
    `
      )
      .join('');

    const cards = Array.from(stage.querySelectorAll('.gallery-card-wrap'));
    const buttons = Array.from(stage.querySelectorAll('.gallery-card-btn'));

    function syncUI() {
      target = active;
      if (counter) counter.textContent = `${active + 1} / ${items.length}`;
      if (prevBtn) prevBtn.disabled = active === 0;
      if (nextBtn) nextBtn.disabled = active === items.length - 1;
      buttons.forEach((btn, i) => {
        btn.setAttribute('aria-current', String(i === active));
      });
      if (lightbox && !lightbox.hasAttribute('hidden')) {
        updateLightboxContent();
      }
    }

    function updateLightboxContent() {
      const it = items[active];
      if (!it || !lbImg) return;
      lbImg.src = it.src;
      lbImg.alt = `${it.title} — ${it.subtitle}`;
      if (lbTitle) lbTitle.textContent = it.title;
      if (lbSub) lbSub.textContent = it.subtitle;
      if (lbCount) lbCount.textContent = `${active + 1} / ${items.length}`;
      if (lbPrev) lbPrev.disabled = active === 0;
      if (lbNext) lbNext.disabled = active === items.length - 1;
    }

    function openLightbox() {
      if (!lightbox) return;
      updateLightboxContent();
      lightbox.removeAttribute('hidden');
    }

    function closeLightbox() {
      if (!lightbox) return;
      lightbox.setAttribute('hidden', '');
    }

    buttons.forEach((btn, i) => {
      btn.addEventListener('click', () => {
        if (i === active || Math.abs(i - pos) < 0.75) {
          active = i;
          syncUI();
          openLightbox();
        } else {
          active = i;
          syncUI();
        }
      });
    });

    stage.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = stage.getBoundingClientRect();
      const nextIdx = clamp(Math.round(((e.clientX - r.left) / r.width) * (items.length - 1)));
      if (nextIdx !== active) {
        active = nextIdx;
        syncUI();
      }
    });

    section.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        active = clamp(active + 1);
        syncUI();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        active = clamp(active - 1);
        syncUI();
      }
    });

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        active = clamp(active - 1);
        syncUI();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        active = clamp(active + 1);
        syncUI();
      });
    }

    if (lbClose && lightbox) {
      lbClose.addEventListener('click', closeLightbox);
      lightbox.addEventListener('click', (e) => {
        if (e.target === lightbox) closeLightbox();
      });
    }
    if (lbPrev) {
      lbPrev.addEventListener('click', () => {
        active = clamp(active - 1);
        syncUI();
      });
    }
    if (lbNext) {
      lbNext.addEventListener('click', () => {
        active = clamp(active + 1);
        syncUI();
      });
    }

    document.addEventListener('keydown', (e) => {
      if (!lightbox || lightbox.hasAttribute('hidden')) return;
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowRight') {
        active = clamp(active + 1);
        syncUI();
      } else if (e.key === 'ArrowLeft') {
        active = clamp(active - 1);
        syncUI();
      }
    });

    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const loop = () => {
      pos += (target - pos) * (reduce ? 1 : 0.1);
      const w = Math.min(280, (stage.clientWidth || 800) * 0.46);
      cards.forEach((el, i) => {
        const d = i - pos;
        const a = Math.min(Math.abs(d), 3);
        const tx = d * w * 0.74;
        const tz = -a * 110;
        const ry = Math.max(-1, Math.min(1, -d)) * Math.min(a, 1.4) * 38;
        const sc = 1 - a * 0.04;
        el.style.transform = `translate3d(${tx}px,0,${tz}px) rotateY(${ry}deg) scale(${sc})`;
        el.style.opacity = String(1 - Math.min(a / 3.4, 0.85));
        el.style.zIndex = String(100 - Math.round(a * 10));
        el.style.pointerEvents = Math.abs(d) > 3.6 ? 'none' : 'auto';
      });
      requestAnimationFrame(loop);
    };

    syncUI();
    requestAnimationFrame(loop);
  }

  /* ------------------------------------------------------------
     11. CRIMSON FIRE TRAIL CURSOR (Ildkugle-mus + klik-gnister)
     ------------------------------------------------------------ */
  function initFireTrailCursor() {
    const canvas = document.getElementById('fire-trail-canvas');
    if (!canvas) return;

    const mqReduced = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    const mqTouchOnly = window.matchMedia ? window.matchMedia('(hover: none) and (pointer: coarse)') : null;
    if ((mqReduced && mqReduced.matches) || (mqTouchOnly && mqTouchOnly.matches)) {
      canvas.style.display = 'none';
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cfg = {
      count: 5,
      rise: 2,
      size: 4,
      pointerAnim: true,
      pointerAlpha: 0.35,
      pointerSizeMult: 1.5,
      clickAnim: true,
      clickEmberCount: 25
    };

    let particles = [];
    let mx = 0;
    let my = 0;
    let hasMoved = false;
    let pointerInside = false;
    let raf = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const checkPointer = (cx, cy) =>
      document
        .elementsFromPoint(cx, cy)
        .some(
          (el) =>
            ['BUTTON', 'INPUT', 'A', 'LABEL'].includes(el.tagName) ||
            el.classList.contains('btn') ||
            el.classList.contains('orbit-card') ||
            el.classList.contains('tumble-pill')
        );

    class Flame {
      constructor(x, y) {
        this.x = x + (Math.random() - 0.5) * 8;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 1.8;
        this.vy = -(Math.random() * cfg.rise + 1.2);
        this.life = 1;
        this.decay = Math.random() * 0.028 + 0.016;
        this.size = Math.random() * cfg.size + 4;
        this.isEmber = false;
      }

      update() {
        this.x += this.vx;
        this.y += this.vy;
        if (!this.isEmber) {
          this.vx += (Math.random() - 0.5) * 0.35;
        } else {
          this.vy += 0.06;
        }
        this.life -= this.decay;
        this.size *= 0.968;
      }

      draw(c, isPointer) {
        const hue =
          this.life > 0.62
            ? 14 - (1 - this.life) * 20
            : this.life > 0.24
              ? 355
              : 350;
        const sat = this.life > 0.24 ? 100 : Math.max(0, (this.life / 0.24) * 70);
        const lit = this.life > 0.62 ? 56 + this.life * 20 : this.life > 0.24 ? 44 + this.life * 12 : 28;

        c.save();
        let alpha = Math.max(0, this.life * 0.92);
        let currentSize = Math.max(0.1, this.size);

        if (cfg.pointerAnim && isPointer && !this.isEmber) {
          alpha *= cfg.pointerAlpha;
          currentSize *= cfg.pointerSizeMult;
        }

        c.globalAlpha = alpha;
        c.fillStyle = `hsl(${hue},${sat}%,${lit}%)`;
        c.shadowColor = `hsl(355,100%,52%)`;
        c.shadowBlur = 14;
        c.beginPath();
        c.arc(this.x, this.y, currentSize, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
    }

    const onMove = (e) => {
      mx = e.clientX;
      my = e.clientY;
      hasMoved = true;
      pointerInside = true;
    };

    const onLeave = () => {
      pointerInside = false;
    };

    const onClick = (e) => {
      if (!cfg.clickAnim) return;
      mx = e.clientX;
      my = e.clientY;
      hasMoved = true;
      for (let i = 0; i < cfg.clickEmberCount; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 4.5 + 2.0;
        const ember = new Flame(mx, my);
        ember.vx = Math.cos(angle) * speed;
        ember.vy = Math.sin(angle) * speed - 1.0;
        ember.decay = Math.random() * 0.035 + 0.015;
        ember.size = Math.random() * 5 + 3;
        ember.isEmber = true;
        particles.push(ember);
      }
    };

    window.addEventListener('mousemove', onMove);
    document.addEventListener('mouseleave', onLeave);
    window.addEventListener('click', onClick);

    const loop = () => {
      if (mqReduced && mqReduced.matches) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        canvas.style.display = 'none';
        raf = 0;
        return;
      }

      if (document.visibilityState === 'hidden') {
        raf = requestAnimationFrame(loop);
        return;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const isPointer = hasMoved && pointerInside && cfg.pointerAnim && checkPointer(mx, my);
      if (hasMoved && pointerInside) {
        for (let i = 0; i < cfg.count; i += 1) {
          particles.push(new Flame(mx, my));
        }
      }

      particles = particles.filter((p) => p.life > 0);
      particles.forEach((p) => {
        p.update();
        p.draw(ctx, isPointer);
      });

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);

    if (mqReduced && typeof mqReduced.addEventListener === 'function') {
      mqReduced.addEventListener('change', (e) => {
        if (!e.matches && !raf) {
          canvas.style.display = 'block';
          raf = requestAnimationFrame(loop);
        }
      });
    }
  }

  /* ------------------------------------------------------------
     12. FOOTER DOOM-STYLE PIXEL FIRE (8px dyb blodrød/crimson ild)
     ------------------------------------------------------------ */
  function initFooterPixelFire() {
    const footer = document.querySelector('.radar-footer');
    const canvas = document.getElementById('footer-fire-canvas');
    if (!footer || !canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const CELL = 8;
    const STEP_MS = 42;
    const mqReduced = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

    // 36 trin: gennemsigtig obsidian -> dyb kul/burgundy -> blodrød -> crimson glød
    const palette = [];
    for (let i = 0; i < 36; i += 1) {
      if (i <= 2) {
        palette.push(null);
      } else {
        const t = (i - 2) / 33;
        const r = Math.round(28 + t * 204);
        const g = Math.round(3 + Math.pow(t, 2.2) * 32);
        const b = Math.round(7 + Math.pow(t, 1.8) * 34);
        const a = (0.18 + Math.pow(t, 0.9) * 0.72).toFixed(2);
        palette.push(`rgba(${r},${g},${b},${a})`);
      }
    }

    let cols = 0;
    let rows = 0;
    let heat = new Uint8Array(0);
    let onScreen = true;
    let raf = 0;
    let lastTick = 0;

    function stepFire() {
      for (let x = 0; x < cols; x += 1) {
        heat[(rows - 1) * cols + x] = Math.random() < 0.08 ? 30 + Math.floor(Math.random() * 5) : 35;
      }

      for (let y = 1; y < rows; y += 1) {
        const srcRow = y * cols;
        const dstRow = (y - 1) * cols;
        for (let x = 0; x < cols; x += 1) {
          const srcHeat = heat[srcRow + x];
          if (srcHeat === 0) {
            heat[dstRow + x] = 0;
            continue;
          }
          const rand = Math.floor(Math.random() * 3);
          const wind = rand - 1;
          const dstX = Math.max(0, Math.min(cols - 1, x + wind));
          const cool = Math.random() < 0.42 ? 1 : 0;
          const next = srcHeat - cool;
          heat[dstRow + dstX] = next > 0 ? next : 0;
        }
      }
    }

    function drawFire() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let y = 0; y < rows; y += 1) {
        const rowOff = y * cols;
        for (let x = 0; x < cols; x += 1) {
          const h = heat[rowOff + x];
          const clr = palette[h];
          if (!clr) continue;
          ctx.fillStyle = clr;
          ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
        }
      }
    }

    function setupGrid() {
      const w = footer.clientWidth || window.innerWidth;
      const h = footer.clientHeight || 520;
      canvas.width = w;
      canvas.height = h;
      cols = Math.max(1, Math.ceil(w / CELL));
      rows = Math.max(1, Math.ceil(h / CELL));
      heat = new Uint8Array(cols * rows);
      for (let i = 0; i < 65; i += 1) {
        stepFire();
      }
      drawFire();
    }

    setupGrid();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(setupGrid);
      ro.observe(footer);
    } else {
      window.addEventListener('resize', setupGrid);
    }

    const syncLoop = () => {
      const reduced = Boolean(mqReduced && mqReduced.matches);
      const hidden = document.visibilityState === 'hidden';
      const shouldRun = !reduced && !hidden && onScreen;

      if (!shouldRun) {
        if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
        return;
      }

      if (!raf) {
        lastTick = 0;
        const loop = (now) => {
          if (!lastTick) lastTick = now;
          if (now - lastTick >= STEP_MS) {
            lastTick = now;
            stepFire();
            drawFire();
          }
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
      }
    };

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          onScreen = entries.some((e) => e.isIntersecting);
          syncLoop();
        },
        { threshold: 0.02 }
      );
      io.observe(footer);
    }

    document.addEventListener('visibilitychange', syncLoop);
    if (mqReduced && typeof mqReduced.addEventListener === 'function') {
      mqReduced.addEventListener('change', syncLoop);
    }

    syncLoop();
  }

  /* ------------------------------------------------------------
     BOOT
     ------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', () => {
    initHero();
    renderTimeline();
    renderMemberStrip();
    initVinylTabs();
    renderVinylSection();
    initDiscographyFilters();
    renderDiscographyAccordion();
    renderAlbumPreview();
    renderTriviaAccordion();
    initTriviaFloatButtons();
    renderQuiz();
    renderPillPit();
    initUIControls();
    initBorderBeamPanels();
    initSkullExplosion();
    initPerspectiveGallery();
    initFireTrailCursor();
    initFooterPixelFire();
  });
})();
