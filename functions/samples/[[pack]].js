// A page of kayra that was already open when the address moved still asks for a part of a pack (samples/oq_12.mp3, bytes a–b). That part is a file of its own here: it is handed over as the part. Only those requests come through here (dist/_routes.json).
export async function onRequestGet({ request, env, next }) {
  const u = new URL(request.url), m = /\/samples\/oq_(\d+)\.mp3$/.exec(u.pathname), r = /^bytes=(\d+)-(\d+)$/.exec(request.headers.get('range') || '');
  if (!m || !r) return next();
  const f = await env.ASSETS.fetch(new URL('/samples/r/' + Number(m[1]) + '-' + r[1] + '.mp3', u));
  if (!f.ok) return new Response('', { status: 404 });
  return new Response(f.body, { status: 206, headers: { 'Content-Type': 'audio/mpeg', 'Content-Range': 'bytes ' + r[1] + '-' + r[2] + '/*', 'Cache-Control': 'no-store' } });
}
