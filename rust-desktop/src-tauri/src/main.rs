#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod library;
mod media;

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
fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let path=app.path().app_data_dir()?.join("catalog.sqlite");
            let lib=Library::new(path).map_err(std::io::Error::other)?;
            app.manage(Arc::new(lib));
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
        .invoke_handler(tauri::generate_handler![choose_music_folder,restore_music_folder,read_music_bytes])
        .run(tauri::generate_context!())
        .expect("Pocket Player Rust development runtime failed");
}
