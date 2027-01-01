import {ChangeDetectionStrategy, Component, Input} from '@angular/core';
import {MatProgressSpinnerModule} from '@angular/material/progress-spinner';
import {Task} from 'src/app/api/models/task';
import {TaskAnnotationsViewComponent} from './task-annotations-view.component';

/**
 * Defers loading the PDF annotations screen so ngx-extended-pdf-viewer is only
 * downloaded when someone actually opens the Annotations tab.
 */
@Component({
  selector: 'f-task-annotations-tab',
  standalone: true,
  imports: [MatProgressSpinnerModule, TaskAnnotationsViewComponent],
  templateUrl: './task-annotations-tab.component.html',
  styleUrls: ['./task-annotations-tab.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskAnnotationsTabComponent {
  @Input({required: true}) task: Task;
  @Input() canAnnotate = false;
}
