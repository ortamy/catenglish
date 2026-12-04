import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  ChatSpamLimiter,
  computeTagSuffix,
  formatPlayerDisplayName,
  generateRandomGuestNickname,
  generateRoomCode,
  generateUniquePlayerId,
  isPlayerWithinGatherRadius,
  MAX_ROOM_CAPACITY,
  PRESET_MULTIPLAYER_ROOMS,
  sanitizeChatMessage,
  sanitizeNickname,
  sanitizeRoomId,
} from './multiplayerEngine';
import { MultiplayerRoomManager } from './multiplayerRoomManager';
import { createInitialProgress } from './progressEngine';
import { ServerAccountStore } from './serverAccountStore';

test('guest nickname, ID generation, and duplicate disambiguation work cleanly', () => {
  const randomName = generateRandomGuestNickname();
  assert.ok(randomName.length >= 4 && randomName.length <= 18);

  const id1 = generateUniquePlayerId();
  const id2 = generateUniquePlayerId();
  assert.notEqual(id1, id2);
  assert.ok(id1.startsWith('plyr_'));

  assert.equal(sanitizeNickname('  MochiCat<script>  '), 'MochiCatscript');
  assert.ok(sanitizeNickname('x').length >= 2);

  const suffix1 = computeTagSuffix('plyr_abc123def456');
  assert.equal(suffix1, 'F456');

  const displayUnique = formatPlayerDisplayName(
    { nickname: 'Luna', tagSuffix: 'A1B2' },
    [{ playerId: '1', nickname: 'Luna' }]
  );
  assert.equal(displayUnique, 'Luna');

  const displayDup = formatPlayerDisplayName(
    { nickname: 'Luna', tagSuffix: 'A1B2' },
    [
      { playerId: '1', nickname: 'Luna' },
      { playerId: '2', nickname: 'luna' },
    ]
  );
  assert.equal(displayDup, 'Luna #A1B2');
});

test('room IDs and chat messages are sanitized safely', () => {
  assert.equal(sanitizeRoomId(' My Room #7!! '), 'my-room-7');
  assert.equal(sanitizeRoomId('!'), null);
  assert.ok(generateRoomCode().startsWith('cat-'));
  assert.equal(sanitizeChatMessage('  hello\n\tworld  '), 'hello world');
});

test('ChatSpamLimiter enforces minimum interval and burst rate limits', () => {
  const limiter = new ChatSpamLimiter();
  const base = 10_000;

  assert.equal(limiter.check('p1', base).allowed, true);
  // Too rapid within 700ms
  assert.equal(limiter.check('p1', base + 200).allowed, false);

  // Spaced properly up to burst max (4)
  assert.equal(limiter.check('p1', base + 1000).allowed, true);
  assert.equal(limiter.check('p1', base + 2000).allowed, true);
  assert.equal(limiter.check('p1', base + 3000).allowed, true);

  // 5th within 6000ms burst window rejected
  const burstReject = limiter.check('p1', base + 4000);
  assert.equal(burstReject.allowed, false);

  // Allowed again once earliest drops outside burst window
  assert.equal(limiter.check('p1', base + 6500).allowed, true);
});

test('MultiplayerRoomManager handles capacity limits, reconnection, outfits, and bounds clamping', () => {
  const manager = new MultiplayerRoomManager();
  const summaries = manager.getRoomSummaries();
  assert.equal(summaries.length, PRESET_MULTIPLAYER_ROOMS.length);

  // Fill preset room up to MAX_ROOM_CAPACITY (12)
  for (let i = 0; i < MAX_ROOM_CAPACITY; i++) {
    const res = manager.joinRoom({
      type: 'room:join',
      roomId: 'plaza-lobby',
      playerId: `plyr_guest_${i.toString().padStart(2, '0')}`,
      nickname: 'SameName',
      catPersona: i % 2 === 0 ? 'pink-teacher' : 'classic',
      equippedOutfits: ['wizard-hat', 'invalid-outfit-hack' as never],
      professorAccessories: false,
    });
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.deepEqual(res.welcome.players[res.welcome.players.length - 1].equippedOutfits, [
        'wizard-hat',
      ]);
    }
  }

  // 13th distinct player is rejected with ROOM_FULL
  const fullRes = manager.joinRoom({
    type: 'room:join',
    roomId: 'plaza-lobby',
    playerId: 'plyr_extra_13',
    nickname: 'LateCat',
    catPersona: 'classic',
    equippedOutfits: [],
    professorAccessories: false,
  });
  assert.equal(fullRes.ok, false);
  if (!fullRes.ok) {
    assert.equal(fullRes.error.code, 'ROOM_FULL');
  }

  // Existing playerId can still reconnect without being blocked
  const reconnectRes = manager.joinRoom({
    type: 'room:join',
    roomId: 'plaza-lobby',
    playerId: 'plyr_guest_00',
    nickname: 'UpdatedCat',
    catPersona: 'classic',
    equippedOutfits: [],
    professorAccessories: false,
  });
  assert.equal(reconnectRes.ok, true);

  // Out-of-bounds movement gets clamped cleanly to location bounds
  const moved = manager.handleMove(
    'plaza-lobby',
    'plyr_guest_00',
    {
      type: 'player:move',
      pos: { x: 999, y: 50, z: -999 },
      yaw: 1.5,
      action: 'walk',
    },
    50_000
  );
  assert.ok(moved);
  assert.ok(Math.abs(moved.pos.x) < 10);
  assert.ok(Math.abs(moved.pos.z) < 10);
  assert.ok(moved.pos.y <= 4.5);
});

test('MultiplayerRoomManager supports quiz-relay, spatial-gather, and chat moderation reports', () => {
  const manager = new MultiplayerRoomManager();
  const joinA = manager.joinRoom({
    type: 'room:join',
    roomId: 'custom-study',
    locationId: 'cafe',
    roomTitle: 'Study Café',
    playerId: 'plyr_alpha_1',
    nickname: 'AlphaCat',
    catPersona: 'classic',
    equippedOutfits: ['star-shades'],
    professorAccessories: false,
  });
  assert.equal(joinA.ok, true);

  const joinB = manager.joinRoom({
    type: 'room:join',
    roomId: 'custom-study',
    playerId: 'plyr_beta_2',
    nickname: 'BetaCat',
    catPersona: 'pink-teacher',
    equippedOutfits: [],
    professorAccessories: false,
  });
  assert.equal(joinB.ok, true);

  // Chat & report
  const chatOk = manager.handleChat('custom-study', 'plyr_beta_2', 'Hello cats!', 20_000);
  assert.ok(chatOk && chatOk.ok);
  const reportAck = manager.handleReport('custom-study', 'plyr_alpha_1', {
    type: 'chat:report',
    messageId: chatOk.ok ? chatOk.broadcast.message.id : 'm1',
    targetPlayerId: 'plyr_beta_2',
    reason: 'Test flag',
  });
  assert.ok(reportAck?.ok);
  assert.equal(manager.getReports().length, 1);

  // Quiz relay scoring
  const quizAct = manager.startMode('custom-study', 'quiz-relay', 21_000);
  assert.ok(quizAct && quizAct.activity.quiz);
  const roundId = quizAct.activity.roundId;
  const answer = quizAct.activity.quiz.question.correctAnswer;
  const ansRes = manager.submitQuizAnswer('custom-study', 'plyr_alpha_1', roundId, answer);
  assert.ok(ansRes);
  assert.equal(ansRes.isCorrect, true);
  assert.ok(ansRes.event.activity.quiz?.correctPlayerIds.includes('plyr_alpha_1'));

  // Spatial gather verification checks server position
  const gatherAct = manager.startMode('custom-study', 'spatial-gather', 22_000);
  assert.ok(gatherAct && gatherAct.activity.gather);
  const spot = gatherAct.activity.gather.spot;
  assert.equal(
    isPlayerWithinGatherRadius(spot.targetPos, spot.targetPos, spot.radius),
    true
  );

  manager.handleMove(
    'custom-study',
    'plyr_alpha_1',
    { type: 'player:move', pos: spot.targetPos, yaw: 0, action: 'walk' },
    30_000
  );
  const arrived = manager.checkGatherTarget(
    'custom-study',
    'plyr_alpha_1',
    gatherAct.activity.roundId
  );
  assert.ok(arrived?.newlyArrived);

  // Pruning custom room once empty
  manager.leaveRoom('custom-study', 'plyr_alpha_1');
  manager.leaveRoom('custom-study', 'plyr_beta_2');
  assert.equal(
    manager.getRoomSummaries().some((r) => r.roomId === 'custom-study'),
    false
  );
});

test('ServerAccountStore optionally links, authenticates, and syncs guest progress across devices', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'catenglish-acct-test-'));
  try {
    const store = new ServerAccountStore(tmpDir);
    const initial = createInitialProgress('teens');
    initial.xp = 240;
    initial.coins = 175;
    initial.ownedOutfitIds = ['wizard-hat'];
    initial.equippedOutfitIds = ['wizard-hat'];
    initial.activeCatPersona = 'pink-teacher';

    const linked = store.linkAccount({
      email: 'Learner@Example.com',
      passcode: 'secret99',
      playerId: 'plyr_guest_save',
      nickname: 'MochiCat',
      progress: initial,
    });
    assert.equal(linked.ok, true);
    if (!linked.ok) return;

    // Duplicate email rejected cleanly
    const dup = store.linkAccount({
      email: 'learner@example.com',
      passcode: 'other123',
      playerId: 'plyr_other',
      nickname: 'Other',
      progress: initial,
    });
    assert.equal(dup.ok, false);
    if (!dup.ok) assert.equal(dup.status, 409);

    // Wrong passcode fails
    const badLogin = store.loginAccount({
      email: 'learner@example.com',
      passcode: 'wrongpass',
    });
    assert.equal(badLogin.ok, false);

    // Correct passcode restores saved progress
    const login = store.loginAccount({
      email: 'learner@example.com',
      passcode: 'secret99',
    });
    assert.equal(login.ok, true);
    if (!login.ok) return;
    assert.equal(login.progress.xp, 240);
    assert.equal(login.progress.coins, 175);
    assert.equal(login.progress.activeCatPersona, 'pink-teacher');
    assert.deepEqual(login.progress.equippedOutfitIds, ['wizard-hat']);

    // Token sync updates progress
    const updatedProgress = { ...initial, xp: 390, coins: 220 };
    const synced = store.syncProgress(login.token, updatedProgress, 'MochiPro');
    assert.equal(synced.ok, true);

    const loginAfterSync = store.loginAccount({
      email: 'learner@example.com',
      passcode: 'secret99',
    });
    assert.equal(loginAfterSync.ok, true);
    if (loginAfterSync.ok) {
      assert.equal(loginAfterSync.progress.xp, 390);
      assert.equal(loginAfterSync.account.nickname, 'MochiPro');
    }

    // Revoking token invalidates session
    store.revokeToken(login.token);
    const rejectedSync = store.syncProgress(login.token, updatedProgress);
    assert.equal(rejectedSync.ok, false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
