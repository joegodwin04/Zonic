import { io, Socket } from 'socket.io-client';

const SERVER_URL = 'http://localhost:5000';

async function runTest() {
  console.log('=== ZONIC REAL-TIME SOCKET.IO AUTOMATED TEST SUITE ===\n');

  const client1: Socket = io(SERVER_URL, { transports: ['websocket'] });
  const client2: Socket = io(SERVER_URL, { transports: ['websocket'] });

  await new Promise<void>((resolve) => {
    let connected = 0;
    const check = () => {
      connected++;
      if (connected === 2) resolve();
    };
    client1.on('connect', () => {
      console.log('✓ Client 1 (Alice) connected, socket id:', client1.id);
      check();
    });
    client2.on('connect', () => {
      console.log('✓ Client 2 (Bob) connected, socket id:', client2.id);
      check();
    });
  });

  const testRoomCode = 'ZON-TEST';

  // 1. Alice joins room
  console.log('\n--- Test 1: Joining Room ---');
  await new Promise<void>((resolve) => {
    client1.emit('room:join', {
      roomCode: testRoomCode,
      user: { id: 'u-alice', username: 'alice', displayName: 'Alice' },
      isMicOn: true,
      isCameraOn: false,
    });

    client1.once('room:joined', (data) => {
      console.log(`✓ Alice joined room ${data.room.code} as ${data.participant.role}`);
      resolve();
    });
  });

  // 2. Bob joins room and Alice receives participant-joined
  console.log('\n--- Test 2: Multi-User Presence Sync ---');
  await new Promise<void>((resolve) => {
    client1.once('room:participant-joined', (data) => {
      console.log(`✓ Alice received peer joined event: ${data.participant.user.displayName}`);
    });

    client2.emit('room:join', {
      roomCode: testRoomCode,
      user: { id: 'u-bob', username: 'bob', displayName: 'Bob' },
      isMicOn: false,
      isCameraOn: true,
    });

    client2.once('room:joined', (data) => {
      console.log(`✓ Bob joined room ${data.room.code}, existing participants count:`, data.existingParticipants.length);
      resolve();
    });
  });

  // 3. Chat message exchange
  console.log('\n--- Test 3: Real-Time Chat ---');
  await new Promise<void>((resolve) => {
    const onMessage = (msg: any) => {
      if (msg.senderId === 'u-alice') {
        console.log(`✓ Bob received Alice's message: "${msg.content}"`);
        client2.off('chat:message', onMessage);
        resolve();
      }
    };
    client2.on('chat:message', onMessage);

    client1.emit('chat:send', {
      roomCode: testRoomCode,
      content: 'Hey Bob! Welcome to Zonic virtual room!',
      user: { id: 'u-alice', username: 'alice', displayName: 'Alice' },
    });
  });

  // 4. Activity Switch (Watch Together -> Games)
  console.log('\n--- Test 4: Live Activity Switching ---');
  await new Promise<void>((resolve) => {
    client2.once('activity:changed', (data) => {
      console.log(`✓ Bob received activity switch to: ${data.activity}`);
      resolve();
    });

    client1.emit('activity:change', {
      roomCode: testRoomCode,
      activity: 'games',
      user: { id: 'u-alice', username: 'alice', displayName: 'Alice' },
    });
  });

  // 5. Watch Together Media Synchronization
  console.log('\n--- Test 5: Watch Together Media Sync ---');
  await new Promise<void>((resolve) => {
    client2.once('media:sync', (data) => {
      console.log(`✓ Bob received media sync: action="${data.action}", url="${data.mediaState.url}", time=${data.mediaState.currentTime}`);
      resolve();
    });

    client1.emit('media:sync', {
      roomCode: testRoomCode,
      action: 'play',
      mediaState: {
        url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
        title: 'Lofi Girl',
        isPlaying: true,
        currentTime: 42,
        updatedAt: Date.now(),
      },
    });
  });

  // 6. Multiplayer Arcade Game Action Sync
  console.log('\n--- Test 6: Multiplayer Arcade Game Sync ---');
  await new Promise<void>((resolve) => {
    client2.once('game:action', (data) => {
      console.log(`✓ Bob received game action: type="${data.action.type}", slot=${data.action.slot}`);
      resolve();
    });

    client1.emit('game:action', {
      roomCode: testRoomCode,
      action: {
        type: 'claim-slot',
        slot: 1,
        user: { id: 'u-alice', displayName: 'Alice' },
      },
    });
  });

  // 7. Collaborative Whiteboard Drawing Sync
  console.log('\n--- Test 7: Whiteboard Live Drawing Sync ---');
  await new Promise<void>((resolve) => {
    client2.once('draw:stroke', (stroke) => {
      console.log(`✓ Bob received live stroke: (${stroke.x0},${stroke.y0}) -> (${stroke.x1},${stroke.y1}), color=${stroke.color}`);
      resolve();
    });

    client1.emit('draw:stroke', {
      roomCode: testRoomCode,
      stroke: { x0: 10, y0: 20, x1: 50, y1: 80, color: '#faec3a', size: 5 },
    });
  });

  // 8. Participant Media Control (Mic toggle)
  console.log('\n--- Test 8: Participant Controls Sync ---');
  await new Promise<void>((resolve) => {
    client2.once('participant:updated', (data) => {
      console.log(`✓ Bob notified of Alice mute update: isMicOn=${data.updates.isMicOn}`);
      resolve();
    });

    client1.emit('participant:update', {
      roomCode: testRoomCode,
      isMicOn: false,
    });
  });

  // 9. WebRTC Signaling (Offer / Answer exchange)
  console.log('\n--- Test 9: WebRTC Signaling Routing ---');
  await new Promise<void>((resolve) => {
    client2.once('webrtc:signal', (data) => {
      console.log(`✓ Bob received WebRTC signal from Alice: type="${data.type}"`);
      resolve();
    });

    client1.emit('webrtc:signal', {
      to: client2.id,
      signal: { sdp: 'dummy-sdp-offer', type: 'offer' },
      type: 'offer',
    });
  });

  // 10. Real Speaking Status Detection Broadcast
  console.log('\n--- Test 10: Real Speaking Detection Broadcast ---');
  await new Promise<void>((resolve) => {
    client2.once('participant:speaking', (data) => {
      console.log(`✓ Bob received speaking broadcast: userId="${data.userId}", isSpeaking=${data.isSpeaking}`);
      resolve();
    });

    client1.emit('participant:speaking', {
      roomCode: testRoomCode,
      isSpeaking: true,
    });
  });

  // Disconnect
  client1.disconnect();
  client2.disconnect();

  console.log('\n=======================================================');
  console.log('🎉 ALL 10 REAL-TIME SUITE TESTS PASSED SUCCESSFULLY! 🎉');
  console.log('=======================================================\n');
  process.exit(0);
}

runTest().catch((err) => {
  console.error('Test failed with error:', err);
  process.exit(1);
});
