import { firebaseConfig, isFirebaseConfigured, ADMIN_EMAIL } from "./firebase-config.js";

const loginCard = document.getElementById("loginCard");
const dashboard = document.getElementById("dashboard");
const streamListCard = document.getElementById("streamListCard");
const loginMessage = document.getElementById("loginMessage");
const dashboardMessage = document.getElementById("dashboardMessage");
const streamForm = document.getElementById("streamForm");
const streamList = document.getElementById("streamList");
let auth;
let db;
let currentUser;
let firebaseModules;
let allStreams = [];

function setMessage(element, message, isError = false) {
  element.textContent = message;
  element.style.color = isError ? "#fca5a5" : "#86efac";
}
function safeHttpsUrl(value) {
  try { return new URL(value).protocol === "https:"; } catch { return false; }
}
function showDashboard() {
  loginCard.classList.add("hidden");
  dashboard.classList.remove("hidden");
  streamListCard.classList.remove("hidden");
}
function resetForm() {
  streamForm.reset();
  document.getElementById("streamId").value = "";
  document.getElementById("streamOrder").value = "1";
  document.getElementById("streamEnabled").checked = true;
  document.getElementById("saveBtn").textContent = "Add stream";
  document.getElementById("cancelEditBtn").classList.add("hidden");
}

async function initFirebase() {
  if (!isFirebaseConfigured) {
    setMessage(loginMessage, "Firebase is not configured yet. Follow SETUP-HINGLISH.md, then fill public/firebase-config.js.", true);
    document.getElementById("loginForm").classList.add("hidden");
    return false;
  }
  try {
    const [appModule, authModule, firestoreModule] = await Promise.all([
      import("https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js"),
      import("https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js"),
      import("https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js")
    ]);
    firebaseModules = { ...authModule, ...firestoreModule };
    const app = appModule.initializeApp(firebaseConfig);
    auth = authModule.getAuth(app);
    db = firestoreModule.getFirestore(app);
    authModule.onAuthStateChanged(auth, async (user) => {
      currentUser = user;
      if (user && user.emailVerified && user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
        showDashboard();
        await refreshStreams();
      } else if (user && user.email?.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
        setMessage(loginMessage, "This account is not the configured LOLA LIVE TV admin account.", true);
        await authModule.signOut(auth);
      } else if (user && !user.emailVerified) {
        document.getElementById("verifyBtn").classList.remove("hidden");
        setMessage(loginMessage, "Verify this admin email before managing streams. Use the button to send a verification link.", true);
      }
    });
    return true;
  } catch (error) {
    console.error(error);
    setMessage(loginMessage, `Firebase setup error: ${error.message}`, true);
    return false;
  }
}

async function refreshStreams() {
  try {
    const snapshot = await firebaseModules.getDocs(firebaseModules.collection(db, "streams"));
    allStreams = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })).sort((a, b) => Number(a.order || 0) - Number(b.order || 0));
    renderStreamList();
  } catch (error) {
    console.error(error);
    setMessage(dashboardMessage, `Could not read streams. Check Firestore rules and admin email: ${error.message}`, true);
  }
}

function renderStreamList() {
  streamList.replaceChildren();
  if (!allStreams.length) {
    const p = document.createElement("p");
    p.className = "hint";
    p.textContent = "No streams saved yet. Add your first language above.";
    streamList.append(p);
    return;
  }
  allStreams.forEach((stream) => {
    const item = document.createElement("div");
    item.className = "stream-item";
    const info = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = `${stream.name || "Unnamed"} (${stream.code || "no code"}) · ${stream.enabled ? "Visible" : "Hidden"}`;
    const source = document.createElement("small");
    source.textContent = stream.source || "No source URL";
    info.append(title, source);
    const actions = document.createElement("div");
    actions.className = "item-actions";
    const edit = document.createElement("button");
    edit.className = "btn small secondary";
    edit.type = "button";
    edit.textContent = "Edit";
    edit.addEventListener("click", () => beginEdit(stream));
    const remove = document.createElement("button");
    remove.className = "btn small danger";
    remove.type = "button";
    remove.textContent = "Delete";
    remove.addEventListener("click", () => deleteStream(stream));
    actions.append(edit, remove);
    item.append(info, actions);
    streamList.append(item);
  });
}

function beginEdit(stream) {
  document.getElementById("streamId").value = stream.id;
  document.getElementById("streamName").value = stream.name || "";
  document.getElementById("streamCode").value = stream.code || "";
  document.getElementById("streamSource").value = stream.source || "";
  document.getElementById("streamOrder").value = Number(stream.order || 0);
  document.getElementById("streamEnabled").checked = stream.enabled !== false;
  document.getElementById("saveBtn").textContent = "Save changes";
  document.getElementById("cancelEditBtn").classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

streamForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentUser || !currentUser.emailVerified || currentUser.email?.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
    setMessage(dashboardMessage, "A verified configured admin login is required.", true);
    return;
  }
  const name = document.getElementById("streamName").value.trim();
  const code = document.getElementById("streamCode").value.trim().toLowerCase();
  const source = document.getElementById("streamSource").value.trim();
  const order = Number(document.getElementById("streamOrder").value);
  const enabled = document.getElementById("streamEnabled").checked;
  const id = document.getElementById("streamId").value;
  if (!safeHttpsUrl(source)) {
    setMessage(dashboardMessage, "Please enter a valid HTTPS stream/embed URL.", true);
    return;
  }
  if (!Number.isFinite(order) || order < 0) {
    setMessage(dashboardMessage, "Display order must be zero or a positive number.", true);
    return;
  }
  const payload = { name, code, source, order, enabled, updatedAt: new Date().toISOString() };
  const saveButton = document.getElementById("saveBtn");
  saveButton.disabled = true;
  try {
    if (id) {
      await firebaseModules.updateDoc(firebaseModules.doc(db, "streams", id), payload);
      setMessage(dashboardMessage, "Stream updated successfully.");
    } else {
      await firebaseModules.addDoc(firebaseModules.collection(db, "streams"), payload);
      setMessage(dashboardMessage, "Stream added successfully.");
    }
    resetForm();
    await refreshStreams();
  } catch (error) {
    console.error(error);
    setMessage(dashboardMessage, `Save failed: ${error.message}. Verify the published Firestore rules and admin email.`, true);
  } finally {
    saveButton.disabled = false;
  }
});

async function deleteStream(stream) {
  if (!window.confirm(`Delete ${stream.name || "this stream"}?`)) return;
  try {
    await firebaseModules.deleteDoc(firebaseModules.doc(db, "streams", stream.id));
    setMessage(dashboardMessage, "Stream deleted.");
    await refreshStreams();
  } catch (error) {
    console.error(error);
    setMessage(dashboardMessage, `Delete failed: ${error.message}`, true);
  }
}

document.getElementById("loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!auth) return;
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;
  try {
    await firebaseModules.signInWithEmailAndPassword(auth, email, password);
    setMessage(loginMessage, "Login submitted. Checking admin access…");
  } catch (error) {
    setMessage(loginMessage, `Login failed: ${error.message}`, true);
  }
});

document.getElementById("verifyBtn").addEventListener("click", async () => {
  try {
    await firebaseModules.sendEmailVerification(currentUser);
    setMessage(loginMessage, "Verification email sent. Verify it, then sign in again.");
  } catch (error) {
    setMessage(loginMessage, `Could not send verification email: ${error.message}`, true);
  }
});

document.getElementById("logoutBtn").addEventListener("click", async () => {
  await firebaseModules.signOut(auth);
  dashboard.classList.add("hidden");
  streamListCard.classList.add("hidden");
  loginCard.classList.remove("hidden");
  resetForm();
});
document.getElementById("cancelEditBtn").addEventListener("click", resetForm);

initFirebase();
