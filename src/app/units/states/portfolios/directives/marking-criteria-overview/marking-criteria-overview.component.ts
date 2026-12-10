import {LegendPosition} from '@glitchtip/ng-charts';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  Input,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  ViewContainerRef,
  inject,
} from '@angular/core';
import {Subscription} from 'rxjs';
import {
  MARKING_CRITERION_LEVELS,
  MarkingCriterionLevel,
  markingCriterionLevelLabel,
} from 'src/app/api/models/marking-criterion';
import {Project} from 'src/app/api/models/project';
import {MarkingCriteriaService} from 'src/app/api/services/marking-criteria.service';
import {ChartBaseComponent} from 'src/app/common/chart-base/chart-base-component/chart-base-component.component';
import {CriterionSummary, RatingsSummary, summariseRatings} from './marking-criteria-summary';

/** Lowest to highest: red, amber, blue, green. */
export const LEVEL_COLOURS: Record<MarkingCriterionLevel, string> = {
  needs_improvement: '#d9534f',
  satisfactory: '#f0ad4e',
  good: '#3b82f6',
  excellent: '#16a34a',
};

/**
 * A convenor's overview of how a student was rated against marking criteria over the
 * trimester: how often each level was given (bar or pie chart), and a line per
 * criterion, weakest first. Shown while assessing the student's portfolio.
 */
@Component({
  selector: 'f-marking-criteria-overview',
  templateUrl: './marking-criteria-overview.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class MarkingCriteriaOverviewComponent
  extends ChartBaseComponent
  implements OnChanges, OnDestroy
{
  @Input() project: Project;

  private readonly criteriaService = inject(MarkingCriteriaService);
  private readonly changeDetector = inject(ChangeDetectorRef);

  public readonly levels = MARKING_CRITERION_LEVELS;
  public readonly levelLabel = markingCriterionLevelLabel;
  public readonly levelColours = LEVEL_COLOURS;
  public readonly legendPosition = LegendPosition.Below;
  public readonly customColors = MARKING_CRITERION_LEVELS.map((level) => ({
    name: level.label,
    value: LEVEL_COLOURS[level.value],
  }));

  public chartType: 'bar' | 'pie' = 'bar';
  public summary: RatingsSummary | null = null;
  public chartData: {name: string; value: number}[] = [];
  public loading = false;
  public loadFailed = false;

  private loadSub?: Subscription;

  constructor() {
    super(inject(ViewContainerRef));
  }

  ngOnChanges(changes: SimpleChanges): void {
    const change = changes.project;
    if (change && change.previousValue?.id !== change.currentValue?.id) {
      this.load();
    }
  }

  ngOnDestroy(): void {
    this.loadSub?.unsubscribe();
  }

  public reload(): void {
    this.load();
  }

  /** Screen reader text for the chart, e.g. "Ratings by level: 3 Satisfactory, 5 Good". */
  public get overallDescription(): string {
    if (!this.summary) {
      return '';
    }
    return `Ratings by level: ${this.levels
      .map((level) => `${this.summary.counts[level.value]} ${level.label}`)
      .join(', ')}`;
  }

  /** Width of one level's segment in a criterion's bar, as a percentage. */
  public share(criterion: CriterionSummary, level: MarkingCriterionLevel): number {
    return criterion.total ? (criterion.counts[level] / criterion.total) * 100 : 0;
  }

  /** Screen reader text for a criterion's bar, e.g. "2 Good, 1 Excellent". */
  public describe(criterion: CriterionSummary): string {
    return this.levels
      .filter((level) => criterion.counts[level.value] > 0)
      .map((level) => `${criterion.counts[level.value]} ${level.label}`)
      .join(', ');
  }

  private load(): void {
    this.loadSub?.unsubscribe();
    this.summary = null;
    this.chartData = [];
    this.loadFailed = false;
    if (!this.project?.id) {
      return;
    }

    this.loading = true;
    this.loadSub = this.criteriaService.getProjectRatings(this.project.id).subscribe({
      next: (ratings) => {
        this.summary = summariseRatings(ratings);
        this.chartData = this.levels.map((level) => ({
          name: level.label,
          value: this.summary.counts[level.value],
        }));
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
}
