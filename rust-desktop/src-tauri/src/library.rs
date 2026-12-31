//! Native, read-only music catalog. Only a folder explicitly picked in the native
//! dialog (or that same saved folder) may be indexed; renderer requests use opaque IDs.
use rusqlite::{params, Connection, OptionalExtension};
use serde::Serialize;
use std::{
    collections::HashMap,
    fs::{self, File},
    io::{Read, Seek, SeekFrom},
    path::{Path, PathBuf},
    sync::{Mutex, RwLock},
    time::UNIX_EPOCH,
};
use uuid::Uuid;

pub type Result<T> = std::result::Result<T, String>;
pub const MAX_METADATA_READ: u64 = 8 * 1024 * 1024;
const MAX_ENTRIES: usize = 200_000;
fn err(e: impl std::fmt::Display) -> String { e.to_string() }
fn mime(p: &Path) -> Option<&'static str> {
    Some(match p.extension()?.to_str()?.to_ascii_lowercase().as_str() {
        "mp3" => "audio/mpeg", "flac" => "audio/flac",
        "m4a" | "m4b" | "mp4" => "audio/mp4", "aac" => "audio/aac",
        "wav" => "audio/wav", "ogg" | "oga" | "opus" => "audio/ogg",
        "webm" => "audio/webm", "aif" | "aiff" | "aifc" => "audio/aiff",
        "wma" => "audio/x-ms-wma", _ => return None,
    })
}
fn mtime(meta: &fs::Metadata) -> Result<u64> {
    let t = meta.modified().map_err(err)?.duration_since(UNIX_EPOCH).map_err(err)?;
    Ok(t.as_millis().min(i64::MAX as u128) as u64)
}
fn utf8(p: &Path) -> Result<&str> { p.to_str().ok_or_else(|| "A path is not valid Unicode.".into()) }
#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Track {
    pub id: String,
    pub name: String,
    pub path: String,
    pub size: u64,
    pub last_modified: u64,
}
#[derive(Clone, Debug)]
pub struct Entry {
    pub track: Track,
    pub(crate) absolute: PathBuf,
    root: PathBuf,
    pub content_type: &'static str,
}
#[derive(Default)]
struct Snapshot {
    root: Option<PathBuf>,
    entries: HashMap<String, Entry>,
}
pub struct Library {
    pub(crate) db: PathBuf,
    scan_gate: Mutex<()>,
    snapshot: RwLock<Snapshot>,
}
impl Library {
    pub fn new(db: PathBuf) -> Result<Self> {
        if let Some(parent) = db.parent() { fs::create_dir_all(parent).map_err(err)?; }
        let lib = Self { db, scan_gate: Mutex::new(()), snapshot: RwLock::new(Snapshot::default()) };
        lib.connection()?.execute_batch(
            "CREATE TABLE IF NOT EXISTS preferences (key TEXT PRIMARY KEY, value TEXT NOT NULL);
             CREATE TABLE IF NOT EXISTS catalog (path TEXT PRIMARY KEY, size INTEGER NOT NULL, modified_ms INTEGER NOT NULL);
             CREATE TABLE IF NOT EXISTS tags (path TEXT PRIMARY KEY, size INTEGER NOT NULL, modified_ms INTEGER NOT NULL, json TEXT NOT NULL);"
        ).map_err(err)?;
        Ok(lib)
    }
    pub(crate) fn connection(&self) -> Result<Connection> { Connection::open(&self.db).map_err(err) }
    pub fn restore(&self) -> Result<Option<Vec<Track>>> {
        let _gate = self.scan_gate.lock().map_err(err)?;
        let root: Option<String> = self.connection()?.query_row(
            "SELECT value FROM preferences WHERE key = 'folder'", [], |row| row.get(0)
        ).optional().map_err(err)?;
        let Some(root) = root else { return Ok(None); };
        let root = PathBuf::from(root);
        // A missing/remounted drive never silently redirects to another path.
        if !root.is_absolute() || fs::canonicalize(&root).map_err(err)? != root {
            return Err("Saved music folder unavailable. Reconnect or select it again.".into());
        }
        self.scan(root).map(Some)
    }
    pub fn choose(&self, folder: PathBuf) -> Result<Vec<Track>> {
        let _gate = self.scan_gate.lock().map_err(err)?;
        let root = fs::canonicalize(folder).map_err(err)?;
        self.scan(root)
    }
    fn scan(&self, root: PathBuf) -> Result<Vec<Track>> {
        if !root.is_dir() { return Err("Music folder unavailable.".into()); }
        let root_text = utf8(&root)?.to_owned();
        let root_name = root.file_name().and_then(|x| x.to_str()).unwrap_or("Music").to_owned();
        let previous = self.snapshot.read().map_err(err)?;
        let prior: HashMap<PathBuf, Track> = if previous.root.as_ref() == Some(&root) {
            previous.entries.values().map(|e| (e.absolute.clone(), e.track.clone())).collect()
        } else { HashMap::new() };
        drop(previous);
        let mut entries = HashMap::new();
        let mut dirs = vec![root.clone()];
        while let Some(dir) = dirs.pop() {
            for item in fs::read_dir(&dir).map_err(err)? {
                let item = item.map_err(err)?;
                let kind = item.file_type().map_err(err)?;
                if kind.is_symlink() { continue; }
                let path = item.path();
                // Reject aliases, junctions leading elsewhere, and escaping descendants.
                let canonical = fs::canonicalize(&path).map_err(err)?;
                if canonical == root || !canonical.starts_with(&root) || canonical != path { continue; }
                if kind.is_dir() { dirs.push(path); continue; }
                if !kind.is_file() { continue; }
                let Some(content_type) = mime(&path) else { continue; };
                let meta = fs::metadata(&path).map_err(err)?;
                if !meta.is_file() { continue; }
                let relative = path.strip_prefix(&root).map_err(err)?;
                let parts = relative.components().map(|c| c.as_os_str().to_str()
                    .ok_or_else(|| "A music filename is not valid Unicode.".to_owned()))
                    .collect::<Result<Vec<_>>>()?;
                let name = parts.last().ok_or("Invalid music filename")?.to_string();
                let last_modified = mtime(&meta)?;
                let size = meta.len();
                if size > i64::MAX as u64 { continue; }
                let id = prior.get(&path).filter(|t| t.size == size && t.last_modified == last_modified)
                    .map(|t| t.id.clone()).unwrap_or_else(|| Uuid::new_v4().simple().to_string());
                let track = Track { id: id.clone(), name, path: format!("{}/{}",root_name,parts.join("/")), size, last_modified };
                entries.insert(id, Entry { track, absolute: path, root: root.clone(), content_type });
                if entries.len() > MAX_ENTRIES { return Err("Library exceeds the development limit of 200,000 files.".into()); }
            }
        }
        // Persist atomically only after a successful complete scan. Never modify music files.
        let mut db = self.connection()?;
        let tx = db.transaction().map_err(err)?;
        tx.execute("INSERT INTO preferences(key,value) VALUES('folder',?1) ON CONFLICT(key) DO UPDATE SET value=excluded.value", [&root_text]).map_err(err)?;
        tx.execute("DELETE FROM catalog", []).map_err(err)?;
        {
            let mut stmt = tx.prepare("INSERT INTO catalog(path,size,modified_ms) VALUES(?1,?2,?3)").map_err(err)?;
            for entry in entries.values() {
                stmt.execute(params![entry.track.path, entry.track.size as i64, entry.track.last_modified as i64]).map_err(err)?;
            }
        }
        tx.commit().map_err(err)?;
        let mut tracks: Vec<Track> = entries.values().map(|e| e.track.clone()).collect();
        tracks.sort_by(|a,b| a.path.cmp(&b.path));
        *self.snapshot.write().map_err(err)? = Snapshot { root: Some(root), entries };
        Ok(tracks)
    }
    pub fn open(&self, id: &str) -> Result<(Entry, File)> {
        if id.len() != 32 || !id.bytes().all(|b| b.is_ascii_hexdigit() && !b.is_ascii_uppercase()) {
            return Err("Invalid track token.".into());
        }
        let entry = self.snapshot.read().map_err(err)?.entries.get(id).cloned().ok_or("Track unavailable")?;
        if fs::canonicalize(&entry.root).map_err(err)? != entry.root ||
           fs::canonicalize(&entry.absolute).map_err(err)? != entry.absolute ||
           !entry.absolute.starts_with(&entry.root) {
            return Err("Track moved outside the selected folder.".into());
        }
        let file = File::open(&entry.absolute).map_err(err)?;
        let meta = file.metadata().map_err(err)?;
        if !meta.is_file() || meta.len() != entry.track.size || mtime(&meta)? != entry.track.last_modified {
            return Err("Music file changed; refresh the library.".into());
        }
        Ok((entry,file))
    }
    pub fn read(&self, id: &str, start: u64, length: u64) -> Result<Vec<u8>> {
        if length > MAX_METADATA_READ { return Err("Metadata read exceeds limit.".into()); }
        let (entry, file) = self.open(id)?;
        read_range(file, entry.track.size, start, length)
    }
}
pub fn read_range(mut file: File, size: u64, start: u64, length: u64) -> Result<Vec<u8>> {
    if start > size || length > size-start { return Err("Invalid byte range.".into()); }
    let mut buffer = vec![0; usize::try_from(length).map_err(err)?];
    file.seek(SeekFrom::Start(start)).map_err(err)?;
    file.read_exact(&mut buffer).map_err(err)?;
    Ok(buffer)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn restore_refresh_and_read_only() {
        let tmp = tempfile::tempdir().unwrap();
        let root = tmp.path().join("Music");
        fs::create_dir_all(root.join("Album")).unwrap();
        fs::write(root.join("Album/song.mp3"), b"0123456789").unwrap();
        fs::write(root.join("notes.txt"), b"ignore").unwrap();
        let db = tmp.path().join("state/catalog.sqlite");
        let lib = Library::new(db.clone()).unwrap();
        assert!(lib.restore().unwrap().is_none());
        let first = lib.choose(root.clone()).unwrap();
        assert_eq!(first.len(), 1);
        assert_eq!(first[0].path, "Music/Album/song.mp3");
        assert_eq!(lib.read(&first[0].id, 2, 3).unwrap(), b"234");
        assert!(lib.read(&first[0].id, 9, 2).is_err());
        assert!(lib.read("../notes.txt", 0, 1).is_err());
        assert!(lib.read(&first[0].id, 0, MAX_METADATA_READ+1).is_err());
        fs::write(root.join("new.flac"), b"fLaC").unwrap();
        let refreshed = lib.restore().unwrap().unwrap();
        assert_eq!(refreshed.len(), 2);
        assert!(refreshed.iter().any(|t| t.id == first[0].id));
        let restarted = Library::new(db).unwrap();
        assert_eq!(restarted.restore().unwrap().unwrap().len(), 2);
        fs::remove_file(root.join("Album/song.mp3")).unwrap();
        assert_eq!(lib.restore().unwrap().unwrap().len(), 1);
        assert!(lib.open(&first[0].id).is_err());
        fs::rename(&root, tmp.path().join("Disconnected")).unwrap();
        assert!(lib.restore().is_err());
    }
    #[cfg(unix)]
    #[test]
    fn does_not_follow_symlink() {
        use std::os::unix::fs::symlink;
        let tmp = tempfile::tempdir().unwrap();
        let root = tmp.path().join("Music");
        fs::create_dir(&root).unwrap();
        let outside = tmp.path().join("outside.mp3");
        fs::write(&outside,b"not selected").unwrap();
        symlink(outside,root.join("link.mp3")).unwrap();
        let lib=Library::new(tmp.path().join("db.sqlite")).unwrap();
        assert!(lib.choose(root).unwrap().is_empty());
    }
}
