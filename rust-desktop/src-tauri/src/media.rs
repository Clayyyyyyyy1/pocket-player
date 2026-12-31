//! Local URI handler for the transitional webview audio engine.
use crate::library::{read_range, Library};
use tauri::http::{Request, Response, StatusCode};
const MAX_CHUNK: u64 = 8*1024*1024;
const MAX_FULL: u64 = 64*1024*1024;

fn range(value: &str, size: u64) -> Option<(u64,u64)> {
    if size == 0 { return None; }
    let (first,last) = value.strip_prefix("bytes=")?.split_once('-')?;
    if first.is_empty() {
        let n: u64 = last.parse().ok()?;
        if n == 0 { return None; }
        Some((size.saturating_sub(n),size-1))
    } else {
        let start: u64 = first.parse().ok()?;
        let end = if last.is_empty() { size-1 } else { last.parse::<u64>().ok()?.min(size-1) };
        if start >= size || end < start { return None; }
        Some((start,end))
    }
}
pub fn error(status: StatusCode) -> Response<Vec<u8>> {
    Response::builder().status(status).body(Vec::new()).expect("static response")
}
pub fn serve(lib: &Library, req: Request<Vec<u8>>) -> Response<Vec<u8>> {
    let method=req.method().as_str();
    if method!="GET" && method!="HEAD" { return error(StatusCode::METHOD_NOT_ALLOWED); }
    if req.uri().query().is_some() { return error(StatusCode::NOT_FOUND); }
    let id=req.uri().path().strip_prefix('/').unwrap_or("");
    let Ok((entry,file))=lib.open(id) else { return error(StatusCode::NOT_FOUND); };
    let size=entry.track.size;
    let mut builder=Response::builder()
        .header("Content-Type",entry.content_type).header("Accept-Ranges","bytes")
        .header("Cache-Control","no-store").header("X-Content-Type-Options","nosniff");
    let (start,length)=if let Some(header)=req.headers().get("range") {
        let Some((start,end))=header.to_str().ok().and_then(|v|range(v,size)) else {
            return builder.status(StatusCode::RANGE_NOT_SATISFIABLE)
                .header("Content-Range",format!("bytes */{size}")).body(Vec::new()).unwrap();
        };
        let end=end.min(start.saturating_add(MAX_CHUNK-1));
        builder=builder.status(StatusCode::PARTIAL_CONTENT)
            .header("Content-Range",format!("bytes {start}-{end}/{size}"));
        (start,end-start+1)
    } else {
        // Custom-protocol responses are byte buffers, not streaming readers.
        // Prevent a non-range request from allocating arbitrary memory.
        if method=="GET" && size>MAX_FULL { return error(StatusCode::PAYLOAD_TOO_LARGE); }
        (0,size)
    };
    builder=builder.header("Content-Length",length.to_string());
    let body=if method=="HEAD" { Vec::new() } else {
        match read_range(file,size,start,length) {
            Ok(bytes)=>bytes,Err(_)=>return error(StatusCode::NOT_FOUND),
        }
    };
    builder.body(body).unwrap_or_else(|_|error(StatusCode::INTERNAL_SERVER_ERROR))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn byte_ranges() {
        assert_eq!(range("bytes=0-1",100),Some((0,1)));
        assert_eq!(range("bytes=10-",100),Some((10,99)));
        assert_eq!(range("bytes=-5",100),Some((95,99)));
        assert_eq!(range("bytes=50-999",100),Some((50,99)));
        assert_eq!(range("bytes=100-",100),None);
        assert_eq!(range("bytes=9-3",100),None);
        assert_eq!(range("bytes=0-1,5-6",100),None);
        assert_eq!(range("bytes=0-0",0),None);
    }
}
