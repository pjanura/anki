import {
  IMAGE_ASSET_STORAGE_KEY,
  IMAGE_OCCLUSION_ACCEPTED_MIME_TYPES,
  IMAGE_OCCLUSION_CATEGORY_PALETTE,
  IMAGE_OCCLUSION_CARD_TYPE,
  IMAGE_OCCLUSION_DEFAULT_MODE,
  IMAGE_OCCLUSION_MAX_ASSET_BYTES,
  IMAGE_OCCLUSION_MAX_DIMENSION,
} from "./constants";
import { clamp, getDueCards, getResetScheduling, normalizeCard, uid } from "./scheduler";

export const IMAGE_OCCLUSION_MODES = [
  {
    id: "hide_one_show_all",
    label: "Hide One, Show All",
    description: "Nur die aktuelle Maske bleibt verdeckt, die anderen Bereiche bleiben sichtbar.",
  },
  {
    id: "hide_all_show_one",
    label: "Hide All, Show One",
    description: "Alle Masken bleiben verdeckt, nur die aktive Antwort wird beim Aufdecken isoliert gezeigt.",
  },
];

const DEFAULT_IMAGE_OCCLUSION_CATEGORY = {
  id: "uncategorized",
  label: "Ohne Kategorie",
  stroke: "rgba(71,85,105,0.72)",
  strongFill: "rgba(148,163,184,0.28)",
  softFill: "rgba(148,163,184,0.14)",
  tintFill: "rgba(148,163,184,0.08)",
  hintStroke: "rgba(71,85,105,0.55)",
  chipBg: "rgba(241,245,249,0.95)",
  chipText: "#475569",
};

export function isImageOcclusionCard(card) {
  return card?.type === IMAGE_OCCLUSION_CARD_TYPE;
}

export function getInitialImageAssetStore() {
  if (typeof window === "undefined") return {};

  try {
    const stored = window.localStorage.getItem(IMAGE_ASSET_STORAGE_KEY);
    if (!stored) return {};
    const parsed = JSON.parse(stored);
    return normalizeImageAssetStore(parsed);
  } catch {
    return {};
  }
}

export function normalizeImageAssetStore(store) {
  if (!store || typeof store !== "object" || Array.isArray(store)) {
    return {};
  }

  return Object.entries(store).reduce((acc, [assetId, asset]) => {
    if (!assetId || !asset || typeof asset !== "object") return acc;
    acc[assetId] = normalizeImageAsset(assetId, asset);
    return acc;
  }, {});
}

export function normalizeImageAsset(assetId, asset) {
  return {
    id: assetId,
    name: asset?.name || "Bild",
    mimeType: asset?.mimeType || "image/png",
    width: Number(asset?.width || 0),
    height: Number(asset?.height || 0),
    dataUrl: String(asset?.dataUrl || ""),
    createdAt: asset?.createdAt || new Date().toISOString(),
    updatedAt: asset?.updatedAt || asset?.createdAt || new Date().toISOString(),
  };
}

export function normalizeImageOcclusionCategory(category) {
  return {
    id: category?.id || uid(),
    name: String(category?.name || "").trim(),
    colorToken: IMAGE_OCCLUSION_CATEGORY_PALETTE.some((entry) => entry.id === category?.colorToken)
      ? category.colorToken
      : IMAGE_OCCLUSION_CATEGORY_PALETTE[0].id,
  };
}

export function normalizeImageOcclusionMask(mask) {
  const shape = mask?.shape === "polygon" ? "polygon" : "rect";
  const normalizedPoints = Array.isArray(mask?.points)
    ? mask.points
        .map((point) => ({
          x: clamp(Number(point?.x ?? 0), 0, 1),
          y: clamp(Number(point?.y ?? 0), 0, 1),
        }))
        .filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y))
    : [];

  return {
    id: mask?.id || uid(),
    shape,
    x: clamp(Number(mask?.x ?? 0), 0, 1),
    y: clamp(Number(mask?.y ?? 0), 0, 1),
    w: clamp(Number(mask?.w ?? 0), 0, 1),
    h: clamp(Number(mask?.h ?? 0), 0, 1),
    points: shape === "polygon" ? normalizedPoints : [],
    label: String(mask?.label || ""),
    hint: String(mask?.hint || ""),
    categoryId: mask?.categoryId ? String(mask.categoryId) : null,
  };
}

export function normalizeImageOcclusionSource(source) {
  const categories = Array.isArray(source?.categories)
    ? source.categories
        .map(normalizeImageOcclusionCategory)
        .filter((category) => category.name)
    : [];
  const categoryIds = new Set(categories.map((category) => category.id));

  return {
    id: source?.id || uid(),
    assetId: String(source?.assetId || ""),
    title: String(source?.title || ""),
    mode: source?.mode === "hide_all_show_one" ? "hide_all_show_one" : IMAGE_OCCLUSION_DEFAULT_MODE,
    tags: Array.isArray(source?.tags)
      ? source.tags.map((tag) => String(tag || "").trim()).filter(Boolean)
      : String(source?.tags || "")
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
    notes: String(source?.notes || ""),
    categories,
    masks: Array.isArray(source?.masks)
      ? source.masks.map((mask) => {
          const normalizedMask = normalizeImageOcclusionMask(mask);
          return {
            ...normalizedMask,
            categoryId: categoryIds.has(normalizedMask.categoryId) ? normalizedMask.categoryId : null,
          };
        })
      : [],
    createdAt: source?.createdAt || new Date().toISOString(),
    updatedAt: source?.updatedAt || source?.createdAt || new Date().toISOString(),
  };
}

export function getEmptyImageOcclusionDraft() {
  return {
    id: "",
    assetId: "",
    imageName: "",
    imageMimeType: "",
    imageWidth: 0,
    imageHeight: 0,
    imageDataUrl: "",
    title: "",
    tags: "",
    notes: "",
    mode: IMAGE_OCCLUSION_DEFAULT_MODE,
    tool: "rect",
    categories: [],
    masks: [],
    selectedMaskId: "",
    error: "",
  };
}

export function getImageOcclusionSource(project, sourceId) {
  return (project?.imageOcclusionSources || []).find((source) => source.id === sourceId) || null;
}

export function getImageOcclusionMask(source, maskId) {
  return (source?.masks || []).find((mask) => mask.id === maskId) || null;
}

export function getImageOcclusionCategory(source, categoryId) {
  if (!categoryId) return null;
  return (source?.categories || []).find((category) => category.id === categoryId) || null;
}

export function getImageOcclusionPaletteColor(colorToken) {
  return (
    IMAGE_OCCLUSION_CATEGORY_PALETTE.find((entry) => entry.id === colorToken) ||
    IMAGE_OCCLUSION_CATEGORY_PALETTE[0]
  );
}

export function getImageOcclusionMaskStyle(source, mask) {
  const category = getImageOcclusionCategory(source, mask?.categoryId);
  if (!category) {
    return {
      category: null,
      palette: DEFAULT_IMAGE_OCCLUSION_CATEGORY,
      label: DEFAULT_IMAGE_OCCLUSION_CATEGORY.label,
    };
  }

  const palette = getImageOcclusionPaletteColor(category.colorToken);
  return {
    category,
    palette,
    label: category.name,
  };
}

export function getImageOcclusionMaskOrder(source, maskId) {
  return Math.max(
    0,
    (source?.masks || []).findIndex((mask) => mask.id === maskId)
  );
}

export function getImageOcclusionCardMeta(project, card) {
  if (!project || !card || !isImageOcclusionCard(card)) return null;

  const source = getImageOcclusionSource(project, card.imageOcclusion?.sourceId);
  if (!source) return null;

  const mask = getImageOcclusionMask(source, card.imageOcclusion?.maskId);
  if (!mask) return null;

  return { source, mask };
}

export function getGroupedImageOcclusionDailyQueue(project, limit) {
  const dueCards = getDueCards(project?.cards || []);
  const sourcesById = new Map(
    (project?.imageOcclusionSources || []).map((source) => [source.id, source])
  );
  const orderedEntries = [];
  const groupedSourceIds = new Set();
  const includedCardIds = new Set();

  dueCards.forEach((card) => {
    if (includedCardIds.has(card.id)) return;

    if (!isImageOcclusionCard(card) || !card.imageOcclusion?.sourceId) {
      orderedEntries.push([card]);
      includedCardIds.add(card.id);
      return;
    }

    const sourceId = card.imageOcclusion.sourceId;
    if (groupedSourceIds.has(sourceId)) return;

    const source = sourcesById.get(sourceId);
    const groupedCards = dueCards
      .filter(
        (entry) =>
          isImageOcclusionCard(entry) &&
          entry.imageOcclusion?.sourceId === sourceId
      )
      .sort((a, b) => {
        const byDue =
          new Date(a.scheduling?.dueDate || 0).getTime() -
          new Date(b.scheduling?.dueDate || 0).getTime();
        if (byDue !== 0) return byDue;

        return (
          getImageOcclusionMaskOrder(source, a.imageOcclusion?.maskId) -
          getImageOcclusionMaskOrder(source, b.imageOcclusion?.maskId)
        );
      });

    groupedCards.forEach((entry) => includedCardIds.add(entry.id));
    groupedSourceIds.add(sourceId);
    orderedEntries.push(groupedCards);
  });

  const limitedQueue = [];
  for (const entry of orderedEntries) {
    if (limitedQueue.length >= limit && entry.length === 1) {
      break;
    }

    if (limitedQueue.length >= limit && entry.length > 1) {
      break;
    }

    limitedQueue.push(...entry);
    if (limitedQueue.length >= limit) {
      break;
    }
  }

  return limitedQueue;
}

export function buildImageOcclusionFront(source, asset) {
  const title = String(source?.title || "").trim();
  if (title) {
    return `[Image Occlusion] ${title}`;
  }

  return `[Image Occlusion] ${asset?.name || "Bild"}`;
}

export function buildImageOcclusionBack(mask) {
  const label = String(mask?.label || "").trim();
  const hint = String(mask?.hint || "").trim();
  if (!hint) return label;
  return `${label} — ${hint}`;
}

export function buildImageOcclusionCard({
  source,
  mask,
  asset,
  existingCard = null,
}) {
  const normalizedSource = normalizeImageOcclusionSource(source);
  const normalizedMask = normalizeImageOcclusionMask(mask);
  const baseScheduling = existingCard
    ? normalizeCard(existingCard).scheduling
    : getResetScheduling();

  return normalizeCard({
    ...(existingCard || {}),
    id: existingCard?.id || uid(),
    type: IMAGE_OCCLUSION_CARD_TYPE,
    front: asset
      ? buildImageOcclusionFront(normalizedSource, asset)
      : existingCard?.front || buildImageOcclusionFront(normalizedSource, asset),
    back:
      buildImageOcclusionBack(normalizedMask) ||
      existingCard?.back ||
      buildImageOcclusionBack(normalizedMask),
    tags: normalizedSource.tags,
    notes: normalizedSource.notes,
    source: "Image Occlusion",
    createdAt: existingCard?.createdAt || new Date().toISOString(),
    imageOcclusion: {
      sourceId: normalizedSource.id,
      maskId: normalizedMask.id,
    },
    scheduling: baseScheduling,
  });
}

export function reconcileImageOcclusionSource({
  project,
  source,
  asset,
}) {
  const normalizedSource = normalizeImageOcclusionSource(source);
  const existingSource = getImageOcclusionSource(project, normalizedSource.id);
  const existingCards = (project?.cards || [])
    .map(normalizeCard)
    .filter(
      (card) =>
        isImageOcclusionCard(card) &&
        card.imageOcclusion?.sourceId === normalizedSource.id
    );
  const existingCardsByMaskId = new Map(
    existingCards.map((card) => [card.imageOcclusion?.maskId, card])
  );
  const nextMaskIds = new Set(normalizedSource.masks.map((mask) => mask.id));

  const generatedCards = normalizedSource.masks.map((mask) =>
    buildImageOcclusionCard({
      source: normalizedSource,
      mask,
      asset,
      existingCard: existingCardsByMaskId.get(mask.id) || null,
    })
  );

  const remainingCards = (project?.cards || []).filter((card) => {
    if (!isImageOcclusionCard(card)) return true;
    if (card.imageOcclusion?.sourceId !== normalizedSource.id) return true;
    return !nextMaskIds.has(card.imageOcclusion?.maskId);
  });

  const nonSourceCards = remainingCards.filter(
    (card) =>
      !isImageOcclusionCard(card) ||
      card.imageOcclusion?.sourceId !== normalizedSource.id
  );
  const sources = (project?.imageOcclusionSources || []).filter(
    (entry) => entry.id !== normalizedSource.id
  );

  return {
    ...project,
    imageOcclusionSources: [
      {
        ...normalizedSource,
        createdAt: existingSource?.createdAt || normalizedSource.createdAt,
        updatedAt: new Date().toISOString(),
      },
      ...sources,
    ],
    cards: [...generatedCards, ...nonSourceCards],
  };
}

export function removeImageOcclusionSource(project, sourceId) {
  const source = getImageOcclusionSource(project, sourceId);
  if (!source) return { project, removedAssetIds: [] };

  const nextProject = {
    ...project,
    imageOcclusionSources: (project?.imageOcclusionSources || []).filter(
      (entry) => entry.id !== sourceId
    ),
    cards: (project?.cards || []).filter(
      (card) =>
        !isImageOcclusionCard(card) || card.imageOcclusion?.sourceId !== sourceId
    ),
  };

  return {
    project: nextProject,
    removedAssetIds: source.assetId ? [source.assetId] : [],
  };
}

export function removeImageOcclusionCard(project, cardId) {
  const card = (project?.cards || []).find((entry) => entry.id === cardId) || null;
  if (!card || !isImageOcclusionCard(card)) {
    return {
      project: {
        ...project,
        cards: (project?.cards || []).filter((entry) => entry.id !== cardId),
      },
      removedAssetIds: [],
    };
  }

  const source = getImageOcclusionSource(project, card.imageOcclusion?.sourceId);
  if (!source) {
    return {
      project: {
        ...project,
        cards: (project?.cards || []).filter((entry) => entry.id !== cardId),
      },
      removedAssetIds: [],
    };
  }

  const nextMasks = source.masks.filter((mask) => mask.id !== card.imageOcclusion?.maskId);
  if (nextMasks.length === 0) {
    return removeImageOcclusionSource(project, source.id);
  }

  const nextSource = {
    ...source,
    masks: nextMasks,
    updatedAt: new Date().toISOString(),
  };

  return {
    project: reconcileImageOcclusionSource({
      project,
      source: nextSource,
      asset: null,
    }),
    removedAssetIds: [],
  };
}

export function getReferencedImageAssetIds(projects) {
  return new Set(
    (projects || [])
      .flatMap((project) => project?.imageOcclusionSources || [])
      .map((source) => source?.assetId)
      .filter(Boolean)
  );
}

export function pruneImageAssetStore(assetStore, projects) {
  const referencedAssetIds = getReferencedImageAssetIds(projects);
  return Object.entries(assetStore || {}).reduce((acc, [assetId, asset]) => {
    if (referencedAssetIds.has(assetId)) {
      acc[assetId] = asset;
    }
    return acc;
  }, {});
}

function getDataUrlByteSize(dataUrl) {
  const base64 = String(dataUrl || "").split(",")[1] || "";
  return Math.ceil((base64.length * 3) / 4);
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Die Datei konnte nicht gelesen werden."));
    reader.readAsDataURL(file);
  });
}

function loadImage(dataUrl) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Das Bild konnte nicht verarbeitet werden."));
    image.src = dataUrl;
  });
}

export async function createImageOcclusionAssetFromFile(file) {
  if (!file) {
    throw new Error("Es wurde kein Bild ausgewählt.");
  }

  if (!IMAGE_OCCLUSION_ACCEPTED_MIME_TYPES.includes(file.type)) {
    throw new Error("Unterstützt werden in v1 nur PNG- und JPG-Bilder.");
  }

  const inputDataUrl = await readFileAsDataUrl(file);
  const image = await loadImage(inputDataUrl);

  const longestEdge = Math.max(image.width, image.height);
  const scale = longestEdge > IMAGE_OCCLUSION_MAX_DIMENSION
    ? IMAGE_OCCLUSION_MAX_DIMENSION / longestEdge
    : 1;
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Der Bild-Editor konnte keinen Zeichenkontext initialisieren.");
  }

  context.drawImage(image, 0, 0, width, height);

  const mimeType = file.type === "image/png" ? "image/png" : "image/jpeg";
  const dataUrl = mimeType === "image/png"
    ? canvas.toDataURL("image/png")
    : canvas.toDataURL("image/jpeg", 0.92);

  if (getDataUrlByteSize(dataUrl) > IMAGE_OCCLUSION_MAX_ASSET_BYTES) {
    throw new Error("Das Bild ist nach der lokalen Aufbereitung noch zu groß. Bitte verwende eine kleinere Grafik.");
  }

  return normalizeImageAsset(uid(), {
    name: file.name,
    mimeType,
    width,
    height,
    dataUrl,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
}
