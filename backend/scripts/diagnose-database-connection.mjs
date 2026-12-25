import dotenv from 'dotenv';
import dns from 'node:dns/promises';
import { connectDatabase } from '../src/database/connect.js';
import { getDatabaseConfig } from '../src/database/config.js';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });
const { uri, databaseName } = getDatabaseConfig();

const protocol = uri.startsWith('mongodb+srv://') ? 'mongodb+srv' : 'mongodb';
const authority = uri.replace(/^mongodb(?:\+srv)?:\/\//i, '').split(/[/?#]/, 1)[0];
const hosts = authority.slice(authority.lastIndexOf('@') + 1).split(',').map((entry) => entry.split(':')[0]).filter(Boolean);
const dnsResults = [];
for (const host of hosts) {
  try {
    const addresses = await dns.lookup(host, { all: true });
    dnsResults.push({ hostResolved: true, addressCount: addresses.length });
  } catch (error) {
    dnsResults.push({ hostResolved: false, dnsCode: error.code || 'DNS_ERROR' });
  }
}
if (protocol === 'mongodb+srv' && hosts.length === 1) {
  try {
    const srv = await dns.resolveSrv(`_mongodb._tcp.${hosts[0]}`);
    dnsResults[0].srvRecordCount = srv.length;
  } catch (error) {
    dnsResults[0].srvRecordCount = 0;
    dnsResults[0].srvDnsCode = error.code || 'SRV_DNS_ERROR';
  }
}

let connection;
let databaseResult;
try {
  connection = await connectDatabase({ uri, databaseName });
  databaseResult = { reachable: true };
} catch (error) {
  const message = String(error.message || '');
  const code = error.code || error.cause?.code || null;
  const auth = code === 18 || /authentication failed|bad auth/i.test(message);
  const denied = code === 13 || /not authorized|unauthorized/i.test(message);
  const dnsFailure = /ENOTFOUND|EAI_AGAIN|querySrv/i.test(`${code} ${message}`);
  const timeout = /timed out|timeout/i.test(message);
  databaseResult = {
    reachable: false,
    errorType: auth ? 'authentication' : denied ? 'authorization' : dnsFailure ? 'dns' : timeout ? 'network_timeout' : error.name || 'connection_error',
    code,
    serverCode: typeof code === 'number' ? code : null,
  };
} finally {
  await connection?.client.close().catch(() => {});
}

console.log(JSON.stringify({ protocol, hostCount: hosts.length, dnsResults, database: databaseResult }, null, 2));
