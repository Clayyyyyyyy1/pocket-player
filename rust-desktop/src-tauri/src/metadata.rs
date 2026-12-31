//! Read tags without writing to the source audio. Cache successful parses on disk.
use crate::library::{Library,Result};
use lofty::{file::{AudioFile,TaggedFileExt},probe::Probe,tag::{Accessor,ItemKey}};
use rusqlite::{params,OptionalExtension};
use serde_json::{Map,Value};
use std::io::BufReader;
const MAX_ART:usize=8*1024*1024;
fn err(e:impl std::fmt::Display)->String{e.to_string()}
fn insert(m:&mut Map<String,Value>,key:&str,v:Option<String>){
    if let Some(s)=v.filter(|s|!s.trim().is_empty()){m.insert(key.into(),Value::String(s));}
}
pub fn tags(lib:&Library,id:&str)->Result<Value>{
    let (entry,file)=lib.open(id)?;
    let path=entry.absolute.to_str().ok_or("Invalid music path")?;
    let size=entry.track.size as i64;let modified=entry.track.last_modified as i64;
    let db=lib.connection()?;
    let cached:Option<String>=db.query_row("SELECT json FROM tags WHERE path=?1 AND size=?2 AND modified_ms=?3",params![path,size,modified],|row|row.get(0)).optional().map_err(err)?;
    if let Some(json)=cached{if let Ok(value)=serde_json::from_str(&json){return Ok(value);}}
    let tagged=Probe::new(BufReader::new(file)).guess_file_type().map_err(err)?.read().map_err(err)?;
    let mut m=Map::new();
    let duration=tagged.properties().duration().as_secs_f64();
    if duration>0.0{m.insert("duration".into(),Value::from(duration));}
    if let Some(t)=tagged.primary_tag().or_else(||tagged.first_tag()){
        insert(&mut m,"title",t.title().map(|v|v.into_owned()));
        insert(&mut m,"artist",t.artist().map(|v|v.into_owned()));
        insert(&mut m,"album",t.album().map(|v|v.into_owned()));
        insert(&mut m,"genre",t.genre().map(|v|v.into_owned()));
        insert(&mut m,"year",t.year().map(|v|v.to_string()));
        insert(&mut m,"number",t.track().map(|v|v.to_string()));
        insert(&mut m,"disc",t.disk().map(|v|v.to_string()));
        insert(&mut m,"albumArtist",t.get_string(&ItemKey::AlbumArtist).map(str::to_owned));
        insert(&mut m,"composer",t.get_string(&ItemKey::Composer).map(str::to_owned));
    }
    let value=Value::Object(m);
    let json=serde_json::to_string(&value).map_err(err)?;
    db.execute("INSERT INTO tags(path,size,modified_ms,json) VALUES(?1,?2,?3,?4) ON CONFLICT(path) DO UPDATE SET size=excluded.size,modified_ms=excluded.modified_ms,json=excluded.json",params![path,size,modified,json]).map_err(err)?;
    Ok(value)
}
pub fn artwork(lib:&Library,id:&str)->Result<Vec<u8>>{
    let (_,file)=lib.open(id)?;
    let tagged=Probe::new(BufReader::new(file)).guess_file_type().map_err(err)?.read().map_err(err)?;
    for tag in tagged.tags(){
        for picture in tag.pictures(){
            let bytes=picture.data();
            if bytes.len()<=MAX_ART && !bytes.is_empty(){return Ok(bytes.to_vec());}
        }
    }
    Ok(Vec::new())
}
