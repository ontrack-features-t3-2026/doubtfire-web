import {beforeEach, describe, expect, it} from 'vitest';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {Task} from 'src/app/api/models/doubtfire-model';
import {ExtensionComment} from 'src/app/api/models/task-comment/extension-comment';
import {AlertService} from 'src/app/common/services/alert.service';
import {ExtensionCommentComponent} from './extension-comment.component';

describe('ExtensionCommentComponent request history', () => {
  let fixture: ComponentFixture<ExtensionCommentComponent>;
  let staffView: {currentUserIsStaff: boolean};

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ExtensionCommentComponent],
      providers: [{provide: AlertService, useValue: {}}],
    }).compileComponents();

    fixture = TestBed.createComponent(ExtensionCommentComponent);
    staffView = {currentUserIsStaff: true};
    fixture.componentInstance.task = {unit: staffView} as unknown as Task;
  });

  function render(
    previousRequestCount?: number,
    assessed = false,
    previousGrantedCount?: number,
  ): string {
    fixture.componentInstance.comment = {
      author: {name: 'Synthetic student'},
      text: 'Synthetic request reason',
      weeksRequested: 1,
      previousRequestCount,
      previousGrantedCount,
      assessed,
      extensionResponse: 'Extension granted',
    } as unknown as ExtensionComment;
    fixture.detectChanges();
    return fixture.nativeElement.textContent.replace(/\s+/g, ' ').trim();
  }

  it('shows zero previous requests on a first pending request', () => {
    expect(render(0)).toContain('Previous requests in this unit: 0');
  });

  it('shows the historical count on a later pending request', () => {
    expect(render(2)).toContain('Previous requests in this unit: 2');
  });

  it('retains the count when the request has been assessed', () => {
    expect(render(2, true)).toContain('Previous requests in this unit: 2');
  });

  it('does not invent a count if the API has not supplied one', () => {
    expect(render()).not.toContain('Previous requests in this unit:');
  });

  it('shows how many earlier requests were granted', () => {
    expect(render(3, false, 2)).toContain('Previous requests in this unit: 3 (2 granted)');
  });

  it('keeps showing the granted count after the request is assessed', () => {
    expect(render(2, true, 1)).toContain('Previous requests in this unit: 2 (1 granted)');
  });

  it('shows zero granted on a first request', () => {
    expect(render(0, false, 0)).toContain('Previous requests in this unit: 0 (0 granted)');
  });

  it('leaves out the granted part if the API has not supplied it', () => {
    const text = render(2);
    expect(text).toContain('Previous requests in this unit: 2');
    expect(text).not.toContain('granted)');
  });

  it('does not show staff history text in the student view', () => {
    staffView.currentUserIsStaff = false;
    expect(render(2, false, 1)).not.toContain('Previous requests in this unit:');
  });
});
