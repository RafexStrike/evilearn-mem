import http from 'node:http';
import { randomUUID } from 'node:crypto';
import { URL } from 'node:url';

const MAX_BODY_BYTES = 1_000_000;

async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw Object.assign(new Error('Request body is too large.'), { statusCode: 413 });
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw Object.assign(new Error('Request body must be valid JSON.'), { statusCode: 400 }); }
}

function send(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff'
  });
  res.end(body);
}

function routeNotFound() { return { error: 'Not found.' }; }

export function createServer({ memory, retrieval, policy, consolidation, store, config }) {
  return http.createServer(async (req, res) => {
    const requestId = randomUUID();
    try {
      const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
      const method = req.method ?? 'GET';

      if (method === 'GET' && url.pathname === '/api/health') {
        return send(res, 200, { status: 'ok', service: 'evilearn-mem', version: '1.0.0', geminiConfigured: Boolean(config.geminiApiKey) });
      }
      if (method === 'GET' && url.pathname === '/') {
        return send(res, 200, {
          service: 'EviLearn-Mem API', version: '1.0.0',
          endpoints: [
            'POST /api/concepts', 'POST /api/concept-edges', 'POST /api/events',
            'POST /api/retrieve', 'POST /api/policy/select', 'POST /api/policy/outcomes',
            'POST /api/consolidate', 'GET /api/learners/:learnerId/state', 'DELETE /api/learners/:learnerId'
          ]
        });
      }

      if (method === 'POST' && url.pathname === '/api/concepts') {
        const body = await readJson(req);
        return send(res, 201, { concept: await memory.registerConcept(body) });
      }
      if (method === 'POST' && url.pathname === '/api/concept-edges') {
        const body = await readJson(req);
        return send(res, 201, { edge: await memory.registerConceptEdge(body) });
      }
      if (method === 'POST' && url.pathname === '/api/events') {
        const body = await readJson(req);
        const result = await memory.ingestInteraction(body);
        return send(res, 201, result);
      }
      if (method === 'POST' && url.pathname === '/api/retrieve') {
        const body = await readJson(req);
        return send(res, 200, await retrieval.retrieve(body));
      }
      if (method === 'POST' && url.pathname === '/api/policy/select') {
        const body = await readJson(req);
        return send(res, 200, await policy.selectAction(body));
      }
      if (method === 'POST' && url.pathname === '/api/policy/outcomes') {
        const body = await readJson(req);
        return send(res, 201, { outcome: await policy.recordOutcome(body) });
      }
      if (method === 'POST' && url.pathname === '/api/consolidate') {
        const body = await readJson(req);
        return send(res, 200, { consolidation: await consolidation.run(body) });
      }

      const stateMatch = url.pathname.match(/^\/api\/learners\/([^/]+)\/state$/);
      if (method === 'GET' && stateMatch) return send(res, 200, memory.getLearnerState(decodeURIComponent(stateMatch[1])));
      const deleteMatch = url.pathname.match(/^\/api\/learners\/([^/]+)$/);
      if (method === 'DELETE' && deleteMatch) {
        const result = await memory.deleteLearnerData(decodeURIComponent(deleteMatch[1]));
        policy.resetBandit();
        return send(res, 200, result);
      }

      return send(res, 404, routeNotFound());
    } catch (error) {
      const status = error.statusCode ?? (/required|must be|Unsupported|not found|already been|endpoints/i.test(error.message) ? 400 : 500);
      send(res, status, { error: error.message || 'Internal server error.', requestId });
    }
  });
}
