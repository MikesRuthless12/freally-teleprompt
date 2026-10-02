//! The app's identifier, and the move from the one it shipped under.
//!
//! Owner, 2026-10-02: *"move all of them to com.freallyproducts"* — every
//! Freally app's id is the company's domain reversed (Freally Products LLC,
//! freallyproducts.com). Releases up to 1.5.0 shipped as `com.freally.teleprompt`.
//!
//! # What the identifier names on disk, and what it does not
//!
//! Tauri keeps a folder named after the identifier under the OS's data, local
//! data, config and cache directories (`app_data_dir`, `app_local_data_dir`, …).
//! This app writes none of its own data there — but the **webview** does: on
//! Windows and Linux its profile lives in `<local data>/<identifier>`. So an
//! upgraded install would otherwise start that profile fresh and leave the old
//! one behind. [`migrate_identifier_folders`] moves each old folder to its new
//! name, once, before the first window (and so the first webview) exists.
//!
//! ⚠ **The operator's own data is not here, and does not move.** Settings, the
//! script library and the kept crash live under `directories::ProjectDirs` for
//! ("com", "Freally", "Freally Teleprompt") — `settings::project_dirs` — whose
//! path never involved this identifier. Renaming that would orphan every
//! script; it stays.

use std::path::Path;

/// The identifier this build ships under — `tauri.conf.json`'s `identifier`
/// (pinned equal by `the_identifier_is_the_companys_and_tauri_conf_agrees`).
///
/// Owner, 2026-10-02: "move all of them to com.freallyproducts".
pub const IDENTIFIER: &str = "com.freallyproducts.teleprompt";

/// The identifier every release up to 1.5.0 shipped under.
pub const OLD_IDENTIFIER: &str = "com.freally.teleprompt";

/// Move each folder the previous identifier left under the OS's data, local
/// data, config and cache directories to the new identifier's name — once, and
/// before the Tauri app is built, because building it creates the new folders
/// (the webview's profile among them) and the move would then never happen.
///
/// Best-effort: a folder that cannot be moved (a file in it held open) stays
/// where it is, whole, and the app simply starts that one afresh.
pub fn migrate_identifier_folders() {
    let Some(base) = directories::BaseDirs::new() else {
        return;
    };
    let mut roots = vec![
        base.data_dir(),
        base.data_local_dir(),
        base.config_dir(),
        base.cache_dir(),
    ];
    // On Linux the data and local-data roots are one folder, and on macOS so
    // are the data and config roots: each is moved from once.
    roots.sort();
    roots.dedup();
    for root in roots {
        migrate_in(root);
    }
}

/// What [`migrate_in`] did with one root.
#[derive(Debug, PartialEq, Eq)]
enum Migration {
    /// The old folder now has the new name.
    Moved,
    /// Nothing to move: no old folder, or the new one already exists (the move
    /// happened before, or the app has run under the new identifier) — never
    /// overwritten, and the old one left exactly as it was.
    Nothing,
    /// The OS refused the rename; the old folder is untouched.
    Failed,
}

/// Move `<root>/<OLD_IDENTIFIER>` to `<root>/<IDENTIFIER>`, if the old folder
/// exists and the new one does not. A rename, not a copy: on one volume it is
/// atomic, so the profile is never half here and half there.
fn migrate_in(root: &Path) -> Migration {
    let old = root.join(OLD_IDENTIFIER);
    let new = root.join(IDENTIFIER);
    if !old.is_dir() || new.exists() {
        return Migration::Nothing;
    }
    match std::fs::rename(&old, &new) {
        Ok(()) => Migration::Moved,
        Err(_) => Migration::Failed,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A fresh root folder of a test's own.
    fn root(name: &str) -> std::path::PathBuf {
        let dir = std::env::temp_dir()
            .join("freally-teleprompt-tests")
            .join(format!("identity-{name}-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        dir
    }

    /// ⛔ Owner, 2026-10-02: the identifier is the company's domain reversed —
    /// and the constant the migration moves TO is the one Tauri actually uses.
    #[test]
    fn the_identifier_is_the_companys_and_tauri_conf_agrees() {
        assert_eq!(IDENTIFIER, "com.freallyproducts.teleprompt");
        let conf: serde_json::Value =
            serde_json::from_str(include_str!("../tauri.conf.json")).expect("tauri.conf.json");
        assert_eq!(conf["identifier"], IDENTIFIER);
        assert_ne!(OLD_IDENTIFIER, IDENTIFIER);
    }

    #[test]
    fn an_old_folder_moves_to_the_new_name_with_everything_in_it() {
        let root = root("moves");
        let old = root.join(OLD_IDENTIFIER);
        std::fs::create_dir_all(old.join("EBWebView").join("Default")).unwrap();
        std::fs::write(old.join("EBWebView").join("Default").join("Preferences"), "{}").unwrap();

        assert_eq!(migrate_in(&root), Migration::Moved);
        assert!(!old.exists(), "the old folder is gone");
        let moved = root.join(IDENTIFIER).join("EBWebView").join("Default").join("Preferences");
        assert_eq!(std::fs::read_to_string(moved).unwrap(), "{}");

        // Once: a second launch finds nothing to do.
        assert_eq!(migrate_in(&root), Migration::Nothing);
        let _ = std::fs::remove_dir_all(&root);
    }

    /// A new folder that already exists is never overwritten, and the old one
    /// is left exactly as it was.
    #[test]
    fn an_existing_new_folder_is_never_overwritten() {
        let root = root("both");
        std::fs::create_dir_all(root.join(OLD_IDENTIFIER)).unwrap();
        std::fs::write(root.join(OLD_IDENTIFIER).join("old.txt"), "old").unwrap();
        std::fs::create_dir_all(root.join(IDENTIFIER)).unwrap();
        std::fs::write(root.join(IDENTIFIER).join("new.txt"), "new").unwrap();

        assert_eq!(migrate_in(&root), Migration::Nothing);
        assert_eq!(
            std::fs::read_to_string(root.join(IDENTIFIER).join("new.txt")).unwrap(),
            "new"
        );
        assert!(!root.join(IDENTIFIER).join("old.txt").exists());
        assert!(root.join(OLD_IDENTIFIER).join("old.txt").is_file());
        let _ = std::fs::remove_dir_all(&root);
    }

    #[test]
    fn nothing_to_move_is_nothing_done() {
        let root = root("nothing");
        assert_eq!(migrate_in(&root), Migration::Nothing, "a fresh install");
        assert!(!root.join(IDENTIFIER).exists(), "and no folder made");

        // A FILE under the old name is not a folder this app ever made.
        std::fs::write(root.join(OLD_IDENTIFIER), "not a folder").unwrap();
        assert_eq!(migrate_in(&root), Migration::Nothing);
        assert!(root.join(OLD_IDENTIFIER).is_file());
        assert_eq!(migrate_in(&root.join("no such root")), Migration::Nothing);
        let _ = std::fs::remove_dir_all(&root);
    }
}
