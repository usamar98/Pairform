import { writeFile } from 'node:fs/promises';

const wallets = [
  ['Growi HF', '0x1e37a337ed460039d1b15bd3bc489de789768d5e', 'orange'],
  ['BredoStrategy', '0x654016a8c9fcf0c4cb7ed6078aba21f7f399f7b7', 'blue'],
  ['DOUBLETOP Vault', '0x53f8f390fd4f70941c5d160a964f6893c8dbceff', 'olive'],
  ['Orbit Value Strategies', '0x115849ce84370f25cadcf0d348510d73837e1aa5', 'purple'],
];

const records = await Promise.all(wallets.map(async ([name, address, color]) => {
  const response = await fetch('https://api.hyperliquid.xyz/info', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type: 'portfolio', user: address }), signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`Hyperliquid returned ${response.status} for ${name}`);
  const windows = (await response.json()).filter(([key]) => ['day', 'week', 'month'].includes(key));
  if (windows.length !== 3 || windows.some(([, w]) => w.pnlHistory.length < 2)) throw new Error(`Incomplete history for ${name}`);
  return { name, address, color, windows, retrieved: new Date().toISOString() };
}));
await writeFile(new URL('./dist/snapshot.js', import.meta.url), 'window.pairformSnapshot = ' + JSON.stringify(records) + ';\n');
console.log('Saved public Hyperliquid history for ' + records.length + ' vaults.');
