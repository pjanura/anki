import Papa from "papaparse";

import {
  BACK_HEADERS,
  DECK_HEADERS,
  FRONT_HEADERS,
  NOTES_HEADERS,
  SUPPORTED_HEADERS,
  TAG_HEADERS,
} from "./constants";
import { isClozeCard } from "./card-content";
import { normalizeCard } from "./scheduler";

export function getEmptyImportFieldMapping() {
  return {
    front: "",
    back: "",
    tags: "",
    notes: "",
    deck: "",
  };
}

export function getImportColumns(rows) {
  const columns = [];
  const seen = new Set();

  const pushColumn = (id, label, normalizedLabel, type) => {
    if (!id || seen.has(id)) return;
    seen.add(id);
    columns.push({
      id,
      label,
      normalizedLabel: String(normalizedLabel ?? label ?? "").trim().toLowerCase(),
      type,
    });
  };

  (rows || []).forEach((row) => {
    if (Array.isArray(row)) {
      row.forEach((_, index) => {
        pushColumn(`index:${index}`, `Spalte ${index + 1}`, `spalte ${index + 1}`, "index");
      });
      return;
    }

    Object.keys(row || {}).forEach((key) => {
      const trimmedKey = String(key ?? "").trim();
      pushColumn(`key:${trimmedKey}`, trimmedKey, trimmedKey, "key");
    });
  });

  return columns;
}

export function getDefaultImportFieldMapping(columns) {
  const mapping = getEmptyImportFieldMapping();
  const findByHeaders = (headers) =>
    columns.find((column) => headers.includes(column.normalizedLabel))?.id ?? "";

  mapping.front = findByHeaders(FRONT_HEADERS) || columns[0]?.id || "";
  mapping.back = findByHeaders(BACK_HEADERS) || columns[1]?.id || "";
  mapping.tags =
    findByHeaders(TAG_HEADERS) ||
    (columns.length >= 3 && columns[2]?.type === "index" ? columns[2]?.id || "" : "");
  mapping.notes = findByHeaders(NOTES_HEADERS);
  mapping.deck = findByHeaders(DECK_HEADERS);

  return mapping;
}

function getImportCellValue(row, columnId) {
  if (!columnId) return "";
  if (columnId.startsWith("index:")) {
    return row?.[Number(columnId.slice(6))] ?? "";
  }
  if (columnId.startsWith("key:")) {
    return row?.[columnId.slice(4)] ?? "";
  }
  return "";
}

function getImportRowIdentityKey(row) {
  const front = String(row.front ?? "").trim().toLowerCase();
  const back = String(row.back ?? "").trim().toLowerCase();
  if (!front && !back) return "";
  return `${front}::${back}`;
}

export function buildImportPreviewRows(rawRows, mapping, selectionOverrides, existingCards) {
  const projectKeys = new Set(
    (existingCards || [])
      .map((card) => getImportRowIdentityKey(normalizeCard(card)))
      .filter(Boolean)
  );

  const previewRows = (rawRows || []).map((entry) => {
    const front = String(getImportCellValue(entry.raw, mapping.front) ?? "").trim();
    const back = String(getImportCellValue(entry.raw, mapping.back) ?? "").trim();
    const tagsRaw = String(getImportCellValue(entry.raw, mapping.tags) ?? "").trim();
    const deck = String(getImportCellValue(entry.raw, mapping.deck) ?? "").trim();
    const notes = String(getImportCellValue(entry.raw, mapping.notes) ?? "").trim();

    return {
      tempId: entry.tempId,
      index: entry.index,
      front,
      back,
      tags: tagsRaw
        .split(/[;,]/)
        .map((tag) => tag.trim())
        .filter(Boolean),
      deck,
      notes,
      raw: entry.raw,
    };
  });

  const importKeyCounts = previewRows.reduce((counts, row) => {
    const key = getImportRowIdentityKey(row);
    if (!key) return counts;
    counts.set(key, (counts.get(key) ?? 0) + 1);
    return counts;
  }, new Map());

  return previewRows.map((row) => {
    const issues = [];
    const duplicateKey = getImportRowIdentityKey(row);

    if (!row.front) {
      issues.push({ severity: "error", message: "Vorderseite fehlt" });
    }
    if (!isClozeCard(row) && !row.back) {
      issues.push({ severity: "error", message: "Rückseite fehlt" });
    }
    if (duplicateKey && (importKeyCounts.get(duplicateKey) ?? 0) > 1) {
      issues.push({ severity: "warning", message: "Duplikat in diesem Import" });
    }
    if (duplicateKey && projectKeys.has(duplicateKey)) {
      issues.push({ severity: "warning", message: "Schon im aktiven Projekt vorhanden" });
    }

    const isValid = !issues.some((issue) => issue.severity === "error");
    const requestedInclude = selectionOverrides[row.tempId];

    return {
      ...row,
      issues,
      isValid,
      include: isValid ? (typeof requestedInclude === "boolean" ? requestedInclude : true) : false,
    };
  });
}

function hasSupportedHeaders(row) {
  if (!Array.isArray(row)) return false;

  const normalizedHeaders = row
    .map((value) => String(value ?? "").trim().toLowerCase())
    .filter(Boolean);

  if (normalizedHeaders.length === 0) return false;

  const recognizedCount = normalizedHeaders.filter((value) => SUPPORTED_HEADERS.has(value)).length;
  const hasFrontHeader = normalizedHeaders.some((value) => FRONT_HEADERS.includes(value));
  const hasBackHeader = normalizedHeaders.some((value) => BACK_HEADERS.includes(value));

  return recognizedCount >= 2 || hasFrontHeader || (hasFrontHeader && hasBackHeader);
}

function mapRowsFromHeaders(headerRow, rows) {
  const headers = headerRow.map((value) => String(value ?? "").trim());

  return rows.map((row) =>
    headers.reduce((acc, header, index) => {
      if (!header) return acc;
      acc[header] = row?.[index] ?? "";
      return acc;
    }, {})
  );
}

function splitTextImportLine(line) {
  const normalizedLine = String(line ?? "").trim();
  if (!normalizedLine) return null;

  const separators = [/\t+/, /\s\|\s|\|/, /\s::\s|::/, /\s=>\s|=>/];

  for (const separator of separators) {
    const parts = normalizedLine
      .split(separator)
      .map((part) => part.trim());
    if (parts.length >= 2) {
      return parts;
    }
  }

  return null;
}

export function parseTextImportRows(text) {
  const normalizedText = String(text ?? "").trim();
  if (!normalizedText) return [];

  const blocks = normalizedText
    .split(/\n\s*\n+/)
    .map((block) =>
      block
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
    )
    .filter((block) => block.length > 0);

  if (blocks.length === 0) return [];

  const singleLineBlocks = blocks.every((block) => block.length === 1);
  if (singleLineBlocks) {
    const parsedRows = blocks.map(([line]) => splitTextImportLine(line) ?? [line]);
    return hasSupportedHeaders(parsedRows[0])
      ? mapRowsFromHeaders(parsedRows[0], parsedRows.slice(1))
      : parsedRows;
  }

  return blocks.map((block) => {
    if (block.length === 1) {
      return splitTextImportLine(block[0]) ?? { front: block[0], back: "" };
    }

    return {
      front: block[0],
      back: block.slice(1).join("\n"),
    };
  });
}

export function parseStructuredTextRows(text) {
  const results = Papa.parse(String(text ?? ""), {
    header: false,
    skipEmptyLines: true,
    delimitersToGuess: [",", ";", "\t", "|"],
  });

  const parsedRows = Array.isArray(results.data) ? results.data : [];
  return hasSupportedHeaders(parsedRows[0])
    ? mapRowsFromHeaders(parsedRows[0], parsedRows.slice(1))
    : parsedRows;
}

export function getImportRowsFromFileText(text) {
  const structuredRows = parseStructuredTextRows(text);
  const hasStructuredColumns = structuredRows.some((row) => {
    if (Array.isArray(row)) {
      return row.length >= 2;
    }

    return Boolean(row && typeof row === "object");
  });

  if (hasStructuredColumns) {
    return structuredRows;
  }

  return parseTextImportRows(text);
}
