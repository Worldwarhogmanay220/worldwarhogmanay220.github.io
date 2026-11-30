const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "quran-reader.html"), "utf8");
const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
const styles = fs.readFileSync(path.join(root, "styles.css"), "utf8");

test("reader exposes all required screens and controls", () => {
  ["home", "verse", "reading", "search"].forEach((feature) => {
    assert.match(html, new RegExp(`data-feature="${feature}"`));
  });

  [
    "randomAyahCard",
    "quranSearchInput",
    "quranSearchResults",
    "surahMenu",
    "readerSettingsToggle",
    "chapterPageSelect",
    "topBookmarkBtn"
  ].forEach((id) => assert.match(html, new RegExp(`id="${id}"`)));
});

test("reader implements persistence, search, audio and scroll behaviors", () => {
  [
    "loadRandomAyah",
    "runQuranSearch",
    "playAyahAudio",
    "onReaderScroll",
    "updateStickyMeasurements",
    "openAyahInReader",
    "localStorage.setItem"
  ].forEach((symbol) => assert.match(app, new RegExp(symbol)));

  assert.match(styles, /\.site-header\.header-hidden/);
  assert.match(styles, /\.app-top\.is-compact/);
  assert.match(styles, /--sticky-header-height/);
  assert.match(styles, /--sticky-app-top-height/);
});

test("Quran API supports the reader data contract", { skip: !process.env.RUN_LIVE_API }, async (t) => {
  const endpoints = [
    {
      url: "https://api.quran.com/api/v4/chapters",
      validate: (body) => Array.isArray(body.chapters) && body.chapters.length === 114
    },
    {
      url: "https://api.quran.com/api/v4/verses/by_chapter/2?fields=text_uthmani,page_number&per_page=300",
      validate: (body) =>
        body.verses?.length === 286 &&
        Boolean(body.verses[0].text_uthmani) &&
        Number.isInteger(body.verses[0].page_number)
    },
    {
      url: "https://api.quran.com/api/v4/quran/translations/20?chapter_number=1",
      validate: (body) => body.translations?.length === 7
    },
    {
      url: "https://api.quran.com/api/v4/verses/random?translations=20&fields=text_uthmani",
      validate: (body) =>
        Boolean(body.verse?.verse_key) &&
        Boolean(body.verse?.text_uthmani) &&
        Boolean(body.verse?.translations?.[0]?.text)
    },
    {
      url: "https://api.quran.com/api/v4/search?q=mercy&size=2&page=1&language=en",
      validate: (body) => Array.isArray(body.search?.results)
    },
    {
      url: "https://api.quran.com/api/v4/recitations/7/by_ayah/1:1",
      validate: (body) => Boolean(body.audio_files?.[0]?.url)
    }
  ];

  for (const endpoint of endpoints) {
    await t.test(endpoint.url, async () => {
      const response = await fetch(endpoint.url);
      assert.equal(response.status, 200);
      assert.equal(endpoint.validate(await response.json()), true);
    });
  }
});
