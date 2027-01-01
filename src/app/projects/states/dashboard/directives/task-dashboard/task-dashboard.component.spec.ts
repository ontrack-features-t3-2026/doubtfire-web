import {beforeEach, describe, expect, it} from 'vitest';
import {NO_ERRORS_SCHEMA} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {ActivatedRoute} from '@angular/router';
import {TaskService} from 'src/app/api/services/task.service';
import {UserService} from 'src/app/api/services/user.service';
import {FileDownloaderService} from 'src/app/common/file-downloader/file-downloader.service';
import {UnsavedAnnotationsService} from 'src/app/tasks/task-annotations/unsaved-annotations.service';
import {DashboardViews, SelectedTaskService} from '../../selected-task.service';
import {TaskDashboardComponent} from './task-dashboard.component';

const emptyProvider = {};

describe('TaskDashboardComponent', () => {
  let component: TaskDashboardComponent;
  let fixture: ComponentFixture<TaskDashboardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [TaskDashboardComponent],
      providers: [
        {provide: TaskService, useValue: emptyProvider},
        {provide: FileDownloaderService, useValue: emptyProvider},
        {provide: ActivatedRoute, useValue: emptyProvider},
        {provide: UserService, useValue: emptyProvider},
        {provide: SelectedTaskService, useValue: emptyProvider},
      ],
      schemas: [NO_ERRORS_SCHEMA],
    })
      .overrideComponent(TaskDashboardComponent, {set: {template: ''}})
      .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(TaskDashboardComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('keeps the Annotations tab open when the tutor cancels discarding unsaved work', () => {
    const unsaved = TestBed.inject(UnsavedAnnotationsService);
    let allowLeave = false;
    const unregister = unsaved.registerGuard(() => allowLeave);

    component.setSelectedDashboardView(DashboardViews.annotations);
    expect(component.currentView).toBe(DashboardViews.annotations);

    component.setSelectedDashboardView(DashboardViews.details);
    expect(component.currentView).toBe(DashboardViews.annotations);

    allowLeave = true;
    component.setSelectedDashboardView(DashboardViews.details);
    expect(component.currentView).toBe(DashboardViews.details);

    unregister();
  });
});
