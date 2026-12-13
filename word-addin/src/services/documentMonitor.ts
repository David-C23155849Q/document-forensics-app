
/// <reference types="office-js" />

import { generateClientId, LocalQueueManager } from "./localQueueManager";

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

function wordCount(text: string): number {
  return text.trim().length
    ? text.trim().split(/\s+/).length
    : 0;
}

export class DocumentMonitor {
  private timer: number | null = null;
  private sequenceNumber = 0;
  private lastText = "";
  private lastFullSnapshotAt = 0;
  private lastActivityAt = Date.now();
  private isIdle = false;
  private isInitialized = false;
  private isTicking = false;

  constructor(
    private submissionId: number,
    private sessionId: number,
    private config: MonitorConfig,
    private onStateUpdate: (state: MonitorState) => void,
    private onDocumentActivity?: () => void
  ) {}

  start() {
    if (this.timer !== null) return;

    // Capture the initial document state immediately.
    void this.tick();

    this.timer = window.setInterval(
      () => void this.tick(),
      this.config.snapshotIntervalMs
    );
  }

  stop() {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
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

  private async tick() {
    // Prevent concurrent Word API operations.
    if (this.isTicking) return;

    this.isTicking = true;

    try {
      const text = await this.readDocumentText();

      const now = Date.now();

      const currentWordCount = wordCount(text);
      const previousWordCount = wordCount(this.lastText);

      this.sequenceNumber += 1;

      // First successful read establishes the baseline.
      // Existing document text must not be classified as a new insertion.
      if (!this.isInitialized) {
        this.lastText = text;
        this.lastActivityAt = now;
        this.isInitialized = true;
      } else {
        const changed = text !== this.lastText;

        if (changed) {
          this.lastActivityAt = now;

          // Notify the application that document activity occurred.
          this.onDocumentActivity?.();

          if (this.isIdle) {
            this.isIdle = false;

            await this.queueEvent("idle_ended", {
              previousWordCount,
              currentWordCount,
            });
          }

          const delta = currentWordCount - previousWordCount;

          if (delta > 0) {
            await this.queueEvent(
              delta >= this.config.largeInsertionWordThreshold
                ? "large_insertion"
                : "insertion",
              {
                previousWordCount,
                currentWordCount,
                wordsAffected: delta,
              }
            );
          } else if (delta < 0) {
            await this.queueEvent("deletion", {
              previousWordCount,
              currentWordCount,
              wordsAffected: Math.abs(delta),
            });
          } else {
            await this.queueEvent("edit", {
              previousWordCount,
              currentWordCount,
            });
          }

          this.lastText = text;
        } else {
          const idleFor = now - this.lastActivityAt;

          if (
            !this.isIdle &&
            idleFor >= this.config.idleThresholdMs
          ) {
            this.isIdle = true;

            await this.queueEvent("idle_started", {
              previousWordCount,
              currentWordCount,
              metadata: {
                gap_seconds: idleFor / 1000,
              },
            });
          }
        }
      }

      const changed = text !== this.lastText;

      const dueForFullSnapshot =
        now - this.lastFullSnapshotAt >=
        this.config.fullSnapshotIntervalMs;

      const isFull = dueForFullSnapshot;

      await LocalQueueManager.addSnapshot({
        client_snapshot_id: generateClientId("snap"),
        session_id: this.sessionId,
        submission_id: this.submissionId,
        timestamp: new Date(now).toISOString(),
        sequence_number: this.sequenceNumber,
        word_count: currentWordCount,
        character_count: text.length,
        content_changed: changed,
        change_type: changed
          ? this.classifyChange(previousWordCount, currentWordCount)
          : "",
        content: text,
        force_full: isFull,
      });

      if (isFull) {
        this.lastFullSnapshotAt = now;
      }

      const queueSize = await LocalQueueManager.queueSize();

      this.onStateUpdate({
        wordCount: currentWordCount,
        charCount: text.length,
        queueSize,
      });
    } catch (error) {
      console.warn(
        "DocumentMonitor: Word document monitoring failed",
        error
      );
    } finally {
      this.isTicking = false;
    }
  }

  private classifyChange(
    previousWords: number,
    currentWords: number
  ) {
    const delta = currentWords - previousWords;

    if (delta > 0) {
      return delta >= this.config.largeInsertionWordThreshold
        ? "large_insertion"
        : "insertion";
    }

    if (delta < 0) return "deletion";

    return "edit";
  }

  private async queueEvent(
    eventType: string,
    data: {
      previousWordCount: number;
      currentWordCount: number;
      wordsAffected?: number;
      metadata?: Record<string, unknown>;
    }
  ) {
    await LocalQueueManager.addEvent({
      client_event_id: generateClientId("evt"),
      session_id: this.sessionId,
      submission_id: this.submissionId,
      event_type: eventType,
      timestamp: new Date().toISOString(),
      sequence_number: this.sequenceNumber,
      previous_word_count: data.previousWordCount,
      new_word_count: data.currentWordCount,
      words_affected: data.wordsAffected || 0,
      detection_method: "office_js_document_state_diff",
      classification_confidence:
        eventType === "large_insertion" ? "HIGH" : "MEDIUM",
      metadata: data.metadata || null,
    });
  }
}
