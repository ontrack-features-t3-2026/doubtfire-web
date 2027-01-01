import {HttpClient} from '@angular/common/http';
import {Injectable} from '@angular/core';
import {Observable, map} from 'rxjs';
import {Task} from 'src/app/api/models/task';
import {
  NewTaskAnnotation,
  TaskAnnotation,
  TaskAnnotationChanges,
  TaskAnnotationsSnapshot,
} from 'src/app/api/models/task-annotation';
import API_URL from 'src/app/config/constants/apiUrl';

interface TaskAnnotationJson {
  id: number;
  task_id: number;
  kind: TaskAnnotation['kind'];
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
  comment: string | null;
  editor_data: Record<string, unknown> | null;
  author_id: number;
  author_name: string;
  can_edit: boolean;
  created_at: string;
}

interface TaskAnnotationsListJson {
  submission_version: string | null;
  annotations: TaskAnnotationJson[];
}

/** Reads and changes the annotations tutors put on a task's submission PDF. */
@Injectable({providedIn: 'root'})
export class TaskAnnotationService {
  constructor(private http: HttpClient) {}

  public static fromJson(json: TaskAnnotationJson): TaskAnnotation {
    return {
      id: json.id,
      taskId: json.task_id,
      kind: json.kind,
      page: json.page,
      x: json.x,
      y: json.y,
      width: json.width,
      height: json.height,
      comment: json.comment,
      editorData: json.editor_data,
      authorId: json.author_id,
      authorName: json.author_name,
      canEdit: json.can_edit,
      createdAt: json.created_at,
    };
  }

  private static toJson(data: TaskAnnotationChanges): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    for (const key of ['kind', 'page', 'x', 'y', 'width', 'height', 'comment'] as const) {
      if (key in data) {
        out[key] = (data as Record<string, unknown>)[key];
      }
    }
    if ('editorData' in data) {
      out['editor_data'] = data.editorData;
    }
    return out;
  }

  private url(task: Task, id?: number): string {
    const base = `${API_URL}/projects/${task.project.id}/task_def_id/${task.definition.id}/annotations`;
    return id === undefined ? base : `${base}/${id}`;
  }

  public list(task: Task): Observable<TaskAnnotationsSnapshot> {
    return this.http.get<TaskAnnotationsListJson>(this.url(task)).pipe(
      map((res) => ({
        submissionVersion: res.submission_version ?? null,
        annotations: res.annotations.map(TaskAnnotationService.fromJson),
      })),
    );
  }

  /** Saves several new annotations at once; the student is told once about all of them. */
  public create(
    task: Task,
    annotations: NewTaskAnnotation[],
    submissionVersion: string | null,
  ): Observable<TaskAnnotation[]> {
    const body = {
      submission_version: submissionVersion,
      annotations: annotations.map((a) => TaskAnnotationService.toJson(a)),
    };
    return this.http
      .post<TaskAnnotationJson[]>(this.url(task), body)
      .pipe(map((list) => list.map(TaskAnnotationService.fromJson)));
  }

  public update(
    task: Task,
    id: number,
    changes: TaskAnnotationChanges,
    submissionVersion?: string | null,
  ): Observable<TaskAnnotation> {
    const body = {
      ...TaskAnnotationService.toJson(changes),
      ...(submissionVersion !== undefined ? {submission_version: submissionVersion} : {}),
    };
    return this.http
      .put<TaskAnnotationJson>(this.url(task, id), body)
      .pipe(map(TaskAnnotationService.fromJson));
  }

  public delete(task: Task, id: number): Observable<boolean> {
    return this.http.delete<boolean>(this.url(task, id));
  }
}
