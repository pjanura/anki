import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import Papa from "papaparse";
import { motion } from "framer-motion";
import {
  FolderPlus,
  Upload,
  CheckCircle2,
  XCircle,
  Trash2,
  Layers3,
  FileSpreadsheet,
  Import,
  Search,
  Brain,
  CalendarDays,
  Clock3,
  Sparkles,
  Pencil,
  Save,
  BarChart3,
  RotateCcw,
  Plus,
  Download,
  Filter,
  CheckSquare,
  Square,
  Target,
  Moon,
  SunMedium,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ACTIVE_KEY,
  DAILY_LIMIT_KEY,
  IMAGE_ASSET_STORAGE_KEY,
  IMAGE_OCCLUSION_CATEGORY_PALETTE,
  LEECH_THRESHOLD,
  STORAGE_KEY,
  THEME_KEY,
} from "./lib/spaced-repetition/constants";
import {
  hasCardBackSupplement,
  isClozeCard,
  renderCardAnswerText,
  renderCardFrontText,
} from "./lib/spaced-repetition/card-content";
import {
  buildImportPreviewRows,
  getDefaultImportFieldMapping,
  getEmptyImportFieldMapping,
  getImportColumns,
  getImportRowsFromFileText,
  parseTextImportRows,
} from "./lib/spaced-repetition/import";
import {
  ImageOcclusionEditorStage,
  ImageOcclusionReviewFigure,
} from "./lib/spaced-repetition/image-occlusion";
import {
  createImageOcclusionAssetFromFile,
  getEmptyImageOcclusionDraft,
  getImageOcclusionCardMeta,
  getGroupedImageOcclusionDailyQueue,
  getImageOcclusionCategory,
  getImageOcclusionMaskStyle,
  getImageOcclusionSource,
  getInitialImageAssetStore,
  IMAGE_OCCLUSION_MODES,
  isImageOcclusionCard,
  normalizeImageOcclusionSource,
  pruneImageAssetStore,
  reconcileImageOcclusionSource,
  removeImageOcclusionCard,
  removeImageOcclusionSource,
} from "./lib/spaced-repetition/image-occlusion-logic";
import {
  clamp,
  createNewCard,
  emptyProject,
  formatDate,
  getBacklogCount,
  getForecastBuckets,
  getInitialDailyReviewLimit,
  getInitialData,
  getNextScheduling,
  getProjectStats,
  getRatingPreview,
  getResetScheduling,
  getSchedulerPreviewRows,
  isCardDue,
  isLeechCard,
  normalizeCard,
  uid,
} from "./lib/spaced-repetition/scheduler";
import { VIEW_HELP_CONTENT } from "./lib/spaced-repetition/view-help";

const MotionDiv = motion.div;
const TEXTAREA_CLASS_NAME =
  "min-h-[120px] w-full rounded-[12px] border border-[color:var(--border)] bg-[color:var(--surface)] px-4 py-3 text-[0.95rem] leading-6 text-[color:var(--text)] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] outline-none transition-all placeholder:text-[color:var(--muted)] focus:border-[color:var(--accent)] focus:bg-[color:var(--surface)] focus:ring-4 focus:ring-[color:var(--accent-soft)]";
const SELECT_CLASS_NAME =
  "h-10 w-full rounded-[12px] border border-[color:var(--border)] bg-[color:var(--surface)] px-3 text-[0.92rem] text-[color:var(--text)] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] outline-none transition-all focus:border-[color:var(--accent)] focus:ring-4 focus:ring-[color:var(--accent-soft)]";
const PANEL_TILE_CLASS_NAME =
  "rounded-[14px] border border-[color:var(--border)] bg-[color:var(--panel-soft)] shadow-none";
const INFO_PILL_CLASS_NAME =
  "rounded-full border border-[color:var(--border)] bg-[color:var(--surface)] px-3 py-1 text-[color:var(--muted-strong)] shadow-none";
const PAGE_CARD_CLASS_NAME =
  "border-[color:var(--border)] bg-[color:var(--surface)] shadow-[var(--surface-shadow)]";
const APP_VIEWS = [
  { id: "overview", label: "Übersicht", icon: BarChart3 },
  { id: "learn", label: "Lernen", icon: Brain },
  { id: "import", label: "Import", icon: Upload },
  { id: "cards", label: "Karten", icon: Sparkles },
];
const DEFAULT_VIEW_ID = "learn";
const VIEW_ROUTE_PATHS = {
  overview: "/uebersicht",
  learn: "/lernen",
  import: "/import",
  cards: "/karten",
};
const ROUTE_HASH_LOOKUP = {
  "/": DEFAULT_VIEW_ID,
  "/uebersicht": "overview",
  "/overview": "overview",
  "/lernen": "learn",
  "/learn": "learn",
  "/lernen/fokus": "learn",
  "/learn/focus": "learn",
  "/import": "import",
  "/karten": "cards",
  "/cards": "cards",
};

function resolveProjectId(candidateId, projects, fallbackId) {
  const availableIds = new Set((projects || []).map((project) => project.id));
  if (candidateId && availableIds.has(candidateId)) return candidateId;
  if (fallbackId && availableIds.has(fallbackId)) return fallbackId;
  return projects?.[0]?.id ?? null;
}

function getProjectNameById(projects, projectId) {
  return projects.find((project) => project.id === projectId)?.name ?? "";
}

function buildRouteHash(viewId, { focus = false, projectId = "" } = {}) {
  const pathname = focus && viewId === "learn"
    ? "/lernen/fokus"
    : VIEW_ROUTE_PATHS[viewId] ?? VIEW_ROUTE_PATHS[DEFAULT_VIEW_ID];
  const searchParams = new URLSearchParams();
  if (projectId) {
    searchParams.set("projekt", projectId);
  }
  const query = searchParams.toString();

  return `#${pathname}${query ? `?${query}` : ""}`;
}

function parseRouteHash(hashInput) {
  const rawHash = String(hashInput || "").replace(/^#/, "").trim();
  const [rawPath = "", rawQuery = ""] = rawHash.split("?");
  const normalizedPath = rawPath ? (rawPath.startsWith("/") ? rawPath : `/${rawPath}`) : "/";
  const isFocusRoute = normalizedPath === "/lernen/fokus" || normalizedPath === "/learn/focus";
  const view = ROUTE_HASH_LOOKUP[normalizedPath] ?? DEFAULT_VIEW_ID;
  const searchParams = new URLSearchParams(rawQuery);
  const projectId = searchParams.get("projekt") || searchParams.get("project") || "";

  return {
    view,
    focus: isFocusRoute,
    projectId,
  };
}

function normalizeInitialRoute(route) {
  if (!route.focus && route.view === "overview") {
    return { ...route, view: DEFAULT_VIEW_ID };
  }

  return route;
}

function getInitialRouteState() {
  if (typeof window === "undefined") {
    return { view: DEFAULT_VIEW_ID, focus: false, projectId: "" };
  }

  return normalizeInitialRoute(parseRouteHash(window.location.hash));
}

function getInitialTheme() {
  if (typeof window === "undefined") return "light";

  const storedTheme = window.localStorage.getItem(THEME_KEY);
  if (storedTheme === "light" || storedTheme === "dark") {
    return storedTheme;
  }

  return window.matchMedia?.("(prefers-color-scheme: dark)")?.matches ? "dark" : "light";
}

function downloadCsv(filename, rows) {
  const csv = Papa.unparse(rows);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function downloadText(filename, text) {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8;" });
  const link = document.createElement("a");
  const url = URL.createObjectURL(blob);
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  link.style.visibility = "hidden";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export default function SpacedRepetitionPOC() {
  const [initialData] = useState(getInitialData);
  const [initialRoute] = useState(getInitialRouteState);
  const [theme, setTheme] = useState(getInitialTheme);
  const initialProjectId = resolveProjectId(
    initialRoute.projectId,
    initialData.projects,
    initialData.activeProjectId
  );
  const [projects, setProjects] = useState(initialData.projects);
  const [imageAssetStore, setImageAssetStore] = useState(getInitialImageAssetStore);
  const [activeProjectId, setActiveProjectId] = useState(initialProjectId);
  const [newProjectName, setNewProjectName] = useState("");
  const [renameProjectName, setRenameProjectName] = useState(
    getProjectNameById(initialData.projects, initialProjectId) || initialData.activeProjectName
  );
  const [importMode, setImportMode] = useState("text");
  const [importRawRows, setImportRawRows] = useState([]);
  const [importColumns, setImportColumns] = useState([]);
  const [importFieldMapping, setImportFieldMapping] = useState(getEmptyImportFieldMapping);
  const [importRowSelection, setImportRowSelection] = useState({});
  const [parseError, setParseError] = useState("");
  const [search, setSearch] = useState("");
  const [fileName, setFileName] = useState("");
  const [importSourceLabel, setImportSourceLabel] = useState("");
  const [textImportValue, setTextImportValue] = useState("");
  const [activeView, setActiveView] = useState(initialRoute.view);
  const [showAnswer, setShowAnswer] = useState(false);
  const [isFocusModeOpen, setIsFocusModeOpen] = useState(initialRoute.focus);
  const [isViewHelpOpen, setIsViewHelpOpen] = useState(false);
  const [showFocusSidebar, setShowFocusSidebar] = useState(false);
  const [isZenMode, setIsZenMode] = useState(true);
  const [dailyReviewLimit, setDailyReviewLimit] = useState(getInitialDailyReviewLimit);
  const [sessionReviews, setSessionReviews] = useState(0);
  const [reviewNotice, setReviewNotice] = useState(null);
  const [hintedImageOcclusionCardId, setHintedImageOcclusionCardId] = useState(null);
  const [leechQueueFocusId, setLeechQueueFocusId] = useState(null);
  const [renamingProjectId, setRenamingProjectId] = useState(null);
  const [editingCardId, setEditingCardId] = useState(null);
  const [editingOcclusionSourceId, setEditingOcclusionSourceId] = useState(null);
  const [cardSearch, setCardSearch] = useState("");
  const [cardFilter, setCardFilter] = useState("all");
  const [selectedCardIds, setSelectedCardIds] = useState([]);
  const [imageOcclusionDraft, setImageOcclusionDraft] = useState(getEmptyImageOcclusionDraft);
  const [isImageOcclusionUploading, setIsImageOcclusionUploading] = useState(false);
  const [editForm, setEditForm] = useState({
    front: "",
    back: "",
    tags: "",
    notes: "",
  });
  const [newCardForm, setNewCardForm] = useState({
    front: "",
    back: "",
    tags: "",
    notes: "",
  });
  const initialRouteHandledRef = useRef(false);
  const routeSyncReadyRef = useRef(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  }, [projects]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const pruned = pruneImageAssetStore(imageAssetStore, projects);
    const currentSerialized = JSON.stringify(imageAssetStore);
    const prunedSerialized = JSON.stringify(pruned);

    if (currentSerialized !== prunedSerialized) {
      setImageAssetStore(pruned);
      return;
    }

    window.localStorage.setItem(IMAGE_ASSET_STORAGE_KEY, currentSerialized);
  }, [imageAssetStore, projects]);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.dataset.theme = theme;
      document.documentElement.style.colorScheme = theme;
    }

    if (typeof window !== "undefined") {
      window.localStorage.setItem(THEME_KEY, theme);
    }
  }, [theme]);

  useEffect(() => {
    if (activeProjectId) {
      localStorage.setItem(ACTIVE_KEY, activeProjectId);
    }
  }, [activeProjectId]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(DAILY_LIMIT_KEY, String(dailyReviewLimit));
    }
  }, [dailyReviewLimit]);

  useEffect(() => {
    if (!isFocusModeOpen && !isViewHelpOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isFocusModeOpen, isViewHelpOpen]);

  const applyRouteState = useEffectEvent(() => {
    if (typeof window === "undefined") return;

    let route = parseRouteHash(window.location.hash);
    if (!initialRouteHandledRef.current) {
      route = normalizeInitialRoute(route);
      initialRouteHandledRef.current = true;
    }
    const resolvedProjectId = resolveProjectId(route.projectId, projects, activeProjectId);
    const resolvedProjectName = getProjectNameById(projects, resolvedProjectId);

    setActiveView(route.view);
    setIsFocusModeOpen(route.focus);
    setShowAnswer(false);
    setIsViewHelpOpen(false);

    if (resolvedProjectId && resolvedProjectId !== activeProjectId) {
      setActiveProjectId(resolvedProjectId);
      setRenameProjectName(resolvedProjectName);
      setRenamingProjectId(null);
      setSessionReviews(0);
      setEditingCardId(null);
      setCardSearch("");
      setCardFilter("all");
      setSelectedCardIds([]);
    }

    if (!route.focus) {
      setShowFocusSidebar(false);
      setIsZenMode(true);
    }

    const canonicalHash = buildRouteHash(route.view, {
      focus: route.focus,
      projectId: resolvedProjectId,
    });

    if (window.location.hash !== canonicalHash) {
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${window.location.search}${canonicalHash}`
      );
    }
  });

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    window.addEventListener("hashchange", applyRouteState);
    applyRouteState();

    return () => window.removeEventListener("hashchange", applyRouteState);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const normalizedProjectId = resolveProjectId(activeProjectId, projects, activeProjectId);
    const nextHash = buildRouteHash(activeView, {
      focus: isFocusModeOpen,
      projectId: normalizedProjectId,
    });
    if (window.location.hash === nextHash) {
      routeSyncReadyRef.current = true;
      return;
    }

    const nextUrl = `${window.location.pathname}${window.location.search}${nextHash}`;
    if (!routeSyncReadyRef.current) {
      window.history.replaceState(null, "", nextUrl);
      routeSyncReadyRef.current = true;
      return;
    }

    window.location.hash = nextHash;
  }, [activeView, activeProjectId, isFocusModeOpen, projects]);

  const activeProject = useMemo(
    () => projects.find((project) => project.id === activeProjectId) || null,
    [projects, activeProjectId]
  );
  const activeImageOcclusionSources = activeProject?.imageOcclusionSources || [];

  function activateProject(nextId, nextName) {
    if (!nextId) return;
    const resolvedName =
      nextName ?? projects.find((project) => project.id === nextId)?.name ?? "";
    setActiveProjectId(nextId);
    setRenameProjectName(resolvedName);
    setRenamingProjectId(null);
    setShowAnswer(false);
    setIsFocusModeOpen(false);
    setSessionReviews(0);
    setEditingCardId(null);
    setCardSearch("");
    setCardFilter("all");
    setSelectedCardIds([]);
    setReviewNotice(null);
    setHintedImageOcclusionCardId(null);
    setLeechQueueFocusId(null);
    setImportMode("text");
    resetImageOcclusionDraft();
  }

  const activeStats = useMemo(
    () => getProjectStats(activeProject?.cards || [], dailyReviewLimit),
    [activeProject, dailyReviewLimit]
  );
  const csvRows = useMemo(
    () => buildImportPreviewRows(importRawRows, importFieldMapping, importRowSelection, activeProject?.cards || []),
    [importRawRows, importFieldMapping, importRowSelection, activeProject]
  );
  const editingCard = useMemo(() => {
    if (!editingCardId) return null;
    const foundCard = (activeProject?.cards || []).find((card) => card.id === editingCardId);
    return foundCard ? normalizeCard(foundCard) : null;
  }, [activeProject, editingCardId]);
  const editingOcclusionSource = useMemo(() => {
    if (!editingOcclusionSourceId) return null;
    return getImageOcclusionSource(activeProject, editingOcclusionSourceId);
  }, [activeProject, editingOcclusionSourceId]);
  const editingCardIsLeech = editingCard ? isLeechCard(editingCard) : false;

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return csvRows;
    return csvRows.filter((row) => {
      const haystack = [row.front, row.back, row.tags.join(" "), row.deck, row.notes]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [csvRows, search]);

  const projectCardsFiltered = useMemo(() => {
    const cards = [...(activeProject?.cards || [])].map(normalizeCard);
    const q = cardSearch.trim().toLowerCase();

    return cards
      .filter((card) => {
        if (cardFilter === "due") return isCardDue(card);
        if (cardFilter === "new") return card.scheduling.state === "new";
        if (cardFilter === "learning") return card.scheduling.state === "learning";
        if (cardFilter === "review") return card.scheduling.state === "review";
        if (cardFilter === "leech") return isLeechCard(card);
        if (cardFilter === "image_occlusion") return isImageOcclusionCard(card);
        if (cardFilter === "suspended") return Boolean(card.scheduling.suspended);
        return true;
      })
      .filter((card) => {
        if (!q) return true;
        const haystack = [card.front, card.back, card.notes, (card.tags || []).join(" ")]
          .join(" ")
          .toLowerCase();
        return haystack.includes(q);
      })
      .sort((a, b) => new Date(a.scheduling.dueDate).getTime() - new Date(b.scheduling.dueDate).getTime());
  }, [activeProject, cardSearch, cardFilter]);

  const selectedCount = csvRows.filter((row) => row.include).length;
  const excludedCount = csvRows.length - selectedCount;
  const invalidRowCount = csvRows.filter((row) => !row.isValid).length;
  const warningRowCount = csvRows.filter((row) => row.issues.some((issue) => issue.severity === "warning")).length;
  const practiceQueue = useMemo(
    () => getGroupedImageOcclusionDailyQueue(activeProject, dailyReviewLimit),
    [activeProject, dailyReviewLimit]
  );
  const backlogCount = useMemo(
    () => getBacklogCount(activeProject?.cards || [], dailyReviewLimit),
    [activeProject, dailyReviewLimit]
  );
  const forecastBuckets = useMemo(
    () => getForecastBuckets(activeProject?.cards || [], 7),
    [activeProject]
  );
  const leechQueueCards = useMemo(() => {
    return [...(activeProject?.cards || [])]
      .map(normalizeCard)
      .filter((card) => isLeechCard(card))
      .sort((a, b) => {
        if (a.scheduling.suspended !== b.scheduling.suspended) {
          return a.scheduling.suspended ? 1 : -1;
        }
        if ((b.scheduling.lapses ?? 0) !== (a.scheduling.lapses ?? 0)) {
          return (b.scheduling.lapses ?? 0) - (a.scheduling.lapses ?? 0);
        }
        return new Date(a.scheduling?.dueDate || 0).getTime() - new Date(b.scheduling?.dueDate || 0).getTime();
      });
  }, [activeProject]);
  const activeLeechCount = leechQueueCards.filter((card) => !card.scheduling.suspended).length;
  const suspendedLeechCount = leechQueueCards.filter((card) => card.scheduling.suspended).length;
  const currentPracticeCard = practiceQueue[0] || null;
  const currentPracticeImageOcclusionMeta = useMemo(
    () => getImageOcclusionCardMeta(activeProject, currentPracticeCard),
    [activeProject, currentPracticeCard]
  );
  const currentPracticeImageAsset = currentPracticeImageOcclusionMeta
    ? imageAssetStore[currentPracticeImageOcclusionMeta.source.assetId] || null
    : null;
  const currentPracticeMaskStyle = useMemo(
    () =>
      currentPracticeImageOcclusionMeta
        ? getImageOcclusionMaskStyle(
            currentPracticeImageOcclusionMeta.source,
            currentPracticeImageOcclusionMeta.mask
          )
        : null,
    [currentPracticeImageOcclusionMeta]
  );
  const currentPracticeGroupMeta = useMemo(() => {
    if (!currentPracticeCard || !isImageOcclusionCard(currentPracticeCard)) return null;

    const sourceId = currentPracticeCard.imageOcclusion?.sourceId;
    if (!sourceId) return null;

    const sourceCards = practiceQueue.filter(
      (card) =>
        isImageOcclusionCard(card) &&
        card.imageOcclusion?.sourceId === sourceId
    );
    if (sourceCards.length <= 1) return null;

    const position = sourceCards.findIndex((card) => card.id === currentPracticeCard.id);
    if (position < 0) return null;

    return {
      position: position + 1,
      total: sourceCards.length,
    };
  }, [currentPracticeCard, practiceQueue]);
  const selectedImageOcclusionMask = useMemo(
    () =>
      imageOcclusionDraft.masks.find((mask) => mask.id === imageOcclusionDraft.selectedMaskId) ||
      null,
    [imageOcclusionDraft]
  );
  const imageOcclusionCardCount = useMemo(
    () =>
      (activeProject?.cards || []).filter((card) => isImageOcclusionCard(card)).length,
    [activeProject]
  );
  const canSaveImageOcclusionDraft =
    Boolean(imageOcclusionDraft.assetId) &&
    imageOcclusionDraft.masks.length > 0 &&
    imageOcclusionDraft.masks.every((mask) => String(mask.label || "").trim());
  const sessionTotal = Math.min(sessionReviews + practiceQueue.length, dailyReviewLimit);
  const sessionProgress = sessionTotal > 0 ? Math.min(100, Math.round((sessionReviews / sessionTotal) * 100)) : 0;
  const sessionCompletionItems = [
    { label: "Heute geübt", value: sessionReviews },
    { label: "Karten im Projekt", value: activeStats.total },
    { label: "Im Review", value: activeStats.review },
    { label: "Neue Karten", value: activeStats.new },
  ];
  const isSessionCompleted = !currentPracticeCard && sessionReviews > 0;
  const learnEmptyTitle = isSessionCompleted ? "Für heute bist du durch" : "Für heute ist nichts mehr offen";
  const learnEmptyDescription = isSessionCompleted
    ? "Die Session ist abgeschlossen. Du kannst den Bestand kurz prüfen oder neues Material vorbereiten."
    : "Aktuell gibt es keine fälligen Karten. Du kannst neues Material importieren oder den Kartenbestand pflegen.";
  const activeViewHelp = VIEW_HELP_CONTENT[activeView] ?? VIEW_HELP_CONTENT.learn;
  const isDarkTheme = theme === "dark";

  useEffect(() => {
    if (!hintedImageOcclusionCardId) return;
    if (hintedImageOcclusionCardId !== currentPracticeCard?.id) {
      setHintedImageOcclusionCardId(null);
    }
  }, [currentPracticeCard, hintedImageOcclusionCardId]);

  function navigateToView(nextView) {
    setShowAnswer(false);
    setIsFocusModeOpen(false);
    setIsViewHelpOpen(false);
    setShowFocusSidebar(false);
    setIsZenMode(true);
    setReviewNotice(null);
    setHintedImageOcclusionCardId(null);
    setLeechQueueFocusId(null);
    setEditingCardId(null);
    setEditingOcclusionSourceId(null);
    if (nextView !== "import") {
      setImportMode("text");
      resetImageOcclusionDraft();
    }
    setActiveView(nextView);
  }

  function toggleTheme() {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }

  function updateDailyReviewLimit(nextValue) {
    const parsedLimit = Number(nextValue);
    if (!Number.isFinite(parsedLimit)) return;
    setDailyReviewLimit(clamp(Math.round(parsedLimit), 1, 200));
  }

  function createProject() {
    const name = newProjectName.trim();
    if (!name) return;
    const project = emptyProject(name);
    setProjects((prev) => [project, ...prev]);
    activateProject(project.id, project.name);
    setNewProjectName("");
  }

  function startProjectRename(project) {
    setRenamingProjectId(project.id);
    setRenameProjectName(project.name || "");
  }

  function cancelProjectRename() {
    setRenamingProjectId(null);
    setRenameProjectName(activeProject?.name || "");
  }

  function renameProject(projectId = renamingProjectId ?? activeProjectId) {
    const nextName = renameProjectName.trim();
    if (!projectId || !nextName) return;
    setProjects((prev) =>
      prev.map((project) =>
        project.id === projectId ? { ...project, name: nextName } : project
      )
    );
    if (projectId === activeProjectId) {
      setRenameProjectName(nextName);
    }
    setRenamingProjectId(null);
  }

  function deleteProject(projectId) {
    const next = projects.filter((project) => project.id !== projectId);
    if (renamingProjectId === projectId) {
      setRenamingProjectId(null);
    }
    if (next.length === 0) {
      const starter = emptyProject("Mein erstes Projekt");
      setProjects([starter]);
      activateProject(starter.id, starter.name);
      return;
    }
    setProjects(next);
    if (activeProjectId === projectId) {
      activateProject(next[0].id, next[0].name);
    }
  }

  function loadImportRows(rows, sourceLabel, emptyMessage) {
    if (!Array.isArray(rows) || rows.length === 0) {
      setImportRawRows([]);
      setImportColumns([]);
      setImportFieldMapping(getEmptyImportFieldMapping());
      setImportRowSelection({});
      setImportSourceLabel("");
      setSearch("");
      setParseError(emptyMessage);
      return false;
    }

    const preparedRows = rows.map((row, index) => ({
      tempId: uid(),
      index: index + 1,
      raw: row,
    }));
    const columns = getImportColumns(rows);

    setImportRawRows(preparedRows);
    setImportColumns(columns);
    setImportFieldMapping(getDefaultImportFieldMapping(columns));
    setImportRowSelection({});
    setImportSourceLabel(sourceLabel);
    setSearch("");
    setParseError("");
    return true;
  }

  function handleImportFileUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setParseError("");
    setFileName(file.name);

    file
      .text()
      .then((content) => {
        loadImportRows(
          getImportRowsFromFileText(content),
          file.name,
          "Keine brauchbaren Karten gefunden. Erwartet werden getrennte Felder per Komma, Semikolon oder Tab oder alternativ Textblöcke mit Vorder- und Rückseite."
        );
      })
      .catch(() => {
        setImportRawRows([]);
        setImportColumns([]);
        setImportFieldMapping(getEmptyImportFieldMapping());
        setImportRowSelection({});
        setImportSourceLabel("");
        setParseError("Die Datei konnte nicht gelesen werden.");
      });
  }

  function handleTextImport() {
    if (!textImportValue.trim()) return;

    setFileName("");
    loadImportRows(
      parseTextImportRows(textImportValue),
      "Texteingabe",
      "Keine brauchbaren Karten gefunden. Nutze z. B. 'Frage | Antwort | tags' pro Zeile oder Blöcke mit Leerzeile zwischen Vorder- und Rückseite."
    );
  }

  function updateImportFieldMapping(field, value) {
    setImportFieldMapping((prev) => ({
      ...prev,
      [field]: value,
    }));
    setImportRowSelection({});
  }

  function toggleRow(tempId, checked) {
    setImportRowSelection((prev) => ({
      ...prev,
      [tempId]: Boolean(checked),
    }));
  }

  function setAllRows(checked) {
    setImportRowSelection(
      csvRows.reduce((acc, row) => {
        acc[row.tempId] = row.isValid ? Boolean(checked) : false;
        return acc;
      }, {})
    );
  }

  function importSelected() {
    if (!activeProject) return;

    const toImport = csvRows
      .filter((row) => row.include && row.isValid)
      .map((row) =>
        normalizeCard({
          id: uid(),
          front: row.front,
          back: row.back,
          tags: row.tags,
          deck: row.deck,
          notes: row.notes,
          createdAt: new Date().toISOString(),
          source: importSourceLabel || fileName || "Import",
          scheduling: getResetScheduling(),
        })
      );

    setProjects((prev) =>
      prev.map((project) =>
        project.id === activeProject.id
          ? { ...project, cards: [...toImport, ...project.cards] }
          : project
      )
    );

    setImportRawRows([]);
    setImportColumns([]);
    setImportFieldMapping(getEmptyImportFieldMapping());
    setImportRowSelection({});
    setSearch("");
    setFileName("");
    setImportSourceLabel("");
    setParseError("");
    setTextImportValue("");
  }

  function resetImageOcclusionDraft() {
    setImageOcclusionDraft(getEmptyImageOcclusionDraft());
    setEditingOcclusionSourceId(null);
    setIsImageOcclusionUploading(false);
  }

  function removeImageAssets(assetIds) {
    if (!assetIds?.length) return;
    setImageAssetStore((prev) => {
      const next = { ...prev };
      assetIds.forEach((assetId) => {
        delete next[assetId];
      });
      return next;
    });
  }

  function openImageOcclusionImport() {
    navigateToView("import");
    setImportMode("image_occlusion");
    setParseError("");
    setFileName("");
    setImportSourceLabel("");
    setSearch("");
    setEditingCardId(null);
    setEditingOcclusionSourceId(null);
    resetImageOcclusionDraft();
  }

  async function handleImageOcclusionFileUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsImageOcclusionUploading(true);
    setParseError("");

    try {
      const asset = await createImageOcclusionAssetFromFile(file);
      const suggestedTitle = file.name.replace(/\.[^.]+$/, "");
      setImageOcclusionDraft((prev) => ({
        ...getEmptyImageOcclusionDraft(),
        id: prev.id,
        assetId: asset.id,
        imageName: asset.name,
        imageMimeType: asset.mimeType,
        imageWidth: asset.width,
        imageHeight: asset.height,
        imageDataUrl: asset.dataUrl,
        title: prev.title || suggestedTitle,
        tags: prev.tags || "",
        notes: prev.notes || "",
        mode: prev.mode || "hide_one_show_all",
        tool: prev.tool || "rect",
        categories: prev.categories || [],
      }));
    } catch (error) {
      setImageOcclusionDraft((prev) => ({
        ...prev,
        error: error instanceof Error ? error.message : "Das Bild konnte nicht verarbeitet werden.",
      }));
    } finally {
      setIsImageOcclusionUploading(false);
      if (event.target) {
        event.target.value = "";
      }
    }
  }

  function updateImageOcclusionDraftField(field, value) {
    setImageOcclusionDraft((prev) => ({
      ...prev,
      [field]: value,
      error: "",
    }));
  }

  function getNextImageOcclusionColorToken(categories) {
    const usedTokens = new Set((categories || []).map((category) => category.colorToken));
    return (
      IMAGE_OCCLUSION_CATEGORY_PALETTE.find((palette) => !usedTokens.has(palette.id))?.id ||
      IMAGE_OCCLUSION_CATEGORY_PALETTE[(categories?.length || 0) % IMAGE_OCCLUSION_CATEGORY_PALETTE.length].id
    );
  }

  function addImageOcclusionCategory() {
    const nextCategory = {
      id: uid(),
      name: `Kategorie ${(imageOcclusionDraft.categories?.length || 0) + 1}`,
      colorToken: getNextImageOcclusionColorToken(imageOcclusionDraft.categories || []),
    };

    setImageOcclusionDraft((prev) => ({
      ...prev,
      categories: [...(prev.categories || []), nextCategory],
      error: "",
    }));
  }

  function updateImageOcclusionCategory(categoryId, field, value) {
    setImageOcclusionDraft((prev) => ({
      ...prev,
      categories: (prev.categories || []).map((category) =>
        category.id === categoryId
          ? {
              ...category,
              [field]: value,
            }
          : category
      ),
      error: "",
    }));
  }

  function deleteImageOcclusionCategory(categoryId) {
    setImageOcclusionDraft((prev) => ({
      ...prev,
      categories: (prev.categories || []).filter((category) => category.id !== categoryId),
      masks: prev.masks.map((mask) =>
        mask.categoryId === categoryId
          ? {
              ...mask,
              categoryId: null,
            }
          : mask
      ),
      error: "",
    }));
  }

  function addImageOcclusionMask(rect) {
    const nextMask = {
      id: uid(),
      shape: "rect",
      x: rect.x,
      y: rect.y,
      w: rect.w,
      h: rect.h,
      points: [],
      label: "",
      hint: "",
      categoryId: imageOcclusionDraft.categories?.[0]?.id || null,
    };

    setImageOcclusionDraft((prev) => ({
      ...prev,
      masks: [...prev.masks, nextMask],
      selectedMaskId: nextMask.id,
      error: "",
    }));
  }

  function addImageOcclusionPolygonMask(points) {
    const nextMask = {
      id: uid(),
      shape: "polygon",
      x: 0,
      y: 0,
      w: 0,
      h: 0,
      points,
      label: "",
      hint: "",
      categoryId: imageOcclusionDraft.categories?.[0]?.id || null,
    };

    setImageOcclusionDraft((prev) => ({
      ...prev,
      masks: [...prev.masks, nextMask],
      selectedMaskId: nextMask.id,
      error: "",
    }));
  }

  function moveImageOcclusionMask(maskId, nextMask) {
    setImageOcclusionDraft((prev) => ({
      ...prev,
      masks: prev.masks.map((mask) => (mask.id === maskId ? { ...mask, ...nextMask } : mask)),
      error: "",
    }));
  }

  function moveImageOcclusionMaskPoint(maskId, pointIndex, nextPoint) {
    setImageOcclusionDraft((prev) => ({
      ...prev,
      masks: prev.masks.map((mask) =>
        mask.id === maskId
          ? {
              ...mask,
              points: (mask.points || []).map((point, index) =>
                index === pointIndex ? nextPoint : point
              ),
            }
          : mask
      ),
      error: "",
    }));
  }

  function deleteImageOcclusionMask(maskId) {
    setImageOcclusionDraft((prev) => {
      const nextMasks = prev.masks.filter((mask) => mask.id !== maskId);
      return {
        ...prev,
        masks: nextMasks,
        selectedMaskId:
          prev.selectedMaskId === maskId ? nextMasks[0]?.id || "" : prev.selectedMaskId,
      };
    });
  }

  function updateSelectedImageOcclusionMask(field, value) {
    setImageOcclusionDraft((prev) => ({
      ...prev,
      masks: prev.masks.map((mask) =>
        mask.id === prev.selectedMaskId
          ? {
              ...mask,
              [field]: value,
            }
          : mask
      ),
      error: "",
    }));
  }

  function loadImageOcclusionSourceIntoDraft(sourceId, selectedMaskId = "") {
    if (!activeProject) return;
    const source = getImageOcclusionSource(activeProject, sourceId);
    if (!source) return;
    const asset = imageAssetStore[source.assetId];
    if (!asset) {
      setEditingOcclusionSourceId(source.id);
      setImageOcclusionDraft({
        ...getEmptyImageOcclusionDraft(),
        id: source.id,
        error: "Das lokale Bild für diese Quelle fehlt. Bitte lege die Quelle neu an.",
      });
      return;
    }

    setEditingCardId(null);
    setEditingOcclusionSourceId(source.id);
    setImageOcclusionDraft({
      id: source.id,
      assetId: source.assetId,
      imageName: asset.name,
      imageMimeType: asset.mimeType,
      imageWidth: asset.width,
      imageHeight: asset.height,
      imageDataUrl: asset.dataUrl,
      title: source.title,
      tags: (source.tags || []).join(", "),
      notes: source.notes || "",
      mode: source.mode || "hide_one_show_all",
      tool: "rect",
      categories: (source.categories || []).map((category) => ({ ...category })),
      masks: (source.masks || []).map((mask) => ({ ...mask })),
      selectedMaskId: selectedMaskId || source.masks?.[0]?.id || "",
      error: "",
    });
  }

  function saveImageOcclusionSourceDraft() {
    if (!activeProject) return;
    if (!imageOcclusionDraft.assetId || !imageOcclusionDraft.imageDataUrl) {
      setImageOcclusionDraft((prev) => ({
        ...prev,
        error: "Bitte zuerst ein Bild hochladen.",
      }));
      return;
    }

    if ((imageOcclusionDraft.categories || []).some((category) => !String(category.name || "").trim())) {
      setImageOcclusionDraft((prev) => ({
        ...prev,
        error: "Wenn du Kategorien anlegst, brauchen sie jeweils einen Namen.",
      }));
      return;
    }

    const normalizedSource = normalizeImageOcclusionSource({
      id: imageOcclusionDraft.id || uid(),
      assetId: imageOcclusionDraft.assetId,
      title: imageOcclusionDraft.title.trim(),
      tags: imageOcclusionDraft.tags,
      notes: imageOcclusionDraft.notes.trim(),
      mode: imageOcclusionDraft.mode,
      categories: imageOcclusionDraft.categories,
      masks: imageOcclusionDraft.masks,
      createdAt: editingOcclusionSource?.createdAt || new Date().toISOString(),
    });

    if (normalizedSource.masks.length === 0) {
      setImageOcclusionDraft((prev) => ({
        ...prev,
        error: "Bitte lege mindestens eine Maske an.",
      }));
      return;
    }

    if (normalizedSource.masks.some((mask) => !mask.label.trim())) {
      setImageOcclusionDraft((prev) => ({
        ...prev,
        error: "Jede Maske braucht in v1 ein Label.",
      }));
      return;
    }

    const asset = {
      id: imageOcclusionDraft.assetId,
      name: imageOcclusionDraft.imageName || "Bild",
      mimeType:
        imageOcclusionDraft.imageMimeType ||
        imageAssetStore[imageOcclusionDraft.assetId]?.mimeType ||
        "image/png",
      width: imageOcclusionDraft.imageWidth,
      height: imageOcclusionDraft.imageHeight,
      dataUrl: imageOcclusionDraft.imageDataUrl,
      createdAt:
        imageAssetStore[imageOcclusionDraft.assetId]?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setImageAssetStore((prev) => ({
      ...prev,
      [asset.id]: asset,
    }));

    setProjects((prev) =>
      prev.map((project) =>
        project.id === activeProject.id
          ? reconcileImageOcclusionSource({
              project,
              source: normalizedSource,
              asset,
            })
          : project
      )
    );
    resetImageOcclusionDraft();
  }

  function startEditingImageOcclusionSource(sourceId, selectedMaskId = "") {
    navigateToView("cards");
    loadImageOcclusionSourceIntoDraft(sourceId, selectedMaskId);
  }

  function deleteImageOcclusionSourceById(sourceId) {
    const source = getImageOcclusionSource(activeProject, sourceId);
    if (!source) return;
    const linkedCardIds = new Set(
      (activeProject?.cards || [])
        .filter(
          (card) =>
            isImageOcclusionCard(card) &&
            card.imageOcclusion?.sourceId === sourceId
        )
        .map((card) => card.id)
    );

    setProjects((prev) =>
      prev.map((project) => {
        if (project.id !== activeProjectId) return project;
        return removeImageOcclusionSource(project, sourceId).project;
      })
    );
    removeImageAssets(source.assetId ? [source.assetId] : []);
    setSelectedCardIds((prev) => prev.filter((cardId) => !linkedCardIds.has(cardId)));
    setReviewNotice((prev) => (prev && linkedCardIds.has(prev.cardId) ? null : prev));
    setLeechQueueFocusId((prev) => (prev && linkedCardIds.has(prev) ? null : prev));

    if (editingOcclusionSourceId === sourceId) {
      resetImageOcclusionDraft();
    }
  }

  function reviewCard(card, rating) {
    if (
      rating === "again" &&
      isImageOcclusionCard(card) &&
      hintedImageOcclusionCardId !== card.id
    ) {
      setHintedImageOcclusionCardId(card.id);
      setShowAnswer(false);
      return;
    }

    const normalizedCard = normalizeCard(card);
    const nextScheduling = getNextScheduling(card, rating);
    const reachedLeech =
      (normalizedCard.scheduling?.lapses ?? 0) < LEECH_THRESHOLD &&
      (nextScheduling.lapses ?? 0) >= LEECH_THRESHOLD;

    setProjects((prev) =>
      prev.map((project) => {
        if (project.id !== activeProjectId) return project;
        return {
          ...project,
          cards: project.cards.map((projectCard) =>
            projectCard.id === card.id
              ? {
                  ...projectCard,
                  scheduling: nextScheduling,
                }
              : projectCard
          ),
        };
      })
    );

    setReviewNotice(
      reachedLeech
        ? {
            cardId: card.id,
            front: card.front,
          }
        : null
    );
    setHintedImageOcclusionCardId(null);
    setShowAnswer(false);
    setSessionReviews((prev) => prev + 1);
  }

  const handlePracticeKeyDown = useEffectEvent((event) => {
    if (event.key === "Escape") {
      if (isViewHelpOpen) {
        event.preventDefault();
        setIsViewHelpOpen(false);
        return;
      }

      if (isFocusModeOpen) {
        event.preventDefault();
        setIsFocusModeOpen(false);
        return;
      }
    }

    const target = event.target;
    if (
      target instanceof HTMLElement &&
      (target.isContentEditable ||
        ["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(target.tagName))
    ) {
      return;
    }

    if (isViewHelpOpen) {
      return;
    }

    if (!currentPracticeCard) {
      return;
    }

    if (!showAnswer && (event.key === " " || event.key === "Enter")) {
      event.preventDefault();
      setShowAnswer(true);
      return;
    }

    if (!showAnswer) {
      return;
    }

    const ratingKeyMap = {
      "1": "again",
      "2": "hard",
      "3": "good",
      "4": "easy",
      a: "again",
      s: "hard",
      d: "good",
      f: "easy",
    };

    const nextRating = ratingKeyMap[event.key.toLowerCase()];
    if (nextRating) {
      event.preventDefault();
      reviewCard(currentPracticeCard, nextRating);
    }
  });

  useEffect(() => {
    if (activeView !== "learn" && !isViewHelpOpen) return undefined;

    window.addEventListener("keydown", handlePracticeKeyDown);
    return () => window.removeEventListener("keydown", handlePracticeKeyDown);
  }, [activeView, isViewHelpOpen]);

  function startEditing(card) {
    if (isImageOcclusionCard(card)) {
      startEditingImageOcclusionSource(
        card.imageOcclusion?.sourceId,
        card.imageOcclusion?.maskId
      );
      setLeechQueueFocusId(isLeechCard(card) ? card.id : null);
      return;
    }

    navigateToView("cards");
    setEditingOcclusionSourceId(null);
    setEditingCardId(card.id);
    setLeechQueueFocusId(isLeechCard(card) ? card.id : null);
    setEditForm({
      front: card.front || "",
      back: card.back || "",
      tags: (card.tags || []).join(", "),
      notes: card.notes || "",
    });
  }

  function saveCardEdits() {
    if (!editingCardId) return;
    const originalCard = (activeProject?.cards || []).find((card) => card.id === editingCardId) || null;
    const shouldResolveLeech = originalCard ? isLeechCard(originalCard) : false;

    setProjects((prev) =>
      prev.map((project) => {
        if (project.id !== activeProjectId) return project;
        return {
          ...project,
          cards: project.cards.map((card) =>
            card.id === editingCardId
              ? shouldResolveLeech
                ? normalizeCard({
                    ...card,
                    front: editForm.front.trim(),
                    back: editForm.back.trim(),
                    tags: editForm.tags
                      .split(",")
                      .map((tag) => tag.trim())
                      .filter(Boolean),
                    notes: editForm.notes.trim(),
                    scheduling: getResetScheduling(),
                  })
                : {
                    ...card,
                    front: editForm.front.trim(),
                    back: editForm.back.trim(),
                    tags: editForm.tags
                      .split(",")
                      .map((tag) => tag.trim())
                      .filter(Boolean),
                    notes: editForm.notes.trim(),
                  }
              : card
          ),
        };
      })
    );

    if (shouldResolveLeech) {
      setReviewNotice((prev) => (prev?.cardId === editingCardId ? null : prev));
      setLeechQueueFocusId(null);
    }
    setEditingCardId(null);
  }

  function addManualCard() {
    if (!activeProject) return;
    if (!newCardForm.front.trim() || !newCardForm.back.trim()) return;

    const newCard = createNewCard(newCardForm);

    setProjects((prev) =>
      prev.map((project) =>
        project.id === activeProject.id
          ? { ...project, cards: [newCard, ...project.cards] }
          : project
      )
    );

    setNewCardForm({ front: "", back: "", tags: "", notes: "" });
  }

  function exportProjectCsv() {
    if (!activeProject) return;
    const rows = (activeProject.cards || []).map((card) => ({
      front: card.front,
      back: card.back,
      tags: (card.tags || []).join(", "),
      notes: card.notes || "",
      dueDate: card.scheduling?.dueDate || "",
      state: card.scheduling?.state || "",
      stability: card.scheduling?.stability || "",
      difficulty: card.scheduling?.difficulty || "",
      lapses: card.scheduling?.lapses || 0,
      repetitions: card.scheduling?.repetitions || 0,
    }));
    const safeName = activeProject.name.toLowerCase().replace(/[^a-z0-9äöüß_-]+/gi, "-");
    downloadCsv(`${safeName || "projekt"}-export.csv`, rows);
  }

  function exportProjectText() {
    if (!activeProject) return;

    const lines = (activeProject.cards || []).map((card) =>
      [
        card.front,
        card.back,
        (card.tags || []).join(", "),
        card.notes || "",
      ]
        .map((value) =>
          String(value ?? "")
            .replace(/\r?\n/g, " ")
            .replace(/\t/g, " ")
            .trim()
        )
        .join("\t")
    );

    const safeName = activeProject.name.toLowerCase().replace(/[^a-z0-9äöüß_-]+/gi, "-");
    downloadText(`${safeName || "projekt"}-export.txt`, lines.join("\n"));
  }

  function deleteCard(cardId) {
    const targetCard = (activeProject?.cards || []).find((card) => card.id === cardId) || null;
    const deletedImageSourceId =
      targetCard && isImageOcclusionCard(targetCard)
        ? targetCard.imageOcclusion?.sourceId
        : "";

    if (targetCard && isImageOcclusionCard(targetCard) && activeProject) {
      const result = removeImageOcclusionCard(activeProject, cardId);
      setProjects((prev) =>
        prev.map((project) =>
          project.id === activeProjectId ? result.project : project
        )
      );
      removeImageAssets(result.removedAssetIds);
    } else {
      setProjects((prev) =>
        prev.map((project) =>
          project.id === activeProjectId
            ? { ...project, cards: project.cards.filter((card) => card.id !== cardId) }
            : project
        )
      );
    }

    if (editingCardId === cardId) setEditingCardId(null);
    if (deletedImageSourceId && deletedImageSourceId === editingOcclusionSourceId) {
      resetImageOcclusionDraft();
    }
    setSelectedCardIds((prev) => prev.filter((id) => id !== cardId));
    setReviewNotice((prev) => (prev?.cardId === cardId ? null : prev));
    setLeechQueueFocusId((prev) => (prev === cardId ? null : prev));
  }

  function resetCard(cardId) {
    setProjects((prev) =>
      prev.map((project) => {
        if (project.id !== activeProjectId) return project;
        return {
          ...project,
          cards: project.cards.map((card) =>
            card.id === cardId
              ? normalizeCard({
                  ...card,
                  scheduling: getResetScheduling(),
                })
              : card
          ),
        };
      })
    );

    setReviewNotice((prev) => (prev?.cardId === cardId ? null : prev));
    setLeechQueueFocusId((prev) => (prev === cardId ? null : prev));
  }

  function toggleCardSelection(cardId) {
    setSelectedCardIds((prev) =>
      prev.includes(cardId) ? prev.filter((id) => id !== cardId) : [...prev, cardId]
    );
  }

  function setCardSuspended(cardId, suspended) {
    setProjects((prev) =>
      prev.map((project) => {
        if (project.id !== activeProjectId) return project;
        return {
          ...project,
          cards: project.cards.map((card) =>
            card.id === cardId
              ? normalizeCard({
                  ...card,
                  scheduling: {
                    ...normalizeCard(card).scheduling,
                    suspended,
                  },
                })
              : card
          ),
        };
      })
    );

    setReviewNotice((prev) => (prev?.cardId === cardId ? null : prev));
  }

  function selectAllVisibleCards() {
    setSelectedCardIds((prev) => Array.from(new Set([...prev, ...projectCardsFiltered.map((card) => card.id)])));
  }

  function clearVisibleSelection() {
    const visibleSet = new Set(projectCardsFiltered.map((card) => card.id));
    setSelectedCardIds((prev) => prev.filter((id) => !visibleSet.has(id)));
  }

  function deleteSelectedCards() {
    if (selectedCardIds.length === 0) return;
    const selectedSet = new Set(selectedCardIds);
    let nextProject = activeProject;
    const removedAssetIds = new Set();
    let removedEditingSource = false;

    if (nextProject) {
      for (const cardId of selectedCardIds) {
        const targetCard = (nextProject.cards || []).find((card) => card.id === cardId) || null;
        if (!targetCard) continue;

        if (isImageOcclusionCard(targetCard)) {
          if (targetCard.imageOcclusion?.sourceId === editingOcclusionSourceId) {
            removedEditingSource = true;
          }
          const result = removeImageOcclusionCard(nextProject, cardId);
          nextProject = result.project;
          result.removedAssetIds.forEach((assetId) => removedAssetIds.add(assetId));
          continue;
        }

        nextProject = {
          ...nextProject,
          cards: nextProject.cards.filter((card) => card.id !== cardId),
        };
      }
    }

    setProjects((prev) =>
      prev.map((project) =>
        project.id === activeProjectId && nextProject ? nextProject : project
      )
    );
    removeImageAssets([...removedAssetIds]);
    setSelectedCardIds([]);
    if (editingCardId && selectedSet.has(editingCardId)) setEditingCardId(null);
    if (removedEditingSource) {
      resetImageOcclusionDraft();
    }
    setReviewNotice((prev) => (prev && selectedSet.has(prev.cardId) ? null : prev));
    setLeechQueueFocusId((prev) => (prev && selectedSet.has(prev) ? null : prev));
  }

  function setSelectedCardsSuspended(suspended) {
    if (selectedCardIds.length === 0) return;
    const selectedSet = new Set(selectedCardIds);

    setProjects((prev) =>
      prev.map((project) => {
        if (project.id !== activeProjectId) return project;
        return {
          ...project,
          cards: project.cards.map((card) =>
            selectedSet.has(card.id)
              ? normalizeCard({
                  ...card,
                  scheduling: {
                    ...normalizeCard(card).scheduling,
                    suspended,
                  },
                })
              : card
          ),
        };
      })
    );

    setReviewNotice((prev) => (prev && selectedSet.has(prev.cardId) ? null : prev));
  }

  function resetSelectedCards() {
    if (selectedCardIds.length === 0) return;
    const selectedSet = new Set(selectedCardIds);
    setProjects((prev) =>
      prev.map((project) => {
        if (project.id !== activeProjectId) return project;
        return {
          ...project,
          cards: project.cards.map((card) =>
            selectedSet.has(card.id)
              ? normalizeCard({
                  ...card,
                  scheduling: getResetScheduling(),
                })
              : card
          ),
        };
      })
    );

    setReviewNotice((prev) => (prev && selectedSet.has(prev.cardId) ? null : prev));
    setLeechQueueFocusId((prev) => (prev && selectedSet.has(prev) ? null : prev));
  }

  function openLeechQueue(cardId = null) {
    navigateToView("cards");
    setCardSearch("");
    setCardFilter("all");
    setEditingCardId(null);
    setEditingOcclusionSourceId(null);
    setLeechQueueFocusId(cardId);
  }

  function openFocusMode() {
    setActiveView("learn");
    setShowAnswer(false);
    setShowFocusSidebar(false);
    setIsZenMode(true);
    setIsFocusModeOpen(true);
  }

  function closeFocusMode() {
    setIsFocusModeOpen(false);
  }

  function revealCurrentPracticeCard() {
    if (!currentPracticeCard) return;
    setShowAnswer(true);
  }

  function rateCurrentPracticeCard(rating) {
    if (!currentPracticeCard) return;
    reviewCard(currentPracticeCard, rating);
  }

  const queuedPracticeCards = practiceQueue.slice(0, 5);
  const viewItems = APP_VIEWS.map((view) => {
    if (view.id === "overview") {
      return { ...view, meta: `${activeStats.total} Karten im Projekt`, count: activeStats.due };
    }
    if (view.id === "learn") {
      return {
        ...view,
        meta: practiceQueue.length > 0 ? `${practiceQueue.length} heute fällig` : "Keine Karten offen",
        count: practiceQueue.length,
      };
    }
    if (view.id === "import") {
      return {
        ...view,
        meta: csvRows.length > 0 ? `${csvRows.length} Import-Zeilen geladen` : "CSV oder Text prüfen",
        count: selectedCount,
      };
    }
    return {
      ...view,
      meta: `${activeProject?.cards.length || 0} Karten verwalten`,
      count: projectCardsFiltered.length,
    };
  });

  const activeViewMeta = {
    overview: {
      title: "Lernübersicht",
      description: "",
    },
    learn: {
      title: "Lernbereich",
      description: "",
    },
    import: {
      title: "Import",
      description: "CSV-, TSV- oder TXT-Dateien laden oder Karten als Text einfügen, dann Vorschau prüfen und nur die gewünschten Karten übernehmen.",
    },
    cards: {
      title: "Karten",
      description: "Neue Karten anlegen, bestehende bearbeiten und das Projektinventar sauber pflegen.",
    },
  }[activeView];

  const focusRatingOptions = [
    {
      id: "again",
      label: "Nochmal",
      hint: "Zurück ins Lernen",
      shortcut: "1 / A",
      className:
        "border-[#f0c1b4] bg-[linear-gradient(180deg,#fff3ee_0%,#ffe7de_100%)] text-[#b45339] shadow-[0_18px_32px_rgba(180,83,57,0.12)] hover:border-[#e6a38f] hover:bg-[linear-gradient(180deg,#fff0e8_0%,#ffdcd0_100%)]",
    },
    {
      id: "hard",
      label: "Schwer",
      hint: "Mit Mühe erinnert",
      shortcut: "2 / S",
      className:
        "border-[#ead39c] bg-[linear-gradient(180deg,#fff9ea_0%,#fff0c9_100%)] text-[#9a6a0f] shadow-[0_18px_32px_rgba(154,106,15,0.1)] hover:border-[#debc67] hover:bg-[linear-gradient(180deg,#fff5df_0%,#ffe7ad_100%)]",
    },
    {
      id: "good",
      label: "Gut",
      hint: "Sicher erinnert",
      shortcut: "3 / D",
      className:
        "border-[#b9ddc0] bg-[linear-gradient(180deg,#f2fbf1_0%,#def4df_100%)] text-[#2f7246] shadow-[0_18px_32px_rgba(47,114,70,0.1)] hover:border-[#91caa0] hover:bg-[linear-gradient(180deg,#edf9ec_0%,#d2efd5_100%)]",
    },
    {
      id: "easy",
      label: "Einfach",
      hint: "Sofort gewusst",
      shortcut: "4 / F",
      className:
        "border-[#bfd4ee] bg-[linear-gradient(180deg,#f2f8ff_0%,#e0ecfb_100%)] text-[#356897] shadow-[0_18px_32px_rgba(53,104,151,0.1)] hover:border-[#96b8e0] hover:bg-[linear-gradient(180deg,#eef6ff_0%,#d3e4fa_100%)]",
    },
  ];
  const overviewStatTiles = [
    { id: "due", label: "Heute dran", value: practiceQueue.length, icon: CalendarDays },
    { id: "backlog", label: "Rückstand", value: backlogCount, icon: Clock3 },
    { id: "reviewed", label: "Heute geübt", value: sessionReviews, icon: CheckCircle2 },
    { id: "cards", label: "Projektkarten", value: activeProject?.cards.length || 0, icon: Layers3 },
    { id: "session", label: "Session", value: `${sessionProgress}%`, icon: Target },
  ];

  function renderSchedulerTransparencyPanel(card, layout = "stack") {
    if (!card) return null;

    const previewRows = getSchedulerPreviewRows(card);
    const metrics = [
      { label: "Nächste Fälligkeit", value: formatDate(card.scheduling?.dueDate) },
      { label: "Retrievability", value: `${Math.round((card.scheduling?.retrievability ?? 0) * 100)}%` },
      { label: "Stabilität", value: card.scheduling.stability.toFixed(2) },
      { label: "Schwierigkeit", value: card.scheduling.difficulty.toFixed(2) },
      { label: "Lapses", value: card.scheduling?.lapses ?? 0 },
      { label: "Status", value: card.scheduling.state },
    ];

    const metricGridClassName =
      layout === "stack"
        ? "grid gap-3 sm:grid-cols-2 xl:grid-cols-1"
        : "grid gap-3 sm:grid-cols-2";

    return (
      <div className={`${PANEL_TILE_CLASS_NAME} p-4`}>
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="text-sm font-medium text-[color:var(--muted-strong)]">Scheduler-Transparenz</div>
          {isLeechCard(card) ? <Badge variant="outline">Leech</Badge> : null}
        </div>

        <div className={metricGridClassName}>
          {metrics.map((item) => (
            <div
              key={item.label}
              className="rounded-[12px] border border-[color:var(--border)] bg-[color:var(--surface)] p-3"
            >
              <div className="text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
                {item.label}
              </div>
              <div className="mt-1 text-base font-semibold capitalize">{item.value}</div>
            </div>
          ))}
        </div>

        <div className="mt-4 rounded-[12px] border border-[color:var(--border)] bg-[color:var(--surface)] p-3">
          <div className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
            Nächste Intervalle
          </div>
          <div className="mt-3 grid gap-2">
            {previewRows.map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between gap-3 text-sm text-[color:var(--muted-strong)]"
              >
                <span>{item.label}</span>
                <span className="font-medium text-[color:var(--text)]">{item.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCardSuspended(card.id, !card.scheduling?.suspended)}
          >
            {card.scheduling?.suspended ? "Reaktivieren" : "Suspendieren"}
          </Button>
          <Button variant="outline" size="sm" onClick={() => startEditing(card)}>
            Überarbeiten
          </Button>
        </div>
      </div>
    );
  }

  function renderImageOcclusionEditorCard(context = "import") {
    const isCardsContext = context === "cards";
    const hasImage = Boolean(imageOcclusionDraft.imageDataUrl);
    const sourceModeLabel =
      IMAGE_OCCLUSION_MODES.find((mode) => mode.id === imageOcclusionDraft.mode)?.description ||
      IMAGE_OCCLUSION_MODES[0].description;
    const editorSourceContext = { categories: imageOcclusionDraft.categories || [] };
    const selectedMaskCategory = selectedImageOcclusionMask
      ? getImageOcclusionCategory(editorSourceContext, selectedImageOcclusionMask.categoryId)
      : null;

    return (
      <Card className={PAGE_CARD_CLASS_NAME}>
        <CardHeader>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <CardTitle className="text-[1.65rem]">
                {isCardsContext ? "Image-Occlusion-Quelle bearbeiten" : "Image Occlusion erstellen"}
              </CardTitle>
              <CardDescription>
                Rechteck- oder Polygon-Masken direkt auf dem Bild anlegen, Kategorien vergeben und daraus normale SRS-Karten generieren.
              </CardDescription>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className={`${PANEL_TILE_CLASS_NAME} min-w-[220px] p-4 text-sm text-[color:var(--muted-strong)]`}>
                <div className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
                  Modus
                </div>
                <div className="mt-2 font-medium text-[color:var(--text)]">
                  {IMAGE_OCCLUSION_MODES.find((mode) => mode.id === imageOcclusionDraft.mode)?.label}
                </div>
                <div className="mt-1 text-[color:var(--muted)]">{sourceModeLabel}</div>
              </div>
              <div className={`${PANEL_TILE_CLASS_NAME} min-w-[220px] p-4 text-sm text-[color:var(--muted-strong)]`}>
                <div className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
                  Werkzeug
                </div>
                <div className="mt-2 flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={imageOcclusionDraft.tool === "rect" ? "default" : "outline"}
                    onClick={() => updateImageOcclusionDraftField("tool", "rect")}
                  >
                    <Square className="mr-2 h-4 w-4" />
                    Rechteck
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={imageOcclusionDraft.tool === "polygon" ? "default" : "outline"}
                    onClick={() => updateImageOcclusionDraftField("tool", "polygon")}
                  >
                    <Pencil className="mr-2 h-4 w-4" />
                    Polygon
                  </Button>
                </div>
                <div className="mt-2 text-[color:var(--muted)]">
                  {imageOcclusionDraft.tool === "polygon"
                    ? "Punkte setzen, mit Enter oder Doppelklick schließen."
                    : "Rechteck ziehen, um eine neue Maske anzulegen."}
                </div>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          {!hasImage ? (
            <label className="flex cursor-pointer items-center justify-center rounded-[18px] border-2 border-dashed border-[color:var(--line-strong)] bg-[color:var(--surface2)] p-10 text-center transition-colors hover:border-[color:var(--accent)] hover:bg-[color:var(--surface)]">
              <input
                type="file"
                accept=".png,.jpg,.jpeg,image/png,image/jpeg"
                className="hidden"
                onChange={handleImageOcclusionFileUpload}
              />
              <div>
                <Upload className="mx-auto mb-3 h-8 w-8" />
                <div className="text-lg font-medium">
                  {isImageOcclusionUploading ? "Bild wird vorbereitet..." : "PNG oder JPG auswählen"}
                </div>
                <div className="mt-1 max-w-xl text-sm text-[color:var(--muted)]">
                  Das Bild wird lokal auf maximal 1600px Kantenlänge normalisiert und danach nur im Browser gespeichert.
                </div>
              </div>
            </label>
          ) : (
            <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
              <div className="space-y-4">
                <ImageOcclusionEditorStage
                  key={`${imageOcclusionDraft.assetId}-${imageOcclusionDraft.tool}`}
                  asset={{
                    id: imageOcclusionDraft.assetId,
                    name: imageOcclusionDraft.imageName,
                    dataUrl: imageOcclusionDraft.imageDataUrl,
                  }}
                  categories={imageOcclusionDraft.categories}
                  masks={imageOcclusionDraft.masks}
                  selectedMaskId={imageOcclusionDraft.selectedMaskId}
                  tool={imageOcclusionDraft.tool}
                  onSelectMask={(maskId) =>
                    setImageOcclusionDraft((prev) => ({
                      ...prev,
                      selectedMaskId: maskId,
                    }))
                  }
                  onCreateRect={addImageOcclusionMask}
                  onCreatePolygon={addImageOcclusionPolygonMask}
                  onMoveMask={moveImageOcclusionMask}
                  onMoveMaskPoint={moveImageOcclusionMaskPoint}
                />

                <div className={`${PANEL_TILE_CLASS_NAME} p-4`}>
                  <div className="grid gap-3 md:grid-cols-4">
                    <div>
                      <div className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
                        Bild
                      </div>
                      <div className="mt-2 font-medium">{imageOcclusionDraft.imageName || "Unbenannt"}</div>
                    </div>
                    <div>
                      <div className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
                        Größe
                      </div>
                      <div className="mt-2 font-medium">
                        {imageOcclusionDraft.imageWidth} × {imageOcclusionDraft.imageHeight}
                      </div>
                    </div>
                    <div>
                      <div className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
                        Masken
                      </div>
                      <div className="mt-2 font-medium">{imageOcclusionDraft.masks.length}</div>
                    </div>
                    <div>
                      <div className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
                        Kategorien
                      </div>
                      <div className="mt-2 font-medium">{imageOcclusionDraft.categories.length}</div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className={`${PANEL_TILE_CLASS_NAME} p-4`}>
                  <div className="mb-3 text-sm font-medium text-[color:var(--muted-strong)]">Quelle</div>
                  <div className="space-y-3">
                    <div>
                      <div className="mb-2 text-sm text-[color:var(--muted)]">Titel</div>
                      <Input
                        value={imageOcclusionDraft.title}
                        onChange={(event) => updateImageOcclusionDraftField("title", event.target.value)}
                        placeholder="z. B. Herzdiagramm"
                      />
                    </div>
                    <div>
                      <div className="mb-2 text-sm text-[color:var(--muted)]">Modus</div>
                      <select
                        value={imageOcclusionDraft.mode}
                        onChange={(event) => updateImageOcclusionDraftField("mode", event.target.value)}
                        className={SELECT_CLASS_NAME}
                      >
                        {IMAGE_OCCLUSION_MODES.map((mode) => (
                          <option key={mode.id} value={mode.id}>
                            {mode.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <div className="mb-2 text-sm text-[color:var(--muted)]">Tags</div>
                      <Input
                        value={imageOcclusionDraft.tags}
                        onChange={(event) => updateImageOcclusionDraftField("tags", event.target.value)}
                        placeholder="z. B. anatomie, herz"
                      />
                    </div>
                    <div>
                      <div className="mb-2 text-sm text-[color:var(--muted)]">Notizen</div>
                      <textarea
                        value={imageOcclusionDraft.notes}
                        onChange={(event) => updateImageOcclusionDraftField("notes", event.target.value)}
                        className={`${TEXTAREA_CLASS_NAME} min-h-[120px]`}
                        placeholder="optionale Notiz für alle erzeugten Karten"
                      />
                    </div>
                  </div>
                </div>

                <div className={`${PANEL_TILE_CLASS_NAME} p-4`}>
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <div className="text-sm font-medium text-[color:var(--muted-strong)]">Kategorien</div>
                    <Button type="button" variant="outline" size="sm" onClick={addImageOcclusionCategory}>
                      <Plus className="mr-2 h-4 w-4" />
                      Kategorie
                    </Button>
                  </div>

                  {imageOcclusionDraft.categories.length ? (
                    <div className="space-y-3">
                      {imageOcclusionDraft.categories.map((category) => {
                        const palette =
                          IMAGE_OCCLUSION_CATEGORY_PALETTE.find((entry) => entry.id === category.colorToken) ||
                          IMAGE_OCCLUSION_CATEGORY_PALETTE[0];

                        return (
                          <div
                            key={category.id}
                            className="rounded-[14px] border border-[color:var(--border)] bg-[color:var(--surface)] p-3"
                          >
                            <div className="flex items-center gap-3">
                              <span
                                className="h-4 w-4 rounded-full border border-black/5"
                                style={{ background: palette.stroke }}
                              />
                              <Input
                                value={category.name}
                                onChange={(event) =>
                                  updateImageOcclusionCategory(category.id, "name", event.target.value)
                                }
                                placeholder="Kategoriename"
                              />
                              <select
                                value={category.colorToken}
                                onChange={(event) =>
                                  updateImageOcclusionCategory(category.id, "colorToken", event.target.value)
                                }
                                className={`${SELECT_CLASS_NAME} max-w-[150px]`}
                              >
                                {IMAGE_OCCLUSION_CATEGORY_PALETTE.map((entry) => (
                                  <option key={entry.id} value={entry.id}>
                                    {entry.label}
                                  </option>
                                ))}
                              </select>
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                onClick={() => deleteImageOcclusionCategory(category.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="rounded-[14px] border border-dashed border-[color:var(--line-strong)] bg-[color:var(--surface)] p-4 text-sm text-[color:var(--muted)]">
                      Kategorien sind optional. Wenn du welche anlegst, erscheinen Masken im Editor und Review farbkodiert.
                    </div>
                  )}
                </div>

                <div className={`${PANEL_TILE_CLASS_NAME} p-4`}>
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <div className="text-sm font-medium text-[color:var(--muted-strong)]">
                      Masken
                    </div>
                    <div className={INFO_PILL_CLASS_NAME}>{imageOcclusionDraft.masks.length}</div>
                  </div>

                  {imageOcclusionDraft.masks.length ? (
                    <div className="space-y-2">
                      {imageOcclusionDraft.masks.map((mask, index) => (
                        (() => {
                          const maskStyle = getImageOcclusionMaskStyle(editorSourceContext, mask);
                          return (
                            <button
                              key={mask.id}
                              type="button"
                              onClick={() =>
                                setImageOcclusionDraft((prev) => ({
                                  ...prev,
                                  selectedMaskId: mask.id,
                                }))
                              }
                              className={`flex w-full items-center justify-between rounded-[14px] border px-3 py-3 text-left transition-colors ${
                                imageOcclusionDraft.selectedMaskId === mask.id
                                  ? "border-[color:var(--accent)] bg-[color:var(--primary-bg)]"
                                  : "border-[color:var(--border)] bg-[color:var(--surface)]"
                              }`}
                            >
                              <div className="flex min-w-0 items-start gap-3">
                                <span
                                  className="mt-1 h-3.5 w-3.5 shrink-0 rounded-full border border-black/5"
                                  style={{ background: maskStyle.palette.stroke }}
                                />
                                <div className="min-w-0">
                                  <div className="font-medium text-[color:var(--text)]">
                                    {mask.label || `Maske ${index + 1}`}
                                  </div>
                                  <div className="text-sm text-[color:var(--muted)]">
                                    {mask.shape === "polygon"
                                      ? `${mask.points?.length || 0} Punkte`
                                      : `x ${mask.x.toFixed(2)} · y ${mask.y.toFixed(2)} · w ${mask.w.toFixed(2)} · h ${mask.h.toFixed(2)}`}
                                  </div>
                                  <div className="mt-1 text-xs uppercase tracking-[0.14em] text-[color:var(--muted)]">
                                    {mask.shape === "polygon" ? "Polygon" : "Rechteck"}
                                    {maskStyle.category ? ` · ${maskStyle.category.name}` : ""}
                                  </div>
                                </div>
                              </div>
                              <div className={INFO_PILL_CLASS_NAME}>{index + 1}</div>
                            </button>
                          );
                        })()
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-[14px] border border-dashed border-[color:var(--line-strong)] bg-[color:var(--surface)] p-4 text-sm text-[color:var(--muted)]">
                      {imageOcclusionDraft.tool === "polygon"
                        ? "Setze im Bild die ersten Punkte, um das erste Polygon anzulegen."
                        : "Ziehe im Bild ein Rechteck, um die erste Maske anzulegen."}
                    </div>
                  )}
                </div>

                <div className={`${PANEL_TILE_CLASS_NAME} p-4`}>
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <div className="text-sm font-medium text-[color:var(--muted-strong)]">
                      Ausgewählte Maske
                    </div>
                    {selectedImageOcclusionMask ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => deleteImageOcclusionMask(selectedImageOcclusionMask.id)}
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Entfernen
                      </Button>
                    ) : null}
                  </div>

                  {selectedImageOcclusionMask ? (
                    <div className="space-y-3">
                      <div>
                        <div className="mb-2 text-sm text-[color:var(--muted)]">Label</div>
                        <Input
                          value={selectedImageOcclusionMask.label}
                          onChange={(event) =>
                            updateSelectedImageOcclusionMask("label", event.target.value)
                          }
                          placeholder="z. B. Linke Herzkammer"
                        />
                      </div>
                      <div>
                        <div className="mb-2 text-sm text-[color:var(--muted)]">Kategorie</div>
                        <select
                          value={selectedImageOcclusionMask.categoryId || ""}
                          onChange={(event) =>
                            updateSelectedImageOcclusionMask(
                              "categoryId",
                              event.target.value || null
                            )
                          }
                          className={SELECT_CLASS_NAME}
                        >
                          <option value="">Ohne Kategorie</option>
                          {imageOcclusionDraft.categories.map((category) => (
                            <option key={category.id} value={category.id}>
                              {category.name}
                            </option>
                          ))}
                        </select>
                        {selectedMaskCategory ? (
                          <div className="mt-2 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold"
                            style={{
                              background: getImageOcclusionMaskStyle(editorSourceContext, selectedImageOcclusionMask).palette.chipBg,
                              color: getImageOcclusionMaskStyle(editorSourceContext, selectedImageOcclusionMask).palette.chipText,
                            }}
                          >
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{
                                background: getImageOcclusionMaskStyle(editorSourceContext, selectedImageOcclusionMask).palette.stroke,
                              }}
                            />
                            {selectedMaskCategory.name}
                          </div>
                        ) : null}
                      </div>
                      <div>
                        <div className="mb-2 text-sm text-[color:var(--muted)]">Hint</div>
                        <Input
                          value={selectedImageOcclusionMask.hint}
                          onChange={(event) =>
                            updateSelectedImageOcclusionMask("hint", event.target.value)
                          }
                          placeholder="optionaler Hinweis"
                        />
                      </div>
                      <div className="rounded-[14px] border border-[color:var(--border)] bg-[color:var(--surface)] px-3 py-3 text-sm text-[color:var(--muted-strong)]">
                        <div className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
                          Form
                        </div>
                        <div className="mt-2 font-medium text-[color:var(--text)]">
                          {selectedImageOcclusionMask.shape === "polygon" ? "Polygon" : "Rechteck"}
                        </div>
                        <div className="mt-1 text-[color:var(--muted)]">
                          {selectedImageOcclusionMask.shape === "polygon"
                            ? `${selectedImageOcclusionMask.points?.length || 0} Eckpunkte können direkt im Bild verschoben werden.`
                            : "Das Rechteck kann direkt im Bild verschoben werden."}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-[14px] border border-dashed border-[color:var(--line-strong)] bg-[color:var(--surface)] p-4 text-sm text-[color:var(--muted)]">
                      Wähle rechts eine Maske aus, um Label, Kategorie und Hint zu bearbeiten.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {imageOcclusionDraft.error ? (
            <div className="rounded-[16px] border border-[color:var(--danger-line)] bg-[color:var(--danger-soft)] p-4 text-sm text-[color:var(--accent-strong)]">
              {imageOcclusionDraft.error}
            </div>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <Button
              onClick={saveImageOcclusionSourceDraft}
              disabled={!canSaveImageOcclusionDraft}
            >
              <Import className="mr-2 h-4 w-4" />
              {isCardsContext ? "Quelle speichern" : "Karten generieren"}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                if (isCardsContext) {
                  resetImageOcclusionDraft();
                  return;
                }
                setImportMode("text");
                resetImageOcclusionDraft();
              }}
            >
              Abbrechen
            </Button>
            {isCardsContext && editingOcclusionSourceId ? (
              <Button
                variant="outline"
                onClick={() => deleteImageOcclusionSourceById(editingOcclusionSourceId)}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Quelle löschen
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="min-h-screen bg-[color:var(--canvas)] text-[color:var(--text)]">
      <div className="border-b border-[color:var(--bar-border)] bg-[color:var(--bar-bg)] shadow-[0_1px_0_rgba(255,255,255,0.03)]">
        <div className="mx-auto flex h-12 max-w-[1600px] items-center gap-3 px-3 md:px-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-white/6 text-[color:var(--bar-text)]">
              <Layers3 className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[0.95rem] font-semibold tracking-[-0.02em] text-[color:var(--bar-text)]">
                Lern<span className="display-font text-[color:var(--accent)]">raum</span>
              </div>
              <div className="truncate text-[0.68rem] uppercase tracking-[0.16em] text-[color:var(--bar-muted)]">
                {activeProject?.name || "Kein Projekt"} · {activeViewHelp.title}
              </div>
            </div>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsViewHelpOpen(true)}
              className="inline-flex h-8 items-center gap-2 rounded-[8px] border border-[color:var(--help-accent)] bg-[color:var(--help-soft)] px-3 text-[0.8rem] font-semibold text-[color:var(--help-accent-strong)] transition-all hover:brightness-[1.04]"
              aria-label={`Hilfe für ${activeViewHelp.title} öffnen`}
            >
              <span className="text-[0.95rem] leading-none text-[color:var(--help-accent)]">?</span>
              <span>Hilfe</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-8 items-center gap-2 rounded-[8px] border border-[color:var(--bar-border)] bg-white/4 px-3 text-[0.8rem] font-medium text-[color:var(--bar-text)] transition-all hover:bg-white/10"
              aria-label={isDarkTheme ? "Zum hellen Modus wechseln" : "Zum dunklen Modus wechseln"}
            >
              {isDarkTheme ? <SunMedium className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              <span className="hidden sm:inline">{isDarkTheme ? "Light Mode" : "Dark Mode"}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="relative mx-auto max-w-[1600px] p-3 md:p-4 xl:p-5">
        <div className="grid grid-cols-1 gap-4 rounded-[18px] border border-[color:var(--border)] bg-[color:var(--surface)] p-2 shadow-[var(--surface-shadow)] lg:grid-cols-[290px_minmax(0,1fr)]">
          <MotionDiv initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="overflow-hidden border-[color:var(--border)] bg-[color:var(--sidebar)] shadow-none">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-[1.45rem]">
                  <Layers3 className="h-5 w-5" />
                  Projekte
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className={`${PANEL_TILE_CLASS_NAME} p-2`}>
                  <div className="mb-2 px-2 text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-[color:var(--muted)]">
                    Bereiche
                  </div>
                  <div className="space-y-1.5">
                    {viewItems.map((view) => {
                      const Icon = view.icon;
                      const isActive = activeView === view.id;

                      return (
                        <button
                          key={view.id}
                          type="button"
                          onClick={() => navigateToView(view.id)}
                          className={`flex w-full items-center justify-between rounded-[12px] px-3 py-3 text-left transition-all ${
                            isActive
                              ? "bg-[color:var(--primary-bg)] shadow-none"
                              : "hover:bg-[color:var(--surface2)]"
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span
                              className={`flex h-10 w-10 items-center justify-center rounded-[10px] ${
                                isActive ? "bg-[color:var(--accent)] text-white" : "bg-[color:var(--surface2)] text-[color:var(--muted-strong)]"
                              }`}
                            >
                              <Icon className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                              <div className="font-medium tracking-[-0.02em]">{view.label}</div>
                              <div className="truncate text-xs text-[color:var(--muted)]">{view.meta}</div>
                            </div>
                          </div>
                          <span className={INFO_PILL_CLASS_NAME}>{view.count}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex gap-2">
                  <Input
                    placeholder="Neues Projekt"
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") createProject();
                    }}
                  />
                  <Button onClick={createProject}>
                    <FolderPlus className="mr-2 h-4 w-4" />
                    Neu
                  </Button>
                </div>

                <div>
                  <div className="mb-2 px-1 text-[0.72rem] font-semibold uppercase tracking-[0.14em] text-[color:var(--muted)]">
                    Projektliste
                  </div>
                  <ScrollArea className="h-[350px] pr-2 xl:h-[420px]">
                    <div className="space-y-2">
                      {projects.map((project) => {
                        const active = project.id === activeProjectId;
                        const stats = getProjectStats(project.cards, dailyReviewLimit);

                        return (
                          <div
                            key={project.id}
                            className={`rounded-[14px] border p-3.5 transition-all duration-200 ${
                              active
                                ? "border-[color:var(--accent)] bg-[color:var(--primary-bg)] text-[color:var(--text)] shadow-none"
                                : "border-[color:var(--border)] bg-[color:var(--surface)] hover:border-[color:var(--accent-soft-strong)] hover:bg-[color:var(--surface2)]"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0 flex-1">
                                {renamingProjectId === project.id ? (
                                  <div className="space-y-3">
                                    <Input
                                      value={renameProjectName}
                                      onChange={(e) => setRenameProjectName(e.target.value)}
                                      placeholder="Projektname"
                                      onClick={(event) => event.stopPropagation()}
                                      onKeyDown={(event) => {
                                        if (event.key === "Enter") {
                                          event.preventDefault();
                                          renameProject(project.id);
                                        }
                                        if (event.key === "Escape") {
                                          event.preventDefault();
                                          cancelProjectRename();
                                        }
                                      }}
                                    />
                                    <div className="flex flex-wrap gap-2">
                                      <Button
                                        size="icon"
                                        className="h-9 w-9 rounded-[14px]"
                                        onClick={(event) => {
                                          event.stopPropagation();
                                          renameProject(project.id);
                                        }}
                                      >
                                        <Save className="h-4 w-4" />
                                      </Button>
                                      <Button
                                        size="icon"
                                        variant="outline"
                                        className="h-9 w-9 rounded-[14px]"
                                        onClick={(event) => {
                                          event.stopPropagation();
                                          cancelProjectRename();
                                        }}
                                      >
                                        <XCircle className="h-4 w-4" />
                                      </Button>
                                    </div>
                                  </div>
                                ) : (
                                  <div
                                    className="cursor-pointer"
                                    onClick={() => activateProject(project.id, project.name)}
                                  >
                                    <div className={`truncate font-medium tracking-[-0.02em] ${active ? "text-[color:var(--accent-strong)]" : ""}`}>
                                      {project.name}
                                    </div>
                                    <div className={`mt-1 text-sm ${active ? "text-[color:var(--muted-strong)]" : "text-[color:var(--muted)]"}`}>
                                      {project.cards.length} Karten
                                    </div>
                                    <div className="mt-3 flex flex-wrap gap-2 text-xs text-[color:var(--muted-strong)]">
                                      <span className={INFO_PILL_CLASS_NAME}>heute {stats.daily}</span>
                                      {stats.backlog > 0 ? <span className={INFO_PILL_CLASS_NAME}>Rückstand {stats.backlog}</span> : null}
                                    </div>
                                  </div>
                                )}
                              </div>

                              <div className="flex gap-1">
                                <button
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    startProjectRename(project);
                                  }}
                                  className={`rounded-[10px] p-2 transition-colors ${active ? "hover:bg-white/50" : "hover:bg-[color:var(--surface2)]"}`}
                                  aria-label={`Projekt ${project.name} umbenennen`}
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    deleteProject(project.id);
                                  }}
                                  className={`rounded-[10px] p-2 transition-colors ${active ? "hover:bg-white/50" : "hover:bg-[color:var(--surface2)]"}`}
                                  aria-label={`Projekt ${project.name} löschen`}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </ScrollArea>
                </div>
              </CardContent>
            </Card>
          </MotionDiv>

          <div className="space-y-5">
            {activeView !== "overview" && activeView !== "learn" && activeView !== "import" ? (
              <MotionDiv initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                <Card className={PAGE_CARD_CLASS_NAME}>
                  <CardContent className="flex flex-col gap-4 p-6 md:flex-row md:items-end md:justify-between md:p-7">
                    <div>
                      <div className="mb-3 flex flex-wrap items-center gap-2">
                        <Badge variant="secondary" className="px-3 py-1">{activeProject?.name || "Kein Projekt"}</Badge>
                        <Badge variant="outline" className="px-3 py-1">{activeStats.total} Karten</Badge>
                      </div>
                      <div className="text-[1.8rem] font-semibold tracking-[-0.04em]">{activeViewMeta.title}</div>
                      {activeViewMeta.description ? (
                        <div className="mt-2 max-w-3xl text-sm leading-6 text-[color:var(--muted)]">
                          {activeViewMeta.description}
                        </div>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {activeView === "import" ? (
                        <>
                          <Button onClick={importSelected} disabled={!activeProject || selectedCount === 0}>
                            <Import className="mr-2 h-4 w-4" />
                            {selectedCount || 0} importieren
                          </Button>
                          <Button variant="outline" onClick={() => navigateToView("cards")}>
                            <Sparkles className="mr-2 h-4 w-4" />
                            Karten pflegen
                          </Button>
                        </>
                      ) : null}

                      {activeView === "cards" ? (
                        <>
                          <Button onClick={exportProjectText} disabled={!activeProject?.cards.length}>
                            <Download className="mr-2 h-4 w-4" />
                            Text exportieren
                          </Button>
                          <Button onClick={exportProjectCsv} disabled={!activeProject?.cards.length}>
                            <Download className="mr-2 h-4 w-4" />
                            CSV exportieren
                          </Button>
                          <Button variant="outline" onClick={() => navigateToView("import")}>
                            <Upload className="mr-2 h-4 w-4" />
                            Zum Import
                          </Button>
                        </>
                      ) : null}
                    </div>
                  </CardContent>
                </Card>
              </MotionDiv>
            ) : null}

            {activeView === "overview" ? (
              <>
                <MotionDiv initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.02 }}>
                  <div className="grid gap-3 md:grid-cols-5">
                    {overviewStatTiles.map((tile) => {
                      const Icon = tile.icon;
                      return (
                        <Card key={tile.id} className={PANEL_TILE_CLASS_NAME}>
                          <CardContent className="flex min-h-[108px] flex-col items-center justify-center gap-2.5 p-4 text-center">
                            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[color:var(--border)] bg-[color:var(--surface)]">
                              <Icon className="h-4 w-4 text-[color:var(--muted-strong)]" />
                            </div>
                            <div className="text-[0.78rem] font-semibold uppercase tracking-[0.12em] text-[color:var(--muted)]">
                              {tile.label}
                            </div>
                            <div className="text-[2rem] font-semibold leading-none tracking-[-0.04em] text-[color:var(--text)]">
                              {tile.value}
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                </MotionDiv>

                <div>
                  <MotionDiv initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 }}>
                    <Card className={PAGE_CARD_CLASS_NAME}>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">Tagesfortschritt</CardTitle>
                        <CardDescription>
                          Fortschritt der aktuellen Session im aktiven Projekt.
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className={`${PANEL_TILE_CLASS_NAME} p-4`}>
                          <div className="mb-2 flex items-center justify-between text-sm text-[color:var(--muted-strong)]">
                            <span>Fortschritt</span>
                            <span>{sessionReviews} / {sessionTotal || 0}</span>
                          </div>
                          <div className="h-3 overflow-hidden rounded-full bg-[color:var(--track)]">
                            <div
                              className="h-full rounded-full bg-[linear-gradient(90deg,var(--accent)_0%,var(--accent-strong)_100%)] transition-all"
                              style={{ width: `${sessionProgress}%` }}
                            />
                          </div>
                        </div>

                        <div className="grid gap-3 md:grid-cols-3">
                          <div className={`${PANEL_TILE_CLASS_NAME} p-4`}>
                            <div className="text-sm text-[color:var(--muted)]">Neu</div>
                            <div className="mt-1 text-2xl font-semibold">{activeStats.new}</div>
                          </div>
                          <div className={`${PANEL_TILE_CLASS_NAME} p-4`}>
                            <div className="text-sm text-[color:var(--muted)]">Learning</div>
                            <div className="mt-1 text-2xl font-semibold">{activeStats.learning}</div>
                          </div>
                          <div className={`${PANEL_TILE_CLASS_NAME} p-4`}>
                            <div className="text-sm text-[color:var(--muted)]">Review</div>
                            <div className="mt-1 text-2xl font-semibold">{activeStats.review}</div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </MotionDiv>
                </div>

                <MotionDiv initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 }}>
                  <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
                    <Card className={PAGE_CARD_CLASS_NAME}>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <CalendarDays className="h-5 w-5" />
                          7-Tage-Forecast
                        </CardTitle>
                        <CardDescription>
                          Kommende Fälligkeiten rein aus den bereits gesetzten Due Dates des aktiven Projekts.
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        {forecastBuckets.map((bucket) => (
                          <div key={bucket.label} className={`${PANEL_TILE_CLASS_NAME} p-4`}>
                            <div className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
                              {bucket.label}
                            </div>
                            <div className="mt-1 text-sm text-[color:var(--muted)]">{bucket.dateLabel}</div>
                            <div className="mt-3 text-[2rem] font-semibold leading-none tracking-[-0.04em] text-[color:var(--text)]">
                              {bucket.count}
                            </div>
                            {bucket.offset === 0 && bucket.overdue > 0 ? (
                              <div className="mt-2 text-sm text-[color:var(--muted-strong)]">
                                Davon {bucket.overdue} überfällig
                              </div>
                            ) : (
                              <div className="mt-2 text-sm text-[color:var(--muted)]">
                                {bucket.count === 0 ? "Keine Karten" : "Nach aktueller Planung"}
                              </div>
                            )}
                          </div>
                        ))}
                      </CardContent>
                    </Card>

                    <Card className={PAGE_CARD_CLASS_NAME}>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <Target className="h-5 w-5" />
                          Session-Steuerung
                        </CardTitle>
                        <CardDescription>
                          Ein bewusst kleines Setting: wie viele fällige Karten maximal in die Tagesqueue laufen.
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className={`${PANEL_TILE_CLASS_NAME} p-4`}>
                          <div className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
                            Tägliches Review-Limit
                          </div>
                          <div className="mt-3 flex items-center gap-3">
                            <Input
                              type="number"
                              min="1"
                              max="200"
                              value={dailyReviewLimit}
                              onChange={(event) => updateDailyReviewLimit(event.target.value)}
                              className="max-w-[120px]"
                            />
                            <div className="text-sm text-[color:var(--muted)]">
                              Karten pro Tag
                            </div>
                          </div>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
                          <div className={`${PANEL_TILE_CLASS_NAME} p-4`}>
                            <div className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
                              Leeches
                            </div>
                            <div className="mt-2 text-2xl font-semibold">{activeStats.leeches}</div>
                            <div className="mt-2 text-sm text-[color:var(--muted)]">
                              Karten mit mindestens {LEECH_THRESHOLD} Fehlversuchen
                            </div>
                          </div>
                          <div className={`${PANEL_TILE_CLASS_NAME} p-4`}>
                            <div className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
                              Suspendiert
                            </div>
                            <div className="mt-2 text-2xl font-semibold">{activeStats.suspended}</div>
                            <div className="mt-2 text-sm text-[color:var(--muted)]">
                              Diese Karten bleiben aus Queue und Session heraus.
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </MotionDiv>

                <MotionDiv initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}>
                  <Card className={PAGE_CARD_CLASS_NAME}>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <BarChart3 className="h-5 w-5" />
                        Projektstatistik
                      </CardTitle>
                      <CardDescription>
                        Ein kompakter Überblick über Kartenzustände und Lernqualität im aktiven Projekt.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                      <div className={`${PANEL_TILE_CLASS_NAME} p-4`}><div className="text-sm text-[color:var(--muted)]">Neu</div><div className="mt-1 text-2xl font-semibold">{activeStats.new}</div></div>
                      <div className={`${PANEL_TILE_CLASS_NAME} p-4`}><div className="text-sm text-[color:var(--muted)]">Learning</div><div className="mt-1 text-2xl font-semibold">{activeStats.learning}</div></div>
                      <div className={`${PANEL_TILE_CLASS_NAME} p-4`}><div className="text-sm text-[color:var(--muted)]">Review</div><div className="mt-1 text-2xl font-semibold">{activeStats.review}</div></div>
                      <div className={`${PANEL_TILE_CLASS_NAME} p-4`}><div className="text-sm text-[color:var(--muted)]">Ø Stabilität</div><div className="mt-1 text-2xl font-semibold">{activeStats.averageStability.toFixed(1)}</div></div>
                      <div className={`${PANEL_TILE_CLASS_NAME} p-4`}><div className="text-sm text-[color:var(--muted)]">Ø Schwierigkeit</div><div className="mt-1 text-2xl font-semibold">{activeStats.averageDifficulty.toFixed(1)}</div></div>
                      <div className={`${PANEL_TILE_CLASS_NAME} p-4`}><div className="text-sm text-[color:var(--muted)]">Fehlversuche</div><div className="mt-1 text-2xl font-semibold">{activeStats.totalLapses}</div></div>
                      <div className={`${PANEL_TILE_CLASS_NAME} p-4`}><div className="text-sm text-[color:var(--muted)]">Leeches</div><div className="mt-1 text-2xl font-semibold">{activeStats.leeches}</div></div>
                      <div className={`${PANEL_TILE_CLASS_NAME} p-4`}><div className="text-sm text-[color:var(--muted)]">Suspendiert</div><div className="mt-1 text-2xl font-semibold">{activeStats.suspended}</div></div>
                    </CardContent>
                  </Card>
                </MotionDiv>
              </>
            ) : null}

            {activeView === "learn" ? (
              <>
                <div className="space-y-5">
                  <MotionDiv initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.02 }}>
                    <Card className={PAGE_CARD_CLASS_NAME}>
                      <CardHeader className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                        <div>
                          <CardTitle className="flex items-center gap-2">
                            <Brain className="h-5 w-5" />
                            Aktuelle Session
                          </CardTitle>
                        </div>
                        <Button
                          onClick={openFocusMode}
                          disabled={!currentPracticeCard}
                          className="h-auto min-w-[240px] justify-start rounded-[14px] px-5 py-4 text-left shadow-[0_18px_36px_rgba(31,111,235,0.2)]"
                        >
                          <Target className="mr-3 h-5 w-5 shrink-0" />
                          <span className="flex flex-col items-start">
                            <span className="text-base font-semibold">Fokusfenster öffnen</span>
                            <span className="text-xs font-medium text-white/80">Karte zentriert und ohne Ablenkung lernen</span>
                          </span>
                        </Button>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {reviewNotice ? (
                          <div className="rounded-[16px] border border-amber-300/70 bg-[color:var(--surface2)] p-4">
                            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                              <div>
                                <div className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
                                  Leech erkannt
                                </div>
                                <div className="mt-2 text-base font-semibold text-[color:var(--text)]">
                                  Diese Karte hat {LEECH_THRESHOLD} Fehlversuche erreicht.
                                </div>
                                <div className="mt-1 text-sm text-[color:var(--muted)]">
                                  {renderCardFrontText({ front: reviewNotice.front }, true)}
                                </div>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                <Button
                                  variant="outline"
                                  onClick={() => setCardSuspended(reviewNotice.cardId, true)}
                                >
                                  Jetzt suspendieren
                                </Button>
                                <Button variant="outline" onClick={() => openLeechQueue(reviewNotice.cardId)}>
                                  Zur Rewrite-Queue
                                </Button>
                                <Button variant="secondary" onClick={() => setReviewNotice(null)}>
                                  Später
                                </Button>
                              </div>
                            </div>
                          </div>
                        ) : null}

                        {currentPracticeCard ? (
                          <>
                            <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_240px]">
                              <div className="space-y-4">
                                <div className="rounded-[18px] border border-[color:var(--border)] bg-[color:var(--surface2)] p-4 shadow-none md:p-6">
                                  <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                                    <div className="text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-[color:var(--muted)]">
                                      Aktuelle Karte
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                      {currentPracticeGroupMeta ? (
                                        <div className={INFO_PILL_CLASS_NAME}>
                                          {currentPracticeGroupMeta.position} / {currentPracticeGroupMeta.total} aus diesem Bild
                                        </div>
                                      ) : null}
                                      <div className={INFO_PILL_CLASS_NAME}>
                                        {practiceQueue.length} offen
                                      </div>
                                    </div>
                                  </div>

                                  {hintedImageOcclusionCardId === currentPracticeCard.id && !showAnswer ? (
                                    <div className="mb-4 rounded-[14px] border border-dashed border-[color:var(--accent)] bg-[color:var(--primary-bg)] px-4 py-3 text-sm text-[color:var(--muted-strong)]">
                                      Erste Hilfe aktiviert: Die Zielmaske zeigt jetzt nur noch eine leichte Kontur.
                                    </div>
                                  ) : null}

                                  <MotionDiv
                                    key={`learn-${currentPracticeCard.id}-${showAnswer ? "answer" : "front"}`}
                                    initial={{ opacity: 0, y: 12, scale: 0.988 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    transition={{ duration: 0.2 }}
                                    className="space-y-4"
                                  >
                                    {isImageOcclusionCard(currentPracticeCard) && currentPracticeImageOcclusionMeta && currentPracticeImageAsset ? (
                                      <>
                                        <div className={`mx-auto rounded-[18px] border border-[color:var(--border)] bg-[color:var(--surface)] px-5 py-5 shadow-[0_8px_24px_rgba(15,23,42,0.05)] transition-all duration-200 ${showAnswer ? "max-w-4xl" : "max-w-5xl"}`}>
                                          <div className="mb-4 text-xs uppercase tracking-[0.18em] text-[color:var(--muted)]">
                                            Image Occlusion
                                          </div>
                                          <ImageOcclusionReviewFigure
                                            asset={currentPracticeImageAsset}
                                            source={currentPracticeImageOcclusionMeta.source}
                                            mask={currentPracticeImageOcclusionMeta.mask}
                                            revealed={showAnswer}
                                            hinted={hintedImageOcclusionCardId === currentPracticeCard.id && !showAnswer}
                                          />
                                        </div>

                                        {showAnswer ? (
                                          <div className="mx-auto max-w-4xl rounded-[18px] border border-[#b7d9c2] bg-[linear-gradient(180deg,#f4fbf5_0%,#edf8ef_100%)] px-7 py-7 shadow-[0_14px_28px_rgba(47,114,70,0.1)] md:px-9 md:py-8">
                                            <div className="mb-3 text-xs uppercase tracking-[0.18em] text-[#2f7246]">
                                              Antwort
                                            </div>
                                            <div className="text-lg font-semibold leading-8 text-[#365648] md:text-[1.32rem] md:leading-9">
                                              {currentPracticeImageOcclusionMeta.mask.label}
                                            </div>
                                            {currentPracticeMaskStyle?.category ? (
                                              <div className="mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold"
                                                style={{
                                                  background: currentPracticeMaskStyle.palette.chipBg,
                                                  color: currentPracticeMaskStyle.palette.chipText,
                                                }}
                                              >
                                                <span
                                                  className="h-2.5 w-2.5 rounded-full"
                                                  style={{ background: currentPracticeMaskStyle.palette.stroke }}
                                                />
                                                {currentPracticeMaskStyle.category.name}
                                              </div>
                                            ) : null}
                                            {currentPracticeImageOcclusionMeta.mask.hint ? (
                                              <div className="mt-3 text-sm leading-7 text-[#557463] md:text-base">
                                                Hinweis: {currentPracticeImageOcclusionMeta.mask.hint}
                                              </div>
                                            ) : null}
                                          </div>
                                        ) : null}
                                      </>
                                    ) : (
                                      <>
                                        <div className={`mx-auto rounded-[18px] border border-[color:var(--border)] bg-[color:var(--surface)] px-6 shadow-[0_8px_24px_rgba(15,23,42,0.05)] transition-all duration-200 md:px-10 ${showAnswer ? "max-w-2xl py-6 md:py-7" : "max-w-3xl py-8 md:py-10"}`}>
                                          <div className="mb-4 text-xs uppercase tracking-[0.18em] text-[color:var(--muted)]">
                                            {isClozeCard(currentPracticeCard) ? "Lückensatz" : "Vorderseite"}
                                          </div>
                                          <div className={`whitespace-pre-wrap text-center font-semibold leading-[1.18] tracking-[-0.05em] text-[color:var(--text)] transition-all duration-200 ${showAnswer ? "text-[1.45rem] md:text-[1.9rem]" : "text-[1.8rem] md:text-[2.4rem]"}`}>
                                            {renderCardFrontText(currentPracticeCard, showAnswer)}
                                          </div>
                                        </div>

                                        {showAnswer && (!isClozeCard(currentPracticeCard) || hasCardBackSupplement(currentPracticeCard)) ? (
                                          <div className="mx-auto max-w-4xl rounded-[18px] border border-[#b7d9c2] bg-[linear-gradient(180deg,#f4fbf5_0%,#edf8ef_100%)] px-7 py-7 shadow-[0_14px_28px_rgba(47,114,70,0.1)] md:px-9 md:py-8">
                                            <div className="mb-3 text-xs uppercase tracking-[0.18em] text-[#2f7246]">
                                              {isClozeCard(currentPracticeCard) ? "Ergänzung" : "Rückseite"}
                                            </div>
                                            <div className="whitespace-pre-wrap text-lg leading-8 text-[#365648] md:text-[1.32rem] md:leading-9">
                                              {renderCardAnswerText(currentPracticeCard)}
                                            </div>
                                          </div>
                                        ) : null}
                                      </>
                                    )}
                                  </MotionDiv>
                                </div>

                                {!showAnswer ? (
                                  <div className="rounded-[16px] border border-[color:var(--border)] bg-[color:var(--surface)] p-4 shadow-none">
                                    <div className="mb-3 text-center text-[0.76rem] font-semibold uppercase tracking-[0.18em] text-[color:var(--muted)]">
                                      Aufdecken
                                    </div>
                                    <div className="flex flex-wrap justify-center gap-2">
                                      <Button onClick={revealCurrentPracticeCard}>
                                        <Brain className="mr-2 h-4 w-4" />
                                        Antwort anzeigen
                                      </Button>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="rounded-[16px] border border-[color:var(--border)] bg-[color:var(--surface2)] p-4 shadow-none md:p-5">
                                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                                      {focusRatingOptions.map((option) => (
                                        <button
                                          key={option.id}
                                          type="button"
                                          onClick={() => rateCurrentPracticeCard(option.id)}
                                          className={`flex min-w-0 min-h-[116px] flex-col justify-between overflow-hidden rounded-[24px] border px-4 py-4 text-left transition-all duration-150 hover:-translate-y-0.5 ${option.className}`}
                                        >
                                          <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                              <div className="text-[1.05rem] font-semibold tracking-[-0.03em]">{option.label}</div>
                                              <div className="mt-1 truncate text-sm opacity-80">{option.hint}</div>
                                            </div>
                                            <div className="rounded-full border border-black/5 bg-white/86 px-2 py-1 text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-current">
                                              {option.shortcut}
                                            </div>
                                          </div>
                                          <div className="mt-4 text-sm font-medium opacity-85">
                                            {getRatingPreview(currentPracticeCard, option.id)}
                                          </div>
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>

                              <div className="space-y-3 opacity-80">
                                <div className={`${PANEL_TILE_CLASS_NAME} p-4`}>
                                  <div className="mb-2 flex items-center justify-between text-sm text-[color:var(--muted-strong)]">
                                    <span>Session</span>
                                    <span>{sessionReviews} / {sessionTotal || 0}</span>
                                  </div>
                                  <div className="h-3 overflow-hidden rounded-full bg-[color:var(--track)]">
                                    <div
                                      className="h-full rounded-full bg-[linear-gradient(90deg,var(--accent)_0%,var(--accent-strong)_100%)] transition-all"
                                      style={{ width: `${sessionProgress}%` }}
                                    />
                                  </div>
                                </div>

                                {renderSchedulerTransparencyPanel(currentPracticeCard)}
                              </div>
                            </div>
                          </>
                        ) : (
                          <div className="rounded-[18px] border border-[color:var(--border)] bg-[color:var(--surface2)] p-6 text-center shadow-none md:p-8">
                            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[color:var(--border)] bg-[color:var(--surface)] shadow-none">
                              <CheckCircle2 className="h-7 w-7 text-[color:var(--accent-strong)]" />
                            </div>
                            <div className="mt-4 text-[1.4rem] font-semibold tracking-[-0.04em]">{learnEmptyTitle}</div>
                            <div className="mx-auto mt-2 max-w-2xl text-sm text-[color:var(--muted)]">
                              {learnEmptyDescription}
                            </div>
                            <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                              {sessionCompletionItems.map((item) => (
                                <div
                                  key={item.label}
                                  className="rounded-[12px] border border-[color:var(--border)] bg-[color:var(--surface)] p-4 text-left shadow-none"
                                >
                                  <div className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
                                    {item.label}
                                  </div>
                                  <div className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-[color:var(--text)]">
                                    {item.value}
                                  </div>
                                </div>
                              ))}
                            </div>
                            <div className="mt-6 flex flex-wrap justify-center gap-2">
                              <Button variant="outline" onClick={() => navigateToView("import")}>
                                <Upload className="mr-2 h-4 w-4" />
                                Zum Import
                              </Button>
                              <Button variant="outline" onClick={() => navigateToView("cards")}>
                                <Sparkles className="mr-2 h-4 w-4" />
                                Karten pflegen
                              </Button>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </MotionDiv>

                  <MotionDiv initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 }}>
                    <Card className={PAGE_CARD_CLASS_NAME}>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">Warteschlange</CardTitle>
                        <CardDescription>
                          Die Reihenfolge der aktuellen Session und die erwarteten nächsten Schritte.
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {queuedPracticeCards.length > 0 ? (
                          queuedPracticeCards.map((card, index) => (
                            <div key={card.id} className={`${PANEL_TILE_CLASS_NAME} p-3`}>
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <div className="font-medium">{card.front}</div>
                                  <div className="mt-1 text-sm text-[color:var(--muted)]">
                                    {formatDate(card.scheduling?.dueDate)} • {card.scheduling?.state}
                                  </div>
                                </div>
                                <span className={INFO_PILL_CLASS_NAME}>{index + 1}</span>
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="rounded-[16px] border border-dashed border-[color:var(--line-strong)] bg-[color:var(--surface2)] p-6 text-center text-[color:var(--muted)]">
                            Keine Karten in der Queue.
                          </div>
                        )}

                        {currentPracticeCard ? (
                          <div className={`${PANEL_TILE_CLASS_NAME} p-4`}>
                            <div className="mb-2 text-sm font-medium text-[color:var(--muted-strong)]">
                              Bewertungsvorschau
                            </div>
                            <div className="space-y-2 text-sm text-[color:var(--muted)]">
                              <div>Nochmal: {getRatingPreview(currentPracticeCard, "again")}</div>
                              <div>Schwer: {getRatingPreview(currentPracticeCard, "hard")}</div>
                              <div>Gut: {getRatingPreview(currentPracticeCard, "good")}</div>
                              <div>Einfach: {getRatingPreview(currentPracticeCard, "easy")}</div>
                            </div>
                          </div>
                        ) : null}
                      </CardContent>
                    </Card>
                  </MotionDiv>
                </div>
              </>
            ) : null}

            {activeView === "import" ? (
              <>
                <MotionDiv initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.02 }}>
                  <Card className={PAGE_CARD_CLASS_NAME}>
                      <CardHeader className="space-y-4">
                        <div>
                          <CardTitle className="text-[1.65rem]">Import</CardTitle>
                          <CardDescription>
                            Neue Inhalte entweder als Text/CSV übernehmen oder als bildbasierte Image-Occlusion-Quelle anlegen.
                          </CardDescription>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            variant={importMode === "text" ? "default" : "outline"}
                            onClick={() => {
                              setImportMode("text");
                              resetImageOcclusionDraft();
                            }}
                          >
                            <Upload className="mr-2 h-4 w-4" />
                            CSV / Text
                          </Button>
                          <Button
                            variant={importMode === "image_occlusion" ? "default" : "outline"}
                            onClick={openImageOcclusionImport}
                          >
                            <Layers3 className="mr-2 h-4 w-4" />
                            Image Occlusion
                          </Button>
                        </div>
                      </CardHeader>
                    <CardContent className="space-y-5">
                      {importMode === "image_occlusion" ? (
                        renderImageOcclusionEditorCard("import")
                      ) : (
                        <>
                      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
                        <div className="grid gap-4 lg:grid-cols-2">
                          <label className="flex cursor-pointer items-center justify-center rounded-[16px] border-2 border-dashed border-[color:var(--line-strong)] bg-[color:var(--surface2)] p-8 text-center shadow-none transition-colors hover:border-[color:var(--accent)] hover:bg-[color:var(--surface)]">
                            <input type="file" accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain" className="hidden" onChange={handleImportFileUpload} />
                            <div>
                              <Upload className="mx-auto mb-3 h-8 w-8" />
                              <div className="text-lg font-medium">Datei auswählen</div>
                              <div className="mt-1 text-sm text-[color:var(--muted)]">
                                Unterstützt UTF-8-Dateien mit Komma-, Semikolon- oder Tab-Trennung sowie einfache TXT-Dateien.
                              </div>
                            </div>
                          </label>

                          <div className={`${PANEL_TILE_CLASS_NAME} rounded-[28px] p-4`}>
                            <div className="text-lg font-medium">Text einfügen</div>
                            <div className="mt-1 text-sm text-[color:var(--muted)]">
                              Eine Karte pro Zeile als <code>Frage | Antwort | tags</code> oder per Tab. Alternativ Blöcke mit Leerzeile: erste Zeile vorne, Rest hinten. Cloze-Syntax wie <code>{"{{c1::Canberra}}"}</code> wird ebenfalls erkannt.
                            </div>
                            <textarea
                              value={textImportValue}
                              onChange={(event) => {
                                setTextImportValue(event.target.value);
                                if (parseError) {
                                  setParseError("");
                                }
                              }}
                              onKeyDown={(event) => {
                                if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                                  event.preventDefault();
                                  handleTextImport();
                                }
                              }}
                              className={`${TEXTAREA_CLASS_NAME} mt-4 min-h-[188px]`}
                              placeholder={`Auftrieb | Lift | aerodynamik\nWiderstand | Drag\n\nBernoulli-Prinzip\nBeschreibt den Zusammenhang zwischen Geschwindigkeit und Druck.`}
                            />
                            <div className="mt-4 flex flex-wrap justify-between gap-2">
                              <div className="text-xs text-[color:var(--muted)]">Cmd/Ctrl + Enter lädt direkt in die Vorschau.</div>
                              <Button variant="outline" onClick={handleTextImport} disabled={!textImportValue.trim()}>
                                <Plus className="mr-2 h-4 w-4" />
                                Text in Vorschau laden
                              </Button>
                            </div>
                          </div>
                        </div>

                        <div className={`${PANEL_TILE_CLASS_NAME} flex flex-col justify-between rounded-[28px] p-4`}>
                          <div className="space-y-2">
                            <div className="text-sm text-[color:var(--muted)]">Aktives Projekt</div>
                            <div className="text-lg font-semibold">{activeProject?.name || "Kein Projekt"}</div>
                            <div className="text-sm text-[color:var(--muted-strong)]">{activeProject?.cards.length || 0} Karten bereits importiert</div>
                            {importSourceLabel ? (
                              <Badge variant="secondary" className="mt-2 w-fit px-3 py-1">
                                {fileName ? <FileSpreadsheet className="mr-2 h-3.5 w-3.5" /> : null}
                                {importSourceLabel}
                              </Badge>
                            ) : null}
                          </div>

                          <Button onClick={importSelected} disabled={!activeProject || selectedCount === 0} className="mt-4">
                            <Import className="mr-2 h-4 w-4" />{selectedCount} Karten importieren
                          </Button>
                        </div>
                      </div>

                      {parseError ? (
                        <div className="rounded-[20px] border border-[color:var(--danger-line)] bg-[color:var(--danger-soft)] p-4 text-sm text-[color:var(--accent-strong)]">
                          {parseError}
                        </div>
                      ) : null}

                      {importColumns.length > 0 ? (
                        <div className={`${PANEL_TILE_CLASS_NAME} rounded-[20px] p-4 md:p-5`}>
                          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                            <div>
                              <div className="text-lg font-medium">Feldzuordnung</div>
                              <div className="mt-1 max-w-2xl text-sm text-[color:var(--muted)]">
                                Prüfe, welche eingelesene Spalte auf Vorderseite, Rückseite, Tags oder Notizen gemappt wird. Fehlerzeilen aktualisieren sich sofort bei jeder Änderung.
                              </div>
                            </div>
                            <div className="rounded-[14px] border border-[color:var(--border)] bg-[color:var(--surface)] px-3 py-2 text-sm text-[color:var(--muted-strong)]">
                              Deck-Spalten werden erkannt, importiert wird aber immer in das links aktive Projekt.
                            </div>
                          </div>

                          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
                            {[
                              ["front", "Vorderseite"],
                              ["back", "Rückseite"],
                              ["tags", "Tags"],
                              ["notes", "Notizen"],
                              ["deck", "Deck"],
                            ].map(([field, label]) => (
                              <div key={field}>
                                <div className="mb-2 text-sm font-medium text-[color:var(--muted-strong)]">{label}</div>
                                <select
                                  value={importFieldMapping[field]}
                                  onChange={(event) => updateImportFieldMapping(field, event.target.value)}
                                  className={SELECT_CLASS_NAME}
                                >
                                  <option value="">Keine Zuordnung</option>
                                  {importColumns.map((column) => (
                                    <option key={column.id} value={column.id}>
                                      {column.label}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : null}

                      <div className="grid gap-3 md:grid-cols-6">
                        <Card className={PANEL_TILE_CLASS_NAME}>
                          <CardContent className="flex min-h-[112px] flex-col justify-between p-4">
                            <div className="flex items-center gap-2 text-sm text-[color:var(--muted)]">
                              <CheckCircle2 className="h-4 w-4" />
                              <span>Markiert</span>
                            </div>
                            <div className="text-[2.1rem] font-semibold leading-none tracking-[-0.04em]">{selectedCount}</div>
                          </CardContent>
                        </Card>
                        <Card className={PANEL_TILE_CLASS_NAME}>
                          <CardContent className="flex min-h-[112px] flex-col justify-between p-4">
                            <div className="flex items-center gap-2 text-sm text-[color:var(--muted)]">
                              <XCircle className="h-4 w-4" />
                              <span>Abgewählt</span>
                            </div>
                            <div className="text-[2.1rem] font-semibold leading-none tracking-[-0.04em]">{excludedCount}</div>
                          </CardContent>
                        </Card>
                        <Card className={PANEL_TILE_CLASS_NAME}>
                          <CardContent className="flex min-h-[112px] flex-col justify-between p-4">
                            <div className="flex items-center gap-2 text-sm text-[color:var(--muted)]">
                              <FileSpreadsheet className="h-4 w-4" />
                              <span>Import-Zeilen</span>
                            </div>
                            <div className="text-[2.1rem] font-semibold leading-none tracking-[-0.04em]">{csvRows.length}</div>
                          </CardContent>
                        </Card>
                        <Card className={PANEL_TILE_CLASS_NAME}>
                          <CardContent className="flex min-h-[112px] flex-col justify-between p-4">
                            <div className="flex items-center gap-2 text-sm text-[color:var(--muted)]">
                              <XCircle className="h-4 w-4" />
                              <span>Fehlerzeilen</span>
                            </div>
                            <div className="text-[2.1rem] font-semibold leading-none tracking-[-0.04em]">{invalidRowCount}</div>
                          </CardContent>
                        </Card>
                        <Card className={PANEL_TILE_CLASS_NAME}>
                          <CardContent className="flex min-h-[112px] flex-col justify-between p-4">
                            <div className="flex items-center gap-2 text-sm text-[color:var(--muted)]">
                              <CheckCircle2 className="h-4 w-4" />
                              <span>Warnungen</span>
                            </div>
                            <div className="text-[2.1rem] font-semibold leading-none tracking-[-0.04em]">{warningRowCount}</div>
                          </CardContent>
                        </Card>
                        <Card className={PANEL_TILE_CLASS_NAME}>
                          <CardContent className="flex min-h-[112px] flex-col justify-between p-4">
                            <div className="text-sm text-[color:var(--muted)]">Filtern</div>
                            <div className="relative">
                              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[color:var(--muted)]" />
                              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Karten filtern" className="pl-9" />
                            </div>
                          </CardContent>
                        </Card>
                      </div>
                        </>
                      )}
                    </CardContent>
                  </Card>
                </MotionDiv>

                {importMode === "text" ? (
                <MotionDiv initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 }}>
                  <Card className={PAGE_CARD_CLASS_NAME}>
                    <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                      <div>
                        <CardTitle>Import-Vorschau</CardTitle>
                        <CardDescription>Haken entfernen = Karte wird nicht importiert. Standardmäßig sind alle Karten ausgewählt.</CardDescription>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button variant="outline" onClick={() => setAllRows(true)}>Alle wählen</Button>
                        <Button variant="outline" onClick={() => setAllRows(false)}>Alle abwählen</Button>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="overflow-hidden rounded-[24px] border border-[color:var(--line)] bg-white/82">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="w-[80px]">Import</TableHead>
                              <TableHead className="w-[70px]">#</TableHead>
                              <TableHead>Vorderseite</TableHead>
                              <TableHead>Rückseite</TableHead>
                              <TableHead>Tags</TableHead>
                              <TableHead className="min-w-[220px]">Validierung</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {filteredRows.length === 0 ? (
                              <TableRow>
                                <TableCell colSpan={6} className="py-14 text-center text-[color:var(--muted)]">
                                  Noch keine Karten geladen. Lade eine CSV hoch oder füge Text ein, um hier die Vorschau zu sehen.
                                </TableCell>
                              </TableRow>
                            ) : (
                              filteredRows.map((row) => (
                                <TableRow
                                  key={row.tempId}
                                  className={`${!row.include ? "opacity-70" : ""} ${!row.isValid ? "bg-[color:var(--danger-soft)]" : row.issues.length ? "bg-[color:var(--surface2)]" : ""}`}
                                >
                                  <TableCell>
                                    <Checkbox
                                      checked={row.include}
                                      disabled={!row.isValid}
                                      onCheckedChange={(checked) => toggleRow(row.tempId, checked)}
                                    />
                                  </TableCell>
                                  <TableCell>{row.index}</TableCell>
                                  <TableCell className="max-w-[260px] whitespace-normal font-medium">{row.front || <span className="text-[color:var(--muted)]">—</span>}</TableCell>
                                  <TableCell className="max-w-[320px] whitespace-normal text-[color:var(--muted-strong)]">{row.back || <span className="text-[color:var(--muted)]">—</span>}</TableCell>
                                  <TableCell>
                                    <div className="flex flex-wrap gap-1">
                                      {row.tags.length > 0 ? row.tags.map((tag) => <Badge key={tag} variant="secondary">{tag}</Badge>) : <span className="text-[color:var(--muted)]">—</span>}
                                    </div>
                                  </TableCell>
                                  <TableCell>
                                    {row.issues.length ? (
                                      <div className="flex flex-wrap gap-1.5">
                                        {row.issues.map((issue) => (
                                          <Badge
                                            key={`${row.tempId}-${issue.message}`}
                                            variant="outline"
                                            className={issue.severity === "error" ? "border-[color:var(--danger-line)] text-[color:var(--accent-strong)]" : ""}
                                          >
                                            {issue.message}
                                          </Badge>
                                        ))}
                                      </div>
                                    ) : (
                                      <span className="text-[color:var(--muted)]">Keine Hinweise</span>
                                    )}
                                  </TableCell>
                                </TableRow>
                              ))
                            )}
                          </TableBody>
                        </Table>
                      </div>
                    </CardContent>
                  </Card>
                </MotionDiv>
                ) : null}
              </>
            ) : null}

            {activeView === "cards" ? (
              <>
                <MotionDiv initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.02 }}>
                  <Card className={PAGE_CARD_CLASS_NAME}>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-[1.65rem]">
                        <Plus className="h-6 w-6" />
                        Karte manuell anlegen
                      </CardTitle>
                      <CardDescription>
                        Praktisch für einzelne Ideen, spontane Begriffe oder auch Cloze-Sätze mit Syntax wie <code>{"{{c1::Canberra}}"}</code>.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid gap-4 md:grid-cols-2">
                        <div>
                          <div className="mb-2 text-sm font-medium text-[color:var(--muted-strong)]">Vorderseite</div>
                          <textarea value={newCardForm.front} onChange={(e) => setNewCardForm((prev) => ({ ...prev, front: e.target.value }))} className={TEXTAREA_CLASS_NAME} placeholder="z. B. Die Hauptstadt von Australien ist {{c1::Canberra}}." />
                          <div className="mt-2 text-xs text-[color:var(--muted)]">Cloze-Syntax: <code>{"{{c1::versteckter Text}}"}</code> oder mit Hinweis <code>{"{{c1::Text::Hinweis}}"}</code>.</div>
                        </div>
                        <div>
                          <div className="mb-2 text-sm font-medium text-[color:var(--muted-strong)]">Rückseite</div>
                          <textarea value={newCardForm.back} onChange={(e) => setNewCardForm((prev) => ({ ...prev, back: e.target.value }))} className={TEXTAREA_CLASS_NAME} placeholder="optionale Ergänzung oder Erklärung" />
                        </div>
                      </div>
                      <div className="grid gap-4 md:grid-cols-2">
                        <div>
                          <div className="mb-2 text-sm font-medium text-[color:var(--muted-strong)]">Tags</div>
                          <Input value={newCardForm.tags} onChange={(e) => setNewCardForm((prev) => ({ ...prev, tags: e.target.value }))} placeholder="z. B. geschichte, antike" />
                        </div>
                        <div>
                          <div className="mb-2 text-sm font-medium text-[color:var(--muted-strong)]">Notizen</div>
                          <Input value={newCardForm.notes} onChange={(e) => setNewCardForm((prev) => ({ ...prev, notes: e.target.value }))} placeholder="optionale Notiz" />
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button onClick={addManualCard}><Plus className="mr-2 h-4 w-4" />Karte hinzufügen</Button>
                        <Button variant="outline" onClick={() => navigateToView("import")}><Upload className="mr-2 h-4 w-4" />CSV-Import öffnen</Button>
                        <Button variant="outline" onClick={openImageOcclusionImport}>
                          <Layers3 className="mr-2 h-4 w-4" />
                          Image Occlusion öffnen
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </MotionDiv>

                {editingOcclusionSourceId ? (
                  <MotionDiv initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.03 }}>
                    {renderImageOcclusionEditorCard("cards")}
                  </MotionDiv>
                ) : null}

                <MotionDiv initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.035 }}>
                  <Card className={PAGE_CARD_CLASS_NAME}>
                    <CardHeader>
                      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                        <div>
                          <CardTitle className="flex items-center gap-2 text-[1.5rem]">
                            <Layers3 className="h-5 w-5" />
                            Image-Occlusion-Quellen
                          </CardTitle>
                          <CardDescription>
                            Gemeinsame Bildquelle, Masken und Modus werden hier als zusammengehöriger Satz gepflegt. Die erzeugten Karten bleiben trotzdem Teil der normalen Review-Queue.
                          </CardDescription>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div className={`${PANEL_TILE_CLASS_NAME} min-w-[150px] p-4`}>
                            <div className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
                              Quellen
                            </div>
                            <div className="mt-2 text-2xl font-semibold">{activeImageOcclusionSources.length}</div>
                          </div>
                          <div className={`${PANEL_TILE_CLASS_NAME} min-w-[150px] p-4`}>
                            <div className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
                              Generierte Karten
                            </div>
                            <div className="mt-2 text-2xl font-semibold">{imageOcclusionCardCount}</div>
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {activeImageOcclusionSources.length ? (
                        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                          {activeImageOcclusionSources.map((source) => {
                            const asset = imageAssetStore[source.assetId];
                            const linkedCards = (activeProject?.cards || []).filter(
                              (card) =>
                                isImageOcclusionCard(card) &&
                                card.imageOcclusion?.sourceId === source.id
                            );

                            return (
                              <Card key={source.id} className="rounded-[16px] border-[color:var(--border)] bg-[color:var(--surface)] shadow-none">
                                <CardContent className="space-y-3 p-4">
                                  <div className="overflow-hidden rounded-[14px] border border-[color:var(--border)] bg-[color:var(--surface2)]">
                                    {asset?.dataUrl ? (
                                      <img
                                        src={asset.dataUrl}
                                        alt={source.title || asset.name || "Image Occlusion"}
                                        className="aspect-[4/3] w-full object-cover"
                                      />
                                    ) : (
                                      <div className="flex aspect-[4/3] items-center justify-center text-sm text-[color:var(--muted)]">
                                        Asset fehlt
                                      </div>
                                    )}
                                  </div>

                                  <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                      <div className="font-semibold tracking-[-0.02em] text-[color:var(--text)]">
                                        {source.title || asset?.name || "Unbenannte Quelle"}
                                      </div>
                                      <div className="mt-1 text-sm text-[color:var(--muted)]">
                                        {IMAGE_OCCLUSION_MODES.find((mode) => mode.id === source.mode)?.label}
                                      </div>
                                    </div>
                                    <div className={INFO_PILL_CLASS_NAME}>{source.masks.length} Masken</div>
                                  </div>

                                  <div className="flex flex-wrap gap-1">
                                    <Badge variant="outline">Image Occlusion</Badge>
                                    <Badge variant="secondary">{linkedCards.length} Karten</Badge>
                                    {source.tags?.length
                                      ? source.tags.map((tag) => (
                                          <Badge key={`${source.id}-${tag}`} variant="secondary">
                                            {tag}
                                          </Badge>
                                        ))
                                      : null}
                                  </div>

                                  {source.categories?.length ? (
                                    <div className="flex flex-wrap gap-2">
                                      {source.categories.map((category) => {
                                        const maskStyle = getImageOcclusionMaskStyle(source, {
                                          categoryId: category.id,
                                        });
                                        return (
                                          <div
                                            key={category.id}
                                            className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold"
                                            style={{
                                              background: maskStyle.palette.chipBg,
                                              color: maskStyle.palette.chipText,
                                            }}
                                          >
                                            <span
                                              className="h-2.5 w-2.5 rounded-full"
                                              style={{ background: maskStyle.palette.stroke }}
                                            />
                                            {category.name}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  ) : null}

                                  {source.notes ? (
                                    <div className="text-sm text-[color:var(--muted-strong)]">{source.notes}</div>
                                  ) : null}

                                  <div className="flex flex-wrap gap-2">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => startEditingImageOcclusionSource(source.id)}
                                    >
                                      <Pencil className="mr-2 h-4 w-4" />
                                      Quelle bearbeiten
                                    </Button>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => deleteImageOcclusionSourceById(source.id)}
                                    >
                                      <Trash2 className="mr-2 h-4 w-4" />
                                      Quelle löschen
                                    </Button>
                                  </div>
                                </CardContent>
                              </Card>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="rounded-[16px] border border-dashed border-[color:var(--line-strong)] bg-[color:var(--surface2)] p-8 text-center">
                          <div className="text-lg font-semibold tracking-[-0.03em] text-[color:var(--text)]">
                            Noch keine Image-Occlusion-Quelle vorhanden
                          </div>
                          <div className="mx-auto mt-2 max-w-2xl text-sm leading-6 text-[color:var(--muted)]">
                            Erstelle im Importbereich ein Bild mit Masken. Danach lassen sich Quelle und alle zugehörigen Karten hier gesammelt pflegen.
                          </div>
                          <div className="mt-4">
                            <Button variant="outline" onClick={openImageOcclusionImport}>
                              <Upload className="mr-2 h-4 w-4" />
                              Image Occlusion starten
                            </Button>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </MotionDiv>

                {editingCardId ? (
                  <MotionDiv initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 }}>
                    <Card className={PAGE_CARD_CLASS_NAME}>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2"><Pencil className="h-5 w-5" />Karte bearbeiten</CardTitle>
                      <CardDescription>Inhalte, Tags, Notizen und bei Bedarf auch Cloze-Syntax der ausgewählten Karte anpassen.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {editingCardIsLeech ? (
                        <div className="rounded-[16px] border border-amber-300/70 bg-[color:var(--surface2)] p-4">
                          <div className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
                            Rewrite-Workflow
                          </div>
                          <div className="mt-2 text-sm leading-6 text-[color:var(--muted-strong)]">
                            Beim Speichern dieser Leech-Karte werden ihre Lapses auf `0` gesetzt, eine eventuelle Suspendierung aufgehoben und das Scheduling auf den Anfangszustand zurückgesetzt. Danach verlässt sie die Rewrite-Queue.
                          </div>
                        </div>
                      ) : null}

                      <div className="grid gap-4 md:grid-cols-2">
                        <div>
                          <div className="mb-2 text-sm font-medium text-[color:var(--muted-strong)]">Vorderseite</div>
                            <textarea value={editForm.front} onChange={(e) => setEditForm((prev) => ({ ...prev, front: e.target.value }))} className={TEXTAREA_CLASS_NAME} placeholder="z. B. Die Hauptstadt von Australien ist {{c1::Canberra}}." />
                            <div className="mt-2 text-xs text-[color:var(--muted)]">Cloze-Syntax bleibt erhalten, wenn du <code>{"{{c1::...}}"}</code> in der Vorderseite nutzt.</div>
                        </div>
                        <div>
                          <div className="mb-2 text-sm font-medium text-[color:var(--muted-strong)]">Rückseite</div>
                            <textarea value={editForm.back} onChange={(e) => setEditForm((prev) => ({ ...prev, back: e.target.value }))} className={TEXTAREA_CLASS_NAME} placeholder="optionale Ergänzung oder Erklärung" />
                        </div>
                      </div>
                        <div className="grid gap-4 md:grid-cols-2">
                          <div>
                            <div className="mb-2 text-sm font-medium text-[color:var(--muted-strong)]">Tags</div>
                            <Input value={editForm.tags} onChange={(e) => setEditForm((prev) => ({ ...prev, tags: e.target.value }))} placeholder="z. B. philosophie, stoizismus" />
                          </div>
                          <div>
                            <div className="mb-2 text-sm font-medium text-[color:var(--muted-strong)]">Notizen</div>
                            <Input value={editForm.notes} onChange={(e) => setEditForm((prev) => ({ ...prev, notes: e.target.value }))} placeholder="optionale Notiz" />
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button onClick={saveCardEdits}><Save className="mr-2 h-4 w-4" />Änderungen speichern</Button>
                          <Button variant="outline" onClick={() => setEditingCardId(null)}>Abbrechen</Button>
                        </div>
                      </CardContent>
                    </Card>
                  </MotionDiv>
                ) : null}

                <MotionDiv initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
                  <Card className={PAGE_CARD_CLASS_NAME}>
                    <CardHeader>
                      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                        <div>
                          <CardTitle className="flex items-center gap-2 text-[1.5rem]">
                            <Brain className="h-5 w-5" />
                            Rewrite-Queue
                          </CardTitle>
                          <CardDescription>
                            Alle Leech-Karten mit mindestens {LEECH_THRESHOLD} Fehlversuchen. Überarbeitete Karten werden beim Speichern zurückgesetzt und verlassen diese Queue automatisch.
                          </CardDescription>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div className={`${PANEL_TILE_CLASS_NAME} min-w-[150px] p-4`}>
                            <div className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
                              Aktive Leeches
                            </div>
                            <div className="mt-2 text-2xl font-semibold">{activeLeechCount}</div>
                          </div>
                          <div className={`${PANEL_TILE_CLASS_NAME} min-w-[150px] p-4`}>
                            <div className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
                              Suspendierte Leeches
                            </div>
                            <div className="mt-2 text-2xl font-semibold">{suspendedLeechCount}</div>
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {leechQueueCards.length ? (
                        <div className="grid gap-3 lg:grid-cols-2">
                          {leechQueueCards.map((card) => {
                            const isFocused = leechQueueFocusId === card.id;
                            return (
                              <div
                                key={card.id}
                                className={`rounded-[18px] border p-4 transition-all ${
                                  isFocused
                                    ? "border-[color:var(--accent)] bg-[color:var(--primary-bg)]"
                                    : "border-[color:var(--border)] bg-[color:var(--surface)]"
                                }`}
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap gap-2">
                                      <Badge variant="outline">Leech</Badge>
                                      <Badge variant="outline">{card.scheduling?.suspended ? "Suspendiert" : "Aktiv"}</Badge>
                                      <Badge variant="secondary" className="capitalize">{card.scheduling?.state}</Badge>
                                    </div>
                                    <div className="mt-3 whitespace-pre-wrap text-[1.05rem] font-medium tracking-[-0.02em] text-[color:var(--text)]">
                                      {renderCardFrontText(card, true)}
                                    </div>
                                  </div>
                                  <div className={`${PANEL_TILE_CLASS_NAME} min-w-[94px] px-3 py-2 text-right`}>
                                    <div className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-[color:var(--muted)]">
                                      Lapses
                                    </div>
                                    <div className="mt-1 text-xl font-semibold">{card.scheduling?.lapses ?? 0}</div>
                                  </div>
                                </div>

                                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                                  <div className={`${PANEL_TILE_CLASS_NAME} p-3`}>
                                    <div className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-[color:var(--muted)]">
                                      Fällig
                                    </div>
                                    <div className="mt-1 text-sm font-medium">{formatDate(card.scheduling?.dueDate)}</div>
                                  </div>
                                  <div className={`${PANEL_TILE_CLASS_NAME} p-3`}>
                                    <div className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-[color:var(--muted)]">
                                      Stabilität
                                    </div>
                                    <div className="mt-1 text-sm font-medium">{card.scheduling?.stability?.toFixed(2)}</div>
                                  </div>
                                  <div className={`${PANEL_TILE_CLASS_NAME} p-3`}>
                                    <div className="text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-[color:var(--muted)]">
                                      Schwierigkeit
                                    </div>
                                    <div className="mt-1 text-sm font-medium">{card.scheduling?.difficulty?.toFixed(2)}</div>
                                  </div>
                                </div>

                                <div className="mt-4 flex flex-wrap gap-2">
                                  <Button variant="outline" onClick={() => startEditing(card)}>
                                    <Pencil className="mr-2 h-4 w-4" />
                                    Überarbeiten
                                  </Button>
                                  <Button
                                    variant="outline"
                                    onClick={() => {
                                      setLeechQueueFocusId(card.id);
                                      setCardSuspended(card.id, !card.scheduling?.suspended);
                                    }}
                                  >
                                    {card.scheduling?.suspended ? "Reaktivieren" : "Suspendieren"}
                                  </Button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="rounded-[16px] border border-dashed border-[color:var(--line-strong)] bg-[color:var(--surface2)] p-8 text-center">
                          <div className="text-lg font-semibold tracking-[-0.03em] text-[color:var(--text)]">
                            Keine Leeches offen
                          </div>
                          <div className="mx-auto mt-2 max-w-2xl text-sm leading-6 text-[color:var(--muted)]">
                            Aktuell hat keine Karte den Leech-Schwellenwert erreicht. Problematische Karten tauchen hier automatisch auf, sobald sie {LEECH_THRESHOLD} Fehlversuche sammeln.
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </MotionDiv>

                <MotionDiv initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 }}>
                  <Card className={PAGE_CARD_CLASS_NAME}>
                    <CardHeader>
                      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        <div>
                          <CardTitle className="flex items-center gap-2"><Sparkles className="h-5 w-5" />Projektinhalt</CardTitle>
                          <CardDescription>Karten mit Bearbeiten-, Löschen- und Reset-Funktion sowie Suche, Statusfilter und Bulk-Aktionen.</CardDescription>
                        </div>
                        <div className="flex flex-col gap-2 lg:items-end">
                          <div className="relative min-w-[220px]">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[color:var(--muted)]" />
                            <Input value={cardSearch} onChange={(e) => setCardSearch(e.target.value)} placeholder="Im Projekt suchen" className="pl-9" />
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {[
                              ["all", "Alle"],
                              ["due", "Fällig"],
                              ["new", "Neu"],
                              ["learning", "Learning"],
                              ["review", "Review"],
                              ["image_occlusion", "Image Occlusion"],
                              ["leech", "Leeches"],
                              ["suspended", "Suspendiert"],
                            ].map(([value, label]) => (
                              <Button key={value} variant={cardFilter === value ? "default" : "outline"} onClick={() => setCardFilter(value)}>
                                <Filter className="mr-2 h-4 w-4" />{label}
                              </Button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className={`${PANEL_TILE_CLASS_NAME} mb-4 flex flex-wrap items-center justify-between gap-3 p-4 text-sm text-[color:var(--muted-strong)]`}>
                        <div>Angezeigt: {projectCardsFiltered.length} von {activeProject?.cards.length || 0} Karten</div>
                        <div>Markiert: {selectedCardIds.length}</div>
                      </div>

                      <div className="mb-4 flex flex-wrap gap-2">
                        <Button variant="outline" onClick={selectAllVisibleCards}>
                          <CheckSquare className="mr-2 h-4 w-4" />
                          Sichtbare wählen
                        </Button>
                        <Button variant="outline" onClick={clearVisibleSelection}>
                          <Square className="mr-2 h-4 w-4" />
                          Sichtbare abwählen
                        </Button>
                        <Button variant="outline" onClick={resetSelectedCards} disabled={selectedCardIds.length === 0}>
                          <RotateCcw className="mr-2 h-4 w-4" />
                          Markierte zurücksetzen
                        </Button>
                        <Button variant="outline" onClick={() => setSelectedCardsSuspended(true)} disabled={selectedCardIds.length === 0}>
                          Markierte suspendieren
                        </Button>
                        <Button variant="outline" onClick={() => setSelectedCardsSuspended(false)} disabled={selectedCardIds.length === 0}>
                          Markierte reaktivieren
                        </Button>
                        <Button variant="outline" onClick={deleteSelectedCards} disabled={selectedCardIds.length === 0}>
                          <Trash2 className="mr-2 h-4 w-4" />
                          Markierte löschen
                        </Button>
                      </div>

                      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                        {projectCardsFiltered.length ? (
                          projectCardsFiltered.map((card) => {
                            const isSelected = selectedCardIds.includes(card.id);
                            return (
                              <Card key={card.id} className={`rounded-[16px] shadow-none ${isSelected ? "border-[color:var(--accent)] bg-[color:var(--primary-bg)]" : "border-[color:var(--border)] bg-[color:var(--surface)]"}`}>
                                <CardContent className="space-y-3 p-4">
                                  <div className="flex items-start justify-between gap-3">
                                    <div className="flex min-w-0 flex-1 items-start gap-3">
                                      <Checkbox checked={isSelected} onCheckedChange={() => toggleCardSelection(card.id)} />
                                      <div className="min-w-0 flex-1">
                                        <div className="text-xs uppercase tracking-[0.14em] text-[color:var(--muted)]">
                                          {isImageOcclusionCard(card) ? "Image Occlusion" : isClozeCard(card) ? "Lückensatz" : "Vorderseite"}
                                        </div>
                                        <div className="mt-1 whitespace-pre-wrap font-medium">{renderCardFrontText(card)}</div>
                                      </div>
                                    </div>
                                    <div className="flex gap-1">
                                      <Button size="icon" variant="outline" className="h-8 w-8 rounded-[12px]" onClick={() => startEditing(card)}><Pencil className="h-4 w-4" /></Button>
                                      <Button size="icon" variant="outline" className="h-8 w-8 rounded-[12px]" onClick={() => resetCard(card.id)}><RotateCcw className="h-4 w-4" /></Button>
                                      <Button size="icon" variant="outline" className="h-8 w-8 rounded-[12px]" onClick={() => deleteCard(card.id)}><Trash2 className="h-4 w-4" /></Button>
                                    </div>
                                  </div>

                                  {!isClozeCard(card) || hasCardBackSupplement(card) ? (
                                    <div>
                                      <div className="text-xs uppercase tracking-[0.14em] text-[color:var(--muted)]">
                                        {isClozeCard(card) ? "Ergänzung" : "Rückseite"}
                                      </div>
                                      <div className="mt-1 whitespace-pre-wrap text-[color:var(--muted-strong)]">{renderCardAnswerText(card)}</div>
                                    </div>
                                  ) : null}

                                  {card.notes ? (
                                    <div>
                                      <div className="text-xs uppercase tracking-[0.14em] text-[color:var(--muted)]">Notiz</div>
                                      <div className="mt-1 text-sm text-[color:var(--muted-strong)]">{card.notes}</div>
                                    </div>
                                  ) : null}

                                  <div className="flex flex-wrap gap-1">
                                    {isImageOcclusionCard(card) ? <Badge variant="outline">Image Occlusion</Badge> : null}
                                    {isClozeCard(card) ? <Badge variant="outline">Cloze</Badge> : null}
                                    {card.tags?.length ? card.tags.map((tag) => <Badge key={tag} variant="secondary">{tag}</Badge>) : <Badge variant="outline">Ohne Tags</Badge>}
                                    {isCardDue(card) ? <Badge>Fällig</Badge> : null}
                                    {isLeechCard(card) ? <Badge variant="outline">Leech</Badge> : null}
                                    {card.scheduling?.suspended ? <Badge variant="outline">Suspendiert</Badge> : null}
                                    {isSelected ? <Badge variant="outline">Markiert</Badge> : null}
                                  </div>

                                  <div className="flex flex-wrap gap-2">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => setCardSuspended(card.id, !card.scheduling?.suspended)}
                                    >
                                      {card.scheduling?.suspended ? "Reaktivieren" : "Suspendieren"}
                                    </Button>
                                    {isImageOcclusionCard(card) ? (
                                      <Button variant="outline" size="sm" onClick={() => startEditing(card)}>
                                        Quelle bearbeiten
                                      </Button>
                                    ) : null}
                                    {isLeechCard(card) ? (
                                      <Button variant="outline" size="sm" onClick={() => startEditing(card)}>
                                        Überarbeiten
                                      </Button>
                                    ) : null}
                                  </div>

                                  <div className={`${PANEL_TILE_CLASS_NAME} p-3 text-sm text-[color:var(--muted-strong)]`}>
                                    <div>Fällig am: {formatDate(card.scheduling?.dueDate)}</div>
                                    <div className="mt-1">Stabilität: {card.scheduling?.stability?.toFixed(2)}</div>
                                    <div>Schwierigkeit: {card.scheduling?.difficulty?.toFixed(2)}</div>
                                    <div>Retrievability: {Math.round((card.scheduling?.retrievability ?? 0) * 100)}%</div>
                                    <div>Status: {card.scheduling?.state}</div>
                                    <div>Lapses: {card.scheduling?.lapses ?? 0}</div>
                                  </div>
                                </CardContent>
                              </Card>
                            );
                          })
                        ) : (
                          <div className="col-span-full rounded-[16px] border border-dashed border-[color:var(--line-strong)] bg-[color:var(--surface2)] p-10 text-center text-[color:var(--muted)]">
                            Für den aktuellen Filter wurden keine Karten gefunden.
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </MotionDiv>
              </>
            ) : null}
          </div>
        </div>

      </div>

      {isViewHelpOpen ? (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[color:var(--overlay)] p-4 backdrop-blur-xl"
          onClick={() => setIsViewHelpOpen(false)}
        >
          <MotionDiv
            initial={{ opacity: 0, y: 12, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.18 }}
            className="w-full max-w-[1040px]"
            onClick={(event) => event.stopPropagation()}
          >
            <Card className="overflow-hidden border-[color:var(--border)] bg-[color:var(--panel-floating)] shadow-[var(--surface-shadow-strong)]">
              <CardHeader className="border-b border-[color:var(--border)] bg-[color:var(--panel-floating-soft)]">
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div>
                    <div className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
                      Seitenhilfe
                    </div>
                    <CardTitle className="mt-2 text-[1.8rem] tracking-[-0.04em]">
                      {activeViewHelp.title}
                    </CardTitle>
                    <CardDescription className="mt-2 max-w-2xl text-sm leading-6 text-[color:var(--muted-strong)]">
                      {activeViewHelp.description}
                    </CardDescription>
                  </div>
                  <Button variant="outline" onClick={() => setIsViewHelpOpen(false)}>
                    <XCircle className="mr-2 h-4 w-4" />
                    Schließen
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-5 md:p-6">
                <div className={`${PANEL_TILE_CLASS_NAME} mb-4 rounded-[16px] p-4 md:p-5`}>
                  <div className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
                    Was du hier tun kannst
                  </div>
                  <div className="mt-2 max-w-3xl text-sm leading-7 text-[color:var(--muted-strong)]">
                    Diese Hilfe erklärt nicht nur die sichtbaren Blöcke der Seite, sondern auch ihren Zweck im gesamten Arbeitsfluss: was du hier prüfst, veränderst und wie der Bereich mit den anderen Ansichten zusammenspielt.
                  </div>
                </div>

                <ScrollArea className="max-h-[68vh] pr-3 md:pr-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    {activeViewHelp.features.map((feature) => (
                      <div
                        key={feature.title}
                        className={`${PANEL_TILE_CLASS_NAME} rounded-[16px] p-4 md:p-5`}
                      >
                        <div className="text-base font-semibold tracking-[-0.03em] text-[color:var(--text)]">
                          {feature.title}
                        </div>
                        <div className="mt-2 text-sm leading-7 text-[color:var(--muted-strong)]">
                          {feature.description}
                        </div>
                        {feature.details?.length ? (
                          <div className="mt-4 space-y-2">
                            {feature.details.map((detail) => (
                              <div
                                key={detail}
                                className="flex items-start gap-2 text-sm leading-6 text-[color:var(--muted-strong)]"
                              >
                                <span className="mt-[0.45rem] h-1.5 w-1.5 shrink-0 rounded-full bg-[color:var(--accent-strong)]" />
                                <span>{detail}</span>
                              </div>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </MotionDiv>
        </div>
      ) : null}

      {isFocusModeOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[color:var(--overlay)] p-4 backdrop-blur-2xl"
          onClick={closeFocusMode}
        >
          <MotionDiv
            initial={{ opacity: 0, scale: 0.98, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className={`w-full ${isZenMode ? "max-w-[1040px]" : "max-w-[1180px]"}`}
            onClick={(event) => event.stopPropagation()}
          >
            <Card className="overflow-hidden border-[color:var(--border)] bg-[color:var(--panel-floating)] shadow-[var(--surface-shadow-strong)]">
              <div className={`border-b border-[color:var(--border)] ${isZenMode ? "bg-[color:var(--panel-floating-soft)] px-4 py-3 md:px-5" : "bg-[color:var(--panel-floating-soft)] px-5 py-4 md:px-7"}`}>
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="secondary" className="px-3 py-1">{activeProject?.name || "Kein Projekt"}</Badge>
                      <Badge variant="outline" className="px-3 py-1">
                        {isZenMode ? `${practiceQueue.length} offen` : `${sessionReviews} / ${sessionTotal || 0}`}
                      </Badge>
                    </div>
                    <div className={`${isZenMode ? "mt-2 text-[1.35rem]" : "mt-3 text-[1.6rem]"} font-semibold tracking-[-0.04em]`}>
                      Fokusmodus
                    </div>
                    {!isZenMode ? (
                      <div className="text-sm text-[color:var(--muted)]">
                        Escape schließt das Fenster. Die Session läuft genau hier weiter.
                      </div>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="outline"
                      onClick={() => {
                        if (isZenMode) {
                          setIsZenMode(false);
                          setShowFocusSidebar(true);
                          return;
                        }
                        setIsZenMode(true);
                        setShowFocusSidebar(false);
                      }}
                    >
                      <Target className="mr-2 h-4 w-4" />
                      {isZenMode ? "Mehr Kontext" : "Zen an"}
                    </Button>
                    {!isZenMode ? (
                      <Button
                        variant="outline"
                        onClick={() => setShowFocusSidebar((prev) => !prev)}
                      >
                        <BarChart3 className="mr-2 h-4 w-4" />
                        {showFocusSidebar ? "Details ausblenden" : "Details einblenden"}
                      </Button>
                    ) : null}
                    <Button variant="outline" onClick={closeFocusMode}>
                      <XCircle className="mr-2 h-4 w-4" />
                      Schließen
                    </Button>
                  </div>
                </div>
              </div>

              <div className="bg-[color:var(--panel-floating)] p-5 md:p-7">
                {reviewNotice ? (
                  <div className="mb-4 rounded-[16px] border border-amber-300/70 bg-[color:var(--surface2)] p-4">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                      <div>
                        <div className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
                          Leech erkannt
                        </div>
                        <div className="mt-2 text-base font-semibold text-[color:var(--text)]">
                          Diese Karte hat {LEECH_THRESHOLD} Fehlversuche erreicht.
                        </div>
                        <div className="mt-1 text-sm text-[color:var(--muted)]">
                          {renderCardFrontText({ front: reviewNotice.front }, true)}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="outline"
                          onClick={() => setCardSuspended(reviewNotice.cardId, true)}
                        >
                          Jetzt suspendieren
                        </Button>
                        <Button variant="outline" onClick={() => openLeechQueue(reviewNotice.cardId)}>
                          Zur Rewrite-Queue
                        </Button>
                        <Button variant="secondary" onClick={() => setReviewNotice(null)}>
                          Später
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : null}

                {currentPracticeCard ? (
                  <div
                    className={
                      isZenMode
                        ? "mx-auto max-w-[980px]"
                        : showFocusSidebar
                          ? "grid gap-6 xl:grid-cols-[minmax(0,1fr)_252px]"
                          : "mx-auto max-w-[920px]"
                    }
                  >
                    <div className="space-y-4">
                      <div className={`rounded-[18px] border p-4 md:p-6 ${isZenMode ? "border-[color:var(--border)] bg-[color:var(--surface2)] shadow-none" : "border-[color:var(--border)] bg-[color:var(--surface2)] shadow-none"}`}>
                        <div className="mb-5 flex flex-wrap items-start justify-end gap-3">
                          {currentPracticeGroupMeta ? (
                            <div className={INFO_PILL_CLASS_NAME}>
                              {currentPracticeGroupMeta.position} / {currentPracticeGroupMeta.total} aus diesem Bild
                            </div>
                          ) : null}
                          <div className={INFO_PILL_CLASS_NAME}>
                            {isZenMode ? `${sessionReviews} erledigt` : `${practiceQueue.length} offen`}
                          </div>
                        </div>

                        {hintedImageOcclusionCardId === currentPracticeCard.id && !showAnswer ? (
                          <div className="mb-5 rounded-[14px] border border-dashed border-[color:var(--accent)] bg-[color:var(--primary-bg)] px-4 py-3 text-sm text-[color:var(--muted-strong)]">
                            Erste Hilfe aktiviert: Die Zielmaske zeigt jetzt nur noch eine leichte Kontur.
                          </div>
                        ) : null}

                        <MotionDiv
                          key={`focus-${currentPracticeCard.id}-${showAnswer ? "answer" : "front"}`}
                          initial={{ opacity: 0, y: 14, scale: 0.986 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          transition={{ duration: 0.2 }}
                          className="space-y-4"
                        >
                          {isImageOcclusionCard(currentPracticeCard) && currentPracticeImageOcclusionMeta && currentPracticeImageAsset ? (
                            <>
                              <div className={`mx-auto rounded-[18px] border border-[color:var(--border)] bg-[color:var(--surface)] px-5 py-5 shadow-[0_8px_24px_rgba(15,23,42,0.06)] transition-all duration-200 ${isZenMode ? "max-w-[62rem]" : "max-w-[56rem]"}`}>
                                <div className="mb-5 text-xs uppercase tracking-[0.2em] text-[color:var(--muted)]">
                                  Image Occlusion
                                </div>
                                <ImageOcclusionReviewFigure
                                  asset={currentPracticeImageAsset}
                                  source={currentPracticeImageOcclusionMeta.source}
                                  mask={currentPracticeImageOcclusionMeta.mask}
                                  revealed={showAnswer}
                                  hinted={hintedImageOcclusionCardId === currentPracticeCard.id && !showAnswer}
                                />
                              </div>

                              {showAnswer ? (
                                <div className={`mx-auto rounded-[32px] border border-[#b7d9c2] bg-[linear-gradient(180deg,#f4fbf5_0%,#edf8ef_100%)] px-7 py-7 shadow-[0_28px_58px_rgba(47,114,70,0.14),inset_0_1px_0_rgba(255,255,255,0.92)] md:px-9 ${isZenMode ? "max-w-[58rem] md:py-9" : "max-w-4xl md:py-8"}`}>
                                  <div className="mb-3 text-xs uppercase tracking-[0.2em] text-[#2f7246]">
                                    Antwort
                                  </div>
                                  <div className={`${isZenMode ? "text-[1.2rem] leading-8 md:text-[1.52rem] md:leading-10" : "text-lg leading-8 md:text-[1.28rem] md:leading-9"} font-semibold text-[#365648]`}>
                                    {currentPracticeImageOcclusionMeta.mask.label}
                                  </div>
                                  {currentPracticeMaskStyle?.category ? (
                                    <div className="mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold"
                                      style={{
                                        background: currentPracticeMaskStyle.palette.chipBg,
                                        color: currentPracticeMaskStyle.palette.chipText,
                                      }}
                                    >
                                      <span
                                        className="h-2.5 w-2.5 rounded-full"
                                        style={{ background: currentPracticeMaskStyle.palette.stroke }}
                                      />
                                      {currentPracticeMaskStyle.category.name}
                                    </div>
                                  ) : null}
                                  {currentPracticeImageOcclusionMeta.mask.hint ? (
                                    <div className="mt-3 text-sm leading-7 text-[#557463] md:text-base">
                                      Hinweis: {currentPracticeImageOcclusionMeta.mask.hint}
                                    </div>
                                  ) : null}
                                  {currentPracticeCard.tags?.length && !isZenMode ? (
                                    <div className="mt-4 flex flex-wrap gap-2">
                                      {currentPracticeCard.tags.map((tag) => <Badge key={tag} variant="secondary">{tag}</Badge>)}
                                    </div>
                                  ) : null}
                                </div>
                              ) : null}
                            </>
                          ) : (
                            <>
                              <div className={`mx-auto rounded-[18px] border border-[color:var(--border)] bg-[color:var(--surface)] px-6 shadow-[0_8px_24px_rgba(15,23,42,0.06)] transition-all duration-200 md:px-10 ${showAnswer ? isZenMode ? "max-w-[42rem] py-8 md:py-10" : "max-w-[32rem] py-8 md:py-10" : isZenMode ? "max-w-[54rem] py-12 md:py-16" : "max-w-3xl py-10 md:py-14"}`}>
                                <div className="mb-5 text-xs uppercase tracking-[0.2em] text-[color:var(--muted)]">
                                  {isClozeCard(currentPracticeCard) ? "Lückensatz" : "Vorderseite"}
                                </div>
                                <div className={`whitespace-pre-wrap text-center font-semibold leading-[1.14] tracking-[-0.06em] text-[color:var(--text)] transition-all duration-200 ${showAnswer ? isZenMode ? "text-[1.8rem] md:text-[2.5rem]" : "text-[1.7rem] md:text-[2.2rem]" : isZenMode ? "text-[2.4rem] md:text-[3.7rem]" : "text-[2.2rem] md:text-[3.3rem]"}`}>
                                  {renderCardFrontText(currentPracticeCard, showAnswer)}
                                </div>
                              </div>

                              {showAnswer && (!isClozeCard(currentPracticeCard) || hasCardBackSupplement(currentPracticeCard)) ? (
                                <div className={`mx-auto rounded-[32px] border border-[#b7d9c2] bg-[linear-gradient(180deg,#f4fbf5_0%,#edf8ef_100%)] px-7 py-7 shadow-[0_28px_58px_rgba(47,114,70,0.14),inset_0_1px_0_rgba(255,255,255,0.92)] md:px-9 ${isZenMode ? "max-w-[58rem] md:py-9" : "max-w-4xl md:py-8"}`}>
                                  <div className="mb-3 text-xs uppercase tracking-[0.2em] text-[#2f7246]">
                                    {isClozeCard(currentPracticeCard) ? "Ergänzung" : "Rückseite"}
                                  </div>
                                  <div className={`whitespace-pre-wrap text-[#365648] ${isZenMode ? "text-[1.12rem] leading-8 md:text-[1.45rem] md:leading-10" : "text-lg leading-8 md:text-[1.28rem] md:leading-9"}`}>
                                    {renderCardAnswerText(currentPracticeCard)}
                                  </div>
                                  {currentPracticeCard.tags?.length && !isZenMode ? (
                                    <div className="mt-4 flex flex-wrap gap-2">
                                      {currentPracticeCard.tags.map((tag) => <Badge key={tag} variant="secondary">{tag}</Badge>)}
                                    </div>
                                  ) : null}
                                </div>
                              ) : null}
                            </>
                          )}
                        </MotionDiv>
                      </div>

                      {!showAnswer ? (
                        <div className="rounded-[16px] border border-[color:var(--border)] bg-[color:var(--surface)] p-4 shadow-none">
                          <div className="mb-3 text-center text-[0.76rem] font-semibold uppercase tracking-[0.18em] text-[color:var(--muted)]">
                            Aufdecken
                          </div>
                          <div className="flex justify-center">
                            <Button onClick={revealCurrentPracticeCard}>
                              <Brain className="mr-2 h-4 w-4" />
                              Antwort anzeigen
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className={`rounded-[18px] border border-[color:var(--border)] bg-[color:var(--surface2)] shadow-none ${isZenMode ? "p-5 md:p-6" : "p-4 md:p-5"}`}>
                          <div className="grid gap-3 md:grid-cols-4">
                            {focusRatingOptions.map((option) => (
                              <button
                                key={option.id}
                                type="button"
                                onClick={() => rateCurrentPracticeCard(option.id)}
                                className={`grid min-w-0 overflow-hidden rounded-[26px] border px-4 py-4 text-left transition-all duration-150 hover:-translate-y-0.5 ${isZenMode ? "min-h-[132px]" : "min-h-[124px]"} ${option.className}`}
                                style={{ gridTemplateRows: "auto auto 1fr" }}
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0 flex-1 text-[1.08rem] font-semibold tracking-[-0.03em]">{option.label}</div>
                                  <div className="rounded-full border border-black/5 bg-white/86 px-2 py-1 text-center text-[0.68rem] font-semibold uppercase tracking-[0.14em] text-current">
                                    {option.shortcut}
                                  </div>
                                </div>
                                <div className="mt-2 truncate text-[0.95rem] leading-5 opacity-80">
                                  {option.hint}
                                </div>
                                <div className="mt-4 self-end text-sm font-medium opacity-85">
                                  {getRatingPreview(currentPracticeCard, option.id)}
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {showFocusSidebar ? (
                      <div className="space-y-3 opacity-75">
                        <div className={`${PANEL_TILE_CLASS_NAME} p-4`}>
                          <div className="mb-2 flex items-center justify-between text-sm text-[color:var(--muted-strong)]">
                            <span>Tagesfortschritt</span>
                            <span>{sessionReviews} / {sessionTotal || 0}</span>
                          </div>
                          <div className="h-3 overflow-hidden rounded-full bg-[color:var(--track)]">
                            <div
                              className="h-full rounded-full bg-[linear-gradient(90deg,var(--accent)_0%,var(--accent-strong)_100%)] transition-all"
                              style={{ width: `${sessionProgress}%` }}
                            />
                          </div>
                        </div>

                        <div className={`${PANEL_TILE_CLASS_NAME} p-4`}>
                          <div className="mb-2 text-sm font-medium text-[color:var(--muted-strong)]">Kurzbefehle</div>
                          <div className="space-y-2 text-sm text-[color:var(--muted)]">
                            <div><span className="font-medium text-[color:var(--muted-strong)]">Leertaste / Enter</span> Antwort zeigen</div>
                            <div><span className="font-medium text-[color:var(--muted-strong)]">1 / A</span> Nochmal</div>
                            <div><span className="font-medium text-[color:var(--muted-strong)]">2 / S</span> Schwer</div>
                            <div><span className="font-medium text-[color:var(--muted-strong)]">3 / D</span> Gut</div>
                            <div><span className="font-medium text-[color:var(--muted-strong)]">4 / F</span> Einfach</div>
                            <div><span className="font-medium text-[color:var(--muted-strong)]">Esc</span> Fokus schließen</div>
                          </div>
                        </div>

                        {renderSchedulerTransparencyPanel(currentPracticeCard, "grid")}

                        <div className="flex">
                          <Button variant="outline" onClick={closeFocusMode} className="w-full justify-center">
                            Später weiter
                          </Button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <div className="mx-auto max-w-4xl rounded-[18px] border border-[color:var(--border)] bg-[color:var(--surface2)] p-8 text-center shadow-none md:p-10">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-[color:var(--border)] bg-[color:var(--surface)] shadow-none">
                      <CheckCircle2 className="h-8 w-8 text-[color:var(--accent-strong)]" />
                    </div>
                    <div className="mt-5 text-[1.7rem] font-semibold tracking-[-0.05em]">{learnEmptyTitle}</div>
                    <div className="mx-auto mt-2 max-w-2xl text-sm text-[color:var(--muted)]">
                      {learnEmptyDescription}
                    </div>
                    <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                      {sessionCompletionItems.map((item) => (
                        <div
                          key={item.label}
                          className="rounded-[12px] border border-[color:var(--border)] bg-[color:var(--surface)] p-4 text-left shadow-none"
                        >
                          <div className="text-[0.72rem] font-semibold uppercase tracking-[0.16em] text-[color:var(--muted)]">
                            {item.label}
                          </div>
                          <div className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-[color:var(--text)]">
                            {item.value}
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-6 flex flex-wrap justify-center gap-2">
                      <Button onClick={closeFocusMode}>Schließen</Button>
                      <Button variant="outline" onClick={() => navigateToView("overview")}>
                        <BarChart3 className="mr-2 h-4 w-4" />
                        Zur Übersicht
                      </Button>
                      <Button variant="outline" onClick={() => navigateToView("import")}>
                        <Upload className="mr-2 h-4 w-4" />
                        Zum Import
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </Card>
          </MotionDiv>
        </div>
      ) : null}
    </div>
  );
}
