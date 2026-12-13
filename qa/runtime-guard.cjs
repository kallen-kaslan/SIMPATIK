const fs = require('node:fs');
const net = require('node:net');
const path = require('node:path');
function check(p) {
  const text = p instanceof URL ? p.pathname : String(p);
  if (/^\.env(?:\.|$)/i.test(path.basename(text))) {
    const e = new Error('QA guard refuses environment-file reads');
    e.code = 'ENOENT';
    throw e;
  }
  if (/[/\\]data[/\\]simpatik\.json/i.test(text)) throw new Error('QA guard refuses fallback operational store');
}
for (const key of ['readFileSync', 'readFile', 'createReadStream']) {
  const original = fs[key];
  fs[key] = function(p, ...args) { check(p); return original.call(this, p, ...args); };
}
const read = fs.promises.readFile.bind(fs.promises);
fs.promises.readFile = (p, ...args) => { check(p); return read(p, ...args); };
const connect = net.Socket.prototype.connect;
net.Socket.prototype.connect = function(...args) {
  const o = args[0];
  // Named pipes are required by Node child-process IPC; TCP client sockets are not needed by this mock-only server.
  if (typeof o === 'string' && o.startsWith('\\\\.\\pipe\\')) return connect.apply(this, args);
  if (o && typeof o === 'object' && typeof o.path === 'string' && o.path.startsWith('\\\\.\\pipe\\')) return connect.apply(this, args);
  throw new Error('QA guard refuses server outbound sockets');
};
require('node:module').syncBuiltinESMExports();
