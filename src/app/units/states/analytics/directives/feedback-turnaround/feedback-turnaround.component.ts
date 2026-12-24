import {ChangeDetectionStrategy, ChangeDetectorRef, Component, Input, OnInit} from '@angular/core';
import {Unit} from 'src/app/api/models/unit';
import {
  FeedbackTurnaroundRow,
  FeedbackTurnaroundService,
} from 'src/app/api/services/feedback-turnaround.service';

export type FeedbackTurnaroundRange = 'all' | 'last-4-weeks';

/**
 * Staff view of how quickly feedback is given in each tutorial, so a convenor
 * can spot an overloaded tutor.
 */
@Component({
  selector: 'f-feedback-turnaround',
  templateUrl: 'feedback-turnaround.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class FeedbackTurnaroundComponent implements OnInit {
  @Input() unit: Unit;

  public readonly columns = [
    'tutorial',
    'tutor',
    'waitingCount',
    'averageWaitingDays',
    'longestWaitingDays',
    'assessedCount',
    'averageTurnaroundDays',
  ];

  public rows: FeedbackTurnaroundRow[] = [];
  public range: FeedbackTurnaroundRange = 'all';
  public loading = false;
  public failed = false;

  constructor(
    private feedbackTurnaroundService: FeedbackTurnaroundService,
    private changeDetector: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.load();
  }

  public setRange(range: FeedbackTurnaroundRange): void {
    this.range = range;
    this.load();
  }

  public load(): void {
    if (!this.unit) return;

    this.loading = true;
    this.failed = false;
    const since =
      this.range === 'last-4-weeks' ? new Date(Date.now() - 28 * 24 * 60 * 60 * 1000) : undefined;

    this.feedbackTurnaroundService.getForUnit(this.unit.id, since).subscribe({
      next: (rows) => {
        this.rows = rows;
        this.loading = false;
        this.changeDetector.markForCheck();
      },
      error: () => {
        this.rows = [];
        this.loading = false;
        this.failed = true;
        this.changeDetector.markForCheck();
      },
    });
  }

  /** The tutorial with the longest average turnaround, if any feedback has been given. */
  public get slowestTutorial(): FeedbackTurnaroundRow | undefined {
    return this.rows
      .filter((row) => row.averageTurnaroundDays !== null)
      .reduce<FeedbackTurnaroundRow | undefined>(
        (slowest, row) =>
          !slowest || (row.averageTurnaroundDays ?? 0) > (slowest.averageTurnaroundDays ?? 0)
            ? row
            : slowest,
        undefined,
      );
  }
}
