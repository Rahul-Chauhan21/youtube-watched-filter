const DEFAULTS = { enabled: true, mode: "hide", threshold: 80 };
const $ = (id) => document.getElementById(id);

chrome.storage.sync.get(DEFAULTS, (s) => {
  $("enabled").checked = s.enabled;
  $("mode").value = s.mode;
  $("threshold").value = s.threshold;
  $("thresholdValue").textContent = s.threshold;
});

chrome.storage.local.get({ watchedIds: [] }, (l) => {
  $("count").textContent = l.watchedIds.length;
});

$("enabled").addEventListener("change", (e) => chrome.storage.sync.set({ enabled: e.target.checked }));
$("mode").addEventListener("change", (e) => chrome.storage.sync.set({ mode: e.target.value }));
$("threshold").addEventListener("input", (e) => {
  $("thresholdValue").textContent = e.target.value;
  chrome.storage.sync.set({ threshold: Number(e.target.value) });
});
$("clear").addEventListener("click", () => {
  if (!confirm("Forget all videos this extension remembered? YouTube's own red progress bars still count.")) return;
  chrome.storage.local.set({ watchedIds: [] }, () => ($("count").textContent = "0"));
});
