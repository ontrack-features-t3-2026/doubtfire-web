import {inject} from '@angular/core';
import {CanDeactivateFn} from '@angular/router';
import {UnsavedAnnotationsService} from 'src/app/tasks/task-annotations/unsaved-annotations.service';

/** Warns before navigating away when the tutor has unsaved PDF annotations. */
export const unsavedAnnotationsGuard: CanDeactivateFn<unknown> = () =>
  inject(UnsavedAnnotationsService).canLeave();
