import {
  CLOZE_PATTERN,
  CLOZE_TOKEN_PATTERN,
} from "./constants";

export function isClozeCard(card) {
  return CLOZE_PATTERN.test(String(card?.front ?? ""));
}

export function getClozeParts(text) {
  const input = String(text ?? "");
  const parts = [];
  let lastIndex = 0;

  for (const match of input.matchAll(CLOZE_TOKEN_PATTERN)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      parts.push({ type: "text", value: input.slice(lastIndex, start) });
    }

    parts.push({
      type: "cloze",
      index: Number(match[1] || 1),
      value: match[2] ?? "",
      hint: match[3] ?? "",
    });
    lastIndex = start + match[0].length;
  }

  if (lastIndex < input.length) {
    parts.push({ type: "text", value: input.slice(lastIndex) });
  }

  return parts;
}

export function getClozePlaceholder(part) {
  if (part.hint) return part.hint;
  const length = Math.max(3, Math.min(String(part.value || "").trim().length || 3, 12));
  return "_".repeat(length);
}

export function hasCardBackSupplement(card) {
  return Boolean(String(card?.back ?? "").trim());
}

export function renderCardFrontText(card, revealed = false) {
  if (!isClozeCard(card)) {
    return card?.front ?? "";
  }

  return getClozeParts(card.front).map((part, index) => {
    if (part.type === "text") {
      return <span key={`text-${index}`}>{part.value}</span>;
    }

    return revealed ? (
      <span
        key={`cloze-${index}`}
        className="rounded-[0.45em] bg-[rgba(88,148,104,0.16)] px-[0.18em] py-[0.04em] text-[#2f7246] shadow-[inset_0_-0.08em_0_rgba(88,148,104,0.2)]"
      >
        {part.value}
      </span>
    ) : (
      <span
        key={`cloze-${index}`}
        className="inline-flex min-w-[3ch] items-center justify-center rounded-[0.45em] bg-[rgba(239,109,71,0.12)] px-[0.2em] py-[0.04em] text-[rgba(130,105,86,0.96)] shadow-[inset_0_-0.08em_0_rgba(239,109,71,0.12)]"
      >
        {getClozePlaceholder(part)}
      </span>
    );
  });
}

export function renderCardAnswerText(card) {
  return card?.back ?? "";
}
