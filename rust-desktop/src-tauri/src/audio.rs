//! All output-device objects live on one dedicated thread, never in shared Tauri state.
use crate::library::{Library,Result};
use rodio::{Decoder,OutputStream,OutputStreamHandle,Sink,Source};
use serde::Serialize;
use std::{io::BufReader,sync::{Arc,mpsc},thread,time::Duration};
#[derive(Clone,Debug,Default,Serialize)]
#[serde(rename_all="camelCase")]
pub struct Playback {pub id:Option<String>,pub position:f64,pub duration:Option<f64>,pub paused:bool,pub ended:bool}
pub enum Action {Load(String),Play,Pause,Stop,Seek(f64),Volume(f32),State}
type Request=(Action,mpsc::Sender<Result<Playback>>);
pub struct Audio {tx:mpsc::Sender<Request>}
impl Audio {
    pub fn start(lib:Arc<Library>)->Self{
        let(tx,rx)=mpsc::channel::<Request>();
        thread::spawn(move||{
            let mut engine=Engine::new(lib);
            for(action,reply)in rx{let result=engine.apply(action);let _=reply.send(result);}
        });
        Self{tx}
    }
    pub fn request(&self,action:Action)->Result<Playback>{
        let(tx,rx)=mpsc::channel();
        self.tx.send((action,tx)).map_err(|_|"Audio engine unavailable.".to_owned())?;
        rx.recv().map_err(|_|"Audio engine stopped.".to_owned())?
    }
}
struct Engine{
    lib:Arc<Library>,sink:Option<Sink>,output:Option<(OutputStream,OutputStreamHandle)>,
    id:Option<String>,duration:Option<f64>,volume:f32
}
impl Engine{
    fn new(lib:Arc<Library>)->Self{Self{lib,sink:None,output:None,id:None,duration:None,volume:0.7}}
    fn clear(&mut self){if let Some(s)=self.sink.take(){s.stop();}self.id=None;self.duration=None;}
    fn state(&self)->Playback{
        match &self.sink{
            Some(s)=>{let ended=s.empty();Playback{id:self.id.clone(),position:if ended{self.duration.unwrap_or_else(||s.get_pos().as_secs_f64())}else{s.get_pos().as_secs_f64()},duration:self.duration,paused:s.is_paused()||ended,ended}},
            None=>Playback{paused:true,..Playback::default()}
        }
    }
    fn load(&mut self,id:String)->Result<()>{
        self.clear();
        let (_,file)=self.lib.open(&id)?;
        let source=Decoder::new(BufReader::new(file)).map_err(|e|format!("Unsupported or damaged audio: {e}"))?;
        self.duration=source.total_duration().map(|d|d.as_secs_f64()).or_else(||crate::metadata::tags(&self.lib,&id).ok().and_then(|m|m.get("duration").and_then(|v|v.as_f64())));
        if self.output.is_none(){self.output=Some(OutputStream::try_default().map_err(|e|format!("No audio output: {e}"))?);}
        let sink=match Sink::try_new(&self.output.as_ref().unwrap().1){
            Ok(s)=>s,
            Err(_)=>{self.output=Some(OutputStream::try_default().map_err(|e|e.to_string())?);Sink::try_new(&self.output.as_ref().unwrap().1).map_err(|e|e.to_string())?}
        };
        sink.pause();sink.set_volume(self.volume);sink.append(source);self.id=Some(id);self.sink=Some(sink);
        Ok(())
    }
    fn apply(&mut self,action:Action)->Result<Playback>{
        match action{
            Action::Load(id)=>self.load(id)?,
            Action::Play=>{
                if self.sink.as_ref().is_some_and(|s|s.empty()){
                    if let Some(id)=self.id.clone(){self.load(id)?;}
                }
                self.sink.as_ref().ok_or("No track selected.")?.play();
            },
            Action::Pause=>{if let Some(s)=&self.sink{s.pause();}},
            Action::Stop=>self.clear(),
            Action::Seek(seconds)=>{
                if !seconds.is_finite()||seconds<0.0||seconds>1e8{return Err("Invalid seek position.".into());}
                let seconds=self.duration.map(|d|seconds.min(d)).unwrap_or(seconds);
                if self.sink.as_ref().is_some_and(|s|s.empty()){
                    if let Some(id)=self.id.clone(){self.load(id)?;}
                }
                self.sink.as_ref().ok_or("No track selected.")?.try_seek(Duration::from_secs_f64(seconds)).map_err(|e|format!("Seeking unavailable: {e}"))?;
            },
            Action::Volume(v)=>{if !v.is_finite(){return Err("Invalid volume.".into());}self.volume=v.clamp(0.0,1.0);if let Some(s)=&self.sink{s.set_volume(self.volume);}},
            Action::State=>{}
        }
        Ok(self.state())
    }
}
