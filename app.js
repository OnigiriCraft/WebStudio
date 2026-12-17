import { EditorView, basicSetup } from "https://esm.sh/codemirror@6.0.1";
import { EditorState, Compartment } from "https://esm.sh/@codemirror/state@6.4.1";
import { search, highlightSelectionMatches, openSearchPanel } from "https://esm.sh/@codemirror/search@6.5.11";
import { html } from "https://esm.sh/@codemirror/lang-html@6.4.9";
import { css } from "https://esm.sh/@codemirror/lang-css@6.2.1";
import { javascript } from "https://esm.sh/@codemirror/lang-javascript@6.2.2";
import { oneDark } from "https://esm.sh/@codemirror/theme-one-dark@6.1.2";
import JSZip from "https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm";

const LOCAL_STORAGE_KEY = "webstudio_projects_v1";
const PWA_INSTALLED_SESSION_KEY = "webstudio_pwa_appinstalled_v1";
const CONSOLE_CHANNEL = "WEBSTUDIO_PREVIEW_CONSOLE";
const IDB_NAME = "WebStudioDB";
const IDB_STORE = "state";
const IDB_KEY = "main_store";

const ALLOWED_FONT_SIZES = [12, 14, 16];
const ALLOWED_THEMES = ["dark", "light"];
const ALLOWED_VIEWPORTS = ["desktop", "tablet", "mobile"];

const DEFAULT_SAFE_SETTINGS = Object.freeze({
  compactMenuBar: false,
  fontSize: 14,
  editorTheme: "dark",
  previewViewport: "desktop",
  autoRun: true,
});

const VIEWPORT_PRESETS = {
  desktop: { label: "100%", name: "PC", widthCss: "100%", framed: false },
  tablet: { label: "768px", name: "タブレット", widthCss: "768px", framed: true },
  mobile: { label: "390px", name: "スマホ", widthCss: "390px", framed: true },
};

function sanitizeSettingsFields(raw = {}) {
  const numericFont = Number(raw.fontSize);
  const fontSize =
    Number.isInteger(numericFont) && ALLOWED_FONT_SIZES.includes(numericFont)
      ? numericFont
      : DEFAULT_SAFE_SETTINGS.fontSize;

  const editorTheme = ALLOWED_THEMES.includes(raw.editorTheme)
    ? raw.editorTheme
    : DEFAULT_SAFE_SETTINGS.editorTheme;

  const previewViewport = ALLOWED_VIEWPORTS.includes(raw.previewViewport)
    ? raw.previewViewport
    : DEFAULT_SAFE_SETTINGS.previewViewport;

  const compactMenuBar =
    typeof raw.compactMenuBar === "boolean"
      ? raw.compactMenuBar
      : DEFAULT_SAFE_SETTINGS.compactMenuBar;

  const autoRun =
    typeof raw.autoRun === "boolean"
      ? raw.autoRun
      : DEFAULT_SAFE_SETTINGS.autoRun;

  return {
    compactMenuBar,
    fontSize,
    editorTheme,
    previewViewport,
    autoRun,
  };
}

function createStarterCodeByExt(path) {
  const lower = path.toLowerCase();
  if (lower.endsWith(".css")) {
    return `/* ${path} */\nbody {\n  font-family: system-ui, sans-serif;\n}\n`;
  }
  if (lower.endsWith(".js") || lower.endsWith(".mjs")) {
    return `// ${path}\nconsole.log("Loaded ${path}");\n`;
  }
  if (lower.endsWith(".html") || lower.endsWith(".htm")) {
    return `<!DOCTYPE html>\n<html lang="ja">\n<head>\n  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n  <title>${path}</title>\n</head>\n<body>\n  <h1>${path}</h1>\n</body>\n</html>\n`;
  }
  return "";
}

function createTemplateFiles(template = "vanilla") {
  if (template === "blank") {
    return {
      "index.html": `<!DOCTYPE html>\n<html lang="ja">\n<head>\n  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n  <title>WebStudio App</title>\n</head>\n<body>\n  <h1>Blank Project</h1>\n</body>\n</html>\n`,
    };
  }
  if (template === "canvas") {
    return {
      "index.html": `<!DOCTYPE html>\n<html lang="ja">\n<head>\n  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n  <title>Canvas Playground</title>\n  <link rel="stylesheet" href="style.css" />\n</head>\n<body>\n  <canvas id="scene"></canvas>\n  <script src="app.js"></script>\n</body>\n</html>\n`,
      "style.css": `html, body, canvas {\n  margin: 0;\n  width: 100%;\n  height: 100%;\n  display: block;\n  background: #090d16;\n}\n`,
      "app.js": `const canvas = document.getElementById("scene");\nconst ctx = canvas.getContext("2d");\nlet t = 0;\nfunction resize() {\n  canvas.width = window.innerWidth;\n  canvas.height = window.innerHeight;\n}\nwindow.addEventListener("resize", resize);\nresize();\nfunction draw() {\n  t += 0.03;\n  ctx.fillStyle = "rgba(9, 13, 22, 0.25)";\n  ctx.fillRect(0, 0, canvas.width, canvas.height);\n  const x = canvas.width / 2 + Math.cos(t) * 120;\n  const y = canvas.height / 2 + Math.sin(t * 1.4) * 80;\n  ctx.beginPath();\n  ctx.arc(x, y, 22, 0, Math.PI * 2);\n  ctx.fillStyle = "#38bdf8";\n  ctx.fill();\n  requestAnimationFrame(draw);\n}\ndraw();\n`,
    };
  }
  if (template === "card") {
    return {
      "index.html": `<!DOCTYPE html>\n<html lang="ja">\n<head>\n  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n  <title>Card UI</title>\n  <link rel="stylesheet" href="style.css" />\n</head>\n<body>\n  <article class="card">\n    <span class="tag">OSS / WebStudio</span>\n    <h2>Component Preview</h2>\n    <p>レスポンシブ幅切替で表示を確認できます。</p>\n    <button id="btn" type="button">アクション実行</button>\n  </article>\n  <script src="app.js"></script>\n</body>\n</html>\n`,
      "style.css": `body {\n  margin: 0;\n  min-height: 100dvh;\n  display: grid;\n  place-items: center;\n  background: #f1f5f9;\n  color: #0f172a;\n  font-family: system-ui, sans-serif;\n}\n.card {\n  max-width: 340px;\n  padding: 1.5rem;\n  border-radius: 1rem;\n  background: #ffffff;\n  box-shadow: 0 12px 30px rgba(15, 23, 42, 0.12);\n}\n.tag {\n  font-size: 0.75rem;\n  font-weight: 700;\n  color: #0284c7;\n}\nbutton {\n  margin-top: 0.75rem;\n  padding: 0.5rem 1rem;\n  border: 0;\n  border-radius: 0.5rem;\n  background: #0f172a;\n  color: #fff;\n  cursor: pointer;\n}\n`,
      "app.js": `document.getElementById("btn")?.addEventListener("click", () => {\n  console.log("Card button clicked at", new Date().toLocaleTimeString());\n});\n`,
    };
  }
  return {
    "index.html": `<!DOCTYPE html>\n<html lang="ja">\n<head>\n  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n  <title>WebStudio Project</title>\n  <link rel="stylesheet" href="style.css" />\n</head>\n<body>\n  <main class="app">\n    <h1>WebStudio</h1>\n    <p id="msg">HTML / CSS / JS プロジェクト</p>\n    <button id="actionBtn" type="button">カウントアップ</button>\n    <button id="errBtn" type="button">エラーテスト</button>\n  </main>\n  <script src="app.js"></script>\n</body>\n</html>\n`,
    "style.css": `body {\n  margin: 0;\n  padding: 2rem;\n  font-family: system-ui, sans-serif;\n  background: #0f172a;\n  color: #f8fafc;\n}\n\nbutton {\n  padding: 0.5rem 1rem;\n  margin-right: 0.5rem;\n  border-radius: 0.5rem;\n  border: 0;\n  background: #0284c7;\n  color: #fff;\n  cursor: pointer;\n}\n\n#errBtn {\n  background: #be123c;\n}\n`,
    "app.js": `let count = 0;\nconsole.log("WebStudio preview initialized");\n\ndocument.getElementById("actionBtn")?.addEventListener("click", () => {\n  count += 1;\n  const el = document.getElementById("msg");\n  if (el) el.textContent = "クリック回数: " + count;\n  console.log("Count updated:", count);\n});\n\ndocument.getElementById("errBtn")?.addEventListener("click", () => {\n  throw new Error("テスト用の実行時エラーです！");\n});\n`,
  };
}

function normalizeStore(parsed) {
  const starterId = `proj_${Date.now()}`;
  const fallbackProjects = [
    {
      id: starterId,
      name: "webstudio-starter",
      updatedAt: Date.now(),
      files: createTemplateFiles("vanilla"),
      savedSnapshots: createTemplateFiles("vanilla"),
      activeFile: "index.html",
      openTabs: ["index.html", "style.css", "app.js"],
      github: { repo: "", branch: "main" },
    },
  ];

  const safeSettings = sanitizeSettingsFields(parsed || {});

  if (!parsed || !Array.isArray(parsed.projects) || parsed.projects.length === 0) {
    return {
      activeProjectId: starterId,
      ...safeSettings,
      projects: fallbackProjects,
    };
  }

  const projects = parsed.projects.map((p) => {
    const files = p.files && typeof p.files === "object" ? p.files : createTemplateFiles("vanilla");
    const savedSnapshots =
      p.savedSnapshots && typeof p.savedSnapshots === "object"
        ? { ...files, ...p.savedSnapshots }
        : { ...files };
    return {
      id: p.id || `proj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: typeof p.name === "string" && p.name.trim() ? p.name : "untitled-project",
      updatedAt: typeof p.updatedAt === "number" ? p.updatedAt : Date.now(),
      files,
      savedSnapshots,
      activeFile: p.activeFile && p.activeFile in files ? p.activeFile : (Object.keys(files)[0] ?? null),
      openTabs: Array.isArray(p.openTabs) ? p.openTabs.filter((t) => t in files) : Object.keys(files).slice(0, 3),
      github: {
        repo: typeof p.github?.repo === "string" ? p.github.repo : "",
        branch: typeof p.github?.branch === "string" && p.github.branch.trim() ? p.github.branch : "main",
      },
    };
  });

  return {
    activeProjectId: projects.some((p) => p.id === parsed.activeProjectId)
      ? parsed.activeProjectId
      : projects[0].id,
    ...safeSettings,
    projects,
  };
}

function loadFromLocalStorage() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function openIdb() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function readIdbStore() {
  try {
    const db = await openIdb();
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, "readonly");
      const storeObj = tx.objectStore(IDB_STORE);
      const req = storeObj.get(IDB_KEY);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

async function writeIdbStore(data) {
  try {
    const db = await openIdb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).put(data, IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

const idbInitial = await readIdbStore();
const store = normalizeStore(idbInitial || loadFromLocalStorage());

function enforceStoreSettingsGuard() {
  const clean = sanitizeSettingsFields(store);
  store.compactMenuBar = clean.compactMenuBar;
  store.fontSize = clean.fontSize;
  store.editorTheme = clean.editorTheme;
  store.previewViewport = clean.previewViewport;
  store.autoRun = clean.autoRun;
}

const runtime = {
  dirHandle: null,
  isSyncingEditor: false,
  autoRunTimer: null,
  consoleCount: 0,
  githubTokenSession: "",
  pendingSwWorker: null,
  popoutWin: null,
};

const pwaState = {
  deferredPrompt: null,
  justInstalled: sessionStorage.getItem(PWA_INSTALLED_SESSION_KEY) === "1",
};

function getCurrentProject() {
  return store.projects.find((p) => p.id === store.activeProjectId) ?? store.projects[0];
}

function isFileDirty(proj, path) {
  if (!proj || !path || !(path in proj.files)) return false;
  const saved = proj.savedSnapshots?.[path];
  return saved !== proj.files[path];
}

function hasAnyDirty(proj) {
  if (!proj) return false;
  return Object.keys(proj.files).some((path) => isFileDirty(proj, path));
}

function syncEditorToProject() {
  const proj = getCurrentProject();
  if (proj && proj.activeFile && typeof view !== "undefined") {
    proj.files[proj.activeFile] = view.state.doc.toString();
  }
}

function saveStore() {
  syncEditorToProject();
  enforceStoreSettingsGuard();
  const proj = getCurrentProject();
  if (proj) {
    proj.updatedAt = Date.now();
  }
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore
  }
  writeIdbStore(store);
}

function markProjectSaved(proj, path = null) {
  if (!proj) return;
  proj.savedSnapshots = proj.savedSnapshots || {};
  if (path) {
    proj.savedSnapshots[path] = proj.files[path];
  } else {
    proj.savedSnapshots = { ...proj.files };
  }
}

const languageCompartment = new Compartment();
const themeCompartment = new Compartment();

const el = {
  devtoolsAlertBanner: document.getElementById("devtoolsAlertBanner"),
  devtoolsAlertMessage: document.getElementById("devtoolsAlertMessage"),
  btnResetSafeSettings: document.getElementById("btnResetSafeSettings"),
  btnDismissDevtoolBanner: document.getElementById("btnDismissDevtoolBanner"),
  swUpdateBanner: document.getElementById("swUpdateBanner"),
  btnApplySwUpdate: document.getElementById("btnApplySwUpdate"),
  toggleSidebar: document.getElementById("btnToggleSidebar"),
  closeSidebar: document.getElementById("btnCloseSidebar"),
  backdrop: document.getElementById("sidebarBackdrop"),
  sidebar: document.getElementById("sidebar"),
  titleProjectName: document.getElementById("titleProjectName"),
  pwaModeBadge: document.getElementById("pwaModeBadge"),
  offlineBadge: document.getElementById("offlineBadge"),
  titleDragGrip: document.getElementById("titleDragGrip"),
  btnInstallApp: document.getElementById("btnInstallApp"),
  currentProjectBadge: document.getElementById("currentProjectBadge"),
  fileList: document.getElementById("fileList"),
  tabs: document.getElementById("tabs"),
  editorContainer: document.getElementById("editorContainer"),
  previewFrame: document.getElementById("previewFrame"),
  previewFrameWrapper: document.getElementById("previewFrameWrapper"),
  viewportWidthLabel: document.getElementById("viewportWidthLabel"),
  viewportButtons: Array.from(document.querySelectorAll(".viewport-btn")),
  btnPopoutPreview: document.getElementById("btnPopoutPreview"),
  previewModeBadge: document.getElementById("previewModeBadge"),
  consoleOutput: document.getElementById("consoleOutput"),
  consoleCountBadge: document.getElementById("consoleCountBadge"),
  btnClearConsole: document.getElementById("btnClearConsole"),
  btnRunPreview: document.getElementById("btnRunPreview"),
  toggleAutoRun: document.getElementById("toggleAutoRun"),
  inputImportFiles: document.getElementById("inputImportFiles"),
  status: document.getElementById("statusText"),
  subBarStatus: document.getElementById("subBarStatusText"),
  controlButtonsGroup: document.getElementById("controlButtonsGroup"),
  mergedControlsSlot: document.getElementById("mergedControlsSlot"),
  separateMenuBar: document.getElementById("separateMenuBar"),
  btnOpenSettings: document.getElementById("btnOpenSettings"),
  btnCloseSettings: document.getElementById("btnCloseSettings"),
  settingsModal: document.getElementById("settingsModal"),
  toggleCompactMenuBar: document.getElementById("toggleCompactMenuBar"),
  selectFontSize: document.getElementById("selectFontSize"),
  selectEditorTheme: document.getElementById("selectEditorTheme"),
  storageQuotaText: document.getElementById("storageQuotaText"),
  btnOpenProjectManager: document.getElementById("btnOpenProjectManager"),
  btnCloseProjectManager: document.getElementById("btnCloseProjectManager"),
  pmModal: document.getElementById("projectManagerModal"),
  btnExportJsonAll: document.getElementById("btnExportJsonAll"),
  inputImportJson: document.getElementById("inputImportJson"),
  createProjectForm: document.getElementById("createProjectForm"),
  newProjectName: document.getElementById("newProjectName"),
  newProjectTemplate: document.getElementById("newProjectTemplate"),
  projectListContainer: document.getElementById("projectListContainer"),
  btnOpenFolder: document.getElementById("btnOpenFolder"),
  btnNewFile: document.getElementById("btnNewFile"),
  btnSaveFile: document.getElementById("btnSaveFile"),
  btnExportZip: document.getElementById("btnExportZip"),
  btnOpenGithub: document.getElementById("btnOpenGithub"),
  btnCloseGithub: document.getElementById("btnCloseGithub"),
  githubModal: document.getElementById("githubModal"),
  ghRepoInput: document.getElementById("ghRepoInput"),
  ghBranchInput: document.getElementById("ghBranchInput"),
  ghBranchSelect: document.getElementById("ghBranchSelect"),
  btnGhLoadBranches: document.getElementById("btnGhLoadBranches"),
  ghTokenInput: document.getElementById("ghTokenInput"),
  btnGhPullRepo: document.getElementById("btnGhPullRepo"),
  btnGhCreateBranch: document.getElementById("btnGhCreateBranch"),
  ghCommitMessage: document.getElementById("ghCommitMessage"),
  btnGhCommitCurrent: document.getElementById("btnGhCommitCurrent"),
  btnGhCommitAll: document.getElementById("btnGhCommitAll"),
  ghNewRepoName: document.getElementById("ghNewRepoName"),
  ghNewRepoPrivate: document.getElementById("ghNewRepoPrivate"),
  btnGhCreateRepoPush: document.getElementById("btnGhCreateRepoPush"),
  btnGhLoadIssues: document.getElementById("btnGhLoadIssues"),
  ghPrLink: document.getElementById("ghPrLink"),
  ghIssuesList: document.getElementById("ghIssuesList"),
};

enforceStoreSettingsGuard();
el.toggleAutoRun.checked = store.autoRun;
el.toggleCompactMenuBar.checked = store.compactMenuBar;
el.selectFontSize.value = String(store.fontSize);
el.selectEditorTheme.value = store.editorTheme;

function setStatus(msg) {
  el.status.textContent = msg;
  el.subBarStatus.textContent = msg;
}

function setSidebarOpen(open) {
  if (!el.sidebar || !el.backdrop) return;
  el.sidebar.classList.toggle("-translate-x-full", !open);
  el.backdrop.classList.toggle("hidden", !open);
}

function updateOnlineStatus() {
  const offline = !navigator.onLine;
  el.offlineBadge.classList.toggle("hidden", !offline);
  if (offline) {
    setStatus("オフラインモード（ローカル保存・プレビュー利用可能）");
  }
}
window.addEventListener("online", () => {
  updateOnlineStatus();
  setStatus("オンラインに復帰しました");
});
window.addEventListener("offline", updateOnlineStatus);

function isStandaloneDisplayMode() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: window-controls-overlay)").matches ||
    Boolean(navigator.standalone)
  );
}

function isDesktopDevice() {
  const ua = navigator.userAgent || "";
  const isMobileUa = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  return !isMobileUa && window.innerWidth >= 768;
}

function shouldUseCustomDesktopTitleBar() {
  return isDesktopDevice() && (pwaState.justInstalled || isStandaloneDisplayMode());
}

function applyTitleBarAndMenuLayout() {
  enforceStoreSettingsGuard();
  el.toggleCompactMenuBar.checked = store.compactMenuBar;

  const useCustomBar = shouldUseCustomDesktopTitleBar();
  const compact = useCustomBar && store.compactMenuBar;

  el.titleDragGrip.classList.toggle("hidden", !useCustomBar);
  el.titleDragGrip.classList.toggle("flex", useCustomBar);
  el.titleDragGrip.classList.toggle("ws-drag", useCustomBar);
  el.pwaModeBadge.classList.toggle("hidden", !useCustomBar);

  if (compact) {
    el.mergedControlsSlot.appendChild(el.controlButtonsGroup);
    el.mergedControlsSlot.classList.remove("hidden");
    el.mergedControlsSlot.classList.add("flex");
    el.separateMenuBar.classList.add("hidden");
  } else {
    el.separateMenuBar.insertBefore(el.controlButtonsGroup, el.subBarStatus);
    el.mergedControlsSlot.classList.add("hidden");
    el.mergedControlsSlot.classList.remove("flex");
    el.separateMenuBar.classList.remove("hidden");
  }
}

window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  pwaState.deferredPrompt = e;
  if (!isStandaloneDisplayMode()) {
    el.btnInstallApp?.classList.remove("hidden");
  }
});

el.btnInstallApp?.addEventListener("click", async () => {
  if (!pwaState.deferredPrompt) return;
  pwaState.deferredPrompt.prompt();
  await pwaState.deferredPrompt.userChoice;
  pwaState.deferredPrompt = null;
  el.btnInstallApp.classList.add("hidden");
});

window.addEventListener("appinstalled", () => {
  pwaState.justInstalled = true;
  pwaState.deferredPrompt = null;
  try {
    sessionStorage.setItem(PWA_INSTALLED_SESSION_KEY, "1");
  } catch {
    // ignore
  }
  el.btnInstallApp?.classList.add("hidden");
  applyTitleBarAndMenuLayout();
  setStatus("WebStudio がインストールされました");
});

window.matchMedia("(display-mode: standalone)").addEventListener("change", applyTitleBarAndMenuLayout);
window.matchMedia("(display-mode: window-controls-overlay)").addEventListener("change", applyTitleBarAndMenuLayout);
window.addEventListener("resize", applyTitleBarAndMenuLayout);

function applyPreviewViewport() {
  enforceStoreSettingsGuard();
  const mode = store.previewViewport;
  const preset = VIEWPORT_PRESETS[mode];

  el.previewFrameWrapper.style.width = preset.widthCss;
  el.previewFrameWrapper.classList.toggle("border-x", preset.framed);
  el.previewFrameWrapper.classList.toggle("border-slate-700/80", preset.framed);
  el.previewFrameWrapper.classList.toggle("shadow-xl", preset.framed);
  el.viewportWidthLabel.textContent = preset.label;

  el.viewportButtons.forEach((btn) => {
    const active = btn.dataset.viewport === mode;
    btn.className = `viewport-btn rounded-md px-2 py-0.5 text-[11px] font-medium transition ${
      active
        ? "bg-sky-600 text-white"
        : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
    }`;
  });
}

el.viewportButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const nextMode = btn.dataset.viewport;
    if (!ALLOWED_VIEWPORTS.includes(nextMode)) return;
    store.previewViewport = nextMode;
    applyPreviewViewport();
    saveStore();
    setStatus(`プレビュー幅: ${VIEWPORT_PRESETS[nextMode].name} (${VIEWPORT_PRESETS[nextMode].label})`);
  });
});

function updateAutoRunBadge() {
  enforceStoreSettingsGuard();
  el.previewModeBadge.textContent = store.autoRun ? "自動更新: ON" : "自動更新: OFF（手動実行）";
  el.previewModeBadge.className = store.autoRun ? "text-sky-400" : "text-amber-300";
}

function clearConsole() {
  runtime.consoleCount = 0;
  el.consoleOutput.innerHTML = "";
  el.consoleCountBadge.textContent = "0";
}

function appendConsoleEntry(level, text) {
  runtime.consoleCount += 1;
  el.consoleCountBadge.textContent = String(runtime.consoleCount);

  const row = document.createElement("div");
  let levelClass = "text-slate-200 border-slate-800/80 bg-slate-900/40";
  let tagText = "LOG";
  let tagClass = "text-slate-400";

  if (level === "info") {
    levelClass = "text-sky-200 border-sky-900/60 bg-sky-950/30";
    tagText = "INFO";
    tagClass = "text-sky-400";
  } else if (level === "warn") {
    levelClass = "text-amber-200 border-amber-800/60 bg-amber-950/30";
    tagText = "WARN";
    tagClass = "text-amber-400";
  } else if (level === "error") {
    levelClass = "text-rose-200 border-rose-800/70 bg-rose-950/40";
    tagText = "ERROR";
    tagClass = "text-rose-400";
  }

  row.className = `flex items-start gap-2 px-2 py-1 rounded border whitespace-pre-wrap break-all ${levelClass}`;

  const tag = document.createElement("span");
  tag.className = `text-[10px] font-bold px-1 rounded shrink-0 mt-0.5 ${tagClass}`;
  tag.textContent = tagText;

  const msg = document.createElement("span");
  msg.className = "flex-1 min-w-0";
  msg.textContent = text;

  row.append(tag, msg);
  el.consoleOutput.appendChild(row);
  el.consoleOutput.scrollTop = el.consoleOutput.scrollHeight;
}

window.addEventListener("message", (event) => {
  if (event.source !== el.previewFrame.contentWindow) return;
  const data = event.data;
  if (!data || data.channel !== CONSOLE_CHANNEL) return;
  appendConsoleEntry(data.level ?? "log", data.message ?? "");
});

el.btnClearConsole.addEventListener("click", clearConsole);

function buildPreviewHtml(proj) {
  const files = proj?.files ?? {};
  let htmlDoc = files["index.html"];
  if (typeof htmlDoc !== "string") {
    const firstHtml = Object.keys(files).find((k) => k.toLowerCase().endsWith(".html"));
    htmlDoc = firstHtml ? files[firstHtml] : "<!DOCTYPE html><html><body><p>index.html がありません</p></body></html>";
  }

  const cssFiles = Object.entries(files).filter(([k]) => k.toLowerCase().endsWith(".css"));
  const jsFiles = Object.entries(files).filter(([k]) => k.toLowerCase().endsWith(".js") || k.toLowerCase().endsWith(".mjs"));

  const combinedCss = cssFiles.map(([, code]) => code).join("\n\n");
  const combinedJs = jsFiles.map(([, code]) => code).join("\n\n");

  const bridgeScript = `<script>
(function() {
  const CHANNEL = ${JSON.stringify(CONSOLE_CHANNEL)};
  function formatArg(arg) {
    if (arg instanceof Error) return arg.stack || (arg.name + ": " + arg.message);
    if (typeof arg === "object" && arg !== null) {
      try { return JSON.stringify(arg, null, 2); } catch { return String(arg); }
    }
    return String(arg);
  }
  function sendLog(level, args) {
    const text = Array.from(args).map(formatArg).join(" ");
    window.parent.postMessage({ channel: CHANNEL, level, message: text }, "*");
  }
  const origLog = console.log.bind(console);
  const origInfo = console.info.bind(console);
  const origWarn = console.warn.bind(console);
  const origError = console.error.bind(console);
  console.log = (...args) => { origLog(...args); sendLog("log", args); };
  console.info = (...args) => { origInfo(...args); sendLog("info", args); };
  console.warn = (...args) => { origWarn(...args); sendLog("warn", args); };
  console.error = (...args) => { origError(...args); sendLog("error", args); };
  window.addEventListener("error", (e) => {
    const detail = e.error ? formatArg(e.error) : (e.message + (e.lineno ? " (line " + e.lineno + ")" : ""));
    sendLog("error", [detail]);
  });
  window.addEventListener("unhandledrejection", (e) => {
    sendLog("error", ["Unhandled Promise Rejection:", formatArg(e.reason)]);
  });
})();
<\/script>`;

  const styleTag = combinedCss ? `<style>\n${combinedCss}\n</style>` : "";
  const userScriptTag = combinedJs ? `<script>\n${combinedJs}\n<\/script>` : "";

  if (htmlDoc.includes("</head>")) {
    htmlDoc = htmlDoc.replace("</head>", `${styleTag}\n${bridgeScript}\n</head>`);
  } else {
    htmlDoc = `${styleTag}\n${bridgeScript}\n${htmlDoc}`;
  }

  if (htmlDoc.includes("</body>")) {
    htmlDoc = htmlDoc.replace("</body>", `${userScriptTag}\n</body>`);
  } else {
    htmlDoc = `${htmlDoc}\n${userScriptTag}`;
  }
  return htmlDoc;
}

function runPreview() {
  const proj = getCurrentProject();
  if (!proj) return;
  syncEditorToProject();
  clearConsole();
  const docHtml = buildPreviewHtml(proj);
  el.previewFrame.srcdoc = docHtml;
  if (runtime.popoutWin && !runtime.popoutWin.closed) {
    runtime.popoutWin.document.open();
    runtime.popoutWin.document.write(docHtml);
    runtime.popoutWin.document.close();
  }
}

el.btnPopoutPreview.addEventListener("click", () => {
  const proj = getCurrentProject();
  if (!proj) return;
  syncEditorToProject();
  const win = window.open("", "WebStudioPreview", "width=900,height=640");
  if (!win) {
    alert("ポップアップがブロックされました。");
    return;
  }
  runtime.popoutWin = win;
  win.document.open();
  win.document.write(buildPreviewHtml(proj));
  win.document.close();
});

function scheduleAutoPreview() {
  if (!store.autoRun) return;
  clearTimeout(runtime.autoRunTimer);
  runtime.autoRunTimer = setTimeout(() => {
    runPreview();
  }, 250);
}

function getLanguageExtension(filename = "") {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".html") || lower.endsWith(".htm")) return html();
  if (lower.endsWith(".css")) return css();
  if (lower.endsWith(".js") || lower.endsWith(".mjs")) return javascript();
  return [];
}

function getThemeExtension(themeName) {
  return themeName === "light" ? [] : oneDark;
}

function applyEditorAppearance() {
  enforceStoreSettingsGuard();
  el.editorContainer.style.fontSize = `${store.fontSize}px`;
  el.selectFontSize.value = String(store.fontSize);
  el.selectEditorTheme.value = store.editorTheme;

  if (typeof view !== "undefined") {
    view.dispatch({
      effects: themeCompartment.reconfigure(getThemeExtension(store.editorTheme)),
    });
  }
}

const initialProj = getCurrentProject();
const initialDoc = initialProj.activeFile ? (initialProj.files[initialProj.activeFile] ?? "") : "";

const view = new EditorView({
  state: EditorState.create({
    doc: initialDoc,
    extensions: [
      basicSetup,
      search(),
      highlightSelectionMatches(),
      themeCompartment.of(getThemeExtension(store.editorTheme)),
      languageCompartment.of(getLanguageExtension(initialProj.activeFile ?? "")),
      EditorView.updateListener.of((update) => {
        if (update.docChanged && !runtime.isSyncingEditor) {
          const proj = getCurrentProject();
          if (proj && proj.activeFile) {
            proj.files[proj.activeFile] = update.state.doc.toString();
            proj.updatedAt = Date.now();
            try {
              localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(store));
            } catch {
              // ignore
            }
            writeIdbStore(store);
            renderDirtyIndicators();
            scheduleAutoPreview();
          }
        }
      }),
    ],
  }),
  parent: el.editorContainer,
});

function setEditorFile(filename, content) {
  const nextText = typeof content === "string" ? content : "";
  runtime.isSyncingEditor = true;
  try {
    view.dispatch({
      changes: {
        from: 0,
        to: view.state.doc.length,
        insert: nextText,
      },
      effects: languageCompartment.reconfigure(getLanguageExtension(filename || "")),
    });
  } finally {
    runtime.isSyncingEditor = false;
  }
}

window.addEventListener("keydown", (e) => {
  const mod = e.ctrlKey || e.metaKey;
  if (!mod) return;
  const key = e.key.toLowerCase();
  if (key === "s") {
    e.preventDefault();
    saveCurrentFileAction();
  } else if (key === "enter") {
    e.preventDefault();
    runPreview();
    setStatus("プレビューを実行しました (Ctrl+Enter)");
  } else if (key === "f" && view.hasFocus) {
    e.preventDefault();
    openSearchPanel(view);
  }
});

function renderDirtyIndicators() {
  const proj = getCurrentProject();
  if (!proj) return;
  const dirtyAny = hasAnyDirty(proj);
  el.titleProjectName.textContent = `${proj.name}${dirtyAny ? " *" : ""}`;

  el.fileList.querySelectorAll("[data-file-path]").forEach((row) => {
    const p = row.getAttribute("data-file-path");
    const badge = row.querySelector("[data-dirty-dot]");
    if (badge) {
      badge.classList.toggle("hidden", !isFileDirty(proj, p));
    }
  });

  el.tabs.querySelectorAll("[data-tab-path]").forEach((tab) => {
    const p = tab.getAttribute("data-tab-path");
    const dot = tab.querySelector("[data-tab-dirty]");
    if (dot) {
      dot.classList.toggle("hidden", !isFileDirty(proj, p));
    }
  });
}

async function renameFile(oldPath) {
  const proj = getCurrentProject();
  if (!proj || !(oldPath in proj.files)) return;
  syncEditorToProject();

  const raw = prompt("新しいファイルパス:", oldPath);
  if (!raw) return;
  const newPath = raw.trim().replace(/^\/+/, "");
  if (!newPath || newPath === oldPath) return;
  if (newPath in proj.files) {
    alert("同名のファイルがすでに存在します。");
    return;
  }

  proj.files[newPath] = proj.files[oldPath];
  delete proj.files[oldPath];

  if (proj.savedSnapshots && oldPath in proj.savedSnapshots) {
    proj.savedSnapshots[newPath] = proj.savedSnapshots[oldPath];
    delete proj.savedSnapshots[oldPath];
  }

  proj.openTabs = proj.openTabs.map((t) => (t === oldPath ? newPath : t));
  if (proj.activeFile === oldPath) {
    proj.activeFile = newPath;
    setEditorFile(newPath, proj.files[newPath]);
  }

  if (runtime.dirHandle) {
    try {
      await writeFileToFSA(newPath, proj.files[newPath]);
      await deleteFileFromFSA(oldPath);
    } catch {
      // ignore
    }
  }

  saveStore();
  renderWorkspace();
  scheduleAutoPreview();
  setStatus(`名前変更: ${oldPath} → ${newPath}`);
}

async function deleteFile(path) {
  const proj = getCurrentProject();
  if (!proj || !(path in proj.files)) return;
  const keys = Object.keys(proj.files);
  if (keys.length <= 1) {
    alert("最後の1ファイルは削除できません。");
    return;
  }
  if (!confirm(`ファイル「${path}」を削除しますか？`)) return;

  delete proj.files[path];
  if (proj.savedSnapshots) {
    delete proj.savedSnapshots[path];
  }
  proj.openTabs = proj.openTabs.filter((t) => t !== path);

  if (proj.activeFile === path) {
    proj.activeFile = proj.openTabs[proj.openTabs.length - 1] ?? Object.keys(proj.files)[0] ?? null;
    if (proj.activeFile) {
      setEditorFile(proj.activeFile, proj.files[proj.activeFile]);
    } else {
      setEditorFile("", "");
    }
  }

  if (runtime.dirHandle) {
    try {
      await deleteFileFromFSA(path);
    } catch {
      // ignore
    }
  }

  saveStore();
  renderWorkspace();
  scheduleAutoPreview();
  setStatus(`削除完了: ${path}`);
}

function selectFile(path) {
  const proj = getCurrentProject();
  if (!proj || !(path in proj.files)) return;

  // 切り替える前に、現在開いているファイルの最新内容を保存しておく
  if (proj.activeFile && proj.activeFile in proj.files && proj.activeFile !== path) {
    proj.files[proj.activeFile] = view.state.doc.toString();
  }

  proj.activeFile = path;
  if (!Array.isArray(proj.openTabs)) {
    proj.openTabs = [];
  }
  if (!proj.openTabs.includes(path)) {
    proj.openTabs.push(path);
  }

  saveStore();
  renderWorkspace();
  setEditorFile(path, proj.files[path]);
  setSidebarOpen(false);
}

function closeTab(e, path) {
  e.stopPropagation();
  const proj = getCurrentProject();
  if (!proj) return;
  syncEditorToProject();
  proj.openTabs = proj.openTabs.filter((t) => t !== path);
  if (proj.activeFile === path) {
    proj.activeFile = proj.openTabs[proj.openTabs.length - 1] ?? Object.keys(proj.files)[0] ?? null;
    if (proj.activeFile) {
      setEditorFile(proj.activeFile, proj.files[proj.activeFile]);
    } else {
      setEditorFile("", "");
    }
  }
  saveStore();
  renderWorkspace();
}

function renderWorkspace() {
  const proj = getCurrentProject();
  const projName = proj ? proj.name : "No Project";
  el.currentProjectBadge.textContent = projName;
  renderDirtyIndicators();

  el.fileList.innerHTML = "";
  const filePaths = proj ? Object.keys(proj.files).sort() : [];
  filePaths.forEach((path) => {
    const li = document.createElement("li");
    li.setAttribute("data-file-path", path);
    const active = path === proj.activeFile;
    li.className = `group flex items-center justify-between gap-1 px-2 py-1.5 rounded-md cursor-pointer transition ${
      active
        ? "bg-sky-600/25 text-sky-300 font-medium border border-sky-500/40"
        : "text-slate-300 hover:bg-slate-800"
    }`;

    const nameSpan = document.createElement("span");
    nameSpan.className = "flex items-center gap-1.5 min-w-0 flex-1 truncate";

    const dot = document.createElement("span");
    dot.setAttribute("data-dirty-dot", "1");
    dot.className = `text-amber-400 text-[10px] ${isFileDirty(proj, path) ? "" : "hidden"}`;
    dot.textContent = "●";

    const textSpan = document.createElement("span");
    textSpan.className = "truncate";
    textSpan.textContent = path;
    textSpan.title = path;

    nameSpan.append(dot, textSpan);
    nameSpan.addEventListener("click", () => selectFile(path));

    const actions = document.createElement("div");
    actions.className = "flex items-center gap-0.5 shrink-0 opacity-80 group-hover:opacity-100";

    const btnRen = document.createElement("button");
    btnRen.type = "button";
    btnRen.title = "名前変更";
    btnRen.className = "px-1 text-[11px] text-slate-400 hover:text-sky-300";
    btnRen.textContent = "✎";
    btnRen.addEventListener("click", (e) => {
      e.stopPropagation();
      renameFile(path);
    });

    const btnDel = document.createElement("button");
    btnDel.type = "button";
    btnDel.title = "削除";
    btnDel.className = "px-1 text-[11px] text-slate-400 hover:text-rose-400";
    btnDel.textContent = "🗑";
    btnDel.addEventListener("click", (e) => {
      e.stopPropagation();
      deleteFile(path);
    });

    actions.append(btnRen, btnDel);
    li.append(nameSpan, actions);
    el.fileList.appendChild(li);
  });

  el.tabs.innerHTML = "";
  (proj?.openTabs ?? []).forEach((path) => {
    if (!(path in proj.files)) return;
    const active = path === proj.activeFile;
        const tab = document.createElement("div");
    tab.setAttribute("data-tab-path", path);
    tab.className = `group flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm border-r border-slate-800 cursor-pointer shrink-0 transition ${
      active
        ? "bg-slate-950 text-white border-b-2 border-b-sky-400"
        : "bg-slate-900 text-slate-400 hover:text-slate-200 hover:bg-slate-800/70"
    }`;
    tab.addEventListener("click", () => selectFile(path));


    const label = document.createElement("span");
    label.className = "flex items-center gap-1";

    const tabDot = document.createElement("span");
    tabDot.setAttribute("data-tab-dirty", "1");
    tabDot.className = `text-amber-400 text-[10px] ${isFileDirty(proj, path) ? "" : "hidden"}`;
    tabDot.textContent = "●";

    const tabText = document.createElement("span");
    tabText.textContent = path;

    label.append(tabDot, tabText);
    label.addEventListener("click", () => selectFile(path));

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.textContent = "×";
    closeBtn.className = "text-slate-500 hover:text-rose-400 leading-none px-0.5";
    closeBtn.addEventListener("click", (e) => closeTab(e, path));

    tab.append(label, closeBtn);
    el.tabs.appendChild(tab);
  });
}

async function readDirRecursive(dirHandle, prefix = "", acc = {}) {
  for await (const [name, handle] of dirHandle.entries()) {
    if (name === ".git" || name === "node_modules" || name.startsWith(".")) continue;
    const relPath = prefix ? `${prefix}/${name}` : name;
    if (handle.kind === "file") {
      try {
        const file = await handle.getFile();
        if (file.size <= 2 * 1024 * 1024) {
          acc[relPath] = await file.text();
        }
      } catch {
        // skip
      }
    } else if (handle.kind === "directory") {
      await readDirRecursive(handle, relPath, acc);
    }
  }
  return acc;
}

async function writeFileToFSA(relPath, content) {
  if (!runtime.dirHandle) return false;
  const parts = relPath.split("/").filter(Boolean);
  const fileName = parts.pop();
  if (!fileName) return false;

  let current = runtime.dirHandle;
  for (const dir of parts) {
    current = await current.getDirectoryHandle(dir, { create: true });
  }
  const fileHandle = await current.getFileHandle(fileName, { create: true });
  const writable = await fileHandle.createWritable();
  await writable.write(content);
  await writable.close();
  return true;
}

async function deleteFileFromFSA(relPath) {
  if (!runtime.dirHandle) return false;
  const parts = relPath.split("/").filter(Boolean);
  const fileName = parts.pop();
  if (!fileName) return false;

  let current = runtime.dirHandle;
  for (const dir of parts) {
    current = await current.getDirectoryHandle(dir, { create: false });
  }
  await current.removeEntry(fileName);
  return true;
}

el.btnOpenFolder.addEventListener("click", async () => {
  if (!("showDirectoryPicker" in window)) {
    setStatus("FSA非対応ブラウザ（一括読込やZIP出力をご利用ください）");
    alert("このブラウザは File System Access API に非対応です。「一括読込」ボタンからファイルを選択できます。");
    return;
  }

  try {
    syncEditorToProject();
    const handle = await window.showDirectoryPicker({ mode: "readwrite" });
    setStatus(`読み込み中: ${handle.name}...`);
    const loaded = await readDirRecursive(handle);
    const files = Object.keys(loaded).length > 0 ? loaded : { "index.html": "" };
    const firstFile = Object.keys(files).sort()[0];

    const proj = getCurrentProject();
    proj.name = handle.name;
    proj.files = files;
    proj.savedSnapshots = { ...files };
    proj.activeFile = firstFile;
    proj.openTabs = [firstFile];
    proj.updatedAt = Date.now();
    runtime.dirHandle = handle;

    saveStore();
    renderWorkspace();
    setEditorFile(firstFile, files[firstFile]);
    runPreview();
    setStatus(`FSA接続中: ${handle.name}`);
  } catch (err) {
    if (err.name !== "AbortError") {
      console.error(err);
      setStatus("フォルダ読み込みエラー");
    }
  }
});

el.inputImportFiles.addEventListener("change", async (e) => {
  const fileList = Array.from(e.target.files || []);
  if (fileList.length === 0) return;
  const proj = getCurrentProject();
  if (!proj) return;
  syncEditorToProject();

  let addedCount = 0;
  let lastPath = null;
  for (const f of fileList) {
    if (f.size > 2 * 1024 * 1024) continue;
    const relPath = (f.webkitRelativePath || f.name).replace(/^[^/]+\//, "") || f.name;
    proj.files[relPath] = await f.text();
    if (!proj.openTabs.includes(relPath)) {
      proj.openTabs.push(relPath);
    }
    lastPath = relPath;
    addedCount += 1;
  }

  if (lastPath) {
    proj.activeFile = lastPath;
    setEditorFile(lastPath, proj.files[lastPath]);
  }
  saveStore();
  renderWorkspace();
  scheduleAutoPreview();
  e.target.value = "";
  setStatus(`${addedCount} 件のファイルを読み込みました`);
});

el.btnNewFile.addEventListener("click", async () => {
  const proj = getCurrentProject();
  if (!proj) return;
  syncEditorToProject();

  const raw = prompt("作成するファイルパス（例: script.js または src/main.js）:", "script.js");
  if (!raw) return;
  const path = raw.trim().replace(/^\/+/, "");
  if (!path) return;

  if (!(path in proj.files)) {
    proj.files[path] = createStarterCodeByExt(path);
  }
  proj.activeFile = path;
  if (!proj.openTabs.includes(path)) {
    proj.openTabs.push(path);
  }
  saveStore();
  renderWorkspace();
  setEditorFile(path, proj.files[path]);
  scheduleAutoPreview();

  try {
    const saved = await writeFileToFSA(path, proj.files[path]);
    setStatus(saved ? `作成＆FSA保存: ${path}` : `追加済み: ${path}`);
  } catch {
    setStatus(`追加済み: ${path}`);
  }
});

async function saveCurrentFileAction() {
  const proj = getCurrentProject();
  if (!proj || !proj.activeFile) return;
  syncEditorToProject();
  markProjectSaved(proj, proj.activeFile);
  saveStore();
  renderDirtyIndicators();

  try {
    const saved = await writeFileToFSA(proj.activeFile, proj.files[proj.activeFile]);
    setStatus(saved ? `FSA保存完了: ${proj.activeFile}` : `保存完了: ${proj.activeFile}`);
  } catch {
    setStatus(`保存完了: ${proj.activeFile}`);
  }
}

el.btnSaveFile.addEventListener("click", saveCurrentFileAction);

async function exportProjectZip(proj) {
  if (!proj) return;
  syncEditorToProject();
  const zip = new JSZip();
  const folder = zip.folder(proj.name || "webstudio-project");
  for (const [path, content] of Object.entries(proj.files)) {
    folder.file(path, content);
  }

  const blob = await zip.generateAsync({ type: "blob" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${proj.name || "webstudio-project"}.zip`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  setStatus(`ZIP出力完了: ${a.download}`);
}

el.btnExportZip.addEventListener("click", () => exportProjectZip(getCurrentProject()));

el.btnExportJsonAll.addEventListener("click", () => {
  saveStore();
  const payload = JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), projects: store.projects }, null, 2);
  const blob = new Blob([payload], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "webstudio-projects.json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  setStatus("プロジェクトJSONを書き出しました");
});

el.inputImportJson.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    const list = Array.isArray(parsed.projects) ? parsed.projects : (parsed.files ? [parsed] : []);
    if (list.length === 0) {
      alert("有効なプロジェクトデータが見つかりませんでした。");
      return;
    }
    list.forEach((item) => {
      const files = item.files && typeof item.files === "object" ? item.files : { "index.html": "" };
      const keys = Object.keys(files);
      store.projects.unshift({
        id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: `${item.name || "imported"}-json`,
        updatedAt: Date.now(),
        files,
        savedSnapshots: { ...files },
        activeFile: keys[0] ?? null,
        openTabs: keys.slice(0, 3),
        github: item.github || { repo: "", branch: "main" },
      });
    });
    saveStore();
    renderProjectManager();
    e.target.value = "";
    setStatus(`${list.length} 件のプロジェクトをJSONから読み込みました`);
  } catch (err) {
    alert(`JSON読み込みエラー: ${err.message}`);
  }
});

function shareProjectUrl(proj) {
  syncEditorToProject();
  try {
    const jsonStr = JSON.stringify({ name: proj.name, files: proj.files });
    const bytes = new TextEncoder().encode(jsonStr);
    let bin = "";
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    const b64 = encodeURIComponent(btoa(bin));
    const shareUrl = `${location.origin}${location.pathname}#ws=${b64}`;
    if (shareUrl.length > 32000) {
      alert("プロジェクトが大きいためURL共有には長すぎます。JSON書出またはZIP出力をご利用ください。");
      return;
    }
    navigator.clipboard?.writeText(shareUrl).catch(() => {});
    prompt("共有URLをコピーしてください:", shareUrl);
  } catch {
    alert("共有URLの生成に失敗しました。");
  }
}

function tryRestoreFromUrlHash() {
  const hash = location.hash || "";
  if (!hash.startsWith("#ws=")) return;
  try {
    const b64 = decodeURIComponent(hash.slice(4));
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    if (parsed && parsed.files && typeof parsed.files === "object") {
      const keys = Object.keys(parsed.files);
      const sharedProj = {
        id: `proj_shared_${Date.now()}`,
        name: `${parsed.name || "shared-project"}`,
        updatedAt: Date.now(),
        files: parsed.files,
        savedSnapshots: { ...parsed.files },
        activeFile: keys[0] ?? null,
        openTabs: keys.slice(0, 3),
        github: { repo: "", branch: "main" },
      };
      store.projects.unshift(sharedProj);
      store.activeProjectId = sharedProj.id;
      saveStore();
      setStatus(`共有プロジェクトを開きました: ${sharedProj.name}`);
    }
  } catch {
    // ignore
  }
}

function setProjectManagerOpen(open) {
  saveStore();
  if (open) {
    renderProjectManager();
    el.pmModal.classList.remove("hidden");
    el.pmModal.classList.add("flex");
  } else {
    el.pmModal.classList.add("hidden");
    el.pmModal.classList.remove("flex");
  }
}

function renderProjectManager() {
  el.projectListContainer.innerHTML = "";
  store.projects.forEach((proj) => {
    const isCurrent = proj.id === store.activeProjectId;
    const fileCount = Object.keys(proj.files).length;
    const updatedStr = new Date(proj.updatedAt || Date.now()).toLocaleString("ja-JP");

    const card = document.createElement("div");
    card.className = `flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border transition ${
      isCurrent ? "bg-sky-950/30 border-sky-500/50" : "bg-slate-950/70 border-slate-800 hover:border-slate-700"
    }`;

    const info = document.createElement("div");
    info.className = "min-w-0";

    const titleRow = document.createElement("div");
    titleRow.className = "flex items-center gap-2";

    const nameEl = document.createElement("span");
    nameEl.className = "font-semibold text-sm sm:text-base text-white truncate";
    nameEl.textContent = proj.name;
    titleRow.appendChild(nameEl);

    if (isCurrent) {
      const badge = document.createElement("span");
      badge.className = "text-[11px] px-2 py-0.5 rounded-full bg-sky-600/30 text-sky-300 border border-sky-500/40 shrink-0";
      badge.textContent = "編集中";
      titleRow.appendChild(badge);
    }

    const metaEl = document.createElement("p");
    metaEl.className = "text-xs text-slate-400 mt-0.5";
    metaEl.textContent = `ファイル数: ${fileCount} / 更新: ${updatedStr}`;
    info.append(titleRow, metaEl);

    const btns = document.createElement("div");
    btns.className = "flex flex-wrap items-center gap-1.5 shrink-0";

    const btnOpen = document.createElement("button");
    btnOpen.type = "button";
    btnOpen.className = "rounded-lg bg-sky-600 hover:bg-sky-500 text-white px-3 py-1.5 text-xs font-medium";
    btnOpen.textContent = "開く";
    btnOpen.addEventListener("click", () => {
      store.activeProjectId = proj.id;
      runtime.dirHandle = null;
      saveStore();
      renderWorkspace();
      const targetFile = proj.activeFile ?? Object.keys(proj.files)[0] ?? "";
      setEditorFile(targetFile, targetFile ? (proj.files[targetFile] ?? "") : "");
      setProjectManagerOpen(false);
      runPreview();
      setStatus(`プロジェクト切替: ${proj.name}`);
    });

    const btnRename = document.createElement("button");
    btnRename.type = "button";
    btnRename.className = "rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 px-2.5 py-1.5 text-xs border border-slate-700";
    btnRename.textContent = "名前変更";
    btnRename.addEventListener("click", () => {
      const nextName = prompt("新しいプロジェクト名:", proj.name)?.trim();
      if (!nextName) return;
      proj.name = nextName;
      proj.updatedAt = Date.now();
      saveStore();
      renderProjectManager();
      renderWorkspace();
    });

    const btnShare = document.createElement("button");
    btnShare.type = "button";
    btnShare.className = "rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 px-2.5 py-1.5 text-xs border border-slate-700";
    btnShare.textContent = "URL共有";
    btnShare.addEventListener("click", () => shareProjectUrl(proj));

    const btnZip = document.createElement("button");
    btnZip.type = "button";
    btnZip.className = "rounded-lg bg-indigo-600/80 hover:bg-indigo-600 text-white px-2.5 py-1.5 text-xs";
    btnZip.textContent = "ZIP";
    btnZip.addEventListener("click", () => exportProjectZip(proj));

    const btnDelete = document.createElement("button");
    btnDelete.type = "button";
    btnDelete.className = "rounded-lg bg-rose-950/70 hover:bg-rose-900 text-rose-300 px-2.5 py-1.5 text-xs border border-rose-800/60";
    btnDelete.textContent = "削除";
    btnDelete.addEventListener("click", () => {
      if (store.projects.length <= 1) {
        alert("最後の1つのプロジェクトは削除できません。");
        return;
      }
      if (!confirm(`「${proj.name}」を削除しますか？`)) return;
      store.projects = store.projects.filter((p) => p.id !== proj.id);
      if (store.activeProjectId === proj.id) {
        store.activeProjectId = store.projects[0].id;
        const nextProj = getCurrentProject();
        const nextFile = nextProj.activeFile ?? Object.keys(nextProj.files)[0] ?? "";
        renderWorkspace();
        setEditorFile(nextFile, nextFile ? (nextProj.files[nextFile] ?? "") : "");
        runPreview();
      }
      saveStore();
      renderProjectManager();
    });

    btns.append(btnOpen, btnRename, btnShare, btnZip, btnDelete);
    card.append(info, btns);
    el.projectListContainer.appendChild(card);
  });
}

el.createProjectForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = el.newProjectName.value.trim();
  if (!name) return;
  syncEditorToProject();

  const files = createTemplateFiles(el.newProjectTemplate.value);
  const keys = Object.keys(files);
  const newProj = {
    id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name,
    updatedAt: Date.now(),
    files,
    savedSnapshots: { ...files },
    activeFile: keys[0] ?? null,
    openTabs: keys.slice(0, 3),
    github: { repo: "", branch: "main" },
  };

  store.projects.unshift(newProj);
  store.activeProjectId = newProj.id;
  runtime.dirHandle = null;
  saveStore();

  el.newProjectName.value = "";
  renderWorkspace();
  setEditorFile(newProj.activeFile ?? "", newProj.activeFile ? files[newProj.activeFile] : "");
  setProjectManagerOpen(false);
  runPreview();
  setStatus(`新規プロジェクト作成: ${name}`);
});

function getGhToken() {
  return (el.ghTokenInput.value || runtime.githubTokenSession || "").trim();
}

function parseRepoInput() {
  const raw = (el.ghRepoInput.value || "").trim();
  const parts = raw.split("/").map((s) => s.trim()).filter(Boolean);
  if (parts.length !== 2) return null;
  return { owner: parts[0], repo: parts[1] };
}

async function ghFetch(path, options = {}) {
  const token = getGhToken();
  const headers = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`https://api.github.com${path}`, { ...options, headers });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.message || `GitHub API Error (${res.status})`);
  }
  return res.json();
}

function toBase64Utf8(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin);
}

function fromBase64Utf8(b64) {
  const clean = (b64 || "").replace(/\n/g, "");
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

function syncGithubModalFromProject() {
  const proj = getCurrentProject();
  if (!proj) return;
  proj.github = proj.github || { repo: "", branch: "main" };
  el.ghRepoInput.value = proj.github.repo || "";
  el.ghBranchInput.value = proj.github.branch || "main";
  el.ghTokenInput.value = runtime.githubTokenSession || "";
  updateGhPrLink();
}

function saveGithubMetaToProject() {
  const proj = getCurrentProject();
  if (!proj) return;
  proj.github = {
    repo: (el.ghRepoInput.value || "").trim(),
    branch: (el.ghBranchInput.value || "main").trim() || "main",
  };
  runtime.githubTokenSession = (el.ghTokenInput.value || "").trim();
  saveStore();
  updateGhPrLink();
}

function updateGhPrLink() {
  const parsed = parseRepoInput();
  const branch = encodeURIComponent((el.ghBranchInput.value || "main").trim() || "main");
  if (!parsed) {
    el.ghPrLink.href = "https://github.com";
    return;
  }
  el.ghPrLink.href = `https://github.com/${parsed.owner}/${parsed.repo}/compare/${branch}?expand=1`;
}

function setGithubOpen(open) {
  if (open) {
    syncGithubModalFromProject();
    el.githubModal.classList.remove("hidden");
    el.githubModal.classList.add("flex");
  } else {
    saveGithubMetaToProject();
    el.githubModal.classList.add("hidden");
    el.githubModal.classList.remove("flex");
  }
}

el.btnGhLoadBranches.addEventListener("click", async () => {
  saveGithubMetaToProject();
  const parsed = parseRepoInput();
  if (!parsed) return alert("owner/repo 形式で入力してください。");
  try {
    setStatus("ブランチ一覧を取得中...");
    const branches = await ghFetch(`/repos/${parsed.owner}/${parsed.repo}/branches`);
    el.ghBranchSelect.innerHTML = "";
    branches.forEach((b) => {
      const opt = document.createElement("option");
      opt.value = b.name;
      opt.textContent = b.name;
      if (b.name === el.ghBranchInput.value.trim()) opt.selected = true;
      el.ghBranchSelect.appendChild(opt);
    });
    el.ghBranchSelect.classList.remove("hidden");
    setStatus(`ブランチ ${branches.length} 件を取得しました`);
  } catch (err) {
    alert(`ブランチ取得失敗: ${err.message}`);
  }
});

el.ghBranchSelect.addEventListener("change", () => {
  el.ghBranchInput.value = el.ghBranchSelect.value;
  saveGithubMetaToProject();
});

el.btnGhPullRepo.addEventListener("click", async () => {
  saveGithubMetaToProject();
  const parsed = parseRepoInput();
  if (!parsed) return alert("owner/repo 形式で入力してください。");
  const branch = (el.ghBranchInput.value || "main").trim() || "main";

  try {
    setStatus(`GitHubから読み込み中 (${parsed.owner}/${parsed.repo}@${branch})...`);
    const treeData = await ghFetch(`/repos/${parsed.owner}/${parsed.repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`);
    const blobs = (treeData.tree || []).filter((item) => item.type === "blob" && (item.size ?? 0) <= 1024 * 1024);
    const loadedFiles = {};

    for (const item of blobs.slice(0, 80)) {
      const blobRes = await ghFetch(`/repos/${parsed.owner}/${parsed.repo}/git/blobs/${item.sha}`);
      loadedFiles[item.path] = blobRes.encoding === "base64" ? fromBase64Utf8(blobRes.content) : (blobRes.content || "");
    }

    if (Object.keys(loadedFiles).length === 0) {
      alert("読み込めるテキストファイルが見つかりませんでした。");
      return;
    }

    const proj = getCurrentProject();
    const keys = Object.keys(loadedFiles).sort();
    proj.name = `${parsed.repo} (${branch})`;
    proj.files = loadedFiles;
    proj.savedSnapshots = { ...loadedFiles };
    proj.activeFile = keys.includes("index.html") ? "index.html" : keys[0];
    proj.openTabs = [proj.activeFile];
    proj.github = { repo: `${parsed.owner}/${parsed.repo}`, branch };
    saveStore();

    renderWorkspace();
    setEditorFile(proj.activeFile, proj.files[proj.activeFile]);
    runPreview();
    setGithubOpen(false);
    setStatus(`GitHub読込完了: ${Object.keys(loadedFiles).length} ファイル`);
  } catch (err) {
    alert(`読み込みエラー: ${err.message}`);
  }
});

el.btnGhCommitCurrent.addEventListener("click", async () => {
  saveGithubMetaToProject();
  syncEditorToProject();
  const parsed = parseRepoInput();
  if (!parsed) return alert("owner/repo 形式で入力してください。");
  if (!getGhToken()) return alert("GitHub Token を入力してください。");

  const proj = getCurrentProject();
  const path = proj?.activeFile;
  if (!path) return alert("コミットするファイルが選択されていません。");
  const message = (el.ghCommitMessage.value || `Update ${path} via WebStudio`).trim();
  const branch = (el.ghBranchInput.value || "main").trim() || "main";

  try {
    setStatus(`${path} をコミット中...`);
    let sha = undefined;
    try {
      const existing = await ghFetch(`/repos/${parsed.owner}/${parsed.repo}/contents/${encodeURIComponent(path)}?ref=${encodeURIComponent(branch)}`);
      sha = existing.sha;
    } catch {
      // new file
    }

    await ghFetch(`/repos/${parsed.owner}/${parsed.repo}/contents/${encodeURIComponent(path)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message,
        content: toBase64Utf8(proj.files[path] ?? ""),
        branch,
        ...(sha ? { sha } : {}),
      }),
    });

    markProjectSaved(proj, path);
    saveStore();
    renderDirtyIndicators();
    setStatus(`コミット完了: ${path}`);
  } catch (err) {
    alert(`コミット失敗: ${err.message}`);
  }
});

el.btnGhCommitAll.addEventListener("click", async () => {
  saveGithubMetaToProject();
  syncEditorToProject();
  const parsed = parseRepoInput();
  if (!parsed) return alert("owner/repo 形式で入力してください。");
  if (!getGhToken()) return alert("GitHub Token を入力してください。");

  const proj = getCurrentProject();
  const message = (el.ghCommitMessage.value || "Batch update via WebStudio").trim();
  const branch = (el.ghBranchInput.value || "main").trim() || "main";

  try {
    setStatus("全ファイルを一括コミット中...");
    const refData = await ghFetch(`/repos/${parsed.owner}/${parsed.repo}/git/ref/heads/${encodeURIComponent(branch)}`);
    const baseCommitSha = refData.object.sha;
    const baseCommitData = await ghFetch(`/repos/${parsed.owner}/${parsed.repo}/git/commits/${baseCommitSha}`);
    const baseTreeSha = baseCommitData.tree.sha;

    const treeItems = [];
    for (const [filePath, content] of Object.entries(proj.files)) {
      const blob = await ghFetch(`/repos/${parsed.owner}/${parsed.repo}/git/blobs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: content ?? "", encoding: "utf-8" }),
      });
      treeItems.push({
        path: filePath,
        mode: "100644",
        type: "blob",
        sha: blob.sha,
      });
    }

    const newTree = await ghFetch(`/repos/${parsed.owner}/${parsed.repo}/git/trees`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ base_tree: baseTreeSha, tree: treeItems }),
    });

    const newCommit = await ghFetch(`/repos/${parsed.owner}/${parsed.repo}/git/commits`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, tree: newTree.sha, parents: [baseCommitSha] }),
    });

    await ghFetch(`/repos/${parsed.owner}/${parsed.repo}/git/refs/heads/${encodeURIComponent(branch)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sha: newCommit.sha }),
    });

    markProjectSaved(proj);
    saveStore();
    renderDirtyIndicators();
    setStatus(`一括コミット完了 (${treeItems.length} ファイル)`);
  } catch (err) {
    alert(`一括コミット失敗: ${err.message}`);
  }
});

el.btnGhCreateBranch.addEventListener("click", async () => {
  saveGithubMetaToProject();
  const parsed = parseRepoInput();
  if (!parsed) return alert("owner/repo 形式で入力してください。");
  if (!getGhToken()) return alert("GitHub Token を入力してください。");

  const baseBranch = (el.ghBranchInput.value || "main").trim() || "main";
  const newBranch = prompt("作成するブランチ名:", `feat/webstudio-${Date.now().toString().slice(-4)}`)?.trim();
  if (!newBranch) return;

  try {
    setStatus(`ブランチ ${newBranch} を作成中...`);
    const refData = await ghFetch(`/repos/${parsed.owner}/${parsed.repo}/git/ref/heads/${encodeURIComponent(baseBranch)}`);
    await ghFetch(`/repos/${parsed.owner}/${parsed.repo}/git/refs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ref: `refs/heads/${newBranch}`, sha: refData.object.sha }),
    });
    el.ghBranchInput.value = newBranch;
    saveGithubMetaToProject();
    setStatus(`ブランチ作成完了: ${newBranch}`);
  } catch (err) {
    alert(`ブランチ作成失敗: ${err.message}`);
  }
});

el.btnGhCreateRepoPush.addEventListener("click", async () => {
  runtime.githubTokenSession = (el.ghTokenInput.value || "").trim();
  if (!getGhToken()) return alert("GitHub Token を入力してください。");
  syncEditorToProject();
  const proj = getCurrentProject();
  const repoName = (el.ghNewRepoName.value || proj?.name || "").trim().replace(/\s+/g, "-");
  if (!repoName) return alert("リポジトリ名を指定してください。");
  const isPrivate = el.ghNewRepoPrivate.value === "true";

  try {
    setStatus(`新規リポジトリ「${repoName}」を作成中...`);
    const created = await ghFetch("/user/repos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: repoName,
        private: isPrivate,
        auto_init: true,
        description: `Created with WebStudio (${proj.name})`,
      }),
    });

    el.ghRepoInput.value = created.full_name;
    el.ghBranchInput.value = created.default_branch || "main";
    saveGithubMetaToProject();

    el.ghCommitMessage.value = "Initial commit from WebStudio";
    el.btnGhCommitAll.click();
  } catch (err) {
    alert(`リポジトリ作成失敗: ${err.message}`);
  }
});

el.btnGhLoadIssues.addEventListener("click", async () => {
  saveGithubMetaToProject();
  const parsed = parseRepoInput();
  if (!parsed) return alert("owner/repo 形式で入力してください。");

  try {
    el.ghIssuesList.innerHTML = `<div class="text-slate-400">取得中...</div>`;
    const issues = await ghFetch(`/repos/${parsed.owner}/${parsed.repo}/issues?state=open&per_page=15`);
    const onlyIssues = issues.filter((i) => !i.pull_request);
    if (onlyIssues.length === 0) {
      el.ghIssuesList.innerHTML = `<div class="text-slate-500">Open Issue はありません。</div>`;
      return;
    }
    el.ghIssuesList.innerHTML = "";
    onlyIssues.forEach((iss) => {
      const div = document.createElement("div");
      div.className = "flex items-center justify-between gap-2 p-1.5 rounded bg-slate-900 border border-slate-800";
      const title = document.createElement("span");
      title.className = "truncate";
      title.textContent = `#${iss.number} ${iss.title}`;
      const btnUse = document.createElement("button");
      btnUse.type = "button";
      btnUse.className = "text-[11px] text-sky-300 hover:underline shrink-0";
      btnUse.textContent = "メッセージに反映";
      btnUse.addEventListener("click", () => {
        el.ghCommitMessage.value = `fix: address #${iss.number} (${iss.title})`;
      });
      div.append(title, btnUse);
      el.ghIssuesList.appendChild(div);
    });
  } catch (err) {
    el.ghIssuesList.innerHTML = `<div class="text-rose-400">取得失敗: ${err.message}</div>`;
  }
});

async function refreshStorageQuota() {
  if (navigator.storage && navigator.storage.estimate) {
    try {
      const { usage = 0, quota = 0 } = await navigator.storage.estimate();
      const usedMb = (usage / (1024 * 1024)).toFixed(2);
      const quotaMb = quota ? (quota / (1024 * 1024)).toFixed(0) : "?";
      el.storageQuotaText.textContent = `${usedMb} MB / ${quotaMb} MB`;
      return;
    } catch {
      // fallback
    }
  }
  el.storageQuotaText.textContent = "ローカル保存有効";
}

function setSettingsOpen(open) {
  if (open) {
    enforceStoreSettingsGuard();
    el.toggleCompactMenuBar.checked = store.compactMenuBar;
    el.selectFontSize.value = String(store.fontSize);
    el.selectEditorTheme.value = store.editorTheme;
    refreshStorageQuota();
    el.settingsModal.classList.remove("hidden");
    el.settingsModal.classList.add("flex");
  } else {
    el.settingsModal.classList.add("hidden");
    el.settingsModal.classList.remove("flex");
  }
}

el.toggleCompactMenuBar.addEventListener("change", (e) => {
  store.compactMenuBar = Boolean(e.target.checked);
  applyTitleBarAndMenuLayout();
  saveStore();
  setStatus(store.compactMenuBar ? "コンパクトメニューバー: ON" : "コンパクトメニューバー: OFF");
});

el.selectFontSize.addEventListener("change", (e) => {
  const n = Number(e.target.value);
  store.fontSize = ALLOWED_FONT_SIZES.includes(n) ? n : DEFAULT_SAFE_SETTINGS.fontSize;
  applyEditorAppearance();
  saveStore();
});

el.selectEditorTheme.addEventListener("change", (e) => {
  const t = e.target.value;
  store.editorTheme = ALLOWED_THEMES.includes(t) ? t : DEFAULT_SAFE_SETTINGS.editorTheme;
  applyEditorAppearance();
  saveStore();
});

el.btnRunPreview.addEventListener("click", () => {
  runPreview();
  setStatus("プレビューを更新しました");
});

el.toggleAutoRun.addEventListener("change", (e) => {
  store.autoRun = Boolean(e.target.checked);
  updateAutoRunBadge();
  saveStore();
  if (store.autoRun) {
    runPreview();
  }
});

// 警告バナー・セッション一時状態整理・既定値リセット
function showDevtoolAlertBanner(type) {
  if (!el.devtoolsAlertBanner) return;
  const detail = type !== undefined && type !== null ? ` (検知コード: ${type})` : "";
  if (el.devtoolsAlertMessage) {
    el.devtoolsAlertMessage.textContent = `開発者ツールが検知されました${detail}。設定値の改変は自動ガードで保護されます。`;
  }
  el.devtoolsAlertBanner.classList.remove("hidden");
  el.devtoolsAlertBanner.classList.add("flex");
}

function dismissDevtoolAlertBanner() {
  el.devtoolsAlertBanner?.classList.add("hidden");
  el.devtoolsAlertBanner?.classList.remove("flex");
}

el.btnDismissDevtoolBanner?.addEventListener("click", () => {
  dismissDevtoolAlertBanner();
});

function clearSessionAndTransientState() {
  pwaState.justInstalled = false;
  pwaState.deferredPrompt = null;
  try {
    sessionStorage.removeItem(PWA_INSTALLED_SESSION_KEY);
  } catch {
    // ignore
  }

  if (runtime.autoRunTimer !== null) {
    clearTimeout(runtime.autoRunTimer);
    runtime.autoRunTimer = null;
  }
  runtime.pendingSwWorker = null;
  runtime.popoutWin = null;
}

function resetSettingsToSafeDefaults() {
  clearSessionAndTransientState();

  const clean = sanitizeSettingsFields(DEFAULT_SAFE_SETTINGS);
  store.compactMenuBar = clean.compactMenuBar;
  store.fontSize = clean.fontSize;
  store.editorTheme = clean.editorTheme;
  store.previewViewport = clean.previewViewport;
  store.autoRun = clean.autoRun;

  el.toggleCompactMenuBar.checked = store.compactMenuBar;
  el.selectFontSize.value = String(store.fontSize);
  el.selectEditorTheme.value = store.editorTheme;
  el.toggleAutoRun.checked = store.autoRun;

  applyEditorAppearance();
  applyTitleBarAndMenuLayout();
  applyPreviewViewport();
  updateAutoRunBadge();
  saveStore();
  clearConsole();
  dismissDevtoolAlertBanner();
  setStatus("設定項目・セッション一時状態・コンソールを既定値へリセットしました");
}

el.btnResetSafeSettings?.addEventListener("click", () => {
  resetSettingsToSafeDefaults();
});

function initDisableDevtool() {
  if (typeof window.DisableDevtool !== "function") return;

  window.DisableDevtool({
    ondevtoolopen(type) {
      showDevtoolAlertBanner(type);
      setStatus(`開発者ツール検知 (type: ${type})`);
      setSettingsOpen(false);
      setGithubOpen(false);
    },
    disableMenu: false,
    disableSelect: false,
    disableCopy: false,
    disableCut: false,
    clearLog: false,
  });
}

el.btnOpenSettings.addEventListener("click", () => setSettingsOpen(true));
el.btnCloseSettings.addEventListener("click", () => setSettingsOpen(false));
el.settingsModal.addEventListener("click", (e) => {
  if (e.target === el.settingsModal) setSettingsOpen(false);
});

el.btnOpenProjectManager.addEventListener("click", () => setProjectManagerOpen(true));
el.btnCloseProjectManager.addEventListener("click", () => setProjectManagerOpen(false));
el.pmModal.addEventListener("click", (e) => {
  if (e.target === el.pmModal) setProjectManagerOpen(false);
});

el.btnOpenGithub.addEventListener("click", () => setGithubOpen(true));
el.btnCloseGithub.addEventListener("click", () => setGithubOpen(false));
el.githubModal.addEventListener("click", (e) => {
  if (e.target === el.githubModal) setGithubOpen(false);
});

el.toggleSidebar.addEventListener("click", () => setSidebarOpen(true));
el.closeSidebar.addEventListener("click", () => setSidebarOpen(false));
el.backdrop.addEventListener("click", () => setSidebarOpen(false));

async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  try {
    const reg = await navigator.serviceWorker.register("./sw.js");
    if (reg.waiting) {
      runtime.pendingSwWorker = reg.waiting;
      el.swUpdateBanner.classList.remove("hidden");
      el.swUpdateBanner.classList.add("flex");
    }
    reg.addEventListener("updatefound", () => {
      const installing = reg.installing;
      if (!installing) return;
      installing.addEventListener("statechange", () => {
        if (installing.state === "installed" && navigator.serviceWorker.controller) {
          runtime.pendingSwWorker = installing;
          el.swUpdateBanner.classList.remove("hidden");
          el.swUpdateBanner.classList.add("flex");
        }
      });
    });
  } catch {
    // ignore
  }
}

el.btnApplySwUpdate.addEventListener("click", () => {
  if (runtime.pendingSwWorker) {
    runtime.pendingSwWorker.postMessage({ type: "SKIP_WAITING" });
  }
  window.location.reload();
});

function handleLaunchParamsAndShareTarget() {
  const params = new URLSearchParams(location.search);
  const action = params.get("action");
  if (action === "projects") {
    setProjectManagerOpen(true);
  } else if (action === "github") {
    setGithubOpen(true);
  }

  const sharedTitle = params.get("title");
  const sharedText = params.get("text");
  const sharedUrl = params.get("url");
  if (sharedTitle || sharedText || sharedUrl) {
    const proj = getCurrentProject();
    const note = `// Shared via WebStudio\n// Title: ${sharedTitle || ""}\n// URL: ${sharedUrl || ""}\nconsole.log(${JSON.stringify({ sharedTitle, sharedText, sharedUrl })});\n`;
    proj.files["shared.js"] = note;
    proj.activeFile = "shared.js";
    if (!proj.openTabs.includes("shared.js")) proj.openTabs.push("shared.js");
    saveStore();
    renderWorkspace();
    setEditorFile("shared.js", note);
    setStatus("共有データを取り込みました (shared.js)");
  }

  if ("launchQueue" in window && window.launchQueue?.setConsumer) {
    window.launchQueue.setConsumer(async (launchParams) => {
      if (!launchParams?.files?.length) return;
      const proj = getCurrentProject();
      for (const handle of launchParams.files) {
        if (handle.kind === "file") {
          const file = await handle.getFile();
          const content = await file.text();
          proj.files[file.name] = content;
          proj.activeFile = file.name;
          if (!proj.openTabs.includes(file.name)) proj.openTabs.push(file.name);
        }
      }
      saveStore();
      renderWorkspace();
      if (proj.activeFile) {
        setEditorFile(proj.activeFile, proj.files[proj.activeFile]);
      }
      runPreview();
    });
  }
}

tryRestoreFromUrlHash();
applyEditorAppearance();
applyTitleBarAndMenuLayout();
applyPreviewViewport();
updateAutoRunBadge();
updateOnlineStatus();
renderWorkspace();
runPreview();
registerServiceWorker();
handleLaunchParamsAndShareTarget();
initDisableDevtool();
