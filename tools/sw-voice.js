// Audio elements often request a byte range. Store a complete short clip once,
// then serve requested bytes from the same cache even when offline.
const VOICE_PATH = new URL('./audio/voice/',self.registration.scope).pathname;
async function voiceRange(request) {
  const match = /^bytes=(\d+)-(\d*)$/i.exec(request.headers.get('Range'));
  if (!match) return fetch(request);
  const url = request.url;
  const cache = await caches.open(CACHE).catch(()=>null);
  let clip = await cache?.match(url,{ignoreVary:true});
  if (!clip) {
    clip = await fetch(url);
    if (clip.status !== 200) return clip;
    await cache?.put(url,clip.clone()).catch(()=>{});
  }
  const bytes = await clip.arrayBuffer();
  const size = bytes.byteLength;
  const start = Number(match[1]);
  const end = match[2] ? Math.min(Number(match[2]),size-1) : size-1;
  if (start > end) return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
  return new Response(bytes.slice(start,end+1),{status:206,headers:{
    'Content-Type':'audio/mpeg',
    'Accept-Ranges':'bytes',
    'Content-Length':String(end-start+1),
    'Content-Range':'bytes '+start+'-'+end+'/'+size
  }});
}
