import 'dotenv/config';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { MultiplayerRoomManager } from './src/engine/multiplayerRoomManager.ts';
import { ServerAccountStore } from './src/engine/serverAccountStore.ts';
import type { UserProgress } from './src/types/learning.ts';
import type { ClientToServerEvent, ServerToClientEvent } from './src/types/multiplayer.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.K_SERVICE);

const VALID_VERBS = [
  'walk',
  'run',
  'jump',
  'sit',
  'wait',
  'stand',
  'hide',
  'put',
  'slide',
  'climb',
  'wave',
  'sleep',
] as const;

const VALID_PREPOSITIONS = [
  'to',
  'in',
  'inside',
  'into',
  'on',
  'onto',
  'on top of',
  'over',
  'under',
  'behind',
  'beside',
  'next to',
  'near',
  'between',
  'across',
  'through',
  'down',
  'up',
  'at',
  'around',
  'in front of',
] as const;

const VALID_TARGETS = [
  'fountain',
  'plaza-bench',
  'lantern',
  'cafe',
  'cafe-table',
  'sofa',
  'umbrella',
  'park',
  'bench',
  'tunnel',
  'box',
  'ball',
  'post',
  'postbox',
  'ramp',
  'crate',
  'bus-stop',
  'crosswalk',
  'streetlamp',
  'arch',
  'column',
  'plinth',
  'urn',
  'telescope',
  'dome',
  'star-lantern',
  'parapet',
] as const;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  const roomManager = new MultiplayerRoomManager();
  let accountStore: ServerAccountStore;
  try {
    accountStore = new ServerAccountStore(path.resolve(__dirname, '.catenglish-data'));
  } catch {
    accountStore = new ServerAccountStore(path.join(os.tmpdir(), 'catenglish-data'));
  }

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, port: PORT });
  });

  app.get('/api/cat-town/status', (_req, res) => {
    res.json({
      geminiEnabled: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  app.get('/api/multiplayer/rooms', (_req, res) => {
    res.json({
      rooms: roomManager.getRoomSummaries(),
    });
  });

  app.post('/api/account/link', (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!accountStore.checkAuthRateLimit(`link:${clientIp}`)) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment.' });
      return;
    }

    const email = typeof req.body?.email === 'string' ? req.body.email : '';
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    const playerId = typeof req.body?.playerId === 'string' ? req.body.playerId : '';
    const nickname = typeof req.body?.nickname === 'string' ? req.body.nickname : 'CatLearner';
    const progress = req.body?.progress as UserProgress | undefined;

    if (!progress || typeof progress !== 'object') {
      res.status(400).json({ error: 'Progress snapshot is required.' });
      return;
    }

    const result = accountStore.linkAccount({
      email,
      passcode,
      playerId,
      nickname,
      progress,
    });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({
      account: result.account,
      token: result.token,
    });
  });

  app.post('/api/account/login', (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!accountStore.checkAuthRateLimit(`login:${clientIp}`)) {
      res.status(429).json({ error: 'Too many sign-in attempts. Please wait a minute.' });
      return;
    }

    const email = typeof req.body?.email === 'string' ? req.body.email : '';
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    const result = accountStore.loginAccount({ email, passcode });
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({
      account: result.account,
      token: result.token,
      progress: result.progress,
    });
  });

  app.post('/api/account/sync', (req, res) => {
    const authHeader = req.headers.authorization;
    const token =
      typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : '';
    const progress = req.body?.progress as UserProgress | undefined;
    const nickname = typeof req.body?.nickname === 'string' ? req.body.nickname : undefined;

    if (!progress || typeof progress !== 'object') {
      res.status(400).json({ error: 'Valid progress payload is required.' });
      return;
    }

    const result = accountStore.syncProgress(token, progress, nickname);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json({ account: result.account });
  });

  app.post('/api/account/logout', (req, res) => {
    const authHeader = req.headers.authorization;
    const token =
      typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : '';
    accountStore.revokeToken(token);
    res.json({ ok: true });
  });

  app.post('/api/cat-town/interpret', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
      });
      return;
    }

    const command = typeof req.body?.command === 'string' ? req.body.command.trim() : '';
    const nearbyLandmark =
      typeof req.body?.nearbyLandmark === 'string' ? req.body.nearbyLandmark.trim() : 'Central Fountain';
    const availableTargets = Array.isArray(req.body?.availableTargets)
      ? (req.body.availableTargets as unknown[])
          .filter((t): t is string => typeof t === 'string')
          .slice(0, 10)
      : [];

    if (!command) {
      res.status(400).json({ error: 'Command text is required.' });
      return;
    }

    try {
      const targetHint =
        availableTargets.length > 0
          ? `\nValid targetId values in this location: ${availableTargets.join(', ')}`
          : '';
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Learner command: "${command}"\nCat current location: "${nearbyLandmark}"${targetHint}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'You are the Cat Town English Physics Coach. Map the learner command to a single Cat Town verb, spatial preposition, target landmark/prop, optional "ball" object, and a short 1-sentence encouraging coachMessage explaining the spatial grammar. Never include markdown.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              verb: {
                type: Type.STRING,
                description: `One of: ${VALID_VERBS.join(', ')}`,
              },
              preposition: {
                type: Type.STRING,
                description: `One of: ${VALID_PREPOSITIONS.join(', ')}`,
              },
              targetId: {
                type: Type.STRING,
                description: `One of: ${VALID_TARGETS.join(', ')}`,
              },
              objectItem: {
                type: Type.STRING,
                description: 'Either "ball" when moving/putting the coral ball, or empty string.',
              },
              coachMessage: {
                type: Type.STRING,
                description: 'Encouraging 1-sentence English coaching note under 24 words.',
              },
            },
            required: ['verb', 'preposition', 'targetId', 'coachMessage'],
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText) as {
        verb?: string;
        preposition?: string;
        targetId?: string;
        objectItem?: string;
        coachMessage?: string;
      };

      const verb = VALID_VERBS.includes(parsed.verb as (typeof VALID_VERBS)[number])
        ? parsed.verb
        : 'walk';
      const preposition = VALID_PREPOSITIONS.includes(
        parsed.preposition as (typeof VALID_PREPOSITIONS)[number]
      )
        ? parsed.preposition
        : 'to';
      const targetId = VALID_TARGETS.includes(
        parsed.targetId as (typeof VALID_TARGETS)[number]
      )
        ? parsed.targetId
        : 'fountain';

      res.json({
        verb,
        preposition,
        targetId,
        objectItem: parsed.objectItem === 'ball' ? 'ball' : undefined,
        coachMessage:
          typeof parsed.coachMessage === 'string' && parsed.coachMessage.trim()
            ? parsed.coachMessage.trim()
            : 'Nice English phrasing! Watch your cat follow that exact 3D path.',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to interpret command.';
      res.status(502).json({ error: msg });
    }
  });

  app.post('/api/talk-with-cat', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server.',
      });
      return;
    }

    const message = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 400) : '';
    const difficulty =
      req.body?.difficulty === 'kids' ||
      req.body?.difficulty === 'natural-b1' ||
      req.body?.difficulty === 'easy-a2'
        ? req.body.difficulty
        : 'easy-a2';
    const topicTitle =
      typeof req.body?.topicTitle === 'string' ? req.body.topicTitle.trim().slice(0, 60) : 'Daily Routine';
    const persona = req.body?.persona === 'pink-teacher' ? 'Pink Teacher Cat' : 'Classic Cat';
    const outfits = Array.isArray(req.body?.outfits)
      ? req.body.outfits
          .filter((o: unknown): o is string => typeof o === 'string')
          .slice(0, 6)
          .join(', ')
      : 'none';
    const sceneCaption =
      typeof req.body?.sceneCaption === 'string'
        ? req.body.sceneCaption.trim().slice(0, 120)
        : 'Happy studio pose';

    if (!message) {
      res.status(400).json({ error: 'Message text is required.' });
      return;
    }

    const VALID_TALK_ACTIONS = [
      'none',
      'box-jump',
      'box-sit',
      'box-out',
      'tunnel-run',
      'fence-jump',
      'sofa-under',
      'sofa-behind',
      'sofa-sit',
      'table-brush',
      'fish-eat',
      'fish-hungry',
      'music-listen',
      'bird-watch',
      'stairs-climb',
      'door-wave',
      'rug-stretch',
      'toy-search',
      'calm-down',
      'sleep-nap',
      'classroom-teach',
      'happy-smile',
    ] as const;

    const difficultyNote =
      difficulty === 'kids'
        ? 'Use very simple, playful 1-2 short sentences suitable for young kids (A1).'
        : difficulty === 'natural-b1'
          ? 'Use warm, natural everyday B1 English in 2 concise sentences.'
          : 'Use clear, friendly Easy/A2 English in 1-2 short sentences.';

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Learner said: "${message}"\nTopic: ${topicTitle}\nYour persona: ${persona}\nEquipped outfits: ${outfits || 'none'}\nCurrent 3D scene: ${sceneCaption}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            `You are ${persona}, a friendly 3D matte-vinyl English-tutor cat in "Talk with Cat". ${difficultyNote} Respond warmly, include one simple follow-up prompt/question to keep the conversation flowing, optionally give a gentle 1-line "gentleCoach" rephrasing only if there is a clear grammar slip (never harsh), and choose a matching 3D stage actionId if relevant (use "calm-down" or "sleep-nap" when tired/sleepy/calm/rest is discussed). Never output markdown.`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: 'Warm cat reply under 40 words.',
              },
              gentleCoach: {
                type: Type.STRING,
                description: 'Optional gentle phrasing suggestion or empty string.',
              },
              actionId: {
                type: Type.STRING,
                description: `One of: ${VALID_TALK_ACTIONS.join(', ')}`,
              },
            },
            required: ['reply', 'actionId'],
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText) as {
        reply?: string;
        gentleCoach?: string;
        actionId?: string;
      };

      const actionId = VALID_TALK_ACTIONS.includes(
        parsed.actionId as (typeof VALID_TALK_ACTIONS)[number]
      )
        ? parsed.actionId
        : 'none';

      res.json({
        reply:
          typeof parsed.reply === 'string' && parsed.reply.trim()
            ? parsed.reply.trim().slice(0, 260)
            : 'Meow! That sounds lovely — tell me more!',
        gentleCoach:
          typeof parsed.gentleCoach === 'string' && parsed.gentleCoach.trim()
            ? parsed.gentleCoach.trim().slice(0, 180)
            : undefined,
        actionId: actionId === 'none' ? null : actionId,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to generate cat reply.';
      res.status(200).json({ fallback: true, reason: msg });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({
    server: httpServer,
    path: '/ws/multiplayer',
    maxPayload: 32 * 1024,
  });

  interface SocketSessionMeta {
    ws: WebSocket;
    roomId: string | null;
    playerId: string | null;
  }

  const socketsByRoom = new Map<string, Set<SocketSessionMeta>>();

  const sendToSocket = (ws: WebSocket, event: ServerToClientEvent) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(event));
    }
  };

  const broadcastToRoom = (
    roomId: string,
    event: ServerToClientEvent,
    excludeWs?: WebSocket
  ) => {
    const peers = socketsByRoom.get(roomId);
    if (!peers) return;
    const payload = JSON.stringify(event);
    for (const peer of peers) {
      if (excludeWs && peer.ws === excludeWs) continue;
      if (peer.ws.readyState === WebSocket.OPEN) {
        peer.ws.send(payload);
      }
    }
  };

  const detachFromCurrentRoom = (meta: SocketSessionMeta) => {
    if (!meta.roomId || !meta.playerId) return;
    const prevRoomId = meta.roomId;
    const prevPlayerId = meta.playerId;

    const roomSockets = socketsByRoom.get(prevRoomId);
    if (roomSockets) {
      roomSockets.delete(meta);
      if (roomSockets.size === 0) {
        socketsByRoom.delete(prevRoomId);
      }
    }

    // Only leave room in manager if no other active socket holds this playerId in the room
    const stillConnected = Array.from(socketsByRoom.get(prevRoomId) ?? []).some(
      (s) => s.playerId === prevPlayerId
    );
    if (!stillConnected) {
      const left = roomManager.leaveRoom(prevRoomId, prevPlayerId);
      if (left) {
        broadcastToRoom(prevRoomId, left.broadcastLeft);
        broadcastToRoom(prevRoomId, left.systemMessage);
      }
    }

    meta.roomId = null;
    meta.playerId = null;
  };

  wss.on('connection', (ws) => {
    const meta: SocketSessionMeta = { ws, roomId: null, playerId: null };

    ws.on('message', (rawData) => {
      let msg: ClientToServerEvent | null = null;
      try {
        const text = typeof rawData === 'string' ? rawData : rawData.toString('utf8');
        msg = JSON.parse(text) as ClientToServerEvent;
      } catch {
        sendToSocket(ws, {
          type: 'room:error',
          code: 'INVALID_PAYLOAD',
          message: 'Malformed multiplayer message.',
        });
        return;
      }

      if (!msg || typeof msg.type !== 'string') return;

      if (msg.type === 'room:join') {
        if (meta.roomId && meta.roomId !== msg.roomId) {
          detachFromCurrentRoom(meta);
        }
        const joined = roomManager.joinRoom(msg);
        if (!joined.ok) {
          sendToSocket(ws, joined.error);
          return;
        }

        meta.roomId = joined.roomId;
        meta.playerId = joined.welcome.selfPlayerId;
        let peers = socketsByRoom.get(joined.roomId);
        if (!peers) {
          peers = new Set();
          socketsByRoom.set(joined.roomId, peers);
        }
        peers.add(meta);

        sendToSocket(ws, joined.welcome);
        broadcastToRoom(joined.roomId, joined.broadcastJoin, ws);
        broadcastToRoom(joined.roomId, joined.systemMessage, ws);
        return;
      }

      if (msg.type === 'room:leave') {
        detachFromCurrentRoom(meta);
        return;
      }

      if (!meta.roomId || !meta.playerId) return;

      switch (msg.type) {
        case 'player:move': {
          const moved = roomManager.handleMove(meta.roomId, meta.playerId, msg);
          if (moved) {
            broadcastToRoom(meta.roomId, moved, ws);
          }
          break;
        }
        case 'player:appearance': {
          const updated = roomManager.handleUpdateAppearance(meta.roomId, meta.playerId, msg);
          if (updated) {
            broadcastToRoom(meta.roomId, updated);
          }
          break;
        }
        case 'player:emote': {
          const emoted = roomManager.handleEmote(meta.roomId, meta.playerId, msg);
          if (emoted) {
            broadcastToRoom(meta.roomId, emoted.emoteEvent);
            if (emoted.chatEvent) {
              broadcastToRoom(meta.roomId, emoted.chatEvent);
            }
          }
          break;
        }
        case 'chat:send': {
          const chatRes = roomManager.handleChat(meta.roomId, meta.playerId, msg.text ?? '');
          if (!chatRes) break;
          if (!chatRes.ok) {
            sendToSocket(ws, chatRes.error);
          } else {
            broadcastToRoom(meta.roomId, chatRes.broadcast);
          }
          break;
        }
        case 'chat:report': {
          const reportRes = roomManager.handleReport(meta.roomId, meta.playerId, msg);
          if (reportRes) {
            sendToSocket(ws, reportRes);
          }
          break;
        }
        case 'mode:start': {
          const actRes = roomManager.startMode(meta.roomId, msg.mode);
          if (actRes) {
            broadcastToRoom(meta.roomId, actRes);
          }
          break;
        }
        case 'mode:answer': {
          const ansRes = roomManager.submitQuizAnswer(
            meta.roomId,
            meta.playerId,
            msg.roundId,
            msg.option
          );
          if (ansRes) {
            broadcastToRoom(meta.roomId, ansRes.event);
          }
          break;
        }
        case 'mode:reach_target': {
          const gatherRes = roomManager.checkGatherTarget(
            meta.roomId,
            meta.playerId,
            msg.roundId
          );
          if (gatherRes) {
            broadcastToRoom(meta.roomId, gatherRes.event);
          }
          break;
        }
      }
    });

    ws.on('close', () => {
      detachFromCurrentRoom(meta);
    });
  });

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Catenglish server running at http://localhost:${PORT}`);
  });
}

startServer();
