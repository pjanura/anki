import {
  ACTIVE_KEY,
  DAILY_LIMIT,
  DAILY_LIMIT_KEY,
  DEFAULT_DIFFICULTY,
  DEFAULT_STABILITY,
  DESIRED_RETENTION,
  IMAGE_OCCLUSION_CATEGORY_PALETTE,
  IMAGE_OCCLUSION_CARD_TYPE,
  LEECH_THRESHOLD,
  STORAGE_KEY,
} from "./constants";

export function uid() {
  return Math.random().toString(36).slice(2, 10);
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function startOfToday() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
}

export function addDays(baseDate, days) {
  const date = new Date(baseDate);
  date.setDate(date.getDate() + days);
  date.setHours(0, 0, 0, 0);
  return date;
}

export function addMinutes(baseDate, minutes) {
  return new Date(new Date(baseDate).getTime() + minutes * 60 * 1000);
}

export function daysBetween(fromDate, toDate) {
  const diffMs = new Date(toDate).getTime() - new Date(fromDate).getTime();
  return Math.max(0, diffMs / (1000 * 60 * 60 * 24));
}

export function formatDate(dateInput) {
  if (!dateInput) return "—";
  const date = new Date(dateInput);
  return new Intl.DateTimeFormat("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

export function formatNextReviewLabel(nextDueDate, intervalDays) {
  const diffMinutes = Math.max(0, Math.round((new Date(nextDueDate).getTime() - Date.now()) / 60000));
  if (intervalDays === 0) {
    if (diffMinutes <= 1) return "gleich";
    if (diffMinutes < 60) return `in ${diffMinutes} Min`;
    const hours = Math.round(diffMinutes / 60);
    return `in ${hours} Std`;
  }
  if (intervalDays === 1) return "morgen";
  return `in ${intervalDays} Tagen`;
}

function formatForecastBucketLabel(offset) {
  if (offset === 0) return "Heute";
  if (offset === 1) return "Morgen";
  return `Tag ${offset + 1}`;
}

export function getRetrievability(stability, elapsedDays) {
  const safeStability = Math.max(0.1, stability || DEFAULT_STABILITY);
  const safeElapsed = Math.max(0, elapsedDays || 0);
  return Math.pow(DESIRED_RETENTION, safeElapsed / safeStability);
}

function getInitialStability(rating) {
  const map = {
    again: 0.15,
    hard: 1.2,
    good: 3,
    easy: 5,
  };
  return map[rating] ?? 1;
}

function getNextDifficulty(currentDifficulty, rating) {
  const deltaMap = {
    again: 0.6,
    hard: 0.25,
    good: -0.1,
    easy: -0.35,
  };
  const driftToCenter = (DEFAULT_DIFFICULTY - currentDifficulty) * 0.08;
  return clamp(currentDifficulty + (deltaMap[rating] ?? 0) + driftToCenter, 1, 10);
}

function buildSuccessStability({ stability, difficulty, retrievability, rating }) {
  const gradeFactor = {
    hard: 0.8,
    good: 1.15,
    easy: 1.45,
  }[rating] ?? 1;

  const difficultyFactor = (11 - difficulty) / 6;
  const forgettingFactor = 1 + (1 - retrievability) * 1.6;
  const dampener = Math.pow(Math.max(1, stability), -0.12);

  return stability * (1 + gradeFactor * difficultyFactor * forgettingFactor * dampener);
}

function getElapsedDaysForCard(card) {
  const lastReference = card?.scheduling?.lastReviewedAt || card?.createdAt || startOfToday().toISOString();
  return daysBetween(lastReference, new Date());
}

export function normalizeCard(card) {
  const scheduling = card?.scheduling || {};
  const stability = clamp(
    Number(scheduling.stability ?? Math.max(DEFAULT_STABILITY, scheduling.interval || DEFAULT_STABILITY)),
    0.1,
    36500
  );
  const difficulty = clamp(Number(scheduling.difficulty ?? DEFAULT_DIFFICULTY), 1, 10);
  const elapsedDays = getElapsedDaysForCard({ ...card, scheduling: { ...scheduling, stability } });
  const retrievability = clamp(
    Number((scheduling.retrievability ?? getRetrievability(stability, elapsedDays)).toFixed(3)),
    0,
    1
  );

  return {
    ...card,
    type: card?.type === IMAGE_OCCLUSION_CARD_TYPE ? IMAGE_OCCLUSION_CARD_TYPE : "basic",
    imageOcclusion:
      card?.type === IMAGE_OCCLUSION_CARD_TYPE && card?.imageOcclusion
        ? {
            sourceId: String(card.imageOcclusion.sourceId || ""),
            maskId: String(card.imageOcclusion.maskId || ""),
          }
        : null,
    scheduling: {
      interval: scheduling.interval ?? 0,
      ease: scheduling.ease ?? 2.5,
      repetitions: scheduling.repetitions ?? 0,
      dueDate: scheduling.dueDate ?? startOfToday().toISOString(),
      suspended: scheduling.suspended ?? false,
      lastReviewedAt: scheduling.lastReviewedAt ?? null,
      state: scheduling.state ?? (scheduling.repetitions > 0 ? "review" : "new"),
      lapses: scheduling.lapses ?? 0,
      difficulty,
      stability,
      retrievability,
    },
  };
}

export function normalizeProject(project) {
  return {
    ...project,
    imageOcclusionSources: Array.isArray(project?.imageOcclusionSources)
      ? project.imageOcclusionSources.map((source) => {
          const categories = (Array.isArray(source?.categories)
            ? source.categories.map((category) => ({
                id: String(category?.id || uid()),
                name: String(category?.name || ""),
                colorToken:
                  IMAGE_OCCLUSION_CATEGORY_PALETTE.some((entry) => entry.id === category?.colorToken)
                    ? category.colorToken
                    : IMAGE_OCCLUSION_CATEGORY_PALETTE[0].id,
              }))
            : []).filter((category) => category.name);
          const categoryIds = new Set(categories.map((category) => category.id));

          return {
            id: String(source?.id || uid()),
            assetId: String(source?.assetId || ""),
            title: String(source?.title || ""),
            mode: source?.mode === "hide_all_show_one" ? "hide_all_show_one" : "hide_one_show_all",
            tags: Array.isArray(source?.tags)
              ? source.tags.map((tag) => String(tag || "").trim()).filter(Boolean)
              : [],
            notes: String(source?.notes || ""),
            categories,
            masks: Array.isArray(source?.masks)
              ? source.masks.map((mask) => {
                  const shape = mask?.shape === "polygon" ? "polygon" : "rect";
                  return {
                    id: String(mask?.id || uid()),
                    shape,
                    x: clamp(Number(mask?.x || 0), 0, 1),
                    y: clamp(Number(mask?.y || 0), 0, 1),
                    w: clamp(Number(mask?.w || 0), 0, 1),
                    h: clamp(Number(mask?.h || 0), 0, 1),
                    points:
                      shape === "polygon" && Array.isArray(mask?.points)
                        ? mask.points
                            .map((point) => ({
                              x: clamp(Number(point?.x || 0), 0, 1),
                              y: clamp(Number(point?.y || 0), 0, 1),
                            }))
                            .filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y))
                        : [],
                    label: String(mask?.label || ""),
                    hint: String(mask?.hint || ""),
                    categoryId:
                      mask?.categoryId && categoryIds.has(String(mask.categoryId))
                        ? String(mask.categoryId)
                        : null,
                  };
                })
              : [],
            createdAt: source?.createdAt || new Date().toISOString(),
            updatedAt: source?.updatedAt || source?.createdAt || new Date().toISOString(),
          };
        })
      : [],
    cards: (project.cards || []).map(normalizeCard),
  };
}

export function getResetScheduling() {
  return {
    interval: 0,
    ease: 2.5,
    repetitions: 0,
    dueDate: startOfToday().toISOString(),
    suspended: false,
    lastReviewedAt: null,
    state: "new",
    lapses: 0,
    difficulty: DEFAULT_DIFFICULTY,
    stability: DEFAULT_STABILITY,
    retrievability: 1,
  };
}

export function emptyProject(name) {
  return {
    id: uid(),
    name,
    createdAt: new Date().toISOString(),
    cards: [],
  };
}

export function getInitialData() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const active = localStorage.getItem(ACTIVE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const normalized = parsed.map(normalizeProject);
        const activeProject = normalized.find((project) => project.id === active) ?? normalized[0];
        return {
          projects: normalized,
          activeProjectId: activeProject.id,
          activeProjectName: activeProject.name,
        };
      }
    }
  } catch {
    // Ignore localStorage parsing errors
  }

  const starter = emptyProject("Mein erstes Projekt");
  return {
    projects: [starter],
    activeProjectId: starter.id,
    activeProjectName: starter.name,
  };
}

export function createNewCard({ front, back, tags, notes }) {
  return normalizeCard({
    id: uid(),
    type: "basic",
    front: front.trim(),
    back: back.trim(),
    tags: tags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean),
    notes: notes.trim(),
    createdAt: new Date().toISOString(),
    source: "Manuell erstellt",
    scheduling: getResetScheduling(),
  });
}

export function getInitialDailyReviewLimit() {
  if (typeof window === "undefined") return DAILY_LIMIT;

  const storedLimit = Number(window.localStorage.getItem(DAILY_LIMIT_KEY));
  if (Number.isFinite(storedLimit) && storedLimit >= 1) {
    return Math.round(storedLimit);
  }

  return DAILY_LIMIT;
}

export function isCardDue(card) {
  if (!card || card.scheduling?.suspended) return false;
  const dueDate = card.scheduling?.dueDate ? new Date(card.scheduling.dueDate) : startOfToday();
  return dueDate <= new Date();
}

export function getDueCards(cards) {
  return [...(cards || [])]
    .map(normalizeCard)
    .filter(isCardDue)
    .sort((a, b) => {
      const aDate = new Date(a.scheduling?.dueDate || 0).getTime();
      const bDate = new Date(b.scheduling?.dueDate || 0).getTime();
      return aDate - bDate;
    });
}

export function getDailyQueue(cards, limit = DAILY_LIMIT) {
  return getDueCards(cards).slice(0, limit);
}

export function getBacklogCount(cards, limit = DAILY_LIMIT) {
  return Math.max(0, getDueCards(cards).length - limit);
}

export function isLeechCard(card, threshold = LEECH_THRESHOLD) {
  const normalized = normalizeCard(card);
  return (normalized.scheduling?.lapses ?? 0) >= threshold;
}

export function getForecastBuckets(cards, days = 7) {
  const normalized = (cards || []).map(normalizeCard).filter((card) => !card.scheduling?.suspended);
  const todayStart = startOfToday();
  const tomorrowStart = addDays(todayStart, 1);
  const buckets = Array.from({ length: days }, (_, offset) => {
    const date = addDays(todayStart, offset);
    return {
      offset,
      label: formatForecastBucketLabel(offset),
      dateLabel: formatDate(date),
      count: 0,
      overdue: 0,
    };
  });

  normalized.forEach((card) => {
    const dueDate = new Date(card.scheduling?.dueDate || todayStart);
    if (Number.isNaN(dueDate.getTime())) return;

    if (dueDate < tomorrowStart) {
      buckets[0].count += 1;
      if (dueDate < todayStart) {
        buckets[0].overdue += 1;
      }
      return;
    }

    const offset = Math.floor(daysBetween(todayStart, dueDate));
    if (offset >= 1 && offset < days) {
      buckets[offset].count += 1;
    }
  });

  return buckets;
}

export function getProjectStats(cards, dailyLimit = DAILY_LIMIT) {
  const normalized = (cards || []).map(normalizeCard);
  const dueCards = normalized.filter(isCardDue);
  const learningCards = normalized.filter((card) => card.scheduling.state === "learning");
  const reviewCards = normalized.filter((card) => card.scheduling.state === "review");
  const newCards = normalized.filter((card) => card.scheduling.state === "new");
  const leechCards = normalized.filter((card) => isLeechCard(card));
  const suspendedCards = normalized.filter((card) => card.scheduling.suspended);
  const averageStability =
    normalized.length > 0
      ? normalized.reduce((sum, card) => sum + (card.scheduling.stability || 0), 0) / normalized.length
      : 0;
  const averageDifficulty =
    normalized.length > 0
      ? normalized.reduce((sum, card) => sum + (card.scheduling.difficulty || 0), 0) / normalized.length
      : 0;
  const totalLapses = normalized.reduce((sum, card) => sum + (card.scheduling.lapses || 0), 0);

  return {
    total: normalized.length,
    due: dueCards.length,
    daily: Math.min(dueCards.length, dailyLimit),
    backlog: Math.max(0, dueCards.length - dailyLimit),
    learning: learningCards.length,
    review: reviewCards.length,
    new: newCards.length,
    leeches: leechCards.length,
    suspended: suspendedCards.length,
    averageStability,
    averageDifficulty,
    totalLapses,
  };
}

export function getNextScheduling(card, rating) {
  const normalizedCard = normalizeCard(card);
  const current = normalizedCard.scheduling;
  const now = new Date();
  const elapsedDays = getElapsedDaysForCard(normalizedCard);
  const currentDifficulty = current.difficulty;
  const currentStability = current.stability;
  const currentRetrievability = getRetrievability(currentStability, elapsedDays);
  const nextDifficulty = Number(getNextDifficulty(currentDifficulty, rating).toFixed(2));

  let nextStability = currentStability;
  let interval = 0;
  let dueDate = now.toISOString();
  let state = current.state;
  let lapses = current.lapses ?? 0;

  const isFreshCard = current.repetitions === 0 && (current.state === "new" || current.state === "learning");

  if (rating === "again") {
    nextStability = isFreshCard
      ? getInitialStability("again")
      : Math.max(0.2, currentStability * (0.35 + (10 - nextDifficulty) * 0.03));
    interval = 0;
    dueDate = addMinutes(now, 10).toISOString();
    state = "learning";
    lapses += 1;
  } else if (isFreshCard) {
    nextStability = getInitialStability(rating);
    interval = Math.max(1, Math.round(nextStability));
    dueDate = addDays(startOfToday(), interval).toISOString();
    state = "review";
  } else {
    nextStability = buildSuccessStability({
      stability: currentStability,
      difficulty: nextDifficulty,
      retrievability: currentRetrievability,
      rating,
    });

    const intervalMultiplier = {
      hard: 0.75,
      good: 1,
      easy: 1.25,
    }[rating] ?? 1;

    interval = Math.max(1, Math.round(nextStability * intervalMultiplier));
    dueDate = addDays(startOfToday(), interval).toISOString();
    state = "review";
  }

  nextStability = Number(clamp(nextStability, 0.1, 36500).toFixed(2));
  const nextRetrievability = Number(getRetrievability(nextStability, 0).toFixed(3));

  return {
    interval,
    ease: Number((2.5 + (5 - nextDifficulty) * 0.12).toFixed(2)),
    repetitions: current.repetitions + 1,
    dueDate,
    suspended: false,
    lastReviewedAt: now.toISOString(),
    state,
    lapses,
    difficulty: nextDifficulty,
    stability: nextStability,
    retrievability: nextRetrievability,
  };
}

export function getRatingPreview(card, rating) {
  const next = getNextScheduling(card, rating);
  return formatNextReviewLabel(next.dueDate, next.interval);
}

export function getSchedulerPreviewRows(card) {
  if (!card) return [];

  return [
    { label: "Nochmal", value: getRatingPreview(card, "again") },
    { label: "Schwer", value: getRatingPreview(card, "hard") },
    { label: "Gut", value: getRatingPreview(card, "good") },
    { label: "Einfach", value: getRatingPreview(card, "easy") },
  ];
}
