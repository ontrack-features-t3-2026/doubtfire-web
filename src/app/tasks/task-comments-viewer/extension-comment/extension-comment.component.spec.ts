import {beforeEach, describe, expect, it} from 'vitest';
import {NO_ERRORS_SCHEMA} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {Task} from 'src/app/api/models/doubtfire-model';
import {ExtensionComment} from 'src/app/api/models/task-comment/extension-comment';
import {AlertService} from 'src/app/common/services/alert.service';
import {ExtensionCommentComponent} from './extension-comment.component';

describe('ExtensionCommentComponent request history', () => {
  let fixture: ComponentFixture<ExtensionCommentComponent>;
  let component: ExtensionCommentComponent;

  function render(
    isStaff: boolean,
    counts?: {requested: number; granted: number},
  ): HTMLElement | null {
    component.task = {unit: {currentUserIsStaff: isStaff}} as unknown as Task;
    component.comment = {
      assessed: false,
      weeksRequested: 1,
      text: 'Unwell this week',
      author: {name: 'Sam Student'},
      studentExtensionRequests: counts,
    } as unknown as ExtensionComment;
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('[data-testid="extension-request-history"]');
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ExtensionCommentComponent],
      providers: [{provide: AlertService, useValue: {}}],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();

    fixture = TestBed.createComponent(ExtensionCommentComponent);
    component = fixture.componentInstance;
  });

  it('shows staff how many extensions the student has requested and been granted', () => {
    const history = render(true, {requested: 3, granted: 2});

    expect(history?.textContent).toContain('3 extension requests in this unit (2 granted)');
  });

  it('uses the singular for a first request', () => {
    expect(render(true, {requested: 1, granted: 0})?.textContent).toContain(
      '1 extension request in this unit (0 granted)',
    );
  });

  it('never shows the history to students, even if counts were present', () => {
    expect(render(false, {requested: 3, granted: 2})).toBeNull();
  });

  it('shows nothing when the API sends no counts', () => {
    expect(render(true, undefined)).toBeNull();
  });
});
