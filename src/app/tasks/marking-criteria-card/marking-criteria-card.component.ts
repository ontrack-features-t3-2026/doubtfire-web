import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  Input,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  inject,
} from '@angular/core';
import {Subscription, forkJoin} from 'rxjs';
import {
  MARKING_CRITERION_LEVELS,
  MarkingCriterion,
  MarkingCriterionLevel,
  MarkingCriterionResult,
  markingCriterionLevelLabel,
} from 'src/app/api/models/marking-criterion';
import {Task} from 'src/app/api/models/task';
import {MarkingCriteriaService} from 'src/app/api/services/marking-criteria.service';
import {AlertService} from 'src/app/common/services/alert.service';

/**
 * A task's marking criteria (rubric).
 *
 * - With `canRate`, a tutor picks a level for each criterion. Each choice is
 *   saved straight away, and the task cannot be marked complete until every
 *   criterion has one.
 * - Without it, a student reads the criteria before submitting, and sees the
 *   level given for each once the task is complete.
 *
 * Shows nothing when the task does not use marking criteria.
 */
@Component({
  selector: 'f-marking-criteria-card',
  templateUrl: './marking-criteria-card.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class MarkingCriteriaCardComponent implements OnChanges, OnDestroy {
  @Input() task: Task;
  /** Show the tutor's rating controls instead of the student's read-only view. */
  @Input() canRate = false;

  private readonly criteriaService = inject(MarkingCriteriaService);
  private readonly alerts = inject(AlertService);
  private readonly changeDetector = inject(ChangeDetectorRef);

  public readonly levels = MARKING_CRITERION_LEVELS;
  public readonly levelLabel = markingCriterionLevelLabel;

  public criteria: MarkingCriterion[] = [];
  public loading = false;
  public loadFailed = false;
  /** Criterion ids with a rating being saved. */
  public savingIds: Set<number> = new Set();

  private results: Map<number, MarkingCriterionResult> = new Map();
  private loadSub?: Subscription;

  ngOnChanges(changes: SimpleChanges): void {
    const change = changes.task;
    const taskChanged =
      change &&
      (change.previousValue?.project?.id !== change.currentValue?.project?.id ||
        change.previousValue?.definition?.id !== change.currentValue?.definition?.id);

    if (taskChanged || changes.canRate) {
      this.load();
    }
  }

  ngOnDestroy(): void {
    this.loadSub?.unsubscribe();
  }

  public get enabled(): boolean {
    return !!this.task?.definition?.markingCriteriaEnabled;
  }

  public get isComplete(): boolean {
    return this.task?.status === 'complete';
  }

  /** Students see their ratings only once the task is complete (the API enforces this too). */
  public get showRatings(): boolean {
    return this.canRate || this.isComplete;
  }

  public get ratedCount(): number {
    return this.criteria.filter((c) => this.results.has(c.id)).length;
  }

  public get allRated(): boolean {
    return this.criteria.length > 0 && this.ratedCount === this.criteria.length;
  }

  public levelFor(criterion: MarkingCriterion): MarkingCriterionLevel | null {
    return this.results.get(criterion.id)?.level ?? null;
  }

  public rate(criterion: MarkingCriterion, level: MarkingCriterionLevel): void {
    if (!this.canRate || this.levelFor(criterion) === level) {
      return;
    }

    const previous = this.results.get(criterion.id);
    this.results.set(criterion.id, {
      markingCriterionId: criterion.id,
      level,
      assessorId: previous?.assessorId ?? null,
      updatedAt: previous?.updatedAt ?? null,
    });
    this.savingIds.add(criterion.id);

    this.criteriaService
      .saveResults(this.task.project.id, this.task.definition.id, [
        {markingCriterionId: criterion.id, level},
      ])
      .subscribe({
        next: (results) => {
          this.savingIds.delete(criterion.id);
          this.setResults(results);
          this.changeDetector.markForCheck();
        },
        error: (error) => {
          this.savingIds.delete(criterion.id);
          if (previous) {
            this.results.set(criterion.id, previous);
          } else {
            this.results.delete(criterion.id);
          }
          this.alerts.error(`Could not save the rating: ${error}`, 6000);
          this.changeDetector.markForCheck();
        },
      });
  }

  public reload(): void {
    this.load();
  }

  private load(): void {
    this.loadSub?.unsubscribe();
    this.criteria = [];
    this.results = new Map();
    this.loadFailed = false;
    if (!this.enabled || !this.task?.project?.id) {
      return;
    }

    this.loading = true;
    this.loadSub = forkJoin({
      criteria: this.criteriaService.getCriteria(this.task.unit.id, this.task.definition.id),
      results: this.criteriaService.getResults(this.task.project.id, this.task.definition.id),
    }).subscribe({
      next: ({criteria, results}) => {
        this.criteria = criteria;
        this.setResults(results);
        this.loading = false;
        this.changeDetector.markForCheck();
      },
      error: () => {
        this.loading = false;
        this.loadFailed = true;
        this.changeDetector.markForCheck();
      },
    });
  }

  /** The API returns every current rating for the task, so replace what we hold. */
  private setResults(results: MarkingCriterionResult[]): void {
    const pending = [...this.savingIds]
      .map((id) => this.results.get(id))
      .filter((r): r is MarkingCriterionResult => !!r);
    this.results = new Map(results.map((r) => [r.markingCriterionId, r]));
    // Keep optimistic choices still waiting on their own save.
    pending.forEach((r) => this.results.set(r.markingCriterionId, r));
  }
}
