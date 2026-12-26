import { Accessibility, type DragDropManager } from '@dnd-kit/dom';
import type { Plugins } from '@dnd-kit/abstract';
import { signal } from '@dnd-kit/state';

class BatchedAccessibility extends Accessibility {
  protected override registerEffect(scan: () => void) {
    // dnd-kit scans every handle when any draggable changes, then writes ARIA
    // attributes on the next frame. Coalesce the reads from one React commit.
    const revision = signal(0);
    let scanned = 0;

    return super.registerEffect(() => {
      const current = revision.value;
      if (current === scanned) {
        // Track only revision until this microtask. The scan then tracks the
        // final registry and handles again. The plugin owns effect disposal.
        queueMicrotask(() => {
          revision.value = current + 1;
        });
        return;
      }

      scanned = current;
      scan.call(this);
    });
  }
}

export function batchDragAccessibility(
  plugins: Plugins<DragDropManager>,
): Plugins<DragDropManager> {
  return plugins.map((plugin) => (plugin === Accessibility ? BatchedAccessibility : plugin));
}
