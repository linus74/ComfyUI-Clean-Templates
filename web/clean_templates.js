import { app } from "../../scripts/app.js";
import { api } from "../../scripts/api.js";

/**
 * ComfyUI Clean Templates Extension - Store-Level Reactive Architecture v4.4
 * - Filters the template index before it reaches the Pinia store
 * - Category checkboxes in OR: Local, Partner / API (at least one always active)
 * - Combined in AND with the Models filter (OR among models/families), the size limit,
 *   Favorites and Ready to run (every model and node the workflow needs is installed)
 * - Predefined Model Families (Flux, Wan, MiniMax, Qwen, SDXL, etc.) matching all sub-variants
 * - Native Vue Lazy Pagination & infinite scroll preserved intact (zero DOM hiding, zero flickering)
 * - Accurate counter: displayed matching templates of total templates
 */

const EXTENSION_NAME = "ComfyUI.CleanTemplates";
const STORAGE_KEY = "comfyui_clean_templates_prefs_v4";

// ---------------------------------------------------------------------------
// Internationalization (i18n) - English (Default) & Italian
// ---------------------------------------------------------------------------
const I18N = {
  en: {
    local: "💻 Local",
    localTooltip: "Workflows that run on your computer with open models",
    api: "☁️ Partner / API",
    apiTooltip: "Workflows that call paid partner or cloud services",
    sizeLabel: "Size:",
    sizeAny: "Any",
    sizeUpTo: (gb) => `Up to ${gb} GB`,
    sizeTooltip: "Total size of the models a workflow needs to download",
    sortLabel: "Sort:",
    sortNewest: "📅 Date (Newest)",
    sortAlphabetical: "🔤 Alphabetical (A-Z)",
    sortPopular: "🔥 Popular",
    modelsLabel: "Models:",
    allModels: "All models",
    modelsSelected: (count) => `Models (${count} selected)`,
    searchModelPlaceholder: "Search model or family...",
    clearModels: "Clear selection",
    closeBtn: "Close",
    mainFamiliesHeader: "🔥 Main Families",
    allModelTagsHeader: "🏷️ All Model Tags",
    favorites: "⭐ Favorites",
    favoritesTooltip: "Show only the templates you starred",
    addFavorite: "Add to favorites",
    removeFavorite: "Remove from favorites",
    readyOnly: "✅ Ready to run",
    readyChecking: "⏳ Checking...",
    readyTooltip: "Show only workflows whose models and nodes are all installed. Partner / API workflows still need an account",
    readyBadge: "✅ Ready",
    readyBadgeTooltip: "All the models and nodes this workflow needs are installed",
    missingBadge: (models, nodes) =>
      `Missing ${[models && `${models} model${models > 1 ? "s" : ""}`, nodes && `${nodes} node${nodes > 1 ? "s" : ""}`].filter(Boolean).join(", ")}`,
    resultsCount: (count, total) => `Showing: ${count} of ${total} total templates`,
  },
  it: {
    local: "💻 Locali",
    localTooltip: "Workflow eseguiti sul tuo computer con modelli open",
    api: "☁️ Partner / API",
    apiTooltip: "Workflow che usano servizi a pagamento di partner o cloud",
    sizeLabel: "Dimensione:",
    sizeAny: "Qualsiasi",
    sizeUpTo: (gb) => `Fino a ${gb} GB`,
    sizeTooltip: "Peso totale dei modelli che il workflow deve scaricare",
    sortLabel: "Ordina:",
    sortNewest: "📅 Data (più recenti)",
    sortAlphabetical: "🔤 Alfabetico (A-Z)",
    sortPopular: "🔥 Popolari",
    modelsLabel: "Modelli:",
    allModels: "Tutti i modelli",
    modelsSelected: (count) => `Modelli (${count} selezionati)`,
    searchModelPlaceholder: "Cerca modello o famiglia...",
    clearModels: "Azzera selezione",
    closeBtn: "Chiudi",
    mainFamiliesHeader: "🔥 Famiglie Principali",
    allModelTagsHeader: "🏷️ Tutti i Tag Modello",
    favorites: "⭐ Preferiti",
    favoritesTooltip: "Mostra solo i template con la stella",
    addFavorite: "Aggiungi ai preferiti",
    removeFavorite: "Togli dai preferiti",
    readyOnly: "✅ Pronti da usare",
    readyChecking: "⏳ Controllo...",
    readyTooltip: "Mostra solo i workflow con tutti i modelli e i nodi già installati. Quelli Partner / API richiedono comunque un account",
    readyBadge: "✅ Pronto",
    readyBadgeTooltip: "Tutti i modelli e i nodi che servono sono installati",
    missingBadge: (models, nodes) =>
      `${models + nodes > 1 ? "Mancano" : "Manca"} ${[models && `${models} modell${models > 1 ? "i" : "o"}`, nodes && `${nodes} nod${nodes > 1 ? "i" : "o"}`].filter(Boolean).join(", ")}`,
    resultsCount: (count, total) => `Visualizzati: ${count} di ${total} template totali`,
  },
};

function isItalian() {
  try {
    const setting = app.ui?.settings?.getSettingValue?.("Comfy.Locale");
    if (typeof setting === "string") return setting.toLowerCase().startsWith("it");
    const raw = localStorage.getItem("Comfy.Locale") || localStorage.getItem("Comfy.Settings.Comfy.Locale");
    if (raw && typeof raw === "string" && raw.toLowerCase().includes("it")) return true;
    if (document.documentElement.lang && document.documentElement.lang.toLowerCase().startsWith("it")) return true;
  } catch (_) {}
  return false;
}

function t(key, ...args) {
  const lang = isItalian() ? "it" : "en";
  const val = I18N[lang]?.[key] ?? I18N.en[key] ?? key;
  return typeof val === "function" ? val(...args) : val;
}

// Inject CSS stylesheet
try {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.type = "text/css";
  link.href = new URL("./clean_templates.css", import.meta.url).href;
  document.head.appendChild(link);
} catch (err) {
  console.warn(`[${EXTENSION_NAME}] Failed to load CSS:`, err);
}

// ---------------------------------------------------------------------------
// Model Families Definition (Clean grouping for matching all variants)
// Keywords match at the start of a word; "wholeWord" also requires the word to end there.
// ---------------------------------------------------------------------------
const MODEL_FAMILIES = [
  { id: "family:flux", label: "Flux (All)", keywords: ["flux"] },
  { id: "family:wan", label: "Wan Video (All)", keywords: ["wan", "happywan"] },
  { id: "family:minimax", label: "MiniMax (All)", keywords: ["minimax"] },
  { id: "family:qwen", label: "Qwen (All)", keywords: ["qwen"] },
  { id: "family:sdxl", label: "SDXL", keywords: ["sdxl"] },
  { id: "family:sd15", label: "SD 1.5", keywords: ["sd1.5", "sd 1.5"] },
  { id: "family:sd3", label: "SD 3 / 3.5", keywords: ["sd3", "sd 3"] },
  { id: "family:hunyuan", label: "Hunyuan (All)", keywords: ["hunyuan"] },
  { id: "family:ltx", label: "LTX Video", keywords: ["ltx"] },
  { id: "family:zimage", label: "Z-Image", keywords: ["z-image", "z_image", "z image"] },
  { id: "family:krea", label: "Krea", keywords: ["krea"] },
  { id: "family:hidream", label: "HiDream", keywords: ["hidream"] },
  { id: "family:moss_image", label: "MOSS-Image", keywords: ["moss-image", "moss_image", "moss image"] },
  { id: "family:ace", label: "ACE-Step / ACE Music", keywords: ["ace-step", "ace step", "ace_step", "ace music", "ace_music"] },
  { id: "family:kling", label: "Kling", keywords: ["kling"] },
  { id: "family:recraft", label: "Recraft", keywords: ["recraft"] },
  { id: "family:luma", label: "Luma", keywords: ["luma"] },
  { id: "family:runway", label: "Runway", keywords: ["runway"] },
  { id: "family:pixverse", label: "PixVerse", keywords: ["pixverse"] },
  { id: "family:tripo", label: "Tripo 3D", keywords: ["tripo"] },
  { id: "family:vidu", label: "Vidu", keywords: ["vidu"] },
  { id: "family:grok", label: "Grok", keywords: ["grok"] },
  { id: "family:gemini", label: "Google / Gemini", keywords: ["gemini", "google"] },
  { id: "family:openai", label: "OpenAI / GPT", keywords: ["openai", "chatgpt", "gpt"] },
  { id: "family:seedance", label: "Seedance / Seedream", keywords: ["seedance", "seedream"] },
  { id: "family:anima", label: "Anima", keywords: ["anima"], wholeWord: true },
  { id: "family:birefnet", label: "BiRefNet", keywords: ["birefnet"] },
  { id: "family:depth_anything", label: "Depth Anything", keywords: ["depth anything"] },
  { id: "family:upscale", label: "Real-ESRGAN / Upscale", keywords: ["esrgan", "upscale"] },
];

for (const fam of MODEL_FAMILIES) {
  const words = fam.keywords.map((kw) => kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  fam.pattern = new RegExp(`(?<![a-z0-9])(?:${words})${fam.wholeWord ? "(?![a-z])" : ""}`, "i");
}

const SIZE_LIMITS_GB = [10, 20, 40];

// Raw categories cache & metadata
const allUniqueRawTemplatesMap = new Map();
const allUniqueModelTags = new Set();

// Preferences management
function loadPreferences() {
  const prefs = {
    showApi: false,
    showLocal: true,
    sortBy: "newest",
    maxSizeGb: 0,
    selectedModels: [],
    favorites: [],
    favoritesOnly: false,
    readyOnly: false,
  };
  try {
    const { showComfy, showPartner, showFree, ...saved } = JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    // Up to v4.2 there were three categories, with Partner a subset of ComfyUI Workflow
    if (showFree !== undefined) {
      prefs.showLocal = showFree;
      prefs.showApi = Boolean(showComfy || showPartner);
    }
    Object.assign(prefs, saved);
    if (!prefs.showApi && !prefs.showLocal) prefs.showLocal = true;
  } catch (e) {
    // Ignore parse error
  }
  return prefs;
}

let userPrefs = loadPreferences();

function savePreferences() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(userPrefs));
  } catch (e) {
    // Ignore storage quota error
  }
}

// ---------------------------------------------------------------------------
// Classification & Matching Helpers
// ---------------------------------------------------------------------------
// Same rule as ComfyUI's own "Runs on" filter
function isApiTemplate(item) {
  return item.openSource === false;
}

function itemFitsSize(item, maxSizeGb) {
  if (!maxSizeGb) return true;
  // API workflows often omit the size because nothing is downloaded
  const size = item.size ?? (isApiTemplate(item) ? 0 : Infinity);
  return size <= maxSizeGb * 1024 ** 3;
}

function getSearchableItemText(item) {
  const models = Array.isArray(item.models) ? item.models.join(" ") : "";
  const tags = Array.isArray(item.tags) ? item.tags.join(" ") : "";
  return `${item.name || ""} ${item.title || ""} ${models} ${tags}`;
}

function itemMatchesModelId(item, modelId) {
  const family = MODEL_FAMILIES.find((f) => f.id === modelId);
  if (family) return family.pattern.test(getSearchableItemText(item));
  const lowerId = modelId.toLowerCase();
  return Array.isArray(item.models) && item.models.some((m) => String(m).trim().toLowerCase() === lowerId);
}

function itemMatchesSelectedModels(item, selectedModels) {
  if (!selectedModels || selectedModels.length === 0) return true;
  // OR among selected models
  return selectedModels.some((mId) => itemMatchesModelId(item, mId));
}

// Populate metadata
function initMetadata(categories) {
  if (!Array.isArray(categories)) return;
  categories.forEach((cat) => {
    (cat.templates || []).forEach((t) => {
      if (t && t.name) {
        allUniqueRawTemplatesMap.set(t.name, t);
        if (Array.isArray(t.models)) {
          t.models.forEach((m) => {
            if (m && typeof m === "string" && m.trim().length > 0) {
              allUniqueModelTags.add(m.trim());
            }
          });
        }
      }
    });
  });
}

// ---------------------------------------------------------------------------
// Readiness: are the models and nodes a workflow needs installed?
// Workflow files are read once, on demand: visible cards first, all of them only when the
// "Ready to run" filter is used. Installed models are listed again each time the dialog opens.
// ---------------------------------------------------------------------------
const INACTIVE_MODES = new Set([2, 4]); // Muted and bypassed nodes
const LEGACY_FOLDERS = { unet: "diffusion_models", clip: "text_encoders" };

const requirementsByTemplate = new Map(); // name -> { models: [{ folder, file }], nodes: [type] }
const installedByFolder = new Map(); // folder -> Set of lowercase file names
const pendingRequirements = new Map();
const pendingFolders = new Map();
let readinessScanned = false;
let readinessScanId = 0;

function getApi() {
  return window.comfyAPI?.api?.api || api;
}

function baseName(path) {
  return String(path).split(/[\\/]/).pop().toLowerCase();
}

function extractRequirements(workflow) {
  const subgraphs = new Map((workflow.definitions?.subgraphs || []).map((s) => [s.id, s]));
  const models = new Map();
  const nodes = new Set();
  const visited = new Set();

  const visit = (graph) => {
    for (const node of graph.nodes || []) {
      if (INACTIVE_MODES.has(node.mode)) continue;
      const subgraph = subgraphs.get(node.type);
      if (subgraph) {
        if (!visited.has(node.type)) {
          visited.add(node.type);
          visit(subgraph);
        }
        continue;
      }
      nodes.add(node.type);
      const declared = (node.properties?.models || []).filter((m) => m?.name && m.directory);
      // A node can declare alternatives: only the ones selected in its widgets are needed
      const values = new Set(Object.values(node.widgets_values || {}).filter((v) => typeof v === "string").map(baseName));
      const selected = declared.filter((m) => values.has(baseName(m.name)));
      for (const m of selected.length > 0 ? selected : declared) {
        const folder = LEGACY_FOLDERS[m.directory] || m.directory;
        models.set(`${folder}/${baseName(m.name)}`, { folder, file: m.name });
      }
    }
  };
  visit(workflow);
  return { models: [...models.values()], nodes: [...nodes] };
}

// Runs the loader once per key even when several callers ask at the same time
function loadOnce(pending, key, loader) {
  if (!pending.has(key)) pending.set(key, loader().catch(() => {}).finally(() => pending.delete(key)));
  return pending.get(key);
}

function loadInstalledFolder(folder) {
  return loadOnce(pendingFolders, folder, async () => {
    const response = await getApi().fetchApi(`/models/${encodeURIComponent(folder)}`);
    if (response.ok) installedByFolder.set(folder, new Set((await response.json()).map(baseName)));
    else if (response.status === 404) installedByFolder.set(folder, new Set());
  });
}

async function loadRequirements(name) {
  if (!requirementsByTemplate.has(name)) {
    await loadOnce(pendingRequirements, name, async () => {
      const response = await fetch(getApi().fileURL(`/templates/${encodeURIComponent(name)}.json`));
      if (response.ok) requirementsByTemplate.set(name, extractRequirements(await response.json()));
    });
  }
  const folders = new Set((requirementsByTemplate.get(name)?.models || []).map((m) => m.folder));
  await Promise.all([...folders].filter((f) => !installedByFolder.has(f)).map(loadInstalledFolder));
}

// Returns null while unknown (not read yet, or the server could not be reached)
function getMissing(name) {
  const registered = window.LiteGraph?.registered_node_types;
  const required = requirementsByTemplate.get(name);
  if (!registered || !required || required.models.some((m) => !installedByFolder.has(m.folder))) return null;
  return {
    models: required.models.filter((m) => !installedByFolder.get(m.folder).has(baseName(m.file))).map((m) => m.file),
    nodes: required.nodes.filter((type) => !registered[type]),
  };
}

function isReady(name) {
  const missing = getMissing(name);
  return Boolean(missing) && missing.models.length === 0 && missing.nodes.length === 0;
}

async function loadAllRequirements(names) {
  const queue = [...names];
  const worker = async () => {
    while (queue.length > 0) await loadRequirements(queue.shift());
  };
  await Promise.all(Array.from({ length: 8 }, worker));
}

function updateReadyLabel(isChecking) {
  const label = document.getElementById("ct-ready-text");
  if (label) label.textContent = t(isChecking ? "readyChecking" : "readyOnly");
}

// Reads every template of the visible groups, then applies the "Ready to run" filter
async function scanReadiness() {
  const scanId = ++readinessScanId;
  updateReadyLabel(true);
  if (allUniqueRawTemplatesMap.size === 0) return; // processCategories() starts it again
  const names = [...allUniqueRawTemplatesMap.values()]
    .filter((item) => (isApiTemplate(item) ? userPrefs.showApi : userPrefs.showLocal))
    .map((item) => item.name);
  await loadAllRequirements(names);
  // Reloading while the first load is still running could be overwritten by its older result
  for (let i = 0; i < 100 && !getWorkflowTemplatesStore()?.isLoaded; i++) {
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  if (scanId !== readinessScanId) return; // A newer scan took over
  readinessScanned = true;
  updateReadyLabel(false);
  await reloadWorkflowTemplatesStore();
}

// Models may have been added or removed since the dialog was last open
async function refreshInstalledModels() {
  await Promise.all([...installedByFolder.keys()].map(loadInstalledFolder));
  if (userPrefs.readyOnly) await scanReadiness();
  decorateCards();
}

// ---------------------------------------------------------------------------
// Template Cards: favorite star and readiness badge
// ---------------------------------------------------------------------------
const CARD_PREFIX = "template-workflow-";
const requestedByCards = new Set();

function toggleFavorite(name) {
  const isFavorite = userPrefs.favorites.includes(name);
  userPrefs.favorites = isFavorite ? userPrefs.favorites.filter((n) => n !== name) : [...userPrefs.favorites, name];
  savePreferences();
  decorateCards();
  if (userPrefs.favoritesOnly) reloadWorkflowTemplatesStore();
}

function createCardOverlay(name) {
  const overlay = document.createElement("div");
  overlay.className = "ct-card-overlay";
  overlay.dataset.template = name;

  const star = document.createElement("button");
  star.type = "button";
  star.className = "ct-star";
  star.addEventListener("click", (e) => {
    e.stopPropagation(); // The card itself opens the template
    toggleFavorite(name);
  });

  const badge = document.createElement("span");
  badge.className = "ct-badge";
  badge.hidden = true;
  overlay.append(star, badge);
  return overlay;
}

// Runs from the MutationObserver: it must only touch the DOM when something changed
function setIfChanged(el, key, value) {
  if (el[key] !== value) el[key] = value;
}

function updateCardOverlay(overlay, item) {
  const [star, badge] = overlay.children;
  const isFavorite = userPrefs.favorites.includes(item.name);
  setIfChanged(star, "textContent", isFavorite ? "★" : "☆");
  setIfChanged(star, "title", t(isFavorite ? "removeFavorite" : "addFavorite"));
  setIfChanged(star, "ariaLabel", star.title);
  setIfChanged(star, "ariaPressed", String(isFavorite));

  const missing = getMissing(item.name);
  const missingCount = missing ? missing.models.length + missing.nodes.length : 0;
  // Partner workflows also need an account, so they are never presented as ready
  const isHidden = !missing || (missingCount === 0 && isApiTemplate(item));
  setIfChanged(badge, "hidden", isHidden);
  if (isHidden) return;
  setIfChanged(badge, "className", missingCount > 0 ? "ct-badge ct-badge-missing" : "ct-badge");
  setIfChanged(
    badge,
    "textContent",
    missingCount > 0 ? t("missingBadge", missing.models.length, missing.nodes.length) : t("readyBadge")
  );
  setIfChanged(
    badge,
    "title",
    missingCount > 0 ? [...missing.models, ...missing.nodes].join("\n") : t("readyBadgeTooltip")
  );
}

function decorateCards() {
  const toLoad = [];
  document.querySelectorAll(`[data-testid^="${CARD_PREFIX}"]`).forEach((card) => {
    const name = card.dataset.testid.slice(CARD_PREFIX.length);
    const item = allUniqueRawTemplatesMap.get(name);
    if (!item || !card.firstElementChild) return; // Not part of the core library
    let overlay = card.querySelector(".ct-card-overlay");
    if (overlay?.dataset.template !== name) {
      overlay?.remove();
      overlay = createCardOverlay(name);
      card.firstElementChild.appendChild(overlay);
    }
    updateCardOverlay(overlay, item);
    if (!requirementsByTemplate.has(name) && !requestedByCards.has(name)) toLoad.push(name);
  });
  if (toLoad.length === 0) return;
  toLoad.forEach((name) => requestedByCards.add(name));
  loadAllRequirements(toLoad).then(decorateCards);
}

// ---------------------------------------------------------------------------
// Filtering and Sorting Engine (Applied to raw categories before Vue store)
// ---------------------------------------------------------------------------
function getFilteredAndSortedCategories(rawCategories) {
  if (!Array.isArray(rawCategories)) return rawCategories;

  const sortBy = userPrefs.sortBy;
  const selectedModels = userPrefs.selectedModels || [];

  const filtered = rawCategories.map((cat) => {
    const originalTemplates = cat.templates || [];

    const matchingTemplates = originalTemplates.filter((item) => {
      if (!(isApiTemplate(item) ? userPrefs.showApi : userPrefs.showLocal)) return false;
      if (!itemFitsSize(item, userPrefs.maxSizeGb)) return false;
      if (!itemMatchesSelectedModels(item, selectedModels)) return false;
      if (userPrefs.favoritesOnly && !userPrefs.favorites.includes(item.name)) return false;
      if (userPrefs.readyOnly && readinessScanned && !isReady(item.name)) return false;
      return true;
    });

    const sorted = [...matchingTemplates];
    if (sortBy === "newest") {
      sorted.sort((a, b) => {
        const timeA = a.date ? new Date(a.date).getTime() : 0;
        const timeB = b.date ? new Date(b.date).getTime() : 0;
        return timeB - timeA;
      });
    } else if (sortBy === "alphabetical") {
      sorted.sort((a, b) => {
        const titleA = (a.title || a.name || "").toLowerCase();
        const titleB = (b.title || b.name || "").toLowerCase();
        return titleA.localeCompare(titleB, undefined, { numeric: true, sensitivity: "base" });
      });
    } else if (sortBy === "popular") {
      sorted.sort((a, b) => (b.usage || 0) - (a.usage || 0));
    }

    return {
      ...cat,
      templates: sorted,
    };
  });

  return filtered;
}

// ---------------------------------------------------------------------------
// API Hook: filters the template index before it reaches the Vue store
// ---------------------------------------------------------------------------
const rawCategoriesByLocale = new Map();

function processCategories(locale, categories) {
  if (!Array.isArray(categories) || categories.length === 0) return categories;
  rawCategoriesByLocale.set(locale, categories);
  initMetadata(categories);
  updateModelDropdownItems();
  // The dialog can open before the index arrives
  if (userPrefs.readyOnly && document.getElementById("clean-templates-custom-toolbar")) scanReadiness();
  return getFilteredAndSortedCategories(categories);
}

function hookApi() {
  const targetApi = getApi();

  // With the online catalog active, the server filters and pages templates itself and
  // the hook below is never reached. Opt out so the dialog uses the installed library.
  if (typeof targetApi?.getServerFeature === "function") {
    const originalFeature = targetApi.getServerFeature;
    targetApi.getServerFeature = (name, ...rest) =>
      name === "template_catalog" ? false : originalFeature.call(targetApi, name, ...rest);
  }

  // Recent frontends load templates through fetchCoreWorkflowTemplates(), which
  // returns { ok, templates }. getCoreWorkflowTemplates() is only a wrapper around
  // it there, so exactly one of the two must be hooked.
  if (typeof targetApi?.fetchCoreWorkflowTemplates === "function") {
    const original = targetApi.fetchCoreWorkflowTemplates;
    targetApi.fetchCoreWorkflowTemplates = async (locale) => {
      const cached = rawCategoriesByLocale.get(locale);
      if (cached) return { ok: true, templates: getFilteredAndSortedCategories(cached) };
      const result = await original.call(targetApi, locale);
      return result?.ok ? { ...result, templates: processCategories(locale, result.templates) } : result;
    };
  } else if (typeof targetApi?.getCoreWorkflowTemplates === "function") {
    const original = targetApi.getCoreWorkflowTemplates;
    targetApi.getCoreWorkflowTemplates = async (locale) => {
      const cached = rawCategoriesByLocale.get(locale);
      if (cached) return getFilteredAndSortedCategories(cached);
      return processCategories(locale, await original.call(targetApi, locale));
    };
  } else {
    console.warn(`[${EXTENSION_NAME}] No supported template API found: filters are disabled on this ComfyUI version.`);
  }
}

hookApi();

// ---------------------------------------------------------------------------
// Pinia Store & Vue App Discovery (Multi-method: Root, provides, component tree)
// ---------------------------------------------------------------------------
function getPinia() {
  // Method 1: Root #vue-app element
  const root = document.getElementById("vue-app") || document.querySelector("#vue-app");
  if (root?.__vue_app__) {
    const vueApp = root.__vue_app__;
    if (vueApp.config?.globalProperties?.$pinia) {
      return vueApp.config.globalProperties.$pinia;
    }
    if (vueApp._context?.provides) {
      const symbols = Object.getOwnPropertySymbols(vueApp._context.provides);
      for (const s of symbols) {
        const val = vueApp._context.provides[s];
        if (val && val._s && typeof val._s.get === "function") {
          return val;
        }
      }
    }
  }

  // Method 2: Check any element with __vue_app__
  const allWithApp = document.querySelectorAll("[data-v-app], #vue-app, body > *");
  for (const el of allWithApp) {
    if (el.__vue_app__) {
      const vueApp = el.__vue_app__;
      if (vueApp.config?.globalProperties?.$pinia) {
        return vueApp.config.globalProperties.$pinia;
      }
      if (vueApp._context?.provides) {
        const symbols = Object.getOwnPropertySymbols(vueApp._context.provides);
        for (const s of symbols) {
          const val = vueApp._context.provides[s];
          if (val && val._s && typeof val._s.get === "function") {
            return val;
          }
        }
      }
    }
  }

  // Method 3: comfyApp instance
  const comfyApp = window.comfyAPI?.app?.app || app;
  if (comfyApp?.vueApp) {
    if (comfyApp.vueApp.config?.globalProperties?.$pinia) {
      return comfyApp.vueApp.config.globalProperties.$pinia;
    }
    if (comfyApp.vueApp._context?.provides) {
      const symbols = Object.getOwnPropertySymbols(comfyApp.vueApp._context.provides);
      for (const s of symbols) {
        const val = comfyApp.vueApp._context.provides[s];
        if (val && val._s && typeof val._s.get === "function") {
          return val;
        }
      }
    }
  }

  // Method 4: Globals
  if (window.$pinia) return window.$pinia;
  if (window.__PINIA__) return window.__PINIA__;

  return null;
}

function getWorkflowTemplatesStore() {
  return getPinia()?._s?.get?.("workflowTemplates") ?? null;
}

// Finds the dialog's own sort handler by walking the rendered vnode tree. Prop names
// survive minification, unlike the component's internal variables.
function findNativeSortHandler() {
  const stack = [document.getElementById("vue-app")?._vnode];
  while (stack.length > 0) {
    const vnode = stack.pop();
    if (!vnode || typeof vnode !== "object") continue;
    const handler = vnode.component && vnode.props?.["onUpdate:sortSelection"];
    if (typeof handler === "function") return handler;
    if (vnode.component?.subTree) stack.push(vnode.component.subTree);
    if (vnode.suspense?.activeBranch) stack.push(vnode.suspense.activeBranch);
    if (Array.isArray(vnode.children)) stack.push(...vnode.children);
  }
  return null;
}

// The dialog re-sorts templates itself: the setting covers the next time it opens,
// the handler covers the one already open.
function applyNativeSort() {
  try {
    app.ui?.settings?.setSettingValue?.("Comfy.Templates.SortBy", userPrefs.sortBy);
    findNativeSortHandler()?.(userPrefs.sortBy);
  } catch (err) {
    console.warn(`[${EXTENSION_NAME}] Could not apply sort order:`, err);
  }
}

async function reloadWorkflowTemplatesStore() {
  savePreferences();
  updateModelDropdownButtonText();

  const store = getWorkflowTemplatesStore();
  if (!store) {
    console.warn(`[${EXTENSION_NAME}] workflowTemplates store not found yet.`);
    return;
  }
  try {
    // Clearing isLoaded makes the store read the (filtered) index again
    store.isLoaded = false;
    await store.loadWorkflowTemplates();
  } catch (err) {
    console.warn(`[${EXTENSION_NAME}] Error reloading store:`, err);
  }
}

// ---------------------------------------------------------------------------
// Accurate Results Counter in Dialog Footer (zero-cost, non-recursive)
// ---------------------------------------------------------------------------
let lastFooterText = null;

function updateFooterResultCount() {
  const footerCountEl = document.querySelector('[role="dialog"] .mt-6.px-6.text-sm[class*="text-muted"]');
  const total = allUniqueRawTemplatesMap.size;
  if (!footerCountEl || total === 0) return;

  const nativeText = footerCountEl.textContent;
  if (nativeText === lastFooterText) return;

  // Native text holds "shown" and "total" in a locale-dependent order; shown is the smaller.
  // It already accounts for search and sidebar category.
  const numbers = nativeText.match(/\d+/g);
  if (!numbers) return;
  lastFooterText = t("resultsCount", Math.min(...numbers.map(Number)), total);
  footerCountEl.textContent = lastFooterText;
}

// ---------------------------------------------------------------------------
// Custom Toolbar UI Construction
// ---------------------------------------------------------------------------
function updateModelDropdownButtonText() {
  const btnText = document.getElementById("ct-model-btn-text");
  if (!btnText) return;

  const selected = userPrefs.selectedModels || [];
  if (selected.length === 0) {
    btnText.textContent = t("allModels");
  } else if (selected.length === 1) {
    const sId = selected[0];
    const fam = MODEL_FAMILIES.find((f) => f.id === sId);
    btnText.textContent = fam ? fam.label : sId;
  } else {
    btnText.textContent = t("modelsSelected", selected.length);
  }
}

function updateModelDropdownItems() {
  const listContainer = document.getElementById("ct-model-items-list");
  if (!listContainer) return;

  const selectedSet = new Set(userPrefs.selectedModels || []);
  listContainer.innerHTML = "";

  // 1. Group: Famiglie Principali
  const header1 = document.createElement("div");
  header1.className = "ct-section-header";
  header1.textContent = t("mainFamiliesHeader");
  listContainer.appendChild(header1);

  MODEL_FAMILIES.forEach((fam) => {
    const row = document.createElement("label");
    row.className = "ct-item-row";
    row.setAttribute("data-model", fam.label.toLowerCase() + " " + fam.keywords.join(" "));

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = fam.id;
    checkbox.checked = selectedSet.has(fam.id);

    checkbox.addEventListener("change", () => {
      if (checkbox.checked) {
        selectedSet.add(fam.id);
      } else {
        selectedSet.delete(fam.id);
      }
      userPrefs.selectedModels = Array.from(selectedSet);
      savePreferences();
      updateModelDropdownButtonText();
      reloadWorkflowTemplatesStore();
    });

    const span = document.createElement("span");
    span.textContent = fam.label;

    row.appendChild(checkbox);
    row.appendChild(span);
    listContainer.appendChild(row);
  });

  // 2. Group: Tutti i Tag Modello (alfabeticamente)
  if (allUniqueModelTags.size > 0) {
    const header2 = document.createElement("div");
    header2.className = "ct-section-header";
    header2.textContent = t("allModelTagsHeader");
    listContainer.appendChild(header2);

    const sortedTags = Array.from(allUniqueModelTags).sort((a, b) => a.localeCompare(b));
    sortedTags.forEach((tagName) => {
      const row = document.createElement("label");
      row.className = "ct-item-row";
      row.setAttribute("data-model", tagName.toLowerCase());

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.value = tagName;
      checkbox.checked = selectedSet.has(tagName);

      checkbox.addEventListener("change", () => {
        if (checkbox.checked) {
          selectedSet.add(tagName);
        } else {
          selectedSet.delete(tagName);
        }
        userPrefs.selectedModels = Array.from(selectedSet);
        savePreferences();
        updateModelDropdownButtonText();
        reloadWorkflowTemplatesStore();
      });

      const span = document.createElement("span");
      span.textContent = tagName;

      row.appendChild(checkbox);
      row.appendChild(span);
      listContainer.appendChild(row);
    });
  }

  updateModelDropdownButtonText();
}

function handleCategoryCheckboxChange(checkboxEl, key) {
  userPrefs[key] = checkboxEl.checked;
  // Guard: at least 1 category checkbox must remain active
  if (!userPrefs.showApi && !userPrefs.showLocal) {
    userPrefs[key] = true;
    checkboxEl.checked = true;
    return;
  }
  reloadWorkflowTemplatesStore();
  if (userPrefs.readyOnly) scanReadiness(); // The group just enabled may not be read yet
}

// The toolbar replaces these two native filters and hides their controls: a selection
// saved earlier would keep hiding templates with no visible way to clear it.
function clearReplacedNativeFilters() {
  const settings = app.ui?.settings;
  for (const id of ["Comfy.Templates.SelectedModels", "Comfy.Templates.SelectedRunsOn"]) {
    try {
      if (settings?.getSettingValue?.(id)?.length > 0) settings.setSettingValue(id, []);
    } catch (err) {
      console.warn(`[${EXTENSION_NAME}] Could not clear ${id}:`, err);
    }
  }
}

function createToolbar() {
  const toolbar = document.createElement("div");
  toolbar.id = "clean-templates-custom-toolbar";
  toolbar.className = "clean-templates-toolbar";

  toolbar.innerHTML = `
    <div class="ct-toggle-group">
      <label class="ct-checkbox-label" title="${t("localTooltip")}">
        <input type="checkbox" id="ct-show-local" ${userPrefs.showLocal ? "checked" : ""} />
        <span class="ct-tag-local">${t("local")}</span>
      </label>
      <label class="ct-checkbox-label" title="${t("apiTooltip")}">
        <input type="checkbox" id="ct-show-api" ${userPrefs.showApi ? "checked" : ""} />
        <span class="ct-tag-api">${t("api")}</span>
      </label>
    </div>

    <div class="ct-divider"></div>

    <div class="ct-toggle-group">
      <label class="ct-checkbox-label" title="${t("readyTooltip")}">
        <input type="checkbox" id="ct-ready-only" ${userPrefs.readyOnly ? "checked" : ""} />
        <span id="ct-ready-text">${t("readyOnly")}</span>
      </label>
      <label class="ct-checkbox-label" title="${t("favoritesTooltip")}">
        <input type="checkbox" id="ct-favorites-only" ${userPrefs.favoritesOnly ? "checked" : ""} />
        <span>${t("favorites")}</span>
      </label>
    </div>

    <div class="ct-divider"></div>

    <div class="ct-control-group">
      <label for="ct-sort-select">${t("sortLabel")}</label>
      <select id="ct-sort-select" class="ct-select">
        <option value="newest" ${userPrefs.sortBy === "newest" ? "selected" : ""}>${t("sortNewest")}</option>
        <option value="alphabetical" ${userPrefs.sortBy === "alphabetical" ? "selected" : ""}>${t("sortAlphabetical")}</option>
        <option value="popular" ${userPrefs.sortBy === "popular" ? "selected" : ""}>${t("sortPopular")}</option>
      </select>
    </div>

    <div class="ct-divider"></div>

    <div class="ct-control-group" title="${t("sizeTooltip")}">
      <label for="ct-size-select">${t("sizeLabel")}</label>
      <select id="ct-size-select" class="ct-select">
        <option value="0">${t("sizeAny")}</option>
        ${SIZE_LIMITS_GB.map(
          (gb) => `<option value="${gb}" ${userPrefs.maxSizeGb === gb ? "selected" : ""}>${t("sizeUpTo", gb)}</option>`
        ).join("")}
      </select>
    </div>

    <div class="ct-divider"></div>

    <div class="ct-control-group ct-multiselect-container">
      <label>${t("modelsLabel")}</label>
      <div class="ct-multiselect">
        <button type="button" id="ct-model-dropdown-btn" class="ct-dropdown-btn">
          <span id="ct-model-btn-text">${t("allModels")}</span>
          <span class="ct-arrow">▾</span>
        </button>
        <div id="ct-model-dropdown-menu" class="ct-dropdown-menu" style="display: none;">
          <div class="ct-menu-search-bar">
            <input type="text" id="ct-model-search-input" placeholder="${t("searchModelPlaceholder")}" />
          </div>
          <div class="ct-menu-actions">
            <button type="button" id="ct-btn-clear-models" class="ct-mini-btn">${t("clearModels")}</button>
            <button type="button" id="ct-menu-apply-btn" class="ct-mini-btn ct-mini-apply">${t("closeBtn")}</button>
          </div>
          <div id="ct-model-items-list" class="ct-items-list"></div>
        </div>
      </div>
    </div>
  `;

  // Category Checkbox Listeners
  toolbar.querySelector("#ct-show-local").addEventListener("change", (e) => {
    handleCategoryCheckboxChange(e.target, "showLocal");
  });

  toolbar.querySelector("#ct-show-api").addEventListener("change", (e) => {
    handleCategoryCheckboxChange(e.target, "showApi");
  });

  // Ready to run & Favorites Listeners
  toolbar.querySelector("#ct-ready-only").addEventListener("change", (e) => {
    userPrefs.readyOnly = e.target.checked;
    if (userPrefs.readyOnly) {
      savePreferences();
      scanReadiness();
    } else {
      readinessScanId++; // Cancels a scan still running
      updateReadyLabel(false);
      reloadWorkflowTemplatesStore();
    }
  });

  toolbar.querySelector("#ct-favorites-only").addEventListener("change", (e) => {
    userPrefs.favoritesOnly = e.target.checked;
    reloadWorkflowTemplatesStore();
  });

  // Size Listener
  toolbar.querySelector("#ct-size-select").addEventListener("change", (e) => {
    userPrefs.maxSizeGb = Number(e.target.value);
    reloadWorkflowTemplatesStore();
  });

  // Sort Listener
  toolbar.querySelector("#ct-sort-select").addEventListener("change", (e) => {
    userPrefs.sortBy = e.target.value;
    applyNativeSort();
    reloadWorkflowTemplatesStore();
  });

  // Dropdown Open / Close
  const dropdownBtn = toolbar.querySelector("#ct-model-dropdown-btn");
  const dropdownMenu = toolbar.querySelector("#ct-model-dropdown-menu");

  dropdownBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = dropdownMenu.style.display !== "none";
    dropdownMenu.style.display = isOpen ? "none" : "flex";
  });

  dropdownMenu.addEventListener("click", (e) => {
    e.stopPropagation();
  });

  // Menu Apply Button
  const menuApplyBtn = toolbar.querySelector("#ct-menu-apply-btn");
  menuApplyBtn.addEventListener("click", () => {
    if (dropdownMenu) dropdownMenu.style.display = "none";
    reloadWorkflowTemplatesStore();
  });

  // Search input inside dropdown
  const searchInput = toolbar.querySelector("#ct-model-search-input");
  searchInput.addEventListener("input", (e) => {
    const q = e.target.value.toLowerCase().trim();
    const rows = toolbar.querySelectorAll(".ct-item-row");
    rows.forEach((row) => {
      const model = row.getAttribute("data-model") || "";
      row.style.display = model.includes(q) ? "flex" : "none";
    });
  });

  toolbar.querySelector("#ct-btn-clear-models").addEventListener("click", () => {
    userPrefs.selectedModels = [];
    updateModelDropdownItems();
    reloadWorkflowTemplatesStore();
  });

  return toolbar;
}

// ---------------------------------------------------------------------------
// Toolbar Injection & Observer (Debounced & Non-intrusive)
// ---------------------------------------------------------------------------
document.addEventListener("click", () => {
  const menu = document.getElementById("ct-model-dropdown-menu");
  if (menu) menu.style.display = "none";
});

function checkAndInjectToolbar() {
  const filterBar = document.querySelector('[data-testid="template-filter-bar"]');
  if (!filterBar) return;

  if (!document.getElementById("clean-templates-custom-toolbar")) {
    const toolbar = createToolbar();
    filterBar.appendChild(toolbar);
    updateModelDropdownItems();
    requestedByCards.clear(); // Retry the files that could not be read last time
    refreshInstalledModels();
  }
}

let injectDebounceTimer = null;

const modalDetectObserver = new MutationObserver(() => {
  const filterBar = document.querySelector('[data-testid="template-filter-bar"]');
  if (filterBar && !document.getElementById("clean-templates-custom-toolbar")) {
    checkAndInjectToolbar();
  }

  if (injectDebounceTimer) return;
  injectDebounceTimer = setTimeout(() => {
    injectDebounceTimer = null;
    updateFooterResultCount();
    decorateCards();
  }, 120);
});

modalDetectObserver.observe(document.body, {
  childList: true,
  subtree: true,
});

app.registerExtension({
  name: EXTENSION_NAME,
  setup() {
    clearReplacedNativeFilters();
    applyNativeSort();
    checkAndInjectToolbar();
  },
});
