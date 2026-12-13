
/// <reference types="office-js" />

import {
  generateClientId,
  LocalQueueManager,
} from "./localQueueManager";

export interface MonitorConfig {
  snapshotIntervalMs: number;
  fullSnapshotIntervalMs: number;
  largeInsertionWordThreshold: number;
  idleThresholdMs: number;
}

export const DEFAULT_CONFIG: MonitorConfig = {
  snapshotIntervalMs: 1000,
  fullSnapshotIntervalMs: 2000,
  largeInsertionWordThreshold: 100,
  idleThresholdMs: 120000,
};

export interface MonitorState {
  wordCount: number;
  charCount: number;
  queueSize: number;
}

interface TextChange {
  insertedText: string;
  deletedText: string;
  wordsInserted: number;
  wordsDeleted: number;
  charactersInserted: number;
  charactersDeleted: number;
  position: number;
}

interface EventData {
  previousWordCount: number;
  currentWordCount: number;
  wordsAffected?: number;
  charactersAffected?: number;
  insertedText?: string;
  deletedText?: string;
  documentPosition?: number;
  documentRevision?: number;
  metadata?: Record<string, unknown>;
}

function wordCount(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function getTextChange(
  previousText: string,
  currentText: string
): TextChange | null {
  if (previousText === currentText) return null;

  let prefix = 0;

  const maxPrefix = Math.min(
    previousText.length,
    currentText.length
  );

  while (
    prefix < maxPrefix &&
    previousText[prefix] === currentText[prefix]
  ) {
    prefix++;
  }

  let previousSuffix = previousText.length;
  let currentSuffix = currentText.length;

  while (
    previousSuffix > prefix &&
    currentSuffix > prefix &&
    previousText[previousSuffix - 1] ===
      currentText[currentSuffix - 1]
  ) {
    previousSuffix--;
    currentSuffix--;
  }

  const deletedText = previousText.slice(
    prefix,
    previousSuffix
  );

  const insertedText = currentText.slice(
    prefix,
    currentSuffix
  );

  return {
    insertedText,
    deletedText,
    wordsInserted: wordCount(insertedText),
    wordsDeleted: wordCount(deletedText),
    charactersInserted: insertedText.length,
    charactersDeleted: deletedText.length,
    position: prefix,
  };
}

export class DocumentMonitor {
  private timer: number | null = null;

  private sequenceNumber = 0;
  private documentRevision = 0;

  private lastText = "";
  private lastFullSnapshotAt = 0;
  private lastActivityAt = Date.now();

  private isIdle = false;
  private isInitialized = false;
  private isTicking = false;

  private isStopped = true;
  private generation = 0;

  constructor(
    private submissionId: number,
    private sessionId: number,
    private config: MonitorConfig,
    private onStateUpdate: (state: MonitorState) => void,
    private onDocumentActivity?: () => void
  ) {}

  start() {
    if (!this.isStopped) return;

    this.isStopped = false;
    const generation = ++this.generation;

    void this.tick(generation);

    this.timer = window.setInterval(
      () => void this.tick(generation),
      this.config.snapshotIntervalMs
    );
  }

  stop() {
    if (this.isStopped) return;

    this.isStopped = true;

    // Invalidates any asynchronous work from this lifecycle.
    this.generation++;

    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  private isCurrent(generation: number): boolean {
    return (
      !this.isStopped &&
      generation === this.generation
    );
  }

  private async readDocumentText(): Promise<string> {
    if (
      typeof Office === "undefined" ||
      typeof Word === "undefined"
    ) {
      return this.lastText;
    }

    return Word.run(async (context) => {
      const body = context.document.body;
      body.load("text");

      await context.sync();

      return body.text;
    });
  }

  private async tick(generation: number) {
    if (
      !this.isCurrent(generation) ||
      this.isTicking
    ) {
      return;
    }

    this.isTicking = true;

    try {
      const text = await this.readDocumentText();

      if (!this.isCurrent(generation)) return;

      const now = Date.now();

      const currentWordCount = wordCount(text);
      const previousWordCount = wordCount(this.lastText);

      this.sequenceNumber++;

      let contentChanged = false;
      let changeType = "";

      if (!this.isInitialized) {
        this.lastText = text;
        this.lastActivityAt = now;
        this.isInitialized = true;
      } else {
        const change = getTextChange(
          this.lastText,
          text
        );

        if (change) {
          contentChanged = true;
          this.documentRevision++;
          this.lastActivityAt = now;

          this.onDocumentActivity?.();

          if (this.isIdle) {
            this.isIdle = false;

            await this.queueEvent(
              "idle_ended",
              {
                previousWordCount,
                currentWordCount,
                metadata: {
                  document_revision: this.documentRevision,
                },
              },
              generation
            );

            if (!this.isCurrent(generation)) return;
          }

          const {
            insertedText,
            deletedText,
            wordsInserted,
            wordsDeleted,
            charactersInserted,
            charactersDeleted,
            position,
          } = change;

          const hasInsertion = insertedText.length > 0;
          const hasDeletion = deletedText.length > 0;

          const isLargeInsertion =
            wordsInserted >=
            this.config.largeInsertionWordThreshold;

          const isLargeDeletion =
            wordsDeleted >=
            this.config.largeInsertionWordThreshold;

          const metadata = {
            inserted_word_count: wordsInserted,
            deleted_word_count: wordsDeleted,
            inserted_character_count: charactersInserted,
            deleted_character_count: charactersDeleted,
            document_position: position,
            document_revision: this.documentRevision,
            detection_method: "office_js_document_state_diff",
          };

          let pendingEvent:
            | { type: string; data: EventData }
            | null = null;

          if (hasInsertion && hasDeletion) {
            changeType = isLargeInsertion
              ? "replacement"
              : "replacement";

            pendingEvent = {
              type: changeType,
              data: {
                previousWordCount,
                currentWordCount,
                wordsAffected: wordsInserted,
                charactersAffected:
                  charactersInserted + charactersDeleted,
                insertedText,
                deletedText,
                documentPosition: position,
                documentRevision: this.documentRevision,
                metadata: {
                  ...metadata,
                  large_replacement: isLargeInsertion,
                },
              },
            };
          } else if (hasInsertion) {
            changeType = isLargeInsertion
              ? "large_insertion"
              : "insertion";

            pendingEvent = {
              type: changeType,
              data: {
                previousWordCount,
                currentWordCount,
                wordsAffected: wordsInserted,
                charactersAffected: charactersInserted,
                insertedText,
                documentPosition: position,
                documentRevision: this.documentRevision,
                metadata,
              },
            };
          } else if (hasDeletion) {
            changeType = isLargeDeletion
              ? "large_deletion"
              : "deletion";

            pendingEvent = {
              type: changeType,
              data: {
                previousWordCount,
                currentWordCount,
                wordsAffected: wordsDeleted,
                charactersAffected: charactersDeleted,
                deletedText,
                documentPosition: position,
                documentRevision: this.documentRevision,
                metadata,
              },
            };
          }

          // Advance baseline before asynchronous persistence.
          // A failed queue write will not cause this same change
          // to be detected repeatedly on the next polling cycle.
          this.lastText = text;

          if (pendingEvent) {
            await this.queueEvent(
              pendingEvent.type,
              pendingEvent.data,
              generation
            );

            if (!this.isCurrent(generation)) return;
          }
        } else {
          const idleFor = now - this.lastActivityAt;

          if (
            !this.isIdle &&
            idleFor >= this.config.idleThresholdMs
          ) {
            this.isIdle = true;

            await this.queueEvent(
              "idle_started",
              {
                previousWordCount,
                currentWordCount,
                metadata: {
                  gap_seconds: Math.round(idleFor / 1000),
                  document_revision: this.documentRevision,
                },
              },
              generation
            );

            if (!this.isCurrent(generation)) return;
          }
        }
      }

      if (!this.isCurrent(generation)) return;

      const dueForFullSnapshot =
        now - this.lastFullSnapshotAt >=
        this.config.fullSnapshotIntervalMs;

      await LocalQueueManager.addSnapshot({
        client_snapshot_id: generateClientId("snap"),
        session_id: this.sessionId,
        submission_id: this.submissionId,
        timestamp: new Date(now).toISOString(),
        sequence_number: this.sequenceNumber,
        document_revision: this.documentRevision,
        word_count: currentWordCount,
        character_count: text.length,
        content_changed: contentChanged,
        change_type: changeType,
        content: text,
        force_full: dueForFullSnapshot,
      });

      if (!this.isCurrent(generation)) return;

      if (dueForFullSnapshot) {
        this.lastFullSnapshotAt = now;
      }

      const queueSize =
        await LocalQueueManager.queueSize();

      if (!this.isCurrent(generation)) return;

      this.onStateUpdate({
        wordCount: currentWordCount,
        charCount: text.length,
        queueSize,
      });
    } catch (error) {
      if (this.isCurrent(generation)) {
        console.warn(
          "DocumentMonitor: Word document monitoring failed",
          error
        );
      }
    } finally {
      this.isTicking = false;
    }
  }

  private async queueEvent(
    eventType: string,
    data: EventData,
    generation: number
  ) {
    if (!this.isCurrent(generation)) return;

    await LocalQueueManager.addEvent({
      client_event_id: generateClientId("evt"),
      session_id: this.sessionId,
      submission_id: this.submissionId,
      event_type: eventType,
      timestamp: new Date().toISOString(),
      sequence_number: this.sequenceNumber,
      document_revision:
        data.documentRevision ?? this.documentRevision,
      document_position: data.documentPosition ?? null,
      previous_word_count: data.previousWordCount,
      new_word_count: data.currentWordCount,
      words_affected: data.wordsAffected ?? 0,
      characters_affected: data.charactersAffected ?? 0,
      inserted_text: data.insertedText ?? "",
      deleted_text: data.deletedText ?? "",
      source: "WORD_ADDIN",
      detection_method: "office_js_document_state_diff",
      classification_confidence:
        eventType.startsWith("large_") ||
        data.metadata?.large_replacement === true
          ? "HIGH"
          : "MEDIUM",
      metadata: data.metadata ?? null,
    });
  }
}
