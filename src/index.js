// Sarawak Craft API (Cloudflare Worker). Every request reaches this file first (run_worker_first in
// wrangler.jsonc): plain HTTP is redirected to HTTPS, /api/ paths go to the router below, and
// everything else is handed to the built React pages in ./dist through the ASSETS binding.
import { checkCsrf, findSession, requireAdmin, requireLogin } from './lib/auth.js';
import { HttpError, json } from './lib/http.js';
import * as admin from './routes/admin.js';
import * as auth from './routes/auth.js';
import * as catalog from './routes/catalog.js';
import * as orders from './routes/orders.js';

// access: 'guest'  = anyone, no session needed (login, register)
//         'open'   = anyone, a logged-in user's session is still read
//         'member' = must be logged in
//         'admin'  = must be an administrator
// Each handler gets { request, env, url, session, user, params }.
const routes = [
  ['GET', '/api/categories', 'open', ({ env }) => catalog.listCategories(env)],
  ['GET', '/api/products', 'open', ({ env, url }) => catalog.listProducts(env, url)],
  ['GET', '/api/products/:id', 'open', ({ env, params }) => catalog.getProduct(env, params.id)],
  ['GET', '/api/uploads/:name', 'open', ({ env, params }) => admin.serveUpload(env, params.name)],

  ['POST', '/api/register', 'guest', ({ request, env }) => auth.register(request, env)],
  ['POST', '/api/login', 'guest', ({ request, env }) => auth.login(request, env)],
  ['POST', '/api/logout', 'open', ({ env, session }) => auth.logout(env, session)],
  ['GET', '/api/me', 'open', ({ session }) => auth.me(session)],
  ['PUT', '/api/me', 'member', ({ request, env, session }) => auth.updateProfile(request, env, session)],
  ['PUT', '/api/me/password', 'member', ({ request, env, session }) => auth.changePassword(request, env, session)],

  ['POST', '/api/checkout', 'member', ({ request, env, session }) => orders.checkout(request, env, session)],
  ['GET', '/api/orders', 'member', ({ env, session }) => orders.myOrders(env, session)],
  ['GET', '/api/orders/:id', 'member', ({ env, session, params }) => orders.getOrder(env, session, params.id)],
  ['POST', '/api/orders/:id/pay', 'member', ({ request, env, session, params }) => orders.payOrder(request, env, session, params.id)],
  ['POST', '/api/orders/:id/cancel', 'member', ({ env, session, params }) => orders.cancelOrder(env, session, params.id)],

  ['GET', '/api/admin/dashboard', 'admin', ({ env, url }) => admin.dashboard(env, url)],
  ['GET', '/api/admin/members', 'admin', ({ env, url }) => admin.listMembers(env, url)],
  ['PATCH', '/api/admin/members/:id', 'admin', ({ request, env, user, params }) => admin.setMemberStatus(request, env, user, params.id)],
  ['POST', '/api/admin/categories', 'admin', ({ request, env, user }) => admin.saveCategory(request, env, user, null)],
  ['PUT', '/api/admin/categories/:id', 'admin', ({ request, env, user, params }) => admin.saveCategory(request, env, user, Number(params.id))],
  ['DELETE', '/api/admin/categories/:id', 'admin', ({ env, user, params }) => admin.deleteCategory(env, user, Number(params.id))],
  ['GET', '/api/admin/products', 'admin', ({ env, url }) => admin.listAdminProducts(env, url)],
  ['POST', '/api/admin/products', 'admin', ({ request, env, user }) => admin.createProduct(request, env, user)],
  ['PUT', '/api/admin/products/:id', 'admin', ({ request, env, user, params }) => admin.updateProduct(request, env, user, params.id)],
  ['POST', '/api/admin/upload', 'admin', ({ request, env }) => admin.uploadImage(request, env)],
  ['GET', '/api/admin/orders', 'admin', ({ env, url }) => admin.listAdminOrders(env, url)],
  ['PATCH', '/api/admin/orders/:id/status', 'admin', ({ request, env, user, params }) => admin.changeOrderStatus(request, env, user, params.id)],
  ['GET', '/api/admin/audit', 'admin', ({ env, url }) => admin.listAudit(env, url)],
  ['GET', '/api/admin/emails', 'admin', ({ env }) => admin.listEmails(env)],
];

// Turns '/api/products/:id' into a regular expression and reads the :id part out of the real path.
function matchRoute(method, path) {
  let pathMatched = false;
  for (const [routeMethod, pattern, access, handler] of routes) {
    const names = [];
    const regex = new RegExp('^' + pattern.replace(/:([a-z]+)/g, (_, name) => (names.push(name), '([^/]+)')) + '$');
    const match = regex.exec(path);
    if (!match) continue;
    pathMatched = true;
    if (routeMethod !== method) continue;
    const params = {};
    names.forEach((name, index) => (params[name] = decodeURIComponent(match[index + 1])));
    return { access, handler, params };
  }
  return { error: pathMatched ? new HttpError(405, 'Method not allowed.') : new HttpError(404, 'Not found.') };
}

async function handle(request, env) {
  const url = new URL(request.url);
  const route = matchRoute(request.method, url.pathname);
  if (route.error) throw route.error;

  const session = await findSession(request, env);
  const changesData = !['GET', 'HEAD'].includes(request.method);
  if (changesData) checkCsrf(request, route.access === 'guest' ? null : session);

  let user = session ? session.user : null;
  if (route.access === 'member') user = requireLogin(session);
  if (route.access === 'admin') user = requireAdmin(session);

  return route.handler({ request, env, url, session, user, params: route.params });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // Force HTTPS on the live site (local development on localhost stays on plain HTTP).
    // 308 keeps the method and body, so a POST is not turned into a GET.
    if (url.protocol === 'http:' && !['localhost', '127.0.0.1'].includes(url.hostname)) {
      url.protocol = 'https:';
      return Response.redirect(url.toString(), 308);
    }
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    try {
      return await handle(request, env);
    } catch (error) {
      if (error instanceof HttpError) return json({ error: error.message, fields: error.fields }, error.status);
      // Unexpected problem: log the details for us, but show the visitor nothing technical.
      console.error(error);
      return json({ error: 'Something went wrong on our side. Please try again.' }, 500);
    }
  },
};
