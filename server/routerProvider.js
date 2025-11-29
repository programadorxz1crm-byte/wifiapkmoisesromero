// Selección de proveedor de router según variable de entorno
import * as mock from './providers/mockProvider.js';
import * as openwrt from './providers/openwrtSshProvider.js';

export function getProvider() {
  const p = (process.env.ROUTER_PROVIDER || 'mock').toLowerCase();
  if (p === 'openwrt') return openwrt;
  return mock;
}