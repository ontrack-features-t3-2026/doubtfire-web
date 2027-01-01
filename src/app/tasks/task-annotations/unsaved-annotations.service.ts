import {Injectable} from '@angular/core';

/**
 * Coordinates unsaved-work checks for an open PDF annotations tab across tab
 * switches, task selection changes and route navigation.
 */
@Injectable({providedIn: 'root'})
export class UnsavedAnnotationsService {
  private guard?: () => boolean;

  public registerGuard(guard: () => boolean): () => void {
    this.guard = guard;
    return () => {
      if (this.guard === guard) {
        this.guard = undefined;
      }
    };
  }

  public canLeave(): boolean {
    return this.guard ? this.guard() : true;
  }
}
