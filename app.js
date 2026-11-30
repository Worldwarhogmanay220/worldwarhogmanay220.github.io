const pageSize = 10;
const bookmarkStorageKey = "quraanly.reader.bookmarks.v1";
const readerPrefsStorageKey = "quraanly.reader.prefs.v1";
const quranApiBase = "https://api.quran.com/api/v4";
const defaultTranslationIds = [20];
const defaultTafsirIds = [169];

const surahSelect = document.getElementById("surahSelect");
const navSelectLabel = document.getElementById("navSelectLabel");
const chapterPageSelect = document.getElementById("chapterPageSelect");
const navSelectField = chapterPageSelect?.closest(".compact-field");
const versePageSizeSelect = document.getElementById("versePageSizeSelect");
const translationSelect = document.getElementById("translationSelect");
const tafsirSelect = document.getElementById("tafsirSelect");
const toggleTranslation = document.getElementById("toggleTranslation");
const toggleTafsir = document.getElementById("toggleTafsir");
const versesViewport = document.getElementById("versesViewport");
const versesEl = document.getElementById("verses");
const pageInfoEl = document.getElementById("pageInfo");
const prevPageSideBtn = document.getElementById("prevPageSideBtn");
const nextPageSideBtn = document.getElementById("nextPageSideBtn");
const homeSummary = document.getElementById("homeSummary");
const openReadBtn = document.getElementById("openReadBtn");
const readerHeading = document.getElementById("readerHeading");
const readerSettingsToggle = document.getElementById("readerSettingsToggle");
const surahMenu = document.getElementById("surahMenu");
const surahMenuToggle = document.getElementById("surahMenuToggle");
const surahMenuLabel = document.getElementById("surahMenuLabel");
const surahMenuSearch = document.getElementById("surahMenuSearch");
const surahMenuList = document.getElementById("surahMenuList");
const topPageInfo = document.getElementById("topPageInfo");
const topSubInfo = document.getElementById("topSubInfo");
const topBookmarkBtn = document.getElementById("topBookmarkBtn");
const topBookmarkIcon = document.getElementById("topBookmarkIcon");
const appTabs = Array.from(document.querySelectorAll(".app-tab"));
const readingOptions = document.getElementById("readingOptions");
const homeFeature = document.getElementById("feature-home");
const readerFeature = document.getElementById("feature-reader");

let surahs = [];
let currentSurah = null;
let currentPage = 1;
let readingMode = "verse";
let currentFeature = "verse";
let settingsOpen = false;
let touchStartX = 0;
let touchStartY = 0;
let bookmarks = [];
let translationResources = [];
let tafsirResources = [];
const arabicChapterCache = new Map();
const translationCache = new Map();
const tafsirCache = new Map();
const ayahAudioCache = new Map();
let currentAudio = null;
let playingAyahKey = null;
let toolbarAyah = null;
let versePageSizeSetting = "all";

function loadReaderPrefs() {
  try {
    const raw = localStorage.getItem(readerPrefsStorageKey);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function saveReaderPrefs() {
  const prefs = {
    surahId: Number(surahSelect.value) || null,
    page: Number(chapterPageSelect.value) || null,
    readingMode,
    currentFeature,
    settingsOpen,
    versePageSize: versePageSizeSetting,
    showTranslation: Boolean(toggleTranslation.checked),
    showTafsir: Boolean(toggleTafsir.checked),
    translationIds: getSelectedIds(translationSelect),
    tafsirIds: getSelectedIds(tafsirSelect)
  };
  localStorage.setItem(readerPrefsStorageKey, JSON.stringify(prefs));
}

async function getJson(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to load ${url}: ${response.status}`);
  }
  return response.json();
}

function getSelectedIds(selectEl) {
  return Array.from(selectEl.selectedOptions).map((option) => Number(option.value));
}

function stripHtml(htmlText) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlText || "", "text/html");
  return doc.body.textContent || "";
}

function setModeByFeature(featureKey) {
  if (featureKey === "verse") {
    readingMode = "verse";
  } else if (featureKey === "reading") {
    readingMode = "page";
  }
}

function updateReaderUiForMode() {
  if (navSelectLabel) {
    navSelectLabel.textContent = readingMode === "verse" ? "All Ayat" : "Page";
  }
  if (navSelectField) {
    navSelectField.hidden = readingMode === "verse";
  }
  if (readingOptions) {
    readingOptions.hidden = readingMode !== "verse" || !settingsOpen;
  }
  if (readerSettingsToggle) {
    readerSettingsToggle.hidden = currentFeature !== "verse";
    readerSettingsToggle.setAttribute("aria-expanded", String(settingsOpen));
  }
  if (prevPageSideBtn) {
    prevPageSideBtn.hidden = readingMode === "verse";
  }
  if (nextPageSideBtn) {
    nextPageSideBtn.hidden = readingMode === "verse";
  }
}

function showFeature(featureKey) {
  currentFeature = featureKey;
  setModeByFeature(featureKey);
  updateReaderUiForMode();

  appTabs.forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.feature === featureKey);
  });

  const showReader = featureKey !== "home";
  homeFeature.classList.toggle("active", !showReader);
  readerFeature.classList.toggle("active", showReader);

  if (showReader) {
    populateChapterPages();
    renderCurrentPage().catch((error) => {
      versesEl.innerHTML = `<p>Render error: ${error.message}</p>`;
    });
  }

  saveReaderPrefs();
}

function populateSurahSelect() {
  surahSelect.innerHTML = "";
  surahs.forEach((entry) => {
    const option = document.createElement("option");
    option.value = String(entry.id);
    option.textContent = `${entry.id}. ${entry.nameSimple} (${entry.nameArabic})`;
    surahSelect.append(option);
  });
  renderSurahMenuList(surahs);
}

function renderSurahMenuList(list) {
  if (!surahMenuList) {
    return;
  }
  surahMenuList.innerHTML = "";
  list.forEach((entry) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "surah-menu-item";
    if (currentSurah && currentSurah.id === entry.id) {
      item.classList.add("active");
    }
    item.innerHTML = `<span>${entry.id}</span><span>${entry.nameSimple}</span>`;
    item.addEventListener("click", () => {
      surahSelect.value = String(entry.id);
      onSurahChange().catch((error) => {
        versesEl.innerHTML = `<p>Render error: ${error.message}</p>`;
      });
      closeSurahMenu();
    });
    surahMenuList.append(item);
  });
}

function updateSurahMenuLabel() {
  if (!surahMenuLabel || !currentSurah) {
    return;
  }
  surahMenuLabel.textContent = `${currentSurah.id}. ${currentSurah.nameSimple}`;
}

function closeSurahMenu() {
  if (!surahMenu) {
    return;
  }
  surahMenu.classList.remove("open");
  if (surahMenuToggle) {
    surahMenuToggle.setAttribute("aria-expanded", "false");
  }
}

function populateChapterPages() {
  chapterPageSelect.innerHTML = "";
  if (!currentSurah || !currentSurah.verses.length) {
    return;
  }

  if (readingMode === "verse") {
    const configuredSize =
      versePageSizeSetting === "all" ? currentSurah.verses.length : Number(versePageSizeSetting);
    const versePageSize = Number.isFinite(configuredSize) && configuredSize > 0 ? configuredSize : currentSurah.verses.length;
    const totalVersePages = Math.max(1, Math.ceil(currentSurah.verses.length / versePageSize));
    for (let page = 1; page <= totalVersePages; page += 1) {
      const option = document.createElement("option");
      option.value = String(page);
      const startAyah = (page - 1) * versePageSize + 1;
      const endAyah = Math.min(page * versePageSize, currentSurah.verses.length);
      option.textContent = `${startAyah}-${endAyah}`;
      chapterPageSelect.append(option);
    }
    const safePage = Math.min(Math.max(1, currentPage), totalVersePages);
    chapterPageSelect.value = String(safePage);
    currentPage = safePage;
    return;
  }

  const totalUnits = Math.max(1, Math.ceil(currentSurah.verses.length / pageSize));
  const unitLabel = "Page";

  for (let page = 1; page <= totalUnits; page += 1) {
    const option = document.createElement("option");
    option.value = String(page);
    option.textContent = `${unitLabel} ${page}`;
    chapterPageSelect.append(option);
  }

  const safePage = Math.min(Math.max(1, currentPage), totalUnits);
  chapterPageSelect.value = String(safePage);
  currentPage = safePage;
}

function populateResourceOptions(selectEl, resources, defaultIds) {
  selectEl.innerHTML = "";
  resources.forEach((resource) => {
    const option = document.createElement("option");
    option.value = String(resource.id);
    option.textContent = resource.name;
    option.selected = defaultIds.includes(resource.id);
    selectEl.append(option);
  });
}

function createVerseCard(verse) {
  const card = document.createElement("article");
  card.className = "verse";
  const bookmarkId = `${currentSurah.id}:${verse.ayah}`;
  const ayahKey = `${currentSurah.id}:${verse.ayah}`;
  const isMarked = bookmarks.some((item) => item.id === bookmarkId);
  const bookmarkIcon = isMarked ? "bi-bookmark-fill" : "bi-bookmark";
  card.innerHTML = `
    <p class="verse-number">${currentSurah.id}:${verse.ayah}</p>
    <p class="arabic">${verse.arabic}</p>
    <div class="ayah-actions">
      <button
        type="button"
        class="ayah-play-btn"
        data-ayah-play="${verse.ayah}"
        data-ayah-key="${ayahKey}"
        aria-label="Play ayah ${verse.ayah}"
        title="Play ayah ${verse.ayah}"
      >
        <i class="bi bi-play-fill" aria-hidden="true"></i>
      </button>
      <button
        type="button"
        class="ayah-bookmark-btn"
        data-ayah-bookmark="${verse.ayah}"
        aria-label="Bookmark ayah ${verse.ayah}"
        title="Bookmark ayah ${verse.ayah}"
      >
        <i class="bi ${bookmarkIcon}" aria-hidden="true"></i>
      </button>
    </div>
  `;

  const actionBtn = card.querySelector("[data-ayah-bookmark]");
  if (actionBtn) {
    actionBtn.addEventListener("click", () => {
      toggleAyahBookmark(verse);
      const icon = actionBtn.querySelector("i");
      if (icon) {
        const markedNow = bookmarks.some((item) => item.id === bookmarkId);
        icon.className = `bi ${markedNow ? "bi-bookmark-fill" : "bi-bookmark"}`;
      }
    });
  }

  const playBtn = card.querySelector("[data-ayah-play]");
  if (playBtn) {
    playBtn.addEventListener("click", () => {
      playAyahAudio(verse.ayah).catch((error) => {
        pageInfoEl.textContent = `Audio error: ${error.message}`;
      });
    });
  }

  return card;
}

function refreshAyahPlayIcons() {
  const playButtons = Array.from(document.querySelectorAll(".ayah-play-btn"));
  playButtons.forEach((button) => {
    const icon = button.querySelector("i");
    const isPlaying =
      Boolean(currentAudio) &&
      !currentAudio.paused &&
      button.dataset.ayahKey === playingAyahKey;
    if (icon) {
      icon.className = `bi ${isPlaying ? "bi-pause-fill" : "bi-play-fill"}`;
    }
    const ayah = button.dataset.ayahPlay || "";
    button.setAttribute("aria-label", `${isPlaying ? "Pause" : "Play"} ayah ${ayah}`);
    button.setAttribute("title", `${isPlaying ? "Pause" : "Play"} ayah ${ayah}`);
  });
}

async function getAyahAudioUrl(verseKey) {
  if (ayahAudioCache.has(verseKey)) {
    return ayahAudioCache.get(verseKey);
  }

  const payload = await getJson(`${quranApiBase}/recitations/7/by_ayah/${verseKey}`);
  const file = payload.audio_files?.[0]?.url;
  if (!file) {
    throw new Error(`No audio for ${verseKey}`);
  }
  const absoluteUrl = file.startsWith("http") ? file : `https://audio.qurancdn.com/${file}`;
  ayahAudioCache.set(verseKey, absoluteUrl);
  return absoluteUrl;
}

async function playAyahAudio(ayah) {
  if (!currentSurah) {
    return;
  }
  const verseKey = `${currentSurah.id}:${ayah}`;
  if (currentAudio && playingAyahKey === verseKey && !currentAudio.paused) {
    currentAudio.pause();
    playingAyahKey = null;
    refreshAyahPlayIcons();
    return;
  }

  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
  }

  const audioUrl = await getAyahAudioUrl(verseKey);
  currentAudio = new Audio(audioUrl);
  playingAyahKey = verseKey;
  currentAudio.onended = () => {
    playingAyahKey = null;
    refreshAyahPlayIcons();
  };
  refreshAyahPlayIcons();
  try {
    await currentAudio.play();
  } catch (error) {
    playingAyahKey = null;
    refreshAyahPlayIcons();
    throw error;
  }
}

function appendTranslationBlock(card, resourceName, text) {
  const wrapper = document.createElement("div");
  wrapper.className = "meta-block";
  wrapper.innerHTML = `
    <p class="meta-label">Translation • ${resourceName}</p>
    <p class="english">${text}</p>
  `;
  card.append(wrapper);
}

function appendTafsirBlock(card, resourceName, text) {
  const wrapper = document.createElement("div");
  wrapper.className = "meta-block tafsir-block";
  wrapper.innerHTML = `
    <p class="meta-label">Tafsir • ${resourceName}</p>
    <p class="english">${text}</p>
  `;
  card.append(wrapper);
}

function renderHomeSummary(totalAyat) {
  if (!currentSurah) {
    homeSummary.textContent = "No surah loaded.";
    if (readerHeading) {
      readerHeading.textContent = "";
    }
    return;
  }
  if (readerHeading) {
    readerHeading.textContent = `${currentSurah.id}. ${currentSurah.nameSimple}`;
  }
  homeSummary.textContent = `${currentSurah.id}. ${currentSurah.nameSimple} (${currentSurah.nameArabic}) • Total Ayat: ${totalAyat}`;
}

function loadBookmarks() {
  try {
    const raw = localStorage.getItem(bookmarkStorageKey);
    bookmarks = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(bookmarks)) {
      bookmarks = [];
    }
    bookmarks = bookmarks.filter((item) => item && item.id && item.ayah);
  } catch {
    bookmarks = [];
  }
}

function saveBookmarks() {
  localStorage.setItem(bookmarkStorageKey, JSON.stringify(bookmarks));
}

function toggleAyahBookmark(verse) {
  if (!currentSurah || !verse) {
    return;
  }

  const bookmark = {
    id: `${currentSurah.id}:${verse.ayah}`,
    surahId: currentSurah.id,
    surahName: currentSurah.nameSimple,
    ayah: verse.ayah,
    arabic: verse.arabic
  };

  const existingIndex = bookmarks.findIndex((item) => item.id === bookmark.id);
  if (existingIndex >= 0) {
    bookmarks.splice(existingIndex, 1);
  } else {
    bookmarks.unshift(bookmark);
  }

  saveBookmarks();
  updateTopBookmarkIcon();
}

function updateTopBookmarkIcon() {
  if (!topBookmarkIcon || !currentSurah || !toolbarAyah) {
    return;
  }
  const id = `${currentSurah.id}:${toolbarAyah}`;
  const marked = bookmarks.some((item) => item.id === id);
  topBookmarkIcon.className = `bi ${marked ? "bi-bookmark-fill" : "bi-bookmark"}`;
}

async function getArabicChapterVerses(chapterNumber) {
  const cacheKey = String(chapterNumber);
  if (arabicChapterCache.has(cacheKey)) {
    return arabicChapterCache.get(cacheKey);
  }

  const payload = await getJson(
    `${quranApiBase}/quran/verses/uthmani?chapter_number=${chapterNumber}`
  );
  const verses = (payload.verses || []).map((item) => {
    const ayah = Number(String(item.verse_key || "").split(":")[1] || 0);
    return {
      ayah,
      arabic: item.text_uthmani || ""
    };
  });
  arabicChapterCache.set(cacheKey, verses);
  return verses;
}

async function getTranslationsForChapter(resourceId, chapterNumber) {
  const cacheKey = `${resourceId}|${chapterNumber}`;
  if (translationCache.has(cacheKey)) {
    return translationCache.get(cacheKey);
  }

  const payload = await getJson(
    `${quranApiBase}/quran/translations/${resourceId}?chapter_number=${chapterNumber}`
  );
  const byAyah = new Map();
  (payload.translations || []).forEach((item, index) => {
    byAyah.set(index + 1, item.text || "");
  });
  translationCache.set(cacheKey, byAyah);
  return byAyah;
}

async function getTafsirForVerse(resourceId, verseKey) {
  const cacheKey = `${resourceId}|${verseKey}`;
  if (tafsirCache.has(cacheKey)) {
    return tafsirCache.get(cacheKey);
  }

  const payload = await getJson(`${quranApiBase}/tafsirs/${resourceId}/by_ayah/${verseKey}`);
  const text = payload.tafsir?.text || "";
  tafsirCache.set(cacheKey, text);
  return text;
}

async function enrichVerseCards(visibleAyat, cards) {
  if (readingMode !== "verse") {
    return;
  }

  const chapterNumber = currentSurah.id;
  const selectedTranslationIds = getSelectedIds(translationSelect);
  const selectedTafsirIds = getSelectedIds(tafsirSelect);

  if (toggleTranslation.checked && selectedTranslationIds.length) {
    const translationMaps = await Promise.all(
      selectedTranslationIds.map(async (resourceId) => {
        const resource = translationResources.find((item) => item.id === resourceId);
        const map = await getTranslationsForChapter(resourceId, chapterNumber);
        return { resourceName: resource?.name || `Translation ${resourceId}`, map };
      })
    );

    visibleAyat.forEach((verse, index) => {
      translationMaps.forEach((entry) => {
        const text = entry.map.get(verse.ayah);
        if (text) {
          appendTranslationBlock(cards[index], entry.resourceName, text);
        }
      });
    });
  }

  if (toggleTafsir.checked && selectedTafsirIds.length) {
    const tafsirTasks = visibleAyat.flatMap((verse, verseIndex) =>
      selectedTafsirIds.map(async (resourceId) => {
        const resource = tafsirResources.find((item) => item.id === resourceId);
        const verseKey = `${chapterNumber}:${verse.ayah}`;
        const text = await getTafsirForVerse(resourceId, verseKey);
        return {
          verseIndex,
          resourceName: resource?.name || `Tafsir ${resourceId}`,
          text: stripHtml(text)
        };
      })
    );

    const results = await Promise.all(tafsirTasks);
    results.forEach((result) => {
      if (result.text) {
        appendTafsirBlock(cards[result.verseIndex], result.resourceName, result.text);
      }
    });
  }
}

async function renderCurrentPage() {
  if (!currentSurah || !currentSurah.verses.length) {
    versesEl.innerHTML = "<p>No surah loaded.</p>";
    pageInfoEl.textContent = "";
    homeSummary.textContent = "No surah loaded.";
    return;
  }

  const totalAyat = currentSurah.verses.length;
  const versePageSize =
    readingMode === "verse"
      ? versePageSizeSetting === "all"
        ? totalAyat
        : Math.max(1, Number(versePageSizeSetting) || totalAyat)
      : pageSize;
  const totalPages = Math.max(1, Math.ceil(totalAyat / pageSize));
  const verseTotalPages = Math.max(1, Math.ceil(totalAyat / versePageSize));
  const maxUnits = readingMode === "verse" ? verseTotalPages : totalPages;
  const safePage = Math.min(Math.max(1, currentPage), maxUnits);
  currentPage = safePage;

  const start = readingMode === "verse" ? (safePage - 1) * versePageSize : (safePage - 1) * pageSize;
  const end = readingMode === "verse" ? Math.min(start + versePageSize, totalAyat) : Math.min(start + pageSize, totalAyat);
  const visibleAyat = currentSurah.verses.slice(start, end);
  toolbarAyah = visibleAyat[0]?.ayah || null;

  versesEl.innerHTML = "";
  const cards = visibleAyat.map((verse) => {
    const card = createVerseCard(verse);
    versesEl.append(card);
    return card;
  });

  chapterPageSelect.value = String(safePage);
  if (prevPageSideBtn) {
    prevPageSideBtn.disabled = safePage === 1;
  }
  if (nextPageSideBtn) {
    nextPageSideBtn.disabled = safePage === maxUnits;
  }
  pageInfoEl.textContent =
    readingMode === "verse"
      ? `Page ${safePage} of ${verseTotalPages} | Ayat ${start + 1}-${end} | Total Ayat ${totalAyat}`
      : `Page ${safePage} of ${totalPages} | Ayat ${start + 1}-${end} | Total Ayat ${totalAyat}`;

  if (topPageInfo) {
    const surahStartPage = currentSurah.startPage || 1;
    topPageInfo.textContent = readingMode === "verse" ? `Page ${surahStartPage}` : `Page ${safePage}`;
  }
  if (topSubInfo) {
    topSubInfo.textContent =
      readingMode === "verse"
        ? `${currentSurah.id}. ${currentSurah.nameSimple} • Ayat ${start + 1}-${end} / ${totalAyat}`
        : `Ayat ${start + 1}-${end} / Total ${totalAyat}`;
  }
  renderHomeSummary(totalAyat);
  updateReaderUiForMode();
  updateTopBookmarkIcon();
  refreshAyahPlayIcons();

  await enrichVerseCards(visibleAyat, cards);
}

async function onSurahChange() {
  const surahId = Number(surahSelect.value);
  currentSurah = surahs.find((entry) => entry.id === surahId) || null;
  if (currentSurah) {
    currentSurah.verses = await getArabicChapterVerses(currentSurah.id);
  }
  currentPage = 1;
  updateSurahMenuLabel();
  renderSurahMenuList(surahs);
  populateChapterPages();
  await renderCurrentPage();
  saveReaderPrefs();
}

async function onChapterPageChange() {
  currentPage = Number(chapterPageSelect.value) || 1;
  await renderCurrentPage();
  saveReaderPrefs();
}

function goToPreviousPage() {
  if (readingMode === "verse") {
    return;
  }
  currentPage -= 1;
  renderCurrentPage()
    .then(() => {
      saveReaderPrefs();
    })
    .catch((error) => {
      versesEl.innerHTML = `<p>Render error: ${error.message}</p>`;
    });
}

function goToNextPage() {
  if (readingMode === "verse") {
    return;
  }
  currentPage += 1;
  renderCurrentPage()
    .then(() => {
      saveReaderPrefs();
    })
    .catch((error) => {
      versesEl.innerHTML = `<p>Render error: ${error.message}</p>`;
    });
}

function onTouchStart(event) {
  const firstTouch = event.touches[0];
  touchStartX = firstTouch.clientX;
  touchStartY = firstTouch.clientY;
}

function onTouchEnd(event) {
  if (readingMode === "verse") {
    return;
  }
  if (!event.changedTouches.length) {
    return;
  }

  const endTouch = event.changedTouches[0];
  const deltaX = endTouch.clientX - touchStartX;
  const deltaY = endTouch.clientY - touchStartY;
  const horizontalSwipe = Math.abs(deltaX) > 50 && Math.abs(deltaX) > Math.abs(deltaY);

  if (!horizontalSwipe) {
    return;
  }

  if (deltaX < 0) {
    goToNextPage();
    return;
  }

  goToPreviousPage();
}

async function loadResources() {
  const translationsPayload = await getJson(`${quranApiBase}/resources/translations?language=en`);
  translationResources = (translationsPayload.translations || [])
    .filter((item) => item.language_name === "english")
    .map((item) => ({ id: item.id, name: item.name }))
    .slice(0, 12);

  const tafsirPayload = await getJson(`${quranApiBase}/resources/tafsirs`);
  tafsirResources = (tafsirPayload.tafsirs || [])
    .filter((item) => String(item.language_name).toLowerCase() === "english")
    .map((item) => ({ id: item.id, name: item.name }));

  populateResourceOptions(translationSelect, translationResources, defaultTranslationIds);
  populateResourceOptions(tafsirSelect, tafsirResources, defaultTafsirIds);
}

async function loadSurahList() {
  const payload = await getJson(`${quranApiBase}/chapters`);
  return (payload.chapters || []).map((chapter) => ({
    id: chapter.id,
    nameSimple: chapter.name_simple,
    nameArabic: chapter.name_arabic,
    startPage: Array.isArray(chapter.pages) ? Number(chapter.pages[0]) : null,
    verses: []
  }));
}

async function init() {
  const savedPrefs = loadReaderPrefs();

  surahs = await loadSurahList();
  if (!surahs.length) {
    throw new Error("No surah data available.");
  }

  await loadResources();
  loadBookmarks();
  populateSurahSelect();

  if (savedPrefs) {
    readingMode = savedPrefs.readingMode === "page" ? "page" : "verse";
    settingsOpen = savedPrefs.settingsOpen === true;
    versePageSizeSetting =
      savedPrefs.versePageSize === "all" || Number(savedPrefs.versePageSize) > 0
        ? String(savedPrefs.versePageSize)
        : "all";
    if (versePageSizeSelect) {
      versePageSizeSelect.value = versePageSizeSetting;
    }
    toggleTranslation.checked = savedPrefs.showTranslation !== false;
    toggleTafsir.checked = savedPrefs.showTafsir === true;

    if (Array.isArray(savedPrefs.translationIds)) {
      const selected = new Set(savedPrefs.translationIds.map((id) => Number(id)));
      Array.from(translationSelect.options).forEach((option) => {
        option.selected = selected.has(Number(option.value));
      });
    }

    if (Array.isArray(savedPrefs.tafsirIds)) {
      const selected = new Set(savedPrefs.tafsirIds.map((id) => Number(id)));
      Array.from(tafsirSelect.options).forEach((option) => {
        option.selected = selected.has(Number(option.value));
      });
    }
  }

  const preferredSurahId = Number(savedPrefs?.surahId);
  currentSurah = surahs.find((item) => item.id === preferredSurahId) || surahs[0];
  surahSelect.value = String(currentSurah.id);
  updateSurahMenuLabel();
  currentSurah.verses = await getArabicChapterVerses(currentSurah.id);
  currentPage = Number(savedPrefs?.page) || 1;
  populateChapterPages();
  await renderCurrentPage();

  showFeature("verse");
}

appTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    showFeature(tab.dataset.feature);
  });
});

openReadBtn.addEventListener("click", () => showFeature("verse"));
if (surahMenuToggle) {
  surahMenuToggle.addEventListener("click", (event) => {
    event.stopPropagation();
    const open = surahMenu?.classList.toggle("open");
    surahMenuToggle.setAttribute("aria-expanded", String(Boolean(open)));
    if (open && surahMenuSearch) {
      surahMenuSearch.focus();
    }
  });
}
if (surahMenuSearch) {
  surahMenuSearch.addEventListener("input", () => {
    const q = surahMenuSearch.value.trim().toLowerCase();
    const filtered = !q
      ? surahs
      : surahs.filter(
          (entry) =>
            entry.nameSimple.toLowerCase().includes(q) ||
            entry.nameArabic.includes(q) ||
            String(entry.id).startsWith(q)
        );
    renderSurahMenuList(filtered);
  });
}
document.addEventListener("click", (event) => {
  if (!surahMenu || surahMenu.contains(event.target)) {
    return;
  }
  closeSurahMenu();
});
if (topBookmarkBtn) {
  topBookmarkBtn.addEventListener("click", () => {
    if (!currentSurah || !toolbarAyah) {
      return;
    }
    const verse = currentSurah.verses.find((item) => item.ayah === toolbarAyah);
    if (!verse) {
      return;
    }
    toggleAyahBookmark(verse);
  });
}
if (readerSettingsToggle) {
  readerSettingsToggle.addEventListener("click", () => {
    settingsOpen = !settingsOpen;
    updateReaderUiForMode();
    saveReaderPrefs();
  });
}
if (versePageSizeSelect) {
  versePageSizeSelect.addEventListener("change", () => {
    versePageSizeSetting = versePageSizeSelect.value || "all";
    currentPage = 1;
    populateChapterPages();
    renderCurrentPage().catch((error) => {
      versesEl.innerHTML = `<p>Render error: ${error.message}</p>`;
    });
    saveReaderPrefs();
  });
}
surahSelect.addEventListener("change", () => {
  onSurahChange().catch((error) => {
    versesEl.innerHTML = `<p>Render error: ${error.message}</p>`;
  });
});
chapterPageSelect.addEventListener("change", () => {
  onChapterPageChange().catch((error) => {
    versesEl.innerHTML = `<p>Render error: ${error.message}</p>`;
  });
});
translationSelect.addEventListener("change", () => {
  onChapterPageChange().catch((error) => {
    versesEl.innerHTML = `<p>Render error: ${error.message}</p>`;
  });
});
tafsirSelect.addEventListener("change", () => {
  onChapterPageChange().catch((error) => {
    versesEl.innerHTML = `<p>Render error: ${error.message}</p>`;
  });
});
toggleTranslation.addEventListener("change", () => {
  onChapterPageChange().catch((error) => {
    versesEl.innerHTML = `<p>Render error: ${error.message}</p>`;
  });
});
toggleTafsir.addEventListener("change", () => {
  onChapterPageChange().catch((error) => {
    versesEl.innerHTML = `<p>Render error: ${error.message}</p>`;
  });
});

if (prevPageSideBtn) {
  prevPageSideBtn.addEventListener("click", goToPreviousPage);
}
if (nextPageSideBtn) {
  nextPageSideBtn.addEventListener("click", goToNextPage);
}
if (versesViewport) {
  versesViewport.addEventListener("touchstart", onTouchStart, { passive: true });
  versesViewport.addEventListener("touchend", onTouchEnd, { passive: true });
}

init().catch((error) => {
  versesEl.innerHTML = `<p>Reader startup error: ${error.message}</p>`;
});
