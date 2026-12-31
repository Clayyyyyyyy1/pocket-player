#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod library;
mod media;
mod metadata;
mod audio;

use library::{Library, Result, Track};
use std::sync::Arc;
use tauri::{AppHandle, Manager, WebviewWindow, ipc::Response};
use tauri_plugin_dialog::DialogExt;
type Shared = Arc<Library>;

fn authorized(window: &WebviewWindow) -> Result<()> {
    if window.label()=="main" { Ok(()) } else { Err("Unauthorized window.".into()) }
}
fn catalog(app: &AppHandle) -> Shared { app.state::<Shared>().inner().clone() }

#[tauri::command]
async fn choose_music_folder(app: AppHandle, window: WebviewWindow) -> Result<Option<Vec<Track>>> {
    authorized(&window)?;
    let lib=catalog(&app);
    tauri::async_runtime::spawn_blocking(move || {
        let choice=app.dialog().file().set_title("Choose your music folder").blocking_pick_folder();
        match choice {
            None=>Ok(None),
            Some(folder)=>lib.choose(folder.into_path().map_err(|e|e.to_string())?).map(Some),
        }
    }).await.map_err(|e|e.to_string())?
}
#[tauri::command]
async fn restore_music_folder(app: AppHandle, window: WebviewWindow) -> Result<Option<Vec<Track>>> {
    authorized(&window)?;
    let lib=catalog(&app);
    tauri::async_runtime::spawn_blocking(move || lib.restore()).await.map_err(|e|e.to_string())?
}
#[tauri::command]
async fn read_music_bytes(app: AppHandle, window: WebviewWindow, id: String, start: u64, length: u64) -> Result<Response> {
    authorized(&window)?;
    let lib=catalog(&app);
    let bytes=tauri::async_runtime::spawn_blocking(move || lib.read(&id,start,length)).await.map_err(|e|e.to_string())??;
    Ok(Response::new(bytes))
}
#[tauri::command]
async fn music_tags(app:AppHandle,window:WebviewWindow,id:String)->Result<serde_json::Value>{
    authorized(&window)?;let lib=catalog(&app);
    tauri::async_runtime::spawn_blocking(move||metadata::tags(&lib,&id)).await.map_err(|e|e.to_string())?
}
#[tauri::command]
async fn music_artwork(app:AppHandle,window:WebviewWindow,id:String)->Result<Response>{
    authorized(&window)?;let lib=catalog(&app);
    let bytes=tauri::async_runtime::spawn_blocking(move||metadata::artwork(&lib,&id)).await.map_err(|e|e.to_string())??;
    Ok(Response::new(bytes))
}
#[tauri::command]
async fn audio_command(app:AppHandle,window:WebviewWindow,action:String,id:Option<String>,value:Option<f64>)->Result<audio::Playback>{
    authorized(&window)?;
    let command=match action.as_str(){
        "load"=>audio::Action::Load(id.ok_or("Missing track ID")?),
        "play"=>audio::Action::Play,"pause"=>audio::Action::Pause,"stop"=>audio::Action::Stop,
        "seek"=>audio::Action::Seek(value.ok_or("Missing position")?),
        "volume"=>audio::Action::Volume(value.ok_or("Missing volume")? as f32),
        "state"=>audio::Action::State,_=>return Err("Unknown audio command.".into())
    };
    let engine=app.state::<Arc<audio::Audio>>().inner().clone();
    tauri::async_runtime::spawn_blocking(move||engine.request(command)).await.map_err(|e|e.to_string())?
}
fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let path=app.path().app_data_dir()?.join("catalog.sqlite");
            let lib=Library::new(path).map_err(std::io::Error::other)?;
            let lib=Arc::new(lib);
            app.manage(Arc::new(audio::Audio::start(lib.clone())));
            app.manage(lib);
            Ok(())
        })
        .register_asynchronous_uri_scheme_protocol("pocket-media",|ctx,request,responder| {
            if ctx.webview_label()!="main" {
                responder.respond(media::error(tauri::http::StatusCode::FORBIDDEN));
                return;
            }
            let lib=catalog(ctx.app_handle());
            tauri::async_runtime::spawn_blocking(move || responder.respond(media::serve(&lib,request)));
        })
        .invoke_handler(tauri::generate_handler![choose_music_folder,restore_music_folder,read_music_bytes,music_tags,music_artwork,audio_command])
        .run(tauri::generate_context!())
        .expect("Pocket Player Rust development runtime failed");
}
