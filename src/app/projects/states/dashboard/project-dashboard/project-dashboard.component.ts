/* eslint-disable @typescript-eslint/no-explicit-any */
import {CdkDragEnd, CdkDragMove, CdkDragStart} from '@angular/cdk/drag-drop';
import {BreakpointObserver} from '@angular/cdk/layout';
import {Location} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnDestroy,
  OnInit,
  Output,
  ViewChild,
} from '@angular/core';
import {ActivatedRoute} from '@angular/router';
import {BehaviorSubject, Observable, Subject, first, of, takeUntil} from 'rxjs';
import {Project, TaskDefinition} from 'src/app/api/models/doubtfire-model';
import {ProjectService} from 'src/app/api/services/project.service';
import {UnitService} from 'src/app/api/services/unit.service';
import {UserService} from 'src/app/api/services/user.service';
import {FUnitTaskListComponent} from 'src/app/units/task-viewer/directives/unit-task-list/unit-task-list.component';
import {GlobalStateService, ViewType} from '../../index/global-state.service';

/**
 * Below this width the task list and the task no longer fit side by side: the list is
 * 400px and the task needs about 456px for its three tabs and actions button.
 * 960px is the app's next existing breakpoint.
 */
export const SINGLE_PANE_BREAKPOINT = '(max-width: 959.98px)';

@Component({
  selector: 'f-project-dashboard',
  templateUrl: './project-dashboard.component.html',
  styleUrl: './project-dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class ProjectDashboardComponent implements OnInit, OnDestroy {
  @Input() public project$: Observable<Project>;
  @Input() public defaultTaskListCollapsed = false;
  @Input() public taskSelectionUrlBase: unknown[] | null = null;
  @Input() public showSubmittedGrade?: boolean = false;
  @Input() public set taskListWidth(width: number | undefined) {
    if (typeof width === 'number') {
      this._leftWidth = width;
    }
  }

  @Output() public taskListWidthChange: EventEmitter<number> = new EventEmitter();

  @ViewChild('leftPanel') private leftPanel?: FUnitTaskListComponent;
  @ViewChild('leftPanel', {read: ElementRef}) private leftPanelElement?: ElementRef<HTMLElement>;
  @ViewChild('taskHeading') private taskHeading?: ElementRef<HTMLElement>;

  /**
   * The currently selected task definition - selected in the unit task list.
   * This is crated here, and passed to children to interact with and share across context.
   */
  public selectedTaskDefinition$: BehaviorSubject<TaskDefinition> =
    new BehaviorSubject<TaskDefinition>(null);

  subs$: Observable<unknown> = of(true);
  readonly skeletonRows = Array.from({length: 20}, (_, index) => index);
  readonly skeletonWeeks = Array.from({length: 14}, (_, index) => index);
  private readonly projectSubject: BehaviorSubject<Project> = new BehaviorSubject(null);

  private readonly destroy$: Subject<void> = new Subject();
  private projectReady = false;

  projectTasks = [];

  constructor(
    private currentUser: UserService,
    private projectService: ProjectService,
    private unitService: UnitService,
    private globalStateService: GlobalStateService,
    private route: ActivatedRoute,
    private breakpointObserver: BreakpointObserver,
    private location: Location,
  ) {}

  public readonly taskListCollapsedWidth = 75;
  public readonly taskListExpandedWidth = 400;
  public readonly taskListCollapseThreshold = 125;
  private _leftWidth = this.taskListExpandedWidth;
  public lastX;
  public startWidth = 0;

  public startLeftX = 0;
  public isCommentsNarrow = false;
  public commentsCollapsed = false;
  /** True below 960px, where the list, progress, task and comments each take the full width. */
  public isSinglePane = false;
  /** In the single pane, whether the progress overview shows instead of the task list. */
  public showProgress = false;
  /** In the single pane, whether the comments show instead of the task. */
  public phoneCommentsOpen = false;
  /**
   * New comments when the task was opened. The hidden comments viewer marks comments as
   * read as soon as it loads them, so the count is kept here for the Comments button.
   */
  public newCommentsOnOpen = 0;
  private lastSelectedTaskDefinition: TaskDefinition | null = null;

  private readonly commentsBreakpoint = '(max-width: 999.98px)';

  public get commentsPanelCollapsed(): boolean {
    return this.commentsCollapsed;
  }

  public get taskListCollapsed(): boolean {
    return this.leftWidth < this.taskListCollapseThreshold;
  }

  public get leftWidth(): number {
    return this._leftWidth;
  }

  public set leftWidth(width: number) {
    this._leftWidth = width;
    this.taskListWidthChange.emit(width);
  }

  public isProjectTaskListReady(project: Project): boolean {
    return (
      this.projectReady &&
      !!project?.id &&
      !!project.unit?.id &&
      project.targetGrade !== undefined &&
      project.targetGrade !== null
    );
  }

  public taskDefinitionsForProject(project: Project): readonly TaskDefinition[] {
    if (!this.isProjectTaskListReady(project)) {
      return [];
    }

    return project.unit.taskDefinitions;
  }

  startedDragging(event: CdkDragStart, boundary: HTMLElement) {
    document.body.classList.add('split-pane-resizing');
    event.source.element.nativeElement.classList.add('hovering');
    const rect = boundary.getBoundingClientRect();
    // x relative to the container
    this.startLeftX = (event.event as MouseEvent).clientX - rect.left;
    this.startWidth = this.leftWidth;
  }

  dragging(event: CdkDragMove, boundary: HTMLElement) {
    const rect = boundary.getBoundingClientRect();
    const x = (event.event as MouseEvent).clientX - rect.left;

    const delta = x - this.startLeftX;
    const newWidth = this.startWidth + delta;

    this.leftWidth = Math.max(this.taskListCollapsedWidth, Math.min(500, newWidth));

    // keep the handle visually glued to the divider
    event.source.reset();
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  stoppedDragging(event: CdkDragEnd, _div: HTMLDivElement) {
    document.body.classList.remove('split-pane-resizing');
    event.source.element.nativeElement.classList.remove('hovering');
  }

  ngOnInit(): void {
    this.breakpointObserver
      .observe(SINGLE_PANE_BREAKPOINT)
      .pipe(takeUntil(this.destroy$))
      .subscribe(({matches}) => {
        // The staff portfolio page embeds this dashboard with its own layout, so it keeps both panes.
        this.isSinglePane = matches && !this.taskSelectionUrlBase;
      });

    this.selectedTaskDefinition$
      .pipe(takeUntil(this.destroy$))
      .subscribe((taskDefinition) => this.onSelectedTaskDefinitionChange(taskDefinition));

    this.breakpointObserver
      .observe(this.commentsBreakpoint)
      .pipe(takeUntil(this.destroy$))
      .subscribe(({matches}) => {
        this.isCommentsNarrow = matches;
        this.commentsCollapsed = matches;
        window.dispatchEvent(new Event('resize'));
      });

    if (this.defaultTaskListCollapsed) {
      this.leftWidth = this.taskListCollapsedWidth;
    }

    const initialProject$ =
      this.project$ ?? of(this.route.parent?.snapshot.data.project as Project);
    this.project$ = this.projectSubject.asObservable();
    initialProject$.pipe(first()).subscribe((project) => {
      this.projectSubject.next(project);
      this.loadProject(
        project?.id ?? Number(this.route.parent?.snapshot.paramMap.get('projectId')),
      );
    });

    window.dispatchEvent(new Event('resize'));
  }

  ngOnDestroy(): void {
    document.body.classList.remove('split-pane-resizing');
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Return from a task to the list. When the task was opened from the list, go back in
   * history so browser Back and this button agree. Otherwise, such as after following a
   * link, clear the selection in place.
   */
  public backToTasks(): void {
    const selected = this.selectedTaskDefinition$.value;
    if ((this.location.getState() as {fromTaskList?: boolean} | null)?.fromTaskList) {
      this.location.back();
    } else if (selected && this.leftPanel) {
      // Selecting the open task again clears it and updates the URL.
      this.leftPanel.setSelectedTaskDefinition(selected);
    } else {
      this.selectedTaskDefinition$.next(null);
    }
  }

  public openPhoneComments(): void {
    this.phoneCommentsOpen = true;
    this.newCommentsOnOpen = 0;
  }

  public closePhoneComments(): void {
    this.phoneCommentsOpen = false;
    this.focusAfterRender(() => this.taskHeading?.nativeElement);
  }

  private onSelectedTaskDefinitionChange(taskDefinition: TaskDefinition | null): void {
    const previous = this.lastSelectedTaskDefinition;
    this.lastSelectedTaskDefinition = taskDefinition;
    this.phoneCommentsOpen = false;

    const project = this.projectSubject.value;
    this.newCommentsOnOpen = taskDefinition
      ? (project?.findTaskForDefinition(taskDefinition.id)?.numNewComments ?? 0)
      : 0;

    if (!this.isSinglePane || taskDefinition?.id === previous?.id) {
      return;
    }

    if (taskDefinition && !previous) {
      // Opened from the list: move focus to the task, as the list is now hidden.
      this.focusAfterRender(() => this.taskHeading?.nativeElement);
    } else if (!taskDefinition && previous) {
      // Back to the list: return focus to the task that was open.
      this.focusAfterRender(
        () => this.taskRowFor(previous) ?? this.leftPanelElement?.nativeElement,
      );
    }
  }

  private taskRowFor(taskDefinition: TaskDefinition): HTMLElement | null {
    return (
      this.leftPanelElement?.nativeElement.querySelector<HTMLElement>(
        `[data-task-abbreviation="${CSS.escape(taskDefinition.abbreviation)}"]`,
      ) ?? null
    );
  }

  private focusAfterRender(target: () => HTMLElement | null | undefined): void {
    setTimeout(() => target()?.focus({preventScroll: true}));
  }

  public toggleCommentsPanel(): void {
    this.commentsCollapsed = !this.commentsCollapsed;
    window.dispatchEvent(new Event('resize'));
  }

  private loadProject(projectId: number): void {
    if (!projectId) {
      return;
    }

    this.projectService
      .get(
        {id: projectId},
        {
          cacheBehaviourOnGet: 'cacheQuery',
          mappingCompleteCallback: (project: Project) => this.loadUnit(project),
        },
      )
      .subscribe();
  }

  private loadUnit(project: Project): void {
    const unitId = project.unit?.id;
    if (!unitId) {
      this.showLoadedProject(project);
      return;
    }

    this.unitService.get(unitId).subscribe({
      next: (unit) => {
        project.unit = unit;
        unit.studentCache.add(project);
        this.showLoadedProject(project);
      },
      error: () => {
        this.showLoadedProject(project);
      },
    });
  }

  private showLoadedProject(project: Project): void {
    this.projectReady = true;
    this.globalStateService.setView(ViewType.PROJECT, project);
    this.projectSubject.next(project);
  }
}
