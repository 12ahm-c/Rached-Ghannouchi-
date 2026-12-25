function authorityHosts(uri) {
  const match = String(uri || '').match(/^mongodb(?:\+srv)?:\/\/([^/?#]+)/i);
  if (!match) throw new Error('The MongoDB connection target could not be parsed.');
  const authority = match[1].slice(match[1].lastIndexOf('@') + 1);
  return authority.split(',').map((server) => {
    const host = server.startsWith('[') ? server.slice(1, server.indexOf(']')) : server.split(':')[0];
    return host.trim().toLowerCase();
  }).filter(Boolean);
}

export function mongoTargetHosts(uri) {
  return authorityHosts(uri);
}

export function assertMongoTargetConfirmed(uri, confirmedHost) {
  const hosts = authorityHosts(uri);
  if (!confirmedHost || hosts.length !== 1 || confirmedHost.trim().toLowerCase() !== hosts[0]) {
    throw new Error(`Write mode requires --confirm-host=<one configured MongoDB host>. Configured target host: ${hosts.join(', ') || 'unavailable'}.`);
  }
  return hosts[0];
}
