import { createServer } from 'node:http';
import { analyzeDiagnosticCase, analyzeObd, analyzeSecondOpinion, getBootstrap } from './engine/diagnostics.js';
import { analyzeWarningLightImage, getFaultExplanation, getSymptomSuggestions } from './engine/ai.js';
import { clearCaseStore, deleteCase, listCases, patchCase, saveCase } from './lib/case-store.js';
import { createAnonymousSession, getSessionByToken, touchSession } from './lib/session-store.js';
import { clearVehicleStore, deleteVehicle, listVehicles, patchVehicle, saveVehicle } from './lib/vehicle-store.js';
import { getRequestSessionToken, notFound, readJson, sendJson, unauthorized } from './lib/http.js';
const port = Number(process.env.PORT || 8787);
const server = createServer(async (req, res) => {
    if (!req.url || !req.method) {
        notFound(res);
        return;
    }
    const requestSessionToken = getRequestSessionToken(req);
    const requestSession = requestSessionToken ? await getSessionByToken(requestSessionToken) : null;
    const requestUserId = requestSession?.userId ?? null;
    if (requestSessionToken && requestSession) {
        void touchSession(requestSessionToken);
    }
    if (req.method === 'OPTIONS') {
        sendJson(res, 204, {});
        return;
    }
    if (req.method === 'GET' && req.url === '/api/health') {
        sendJson(res, 200, { status: 'ok', service: 'rootcause-api' });
        return;
    }
    if (req.method === 'GET' && req.url === '/api/bootstrap') {
        sendJson(res, 200, getBootstrap());
        return;
    }
    if (req.method === 'POST' && req.url === '/api/session/anonymous') {
        const session = await createAnonymousSession();
        const response = {
            sessionToken: session.token,
            userId: session.userId,
        };
        sendJson(res, 200, response);
        return;
    }
    if (req.method === 'GET' && req.url === '/api/session') {
        if (!requestSession || !requestUserId || !requestSessionToken) {
            unauthorized(res);
            return;
        }
        const response = {
            sessionToken: requestSessionToken,
            userId: requestUserId,
        };
        sendJson(res, 200, response);
        return;
    }
    if (req.method === 'POST' && req.url === '/api/diagnostics/analyze') {
        const body = await readJson(req);
        sendJson(res, 200, analyzeDiagnosticCase(body));
        return;
    }
    if (req.method === 'POST' && req.url === '/api/obd/analyze') {
        const body = await readJson(req);
        sendJson(res, 200, analyzeObd(body));
        return;
    }
    if (req.method === 'POST' && req.url === '/api/second-opinion') {
        const body = await readJson(req);
        sendJson(res, 200, analyzeSecondOpinion(body));
        return;
    }
    if (req.method === 'POST' && req.url === '/api/ai/symptom-suggestions') {
        const body = await readJson(req);
        sendJson(res, 200, await getSymptomSuggestions(body));
        return;
    }
    if (req.method === 'POST' && req.url === '/api/ai/warning-lights') {
        const body = await readJson(req);
        sendJson(res, 200, await analyzeWarningLightImage(body));
        return;
    }
    if (req.method === 'POST' && req.url === '/api/ai/fault-explanation') {
        const body = await readJson(req);
        sendJson(res, 200, await getFaultExplanation(body));
        return;
    }
    if (req.method === 'GET' && req.url === '/api/cases') {
        if (!requestUserId) {
            unauthorized(res);
            return;
        }
        sendJson(res, 200, await listCases(requestUserId || undefined));
        return;
    }
    if (req.method === 'POST' && req.url === '/api/cases') {
        if (!requestUserId) {
            unauthorized(res);
            return;
        }
        const body = await readJson(req);
        const nextRecord = {
            ...body,
            userId: requestUserId || body.userId,
            vehicle: body.vehicle
                ? { ...body.vehicle, userId: requestUserId || body.vehicle.userId }
                : body.vehicle,
        };
        sendJson(res, 200, await saveCase(nextRecord));
        return;
    }
    if (req.method === 'DELETE' && req.url === '/api/cases') {
        if (!requestUserId) {
            unauthorized(res);
            return;
        }
        await clearCaseStore(requestUserId || undefined);
        sendJson(res, 204, {});
        return;
    }
    if (req.method === 'GET' && req.url === '/api/vehicles') {
        if (!requestUserId) {
            unauthorized(res);
            return;
        }
        sendJson(res, 200, await listVehicles(requestUserId || undefined));
        return;
    }
    if (req.method === 'POST' && req.url === '/api/vehicles') {
        if (!requestUserId) {
            unauthorized(res);
            return;
        }
        const body = await readJson(req);
        sendJson(res, 200, await saveVehicle({ ...body, userId: requestUserId || body.userId }));
        return;
    }
    if (req.method === 'DELETE' && req.url === '/api/vehicles') {
        if (!requestUserId) {
            unauthorized(res);
            return;
        }
        await clearVehicleStore(requestUserId || undefined);
        sendJson(res, 204, {});
        return;
    }
    if (req.url.startsWith('/api/cases/')) {
        if (!requestUserId) {
            unauthorized(res);
            return;
        }
        const id = req.url.slice('/api/cases/'.length);
        if (req.method === 'PATCH') {
            const body = await readJson(req);
            const updated = await patchCase(id, body, requestUserId || undefined);
            if (!updated) {
                sendJson(res, 404, { error: 'case_not_found' });
                return;
            }
            sendJson(res, 200, updated);
            return;
        }
        if (req.method === 'DELETE') {
            const removed = await deleteCase(id, requestUserId || undefined);
            if (!removed) {
                sendJson(res, 404, { error: 'case_not_found' });
                return;
            }
            sendJson(res, 204, {});
            return;
        }
    }
    if (req.url.startsWith('/api/vehicles/')) {
        if (!requestUserId) {
            unauthorized(res);
            return;
        }
        const id = req.url.slice('/api/vehicles/'.length);
        if (req.method === 'PATCH') {
            const body = await readJson(req);
            const updated = await patchVehicle(id, body, requestUserId || undefined);
            if (!updated) {
                sendJson(res, 404, { error: 'vehicle_not_found' });
                return;
            }
            sendJson(res, 200, updated);
            return;
        }
        if (req.method === 'DELETE') {
            const removed = await deleteVehicle(id, requestUserId || undefined);
            if (!removed) {
                sendJson(res, 404, { error: 'vehicle_not_found' });
                return;
            }
            sendJson(res, 204, {});
            return;
        }
    }
    notFound(res);
});
server.listen(port, () => {
    console.log(`RootCause API listening on http://localhost:${port}`);
});
