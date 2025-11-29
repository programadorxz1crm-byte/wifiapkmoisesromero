// Proveedor simulado: no controla un router real. Útil para demo.
// Expone la misma interfaz que los proveedores reales.

const sampleClients = [
  { mac: 'AA:BB:CC:DD:EE:01', ip: '192.168.1.101', iface: 'wlan0', signal: -45 },
  { mac: 'AA:BB:CC:DD:EE:02', ip: '192.168.1.102', iface: 'wlan0', signal: -58 },
  { mac: 'AA:BB:CC:DD:EE:03', ip: '192.168.1.103', iface: 'wlan1', signal: -70 }
];

const scheduled = new Map(); // mac => timeout

export async function listClients() {
  return sampleClients;
}

export async function blockDevice(mac) {
  console.log('[MOCK] Bloquear', mac);
  return { ok: true };
}

export async function unblockDevice(mac) {
  console.log('[MOCK] Desbloquear', mac);
  return { ok: true };
}

export async function allowDeviceFor(mac, minutes) {
  console.log('[MOCK] Permitir', mac, 'por', minutes, 'min');
  if (scheduled.has(mac)) clearTimeout(scheduled.get(mac));
  const t = setTimeout(async () => {
    console.log('[MOCK] Tiempo agotado, bloqueando', mac);
    await blockDevice(mac);
    scheduled.delete(mac);
  }, minutes * 60 * 1000);
  scheduled.set(mac, t);
  return { ok: true };
}