import { writeFile } from 'node:fs/promises';

const featured = [
  ['0xf5d81a135f756ca16544e53c20fc20643ec3ad53', 'orange'],
  ['0xdf9ea6ec3b7109935ccb4fb267e15ac1fb077ab1', 'blue'],
  ['0x399965e15d4e61ec3529cc98b7f7ebb93b733336', 'olive'],
  ['0x8c625ff57d8a4374784c7eff585dfdc42ccec974', 'purple'],
];

const records = await Promise.all(featured.map(async ([address, color]) => {
  const name = 'Wallet ' + address.slice(2, 8).toUpperCase();
  const response = await fetch('https://api.hyperliquid.xyz/info', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'portfolio', user: address }), signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`Hyperliquid returned ${response.status} for ${name}`);
  const windows = (await response.json()).filter(([key]) => ['day', 'week', 'month'].includes(key));
  if (windows.length !== 3 || windows.some(([, w]) => w.pnlHistory.length < 2 || w.accountValueHistory.length < 2)) {
    throw new Error(`Incomplete portfolio history for ${name}`);
  }
  return { name, address, color, windows, retrieved: new Date().toISOString() };
}));
await writeFile(new URL('./dist/snapshot.js', import.meta.url), 'window.pairformSnapshot = ' + JSON.stringify(records) + ';\n');
console.log('Saved public Hyperliquid history for ' + records.length + ' trader wallets.');
