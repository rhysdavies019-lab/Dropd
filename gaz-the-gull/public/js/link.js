// WebSocket link to the local server; reconnects on its own.
export function connect(role, onMessage) {
  let ws, queue = [];
  const link = {
    send(msg) { const d = JSON.stringify(msg); if (ws && ws.readyState === 1) ws.send(d); else { queue.push(d); if (queue.length > 50) queue.shift(); } },
    connected: false,
  };
  const open = () => {
    ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
    ws.onopen = () => { link.connected = true; ws.send(JSON.stringify({ type: 'hello', role })); queue.splice(0).forEach((d) => ws.send(d)); onMessage({ type: '_open' }); };
    ws.onmessage = (e) => { try { onMessage(JSON.parse(e.data)); } catch (err) { console.error(err); } };
    ws.onclose = () => { link.connected = false; onMessage({ type: '_close' }); setTimeout(open, 1500); };
  };
  open();
  return link;
}
