// YouTube Watched Filter — content script.
// A video counts as watched when either:
//   1. YouTube draws a red "resume" progress bar on its thumbnail at or above the threshold, or
//   2. this extension saw you watch past the threshold on a /watch page (kept in chrome.storage.local).

const DEFAULTS = { enabled: true, mode: "hide", threshold: 80 };

// Video cards across home, search, subscriptions, channel pages and the watch-page sidebar.
const CARD_SELECTOR = [
  "ytd-rich-item-renderer",
  "ytd-video-renderer",
  "ytd-grid-video-renderer",
  "ytd-compact-video-renderer",
  "ytd-reel-item-renderer",
  "yt-lockup-view-model",
].join(",");

// Progress bars YouTube draws over watched thumbnails (old and new markup).
const PROGRESS_SELECTOR = [
  "ytd-thumbnail-overlay-resume-playback-renderer #progress",
  ".ytThumbnailOverlayProgressBarHostWatchedProgressBarSegment",
  "yt-thumbnail-overlay-progress-bar-view-model [class*='ProgressBarSegment']",
].join(",");

// Pages where every video is watched or the order matters: leave them alone.
const SKIP_PATHS = [/^\/feed\/history/, /^\/playlist/];

let settings = { ...DEFAULTS };
let watchedIds = new Set();

function videoIdFromHref(href) {
  if (!href) return null;
  try {
    const url = new URL(href, location.origin);
    if (url.pathname === "/watch") return url.searchParams.get("v");
    const shorts = url.pathname.match(/^\/shorts\/([\w-]{6,})/);
    return shorts ? shorts[1] : null;
  } catch {
    return null;
  }
}

function cardVideoId(card) {
  const link = card.querySelector("a[href*='/watch?v='], a[href^='/shorts/']");
  return link ? videoIdFromHref(link.getAttribute("href")) : null;
}

function progressPercent(card) {
  const bar = card.querySelector(PROGRESS_SELECTOR);
  if (!bar) return 0;
  const width = parseFloat(bar.style.width);
  return Number.isFinite(width) ? width : 0;
}

function isWatched(card) {
  if (progressPercent(card) >= settings.threshold) return true;
  const id = cardVideoId(card);
  return id !== null && watchedIds.has(id);
}

function clearMarks() {
  document.querySelectorAll(".ywf-hidden, .ywf-dimmed").forEach((el) => {
    el.classList.remove("ywf-hidden", "ywf-dimmed");
  });
}

function applyFilter() {
  const skip = SKIP_PATHS.some((re) => re.test(location.pathname));
  if (!settings.enabled || skip) {
    clearMarks();
    return;
  }
  const cls = settings.mode === "dim" ? "ywf-dimmed" : "ywf-hidden";
  const other = cls === "ywf-hidden" ? "ywf-dimmed" : "ywf-hidden";
  document.querySelectorAll(CARD_SELECTOR).forEach((card) => {
    // A lockup inside an already-handled renderer is covered by its parent.
    if (card.parentElement && card.parentElement.closest(CARD_SELECTOR)) return;
    card.classList.remove(other);
    card.classList.toggle(cls, isWatched(card));
  });
}

let pending = false;
function scheduleFilter() {
  if (pending) return;
  pending = true;
  setTimeout(() => {
    pending = false;
    applyFilter();
  }, 200);
}

// --- Record what you actually watch on /watch pages -----------------------

let trackedVideo = null;

function trackPlayback() {
  const id = location.pathname === "/watch" ? new URLSearchParams(location.search).get("v") : null;
  const video = document.querySelector("video.html5-main-video, video");
  if (!id || !video || trackedVideo === video) return;
  trackedVideo = video;
  video.addEventListener("timeupdate", () => {
    const currentId = new URLSearchParams(location.search).get("v");
    if (!currentId || watchedIds.has(currentId) || !video.duration) return;
    if ((video.currentTime / video.duration) * 100 >= settings.threshold) {
      watchedIds.add(currentId);
      chrome.storage.local.set({ watchedIds: [...watchedIds] });
    }
  });
}

// --- Wiring ---------------------------------------------------------------

chrome.storage.sync.get(DEFAULTS, (s) => {
  settings = s;
  chrome.storage.local.get({ watchedIds: [] }, (l) => {
    watchedIds = new Set(l.watchedIds);
    applyFilter();
  });
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "sync") {
    for (const [k, v] of Object.entries(changes)) settings[k] = v.newValue;
  }
  if (area === "local" && changes.watchedIds) {
    watchedIds = new Set(changes.watchedIds.newValue || []);
  }
  applyFilter();
});

new MutationObserver(() => {
  scheduleFilter();
  trackPlayback();
}).observe(document.documentElement, {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: ["style", "href"],
});

// YouTube is a single-page app: re-run after in-app navigation.
document.addEventListener("yt-navigate-finish", () => {
  applyFilter();
  trackPlayback();
});

// Exposed for the test page only.
if (typeof window !== "undefined") window.__ywf = { applyFilter, isWatched, videoIdFromHref };
