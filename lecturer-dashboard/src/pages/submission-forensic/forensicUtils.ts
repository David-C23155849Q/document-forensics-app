
import type { HighlightedText } from "./forensicTypes";

export function eventLabel(type: string): string {
  return type
    .split("_")
    .map(
      (word) =>
        word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join(" ");
}

export function formatTime(timestamp: string): string {
  const date = new Date(timestamp);

  if (Number.isNaN(date.getTime())) {
    return "Unknown time";
  }

  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDate(timestamp: string): string {
  const date = new Date(timestamp);

  if (Number.isNaN(date.getTime())) {
    return "Unknown date";
  }

  return date.toLocaleString();
}

export function severityStyle(severity: string): string {
  switch (severity?.toLowerCase()) {
    case "high":
    case "critical":
      return "text-rose-400 bg-rose-400/10 border-rose-400/20";

    case "medium":
      return "text-amber-400 bg-amber-400/10 border-amber-400/20";

    default:
      return "text-sky-400 bg-sky-400/10 border-sky-400/20";
  }
}

export function formatConfidence(value: unknown): string {
  if (typeof value !== "number") {
    return value == null ? "—" : String(value);
  }

  return `${(value <= 1 ? value * 100 : value).toFixed(1)}%`;
}

export function countWords(text: string): number {
  return text.trim()
    ? text.trim().split(/\s+/).length
    : 0;
}

export function getTotalWords(
  status: string | undefined,
  finalWordCount: number | null | undefined,
  latestEventWordCount: number | undefined,
  latestTrajectoryWordCount: number | undefined,
  documentText?: string
): number {
  const savedFinalWordCount = Number(finalWordCount);

  if (
    finalWordCount != null &&
    Number.isFinite(savedFinalWordCount) &&
    savedFinalWordCount > 0
  ) {
    return savedFinalWordCount;
  }

  if (
    latestEventWordCount != null &&
    Number.isFinite(latestEventWordCount) &&
    latestEventWordCount > 0
  ) {
    return latestEventWordCount;
  }

  if (
    latestTrajectoryWordCount != null &&
    Number.isFinite(latestTrajectoryWordCount) &&
    latestTrajectoryWordCount > 0
  ) {
    return latestTrajectoryWordCount;
  }

  if (documentText?.trim()) {
    return countWords(documentText);
  }

  return 0;
}

/**
 * Normalizes whitespace while retaining a mapping to original
 * document character positions.
 */
function normalizeWithPositions(text: string) {
  let normalized = "";

  const positions: {
    start: number;
    end: number;
  }[] = [];

  let previousWasWhitespace = false;

  for (let i = 0; i < text.length; i++) {
    const character = text[i];

    if (/\s/.test(character)) {
      if (previousWasWhitespace) {
        if (positions.length > 0) {
          positions[positions.length - 1].end = i + 1;
        }

        continue;
      }

      normalized += " ";

      positions.push({
        start: i,
        end: i + 1,
      });

      previousWasWhitespace = true;
    } else {
      normalized += character;

      positions.push({
        start: i,
        end: i + 1,
      });

      previousWasWhitespace = false;
    }
  }

  return {
    normalized,
    positions,
  };
}

/**
 * Finds every occurrence of a passage in normalized document text.
 */
function findOccurrences(
  documentText: string,
  searchText: string
): number[] {
  const occurrences: number[] = [];

  let position = 0;

  while (position <= documentText.length - searchText.length) {
    const index = documentText.indexOf(searchText, position);

    if (index === -1) {
      break;
    }

    occurrences.push(index);

    // Advance by one so overlapping occurrences are also found.
    position = index + 1;
  }

  return occurrences;
}

/**
 * Finds inserted text inside a reconstructed document.
 *
 * preferredPosition is an optional document character position
 * supplied by the original forensic event. When duplicate passages
 * exist, the closest occurrence is selected.
 */
export function findInsertedText(
  documentText: string,
  insertedText: string,
  preferredPosition?: number | null
): HighlightedText | null {
  if (!documentText?.trim() || !insertedText?.trim()) {
    return null;
  }

  const document = normalizeWithPositions(documentText);

  const inserted = normalizeWithPositions(insertedText.trim());

  const searchText = inserted.normalized.trim();

  if (!searchText) {
    return null;
  }

  const occurrences = findOccurrences(
    document.normalized,
    searchText
  );

  if (occurrences.length === 0) {
    return null;
  }

  let selectedIndex = occurrences[0];

  // Prefer the occurrence nearest to the original insertion position.
  if (
    typeof preferredPosition === "number" &&
    Number.isFinite(preferredPosition) &&
    occurrences.length > 1
  ) {
    let smallestDistance = Infinity;

    for (const occurrence of occurrences) {
      const originalPosition =
        document.positions[occurrence]?.start;

      if (originalPosition === undefined) {
        continue;
      }

      const distance = Math.abs(
        originalPosition - preferredPosition
      );

      if (distance < smallestDistance) {
        smallestDistance = distance;
        selectedIndex = occurrence;
      }
    }
  }

  const start =
    document.positions[selectedIndex]?.start;

  const lastPosition =
    document.positions[
      selectedIndex + searchText.length - 1
    ];

  if (start === undefined || !lastPosition) {
    return null;
  }

  const end = lastPosition.end;

  return {
    before: documentText.slice(0, start),
    highlighted: documentText.slice(start, end),
    after: documentText.slice(end),
  };
}
