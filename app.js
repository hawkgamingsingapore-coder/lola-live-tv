import { firebaseConfig, isFirebaseConfigured } from "./firebase-config.js";

const DEFAULT_STREAMS = [
  {
    id: "default-en",
    name: "English",
    code: "en",
    source: "https://streamxcricket.pages.dev/eng",
    enabled: true,
    order: 1
  }
];

const languageList = document.getElementById("languageList");
const streamFrame = document.getElementById("streamFrame");
const currentStreamTitle = document.getElementById("currentStreamTitle");
const streamStatus = document.getElementById("streamStatus");
const emptyState = document.getElementById("emptyState");
const shareBtn = document.getElementById("shareBtn");
let activeStreams = [];

function isSafeHttpsUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function selectStream(stream, selectedButton) {
  if (!stream || !isSafeHttpsUrl(stream.source)) {
    streamStatus.textContent = "Invalid stream source";
    return;
  }
  streamFrame.src = stream.source;
  currentStreamTitle.textContent = stream.name || "Live Stream";
  streamStatus.textContent = `${stream.name || "Stream"} selected`;
  languageList.querySelectorAll("button").forEach((button) => button.setAttribute("aria-pressed", "false"));
  selectedButton?.setAttribute("aria-pressed", "true");
}

function renderStreams(streams) {
  activeStreams = streams
    .filter((stream) => stream.enabled !== false && isSafeHttpsUrl(stream.source))
    .sort((a, b) => Number(a.order || 0) - Number(b.order || 0));

  languageList.replaceChildren();
  emptyState.hidden = activeStreams.length > 0;
  if (!activeStreams.length) {
    streamFrame.src = "about:blank";
    currentStreamTitle.textContent = "No stream available";
    streamStatus.textContent = "Offline";
    return;
  }

  activeStreams.forEach((stream, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "language-btn";
    button.textContent = stream.name || stream.code || `Stream ${index + 1}`;
    button.setAttribute("aria-pressed", index === 0 ? "true" : "false");
    button.addEventListener("click", () => selectStream(stream, button));
    languageList.append(button);
  });

  const firstButton = languageList.querySelector("button");
  selectStream(activeStreams[0], firstButton);
}

async function loadStreams() {
  if (!isFirebaseConfigured) {
    renderStreams(DEFAULT_STREAMS);
    streamStatus.textContent = "Demo source · connect Firebase to manage streams";
    return;
  }

  try {
    const [{ initializeApp }, { getFirestore, collection, getDocs, query, where }] = await Promise.all([
      import("https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js"),
      import("https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js")
    ]);
    const app = initializeApp(firebaseConfig);
    const db = getFirestore(app);
    const streamsQuery = query(collection(db, "streams"), where("enabled", "==", true));
    const snapshot = await getDocs(streamsQuery);
    const streams = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    renderStreams(streams);
  } catch (error) {
    console.error("Could not load streams:", error);
    renderStreams(DEFAULT_STREAMS);
    streamStatus.textContent = "Could not connect to stream settings";
  }
}

shareBtn.addEventListener("click", async () => {
  const original = shareBtn.innerHTML;
  try {
    if (navigator.share) {
      await navigator.share({ title: "LOLA LIVE TV", url: window.location.href });
    } else if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(window.location.href);
      shareBtn.innerHTML = '<i class="fa-solid fa-check"></i> Link Copied!';
      shareBtn.classList.add("copied");
      window.setTimeout(() => {
        shareBtn.innerHTML = original;
        shareBtn.classList.remove("copied");
      }, 1800);
    } else {
      window.prompt("Copy this page link:", window.location.href);
    }
  } catch (error) {
    if (error?.name !== "AbortError") window.prompt("Copy this page link:", window.location.href);
  }
});

const modal = document.getElementById("telegramModal");
const hidePopup = () => {
  modal.classList.remove("active");
  try { sessionStorage.setItem("lolaPopupDismissed", "1"); } catch { /* private browsing may block storage */ }
};
document.getElementById("closeModal").addEventListener("click", hidePopup);
document.getElementById("dismissModal").addEventListener("click", hidePopup);
modal.addEventListener("click", (event) => { if (event.target === modal) hidePopup(); });
let popupWasDismissed = false;
try { popupWasDismissed = sessionStorage.getItem("lolaPopupDismissed") === "1"; } catch { /* ignore */ }
if (!popupWasDismissed) window.setTimeout(() => modal.classList.add("active"), 3500);

loadStreams();
