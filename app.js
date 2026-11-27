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
let selectedStream = null;

function isSafeHttpsUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/* Get language requested through URL */
function getRequestedLanguage() {
  const params = new URLSearchParams(window.location.search);
  return params.get("lang")?.trim().toLowerCase() || null;
}

/* Update URL without reloading website */
function updateLanguageInUrl(stream) {
  if (!stream) return;

  const url = new URL(window.location.href);

  if (stream.code) {
    url.searchParams.set("lang", stream.code.toLowerCase());
  }

  window.history.replaceState({}, "", url);
}

/* Create direct share link for selected language */
function getLanguageShareUrl(stream) {
  const url = new URL(window.location.origin + window.location.pathname);

  if (stream?.code) {
    url.searchParams.set("lang", stream.code.toLowerCase());
  }

  return url.toString();
}

function selectStream(stream, selectedButton) {
  if (!stream || !isSafeHttpsUrl(stream.source)) {
    streamStatus.textContent = "Invalid stream source";
    return;
  }

  selectedStream = stream;

  streamFrame.src = stream.source;
  currentStreamTitle.textContent = stream.name || "Live Stream";
  streamStatus.textContent = `${stream.name || "Stream"} selected`;

  languageList.querySelectorAll("button").forEach((button) => {
    button.setAttribute("aria-pressed", "false");
  });

  selectedButton?.setAttribute("aria-pressed", "true");

  /* Keep selected language in the URL */
  updateLanguageInUrl(stream);
}

function renderStreams(streams) {
  activeStreams = streams
    .filter(
      (stream) =>
        stream.enabled !== false &&
        isSafeHttpsUrl(stream.source)
    )
    .sort(
      (a, b) =>
        Number(a.order || 0) - Number(b.order || 0)
    );

  languageList.replaceChildren();
  emptyState.hidden = activeStreams.length > 0;

  if (!activeStreams.length) {
    streamFrame.src = "about:blank";
    currentStreamTitle.textContent = "No stream available";
    streamStatus.textContent = "Offline";
    selectedStream = null;
    return;
  }

  activeStreams.forEach((stream, index) => {
    const button = document.createElement("button");

    button.type = "button";
    button.className = "language-btn";
    button.textContent =
      stream.name || stream.code || `Stream ${index + 1}`;

    button.setAttribute("aria-pressed", "false");

    button.addEventListener("click", () => {
      selectStream(stream, button);
    });

    languageList.append(button);
  });

  /*
   * Select language from URL.
   * Example: ?lang=hi
   */
  const requestedLanguage = getRequestedLanguage();

  let selectedIndex = activeStreams.findIndex((stream) => {
    return (
      stream.code?.toLowerCase() === requestedLanguage
    );
  });

  /* If language is not found, select first stream */
  if (selectedIndex === -1) {
    selectedIndex = 0;
  }

  const selectedButton =
    languageList.querySelectorAll("button")[selectedIndex];

  selectStream(activeStreams[selectedIndex], selectedButton);
}

async function loadStreams() {
  if (!isFirebaseConfigured) {
    renderStreams(DEFAULT_STREAMS);

    streamStatus.textContent =
      "Demo source · connect Firebase to manage streams";

    return;
  }

  try {
    const [
      { initializeApp },
      { getFirestore, collection, getDocs, query, where }
    ] = await Promise.all([
      import(
        "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js"
      ),
      import(
        "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js"
      )
    ]);

    const app = initializeApp(firebaseConfig);
    const db = getFirestore(app);

    const streamsQuery = query(
      collection(db, "streams"),
      where("enabled", "==", true)
    );

    const snapshot = await getDocs(streamsQuery);

    const streams = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data()
    }));

    renderStreams(streams);

  } catch (error) {
    console.error("Could not load streams:", error);

    renderStreams(DEFAULT_STREAMS);

    streamStatus.textContent =
      "Could not connect to stream settings";
  }
}

/* Share currently selected language link */
shareBtn.addEventListener("click", async () => {
  const original = shareBtn.innerHTML;

  const shareUrl = getLanguageShareUrl(
    selectedStream || activeStreams[0]
  );

  try {
    if (navigator.share) {
      await navigator.share({
        title: `LOLA LIVE TV - ${selectedStream?.name || "Live TV"}`,
        url: shareUrl
      });

    } else if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(shareUrl);

      shareBtn.innerHTML =
        '<i class="fa-solid fa-check"></i> Link Copied!';

      shareBtn.classList.add("copied");

      window.setTimeout(() => {
        shareBtn.innerHTML = original;
        shareBtn.classList.remove("copied");
      }, 1800);

    } else {
      window.prompt("Copy this language link:", shareUrl);
    }

  } catch (error) {
    if (error?.name !== "AbortError") {
      window.prompt("Copy this language link:", shareUrl);
    }
  }
});

/* Telegram popup */
const modal = document.getElementById("telegramModal");

const hidePopup = () => {
  modal.classList.remove("active");

  try {
    sessionStorage.setItem("lolaPopupDismissed", "1");
  } catch {
    /* private browsing may block storage */
  }
};

document
  .getElementById("closeModal")
  .addEventListener("click", hidePopup);

document
  .getElementById("dismissModal")
  .addEventListener("click", hidePopup);

modal.addEventListener("click", (event) => {
  if (event.target === modal) hidePopup();
});

let popupWasDismissed = false;

try {
  popupWasDismissed =
    sessionStorage.getItem("lolaPopupDismissed") === "1";
} catch {
  /* ignore */
}

if (!popupWasDismissed) {
  window.setTimeout(() => {
    modal.classList.add("active");
  }, 3500);
}

loadStreams();
