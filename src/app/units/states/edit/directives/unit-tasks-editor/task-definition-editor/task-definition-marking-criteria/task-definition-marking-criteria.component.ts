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
  MAX_MARKING_CRITERIA_PER_TASK,
  MarkingCriterion,
} from 'src/app/api/models/marking-criterion';
import {TaskDefinition} from 'src/app/api/models/task-definition';
import {MarkingCriteriaService} from 'src/app/api/services/marking-criteria.service';
import {ConfirmationModalService} from 'src/app/common/modals/confirmation-modal/confirmation-modal.service';
import {AlertService} from 'src/app/common/services/alert.service';

interface CriterionDraft {
  title: string;
  description: string;
}

/**
 * Lets a convenor switch marking criteria on for a task and write the criteria
 * (up to six). Criteria are saved straight away; the on/off switch is saved
 * with the rest of the task.
 */
@Component({
  selector: 'f-task-definition-marking-criteria',
  templateUrl: 'task-definition-marking-criteria.component.html',
  styleUrls: ['task-definition-marking-criteria.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class TaskDefinitionMarkingCriteriaComponent implements OnChanges, OnDestroy {
  @Input() taskDefinition: TaskDefinition;

  private readonly criteriaService = inject(MarkingCriteriaService);
  private readonly alerts = inject(AlertService);
  private readonly confirmation = inject(ConfirmationModalService);
  private readonly changeDetector = inject(ChangeDetectorRef);

  public readonly maxCriteria = MAX_MARKING_CRITERIA_PER_TASK;
  public criteria: MarkingCriterion[] = [];
  public loading = false;
  public saving = false;

  /** The criterion being edited, and its unsaved text. */
  public editingId: number | null = null;
  public editDraft: CriterionDraft = {title: '', description: ''};

  public adding = false;
  public newDraft: CriterionDraft = {title: '', description: ''};

  private loadSub?: Subscription;

  ngOnChanges(changes: SimpleChanges): void {
    const change = changes.taskDefinition;
    if (change && change.previousValue?.id !== change.currentValue?.id) {
      this.resetForms();
      this.load();
    }
  }

  ngOnDestroy(): void {
    this.loadSub?.unsubscribe();
  }

  /** Criteria can only be added once the task itself has been saved. */
  public get isSavedTask(): boolean {
    return !!this.taskDefinition?.id;
  }

  public get atLimit(): boolean {
    return this.criteria.length >= this.maxCriteria;
  }

  public get switchedOnWithoutCriteria(): boolean {
    return !!this.taskDefinition?.markingCriteriaEnabled && this.criteria.length === 0;
  }

  public startAdding(): void {
    this.cancelEdit();
    this.adding = true;
    this.newDraft = {title: '', description: ''};
  }

  public cancelAdding(): void {
    this.adding = false;
    this.newDraft = {title: '', description: ''};
  }

  public addCriterion(): void {
    const title = this.newDraft.title.trim();
    if (!title || this.saving || this.atLimit) {
      return;
    }

    this.saving = true;
    this.criteriaService
      .createCriterion(this.unitId, this.taskDefinition.id, {
        title,
        description: this.newDraft.description.trim() || null,
      })
      .subscribe({
        next: (criterion) => {
          this.criteria = [...this.criteria, criterion];
          this.saving = false;
          this.cancelAdding();
          this.alerts.success('Criterion added', 2000);
          this.changeDetector.markForCheck();
        },
        error: (error) => {
          this.saving = false;
          this.alerts.error(`Could not add the criterion: ${error}`, 6000);
          this.changeDetector.markForCheck();
        },
      });
  }

  public isEditing(criterion: MarkingCriterion): boolean {
    return this.editingId === criterion.id;
  }

  public startEdit(criterion: MarkingCriterion): void {
    this.cancelAdding();
    this.editingId = criterion.id;
    this.editDraft = {title: criterion.title, description: criterion.description ?? ''};
  }

  public cancelEdit(): void {
    this.editingId = null;
    this.editDraft = {title: '', description: ''};
  }

  public saveEdit(criterion: MarkingCriterion): void {
    const title = this.editDraft.title.trim();
    if (!title || this.saving) {
      return;
    }

    this.saving = true;
    this.criteriaService
      .updateCriterion(this.unitId, this.taskDefinition.id, criterion.id, {
        title,
        description: this.editDraft.description.trim() || null,
      })
      .subscribe({
        next: (updated) => {
          this.replace(updated);
          this.saving = false;
          this.cancelEdit();
          this.alerts.success('Criterion saved', 2000);
          this.changeDetector.markForCheck();
        },
        error: (error) => {
          this.saving = false;
          this.alerts.error(`Could not save the criterion: ${error}`, 6000);
          this.changeDetector.markForCheck();
        },
      });
  }

  public confirmDelete(criterion: MarkingCriterion): void {
    this.confirmation.show(
      'Delete criterion',
      `Delete "${criterion.title}"? Any ratings tutors have already given against it are deleted too.`,
      () => this.deleteCriterion(criterion),
      undefined,
      'Delete',
    );
  }

  /**
   * Swap a criterion with its neighbour, then renumber every criterion 0, 1, 2 ...
   * so positions stay contiguous even after deletions.
   */
  public move(index: number, direction: -1 | 1): void {
    const target = index + direction;
    if (this.saving || target < 0 || target >= this.criteria.length) {
      return;
    }

    const previous = this.criteria;
    const reordered = [...this.criteria];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];

    const updates = reordered
      .map((criterion, position) => ({criterion, position}))
      .filter(({criterion, position}) => criterion.position !== position)
      .map(({criterion, position}) =>
        this.criteriaService.updateCriterion(this.unitId, this.taskDefinition.id, criterion.id, {
          position,
        }),
      );

    this.criteria = reordered.map((criterion, position) => ({...criterion, position}));
    if (!updates.length) {
      return;
    }

    this.saving = true;
    forkJoin(updates).subscribe({
      next: () => {
        this.saving = false;
        this.changeDetector.markForCheck();
      },
      error: (error) => {
        this.saving = false;
        this.criteria = previous;
        this.alerts.error(`Could not reorder the criteria: ${error}`, 6000);
        this.load();
      },
    });
  }

  private deleteCriterion(criterion: MarkingCriterion): void {
    this.saving = true;
    this.criteriaService
      .deleteCriterion(this.unitId, this.taskDefinition.id, criterion.id)
      .subscribe({
        next: () => {
          this.criteria = this.criteria.filter((c) => c.id !== criterion.id);
          this.saving = false;
          if (this.editingId === criterion.id) {
            this.cancelEdit();
          }
          this.alerts.success('Criterion deleted', 2000);
          this.changeDetector.markForCheck();
        },
        error: (error) => {
          this.saving = false;
          this.alerts.error(`Could not delete the criterion: ${error}`, 6000);
          this.changeDetector.markForCheck();
        },
      });
  }

  private load(): void {
    this.loadSub?.unsubscribe();
    this.criteria = [];
    if (!this.isSavedTask) {
      return;
    }

    this.loading = true;
    this.loadSub = this.criteriaService.getCriteria(this.unitId, this.taskDefinition.id).subscribe({
      next: (criteria) => {
        this.criteria = criteria;
        this.loading = false;
        this.changeDetector.markForCheck();
      },
      error: (error) => {
        this.loading = false;
        this.alerts.error(`Could not load the marking criteria: ${error}`, 6000);
        this.changeDetector.markForCheck();
      },
    });
  }

  private replace(updated: MarkingCriterion): void {
    this.criteria = this.criteria
      .map((c) => (c.id === updated.id ? updated : c))
      .sort((a, b) => a.position - b.position || a.id - b.id);
  }

  private resetForms(): void {
    this.cancelAdding();
    this.cancelEdit();
  }

  private get unitId(): number {
    return this.taskDefinition.unit.id;
  }
}
