// The story engine: a queue of lines per beat, then an A/B choice; the
// characters "play it out" in the chosen lines before the case moves on.
// Wrong answers are setbacks, not dead ends: the choice is re-offered after
// a comic or chilling consequence (the Framed! contract).

import type { Beat, Line } from './story';
import { STORY } from './story';

export interface EngineCallbacks {
  onBeat(beat: Beat): void;
  onLine(line: Line): void;
  onChoices(choices: { prompt: string; options: string[] } | null): void;
  onJournal(journal: string[]): void;
  onCard(card: { title: string; body: string; button: string; resume?: boolean } | null): void;
}

export class Engine {
  journal: string[] = [];
  picks: string[] = [];
  beatId = '';
  private beat: Beat | null = null;
  private queue: Line[] = [];
  private retrying = false;
  private resolved = false;
  private phase: 'lines' | 'choice' | 'card' = 'lines';
  private readonly cb: EngineCallbacks;

  constructor(cb: EngineCallbacks) {
    this.cb = cb;
  }

  start(id: string): void {
    this.beatId = id;
    this.enter();
  }

  resume(beatId: string, journal: string[], picks: string[]): void {
    this.journal = journal;
    this.picks = picks;
    this.start(beatId);
  }

  get inStory(): boolean {
    return this.beat !== null && this.beat.scene !== 'none';
  }

  get currentBeat(): Beat | null {
    return this.beat;
  }

  private enter(): void {
    const beat = STORY[this.beatId];
    this.beat = beat ?? null;
    if (beat === undefined) {
      // a beat id with no script yet: hold honestly rather than crash
      this.phase = 'card';
      this.cb.onCard({
        title: 'The case continues…',
        body: 'This chapter has not been written yet. The next round of the build carries it.',
        button: 'Back to the village',
      });
      return;
    }
    this.queue = [...beat.lines];
    this.retrying = false;
    this.resolved = false;
    if (beat.card !== undefined) {
      this.phase = 'card';
      this.cb.onCard(beat.card);
      return;
    }
    this.phase = 'lines';
    this.cb.onBeat(beat);
    this.cb.onJournal(this.journal);
    const first = this.queue.shift();
    if (first !== undefined) this.cb.onLine(first);
  }

  /** click / space during lines */
  advance(): void {
    if (this.phase !== 'lines') return;
    const l = this.queue.shift();
    if (l !== undefined) {
      this.cb.onLine(l);
      return;
    }
    if (!this.resolved && this.beat?.choice !== undefined) this.showChoice();
    else this.afterLines();
  }

  private afterLines(): void {
    if (this.retrying) {
      this.retrying = false;
      this.showChoice();
      return;
    }
    const nx = this.beat?.next;
    if (nx === undefined || nx === null) {
      this.phase = 'card';
      this.cb.onCard({
        title: 'Case closed',
        body: 'The end of the round-three script. The night watch arrives in the next round.',
        button: 'Back to the village',
      });
      return;
    }
    this.start(nx);
  }

  private showChoice(): void {
    const c = this.beat?.choice;
    if (c === undefined) {
      this.phase = 'lines';
      this.queue = [];
      this.afterLines();
      return;
    }
    this.resolved = true;
    this.phase = 'choice';
    this.cb.onChoices({ prompt: c.prompt, options: c.options.map((o) => o.label) });
  }

  pick(i: number): void {
    if (this.phase !== 'choice' || this.beat === null) return;
    const opt = this.beat.choice?.options[i];
    if (opt === undefined) return;
    this.picks.push(`${this.beatId}:${i}`);
    this.cb.onChoices(null);
    if (opt.journal !== undefined) {
      this.journal.push(opt.journal);
      this.cb.onJournal(this.journal);
    }
    this.queue = [...opt.lines];
    this.phase = 'lines';
    this.retrying = opt.ok !== true;
    const first = this.queue.shift();
    if (first !== undefined) this.cb.onLine(first);
    else this.afterLines();
  }

  /** card buttons */
  cardAction(resume: boolean): void {
    if (resume) return; // main handles resume before calling
    if (this.beatId === 'title') {
      this.start('b1');
      return;
    }
    this.exit();
  }

  /** leave the story and return to the village map */
  exit(): void {
    this.beat = null;
    this.phase = 'card';
    this.cb.onCard(null);
  }
}