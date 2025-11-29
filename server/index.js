import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { createVoucher, listVouchers, validateVoucher } from './voucherStore.js';
import { getProvider } from './routerProvider.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// API para la app administrativa
app.post('/api/vouchers', (req, res) => {
  try {
    const { durationMinutes, note } = req.body || {};
    const voucher = createVoucher({ durationMinutes, note });
    res.status(201).json(voucher);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/vouchers', (req, res) => {
  res.json(listVouchers());
});

// Validación desde el portal cautivo
app.post('/api/validate', (req, res) => {
  const { code } = req.body || {};
  const result = validateVoucher(String(code || ''));
  res.json(result);
});

// Control del router: listar clientes, bloquear, permitir por tiempo
app.get('/api/router/clients', async (req, res) => {
  const provider = getProvider();
  try {
    const clients = await provider.listClients();
    res.json({ count: clients.length, clients });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/router/block', async (req, res) => {
  const provider = getProvider();
  const { mac } = req.body || {};
  if (!mac) return res.status(400).json({ error: 'Falta mac' });
  try {
    const r = await provider.blockDevice(mac);
    res.json(r);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/router/unblock', async (req, res) => {
  const provider = getProvider();
  const { mac } = req.body || {};
  if (!mac) return res.status(400).json({ error: 'Falta mac' });
  try {
    const r = await provider.unblockDevice(mac);
    res.json(r);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/router/allow-for', async (req, res) => {
  const provider = getProvider();
  const { mac, minutes } = req.body || {};
  if (!mac || !minutes) return res.status(400).json({ error: 'Falta mac o minutes' });
  try {
    const r = await provider.allowDeviceFor(mac, Number(minutes));
    res.json(r);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Portal cautivo estático
app.use('/', express.static(path.join(__dirname, 'public')));

app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});