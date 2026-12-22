import {afterEach, describe, expect, it, vi} from 'vitest';
import {ChangeDetectorRef} from '@angular/core';
import {TaskComment} from 'src/app/api/models/doubtfire-model';
import {FileDownloaderService} from '../file-downloader/file-downloader.service';
import {VideoCommentPlayerComponent} from './video-comment-player.component';

const player = (downloadBlob: FileDownloaderService['downloadBlob']) => {
  const releaseBlob = vi.fn();
  const component = new VideoCommentPlayerComponent(
    {downloadBlob, releaseBlob} as unknown as FileDownloaderService,
    {markForCheck: vi.fn()} as unknown as ChangeDetectorRef,
  );
  component.comment = {
    attachmentUrl:
      'http://localhost:3000/api/projects/1/task_def_id/2/comments/3?as_attachment=false',
    attachmentByteSize: 12_345_678,
  } as unknown as TaskComment;
  return {component, releaseBlob};
};

describe('VideoCommentPlayerComponent', () => {
  afterEach(() => vi.restoreAllMocks());

  it('shows the size before downloading anything', () => {
    const download = vi.fn();
    const {component} = player(download);

    expect(component.sizeLabel).toBe('12.3 MB');
    expect(download).not.toHaveBeenCalled();
  });

  it('downloads the video once when play is pressed, and frees it afterwards', () => {
    const download = vi.fn((_url, success) => success('blob:video', undefined));
    const {component, releaseBlob} = player(download);

    component.load();
    component.load();

    expect(download).toHaveBeenCalledTimes(1);
    expect(component.videoUrl).toBe('blob:video');
    component.ngOnDestroy();
    expect(releaseBlob).toHaveBeenCalledWith('blob:video');
  });

  it('lets the student try again when the download fails', () => {
    const download = vi.fn((_url, _success, failure) => failure(new Error('offline')));
    const {component} = player(download);

    component.load();

    expect(component.failed).toBe(true);
    expect(component.loading).toBe(false);
  });
});
