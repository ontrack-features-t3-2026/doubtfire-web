# Video feedback

Staff record their screen and voice while they go through a submission, preview it, and send
it as a feedback comment. Students play it in the task's comment thread.

## Web (this repository)

| Piece | File |
|---|---|
| Recording (screen + microphone, format, time limit) | `src/app/common/video-feedback/video-feedback-recorder.ts` |
| Record, preview and send dialog | `src/app/common/video-feedback/video-feedback-dialog.component.*` |
| Player in the comment thread | `src/app/common/video-feedback/video-comment-player.component.*` |
| "Record video feedback" button (staff only) | `src/app/tasks/task-comment-composer/task-comment-composer.component.*` |
| Upload | `TaskCommentService.addComment(task, blob, 'video')` |

**Switched off for now:** `videoFeedback: false` in `src/environments/environment*.ts`. Set it to `true` once the API change (doubtfire-api branch `feat/video-feedback-api`) is merged, so a video is never saved as audio.

**Who sees the button:** staff on the task, in a browser that can record the screen (desktop Chrome, Edge, Firefox, Safari on HTTPS or `localhost`). Phones and plain-HTTP addresses don't show it.

**Limits:** 5 minutes, stopping by itself, with a warning in the last 30 seconds. About 700 kbps video + 64 kbps audio, so 5 minutes is about 28.7 MB, under the 30 MB comment limit. A larger file can't be sent.

**Format:** MP4 where the browser can record it (it plays everywhere, including iPhones), otherwise WebM.

**Privacy:** the dialog asks staff to share one tab or window, not the whole screen. The video is stored like other comment attachments and deleted with the comment.

**Playback:** the player shows the size first and only downloads the video when someone presses play.

## API contract (built in doubtfire-api `feat/video-feedback-api`)

The web sends the video to the existing comment endpoint:

```text
POST /api/projects/:project_id/task_def_id/:task_definition_id/comments
multipart/form-data
  attachment       the video file, named video-feedback.mp4 or video-feedback.webm
  attachment_kind  "video"
```

It expects the comment back with:

```json
{"type": "video", "has_attachment": true, "attachment_byte_size": 12345678, "...": "the usual comment fields"}
```

and `GET .../comments/:id` to stream the video (Range requests are already supported).

### Why `attachment_kind`

Today `CommentAttachmentPolicy` treats `.webm`/`.mp4` as **audio** and converts them to `.wav`, which drops the picture. A screen recording and a voice recording can both be `video/webm`, so the web says explicitly which one it is, and the API keeps audio unchanged.

### API changes needed (small)

1. `CommentAttachmentPolicy`: a `video` category (`webm`, `mp4`; `video/webm`, `video/mp4`), used only when `attachment_kind == 'video'`.
2. `TaskCommentsApi` POST: accept `attachment_kind`. Refuse video from students (only staff on the unit) and at 30 MB or more.
3. `TaskComment#add_attachment`: for `video`, keep the file as it is (no conversion) with its extension.
4. Add `video` wherever comment types are listed:
   - `task_comment.rb` lines 71, 72 and 100
   - `task.rb` lines 948 and 958. **These two decide whether a comment counts as feedback.**
   - `task.rb` line 1308
   - `task_comments_api.rb` line 98
   - `comment_entity.rb` line 6
   - `unit_role.rb` line 176
   - `weekly_summary_notification_builder.rb` line 4
   - `pdf_file_download_authorizations_controller.rb` line 165 (needed for production downloads)
5. Tests: staff can send, a student is refused, too big is refused, audio still becomes `.wav`, another student can't download it.

The comment attachment work in API PR 2 (Word documents) added a category the same way and is a good template.

## Deployment check

`nginx.conf` and the deploy `Caddyfile` set a `Permissions-Policy`. Screen recording is allowed for the site by default. If a policy ever lists `display-capture`, it must allow `self`.

## Not in this version

Captions, uploading an existing video file, and recording on phones.
