import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import app from './app';
import { config } from './config/env';
import { setupRoomSocket } from './sockets/room.socket';

const server = http.createServer(app);

const io = new SocketIOServer(server, {
  cors: {
    origin: '*', // Allow all origins for dev / preview / LAN access
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

app.set('io', io);
setupRoomSocket(io);

server.listen(config.port, () => {
  console.log(`[Zonic Server] Running in ${config.nodeEnv} mode on port ${config.port}`);
  console.log(`[Zonic Server] Health check: http://localhost:${config.port}/api/health`);
  console.log(`[Zonic Server] Rooms API:    http://localhost:${config.port}/api/rooms`);
  console.log(`[Zonic Server] Socket.IO real-time engine active`);
});

export default server;
