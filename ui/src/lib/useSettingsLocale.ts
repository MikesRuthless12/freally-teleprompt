import { useEffect } from "react";

import { settingsGet } from "../api/commands";
import { onSettingsChanged } from "../api/events";
import { initLocale } from "../i18n/t";

/**
 * For a window other than the operator's (the projector): the stored
 * language and its text direction, applied to this window's document when it
 * opens and again whenever settings are saved.
 *
 * The operator window applies them itself (App's load and `onApplied`). The
 * projector read none, so on an Arabic, German or Japanese install its
 * transport and hints stayed in English, left to right (Gemini's review,
 * B-7). `settings_set` broadcasts `settings:changed` for this.
 *
 * The language only, not the theme: the projector has always drawn with the
 * default palette on its black surface, and its look stays as it was.
 */
export function useSettingsLocale(): void {
  useEffect(() => {
    let live = true;
    // A save heard before the first read lands is newer than that read.
    let heard = false;
    void settingsGet()
      .then((stored) => {
        if (live && !heard) initLocale(stored.language);
      })
      .catch(() => undefined);
    const unlisten = onSettingsChanged((saved) => {
      heard = true;
      if (live) initLocale(saved.language);
    });
    return () => {
      live = false;
      void unlisten.then((off) => off());
    };
  }, []);
}
