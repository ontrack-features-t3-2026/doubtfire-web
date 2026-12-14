# PDF annotations

Tutors and convenors can mark up a student's submission PDF from a new
**Annotations** tab on the task. Students see the same tab read-only, as another
way to get feedback.

- **Tools:** numbered pins, text highlights and freehand drawings, each with an
  optional comment.
- **Saving** posts one "Added N annotations" comment in the task chat, which
  notifies the student. The comment has a **View annotations** button that opens
  the tab.
- **Feedback rule:** staff annotations count as feedback. A tutor who annotates
  does not also need a written comment to mark the task Complete.
- **Resubmission:** a new upload hides the old annotations. They stay in the
  database.

The API side is in `doubtfire-api` on the same branch (`feature/pdf-annotations`).

## Screenshots

Taken in the local dev environment with seed data (COS20007, Assignment 12).

### 1. Tutor highlights text

The highlight and draw tools are in the viewer's toolbar. Pin 1 is already placed
on the title. The new highlight shows in the list as unsaved.

![Tutor highlighting text](01-tutor-highlighting.jpg)

### 2. Saved

After saving, the "unsaved" tags are gone.

![Annotations saved](02-tutor-saved.jpg)

### 3. Comment in the task chat

Saving posts a comment for the student, with a **View annotations** button.

![Annotation comment in the task chat](03-chat-comment.jpg)

### 4. Annotations come back after a reload

The pin and the highlight are restored from the database, with their comments.

![Annotations restored after reload](04-reopened.jpg)

### 5. Chat updates straight after saving

A second pin was saved. "Added 1 annotation…" appears without reloading the page.

![Chat updates after saving](05-live-chat-update.jpg)

### 6. Student view (read-only)

There are no annotation tools and no Save button. The pins and highlight still
show, and each comment is plain text with the tutor's name.

This was captured by switching the tutor's Annotations tab into read-only mode
(the mode a student gets), so the page around it is still the staff view. The
API tests check that a student can read annotations but not add or delete them.

![Student read-only view](06-student-read-only.jpg)
