// Hard-disabled on public tastilhaus.pages.dev. Admin lives only on
// stilhaus-admin.pages.dev behind Cloudflare Access. Never add admin data here.
export function onRequest() {
  return new Response(JSON.stringify({ error: 'not found' }), {
    status: 404, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
}
