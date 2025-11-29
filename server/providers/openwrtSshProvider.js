import { Client as SSHClient } from 'ssh2';

const HOST = process.env.ROUTER_HOST;
const USER = process.env.ROUTER_USER;
const PASS = process.env.ROUTER_PASS;

function ensureConfig() {
  if (!HOST || !USER || !PASS) {
    throw new Error('Config del router faltante: setea ROUTER_HOST, ROUTER_USER, ROUTER_PASS');
  }
}

function run(cmd) {
  ensureConfig();
  return new Promise((resolve, reject) => {
    const conn = new SSHClient();
    let stdout = '';
    let stderr = '';
    conn.on('ready', () => {
      conn.exec(cmd, (err, stream) => {
        if (err) { conn.end(); return reject(err); }
        stream.on('close', (code) => {
          conn.end();
          if (code === 0) resolve(stdout.trim());
          else reject(new Error(stderr.trim() || `SSH exit code ${code}`));
        }).on('data', (data) => { stdout += data.toString(); })
          .stderr.on('data', (data) => { stderr += data.toString(); });
      });
    }).on('error', reject).connect({ host: HOST, username: USER, password: PASS });
  });
}

async function getHostapdSections() {
  try {
    const out = await run("ubus list | grep '^hostapd\.'");
    return out.split('\n').map(s => s.trim()).filter(Boolean);
  } catch (e) {
    return [];
  }
}

async function getDhcpLeases() {
  try {
    const out = await run('cat /tmp/dhcp.leases || true');
    const lines = out.split('\n');
    const byMac = new Map();
    for (const line of lines) {
      const parts = line.trim().split(/\s+/);
      if (parts.length >= 3) {
        const ip = parts[1];
        const mac = parts[2].toUpperCase();
        byMac.set(mac, ip);
      }
    }
    return byMac;
  } catch {
    return new Map();
  }
}

export async function listClients() {
  const sections = await getHostapdSections();
  const leases = await getDhcpLeases();
  const clients = [];
  for (const sec of sections) {
    try {
      const json = await run(`ubus call ${sec} get_clients`);
      const data = JSON.parse(json);
      const obj = data.clients || {};
      for (const mac of Object.keys(obj)) {
        const info = obj[mac];
        clients.push({ mac: mac.toUpperCase(), ip: leases.get(mac.toUpperCase()) || null, iface: sec.replace('hostapd.', ''), signal: info.signal || null });
      }
    } catch (e) {
      // ignorar sección si falla
    }
  }
  return clients;
}

// Nota: Esto aplica filtro MAC en la primera interfaz wifi. Ajusta índice según tu configuración.
async function addToDeny(mac) {
  const cmd = `uci set wireless.@wifi-iface[0].macfilter='deny'; uci add_list wireless.@wifi-iface[0].maclist='${mac}'; uci commit wireless; wifi reload`;
  await run(cmd);
}

async function removeFromList(mac) {
  const cmd = `uci del_list wireless.@wifi-iface[0].maclist='${mac}' || true; uci commit wireless; wifi reload`;
  await run(cmd);
}

export async function blockDevice(mac) {
  await addToDeny(mac.toUpperCase());
  return { ok: true };
}

export async function unblockDevice(mac) {
  await removeFromList(mac.toUpperCase());
  return { ok: true };
}

const timers = new Map();

export async function allowDeviceFor(mac, minutes) {
  mac = mac.toUpperCase();
  // Permitir: quitar de la lista de deny si estaba.
  await removeFromList(mac);
  if (timers.has(mac)) { clearTimeout(timers.get(mac)); timers.delete(mac); }
  const t = setTimeout(async () => {
    try { await addToDeny(mac); } catch (e) { /* log */ }
    timers.delete(mac);
  }, Math.max(1, minutes) * 60 * 1000);
  timers.set(mac, t);
  return { ok: true };
}