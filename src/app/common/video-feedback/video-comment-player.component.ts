import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  Input,
  OnDestroy,
} from '@angular/core';
import {TaskComment} from 'src/app/api/models/doubtfire-model';
import {FileDownloaderService} from '../file-downloader/file-downloader.service';

/**
 * A video feedback comment. The video only downloads when someone presses play, and its size
 * shows first, so opening a task on a phone doesn't use data for every video in the thread.
 */
@Component({
  selector: 'f-video-comment-player',
  templateUrl: './video-comment-player.component.html',
  styleUrls: ['./video-comment-player.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class VideoCommentPlayerComponent implements OnDestroy {
  @Input() comment: TaskComment;

  public videoUrl: string | null = null;
  public loading = false;
  public failed = false;

  constructor(
    private fileDownloader: FileDownloaderService,
    private changeDetector: ChangeDetectorRef,
  ) {}

  public get sizeLabel(): string | null {
    const bytes = this.comment?.attachmentByteSize;
    return bytes ? `${(bytes / 1_000_000).toFixed(1)} MB` : null;
  }

  public load(): void {
    if (this.loading || this.videoUrl) {
      return;
    }
    this.loading = true;
    this.failed = false;
    this.fileDownloader.downloadBlob(
      this.comment.attachmentUrl,
      (blobUrl: string) => {
        this.videoUrl = blobUrl;
        this.loading = false;
        this.changeDetector.markForCheck();
      },
      () => {
        this.loading = false;
        this.failed = true;
        this.changeDetector.markForCheck();
      },
    );
  }

  ngOnDestroy(): void {
    if (this.videoUrl) {
      this.fileDownloader.releaseBlob(this.videoUrl);
    }
  }
}
