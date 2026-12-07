/**
 * Local direct mode. AIG hosts the NEXUS console as static files; the browser calls the NEXUS backend that
 * runs on the viewer's own computer. The hosted build has this origin compiled in, so the port is fixed.
 */
export const NEXUS_LOCAL_PORT = 18080;
export const nexusLocalOrigin = `http://127.0.0.1:${NEXUS_LOCAL_PORT}`;
/** Origins the hosted pages may connect to. The console uses 127.0.0.1; localhost covers manual checks. */
export const nexusLocalConnectSources = [nexusLocalOrigin, `http://localhost:${NEXUS_LOCAL_PORT}`];
export const nexusLocalApi = `${nexusLocalOrigin}/nexus/api/v1`;
