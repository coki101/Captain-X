// The build supplies a public-file table. Only public/ files can be served.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      try { return await communityApi(request, env.DB); }
      catch { return Response.json({ error: 'The community board is temporarily unavailable.' }, { status: 503, headers: { 'cache-control': 'no-store' } }); }
    }
    const key = url.pathname === '/' ? '/index.html' : url.pathname;
    if (!Object.hasOwn(publicFiles, key)) return new Response('Page not found', { status: 404 });
    if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, { status: 405 });
    const [type, encoded] = publicFiles[key];
    const bytes = request.method === 'HEAD' ? null : Uint8Array.from(atob(encoded), char => char.charCodeAt(0));
    return new Response(bytes, { headers: {
      'content-type': type, 'x-content-type-options': 'nosniff',
      'cache-control': key.startsWith('/assets/') ? 'public, max-age=3600' : 'no-cache',
    } });
  },
};
