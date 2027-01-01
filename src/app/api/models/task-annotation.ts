/** One annotation on a submission PDF, as the API stores it. */
export type TaskAnnotationKind = 'pin' | 'highlight' | 'drawing';

export interface TaskAnnotation {
  id: number;
  taskId: number;
  kind: TaskAnnotationKind;
  /** 1-based page number. */
  page: number;
  /** Position as fractions of the page (0..1, top-left origin). */
  x: number;
  y: number;
  width: number;
  height: number;
  comment: string | null;
  /** The serialized pdf.js editor, used to redraw highlights and drawings. */
  editorData: Record<string, unknown> | null;
  authorId: number;
  authorName: string;
  canEdit: boolean;
  createdAt: string;
}

/** The current submission PDF version and its annotations. */
export interface TaskAnnotationsSnapshot {
  submissionVersion: string | null;
  annotations: TaskAnnotation[];
}

/** What the client sends when creating an annotation. */
export interface NewTaskAnnotation {
  kind: TaskAnnotationKind;
  page: number;
  x: number;
  y: number;
  width: number;
  height: number;
  comment?: string;
  editorData?: Record<string, unknown>;
}

export type TaskAnnotationChanges = Partial<
  Pick<NewTaskAnnotation, 'x' | 'y' | 'width' | 'height' | 'comment' | 'editorData'>
>;
