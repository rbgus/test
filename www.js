const app = require('./src/app.js');
const debug = require('debug')('minish-proxy:server');
const http = require('http');
const { initSocket } = require('./src/utils/socket');

const port = process.env.PORT || 3000;
app.set('port', port);

const server = http.createServer(app);

/**
 * Listen on provided port, on all network interfaces.
 */
initSocket(server);

server.listen(port);
server.on('error', (e) => { console.log ("Server Start Error  : ", e);});
server.on('listening', () => { console.log("listening on port: " + port); } );