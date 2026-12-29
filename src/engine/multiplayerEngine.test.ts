import { FileAccountPersistenceAdapter } from './accountPersistenceTestFixtures.ts';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { resolveCatWorldCollisions } from './catPhysicsEngine';
import { getGrandWorldTerrainHeight, getLocationPhysicsLayout } from './catTownWorld';
import { isValidCatOutfitId } from './catOutfitShopEngine';
import { lookupWord } from './wordLookupEngine';
import {
  appendDedupedChatMessage,
  ChatSpamLimiter,
  computeReconnectDelayMs,
  computeTagSuffix,
  dedupeChatHistory,
  formatPlayerDisplayName,
  generateRandomGuestNickname,
  generateRoomCode,
  generateUniquePlayerId,
  isPlayerWithinGatherRadius,
  MAX_ROOM_CAPACITY,
  MULTIPLAYER_CLUE_TAG_SPOTS,
  MULTIPLAYER_GATHER_SPOTS,
  MULTIPLAYER_QUIZ_POOL,
  PRESENCE_SYSTEM_MSG_COOLDOWN_MS,
  PRESET_MULTIPLAYER_ROOMS,
  RECONNECT_BASE_DELAY_MS,
  RECONNECT_MAX_DELAY_MS,
  sanitizeChatMessage,
  sanitizeNickname,
  sanitizeRoomId,
  shouldEmitPresenceSystemMessage,
  shouldReuseActiveSocket,
} from './multiplayerEngine';
import {
  createInitialCityQuestState,
  evaluateCityQuestProgress,
  GRAND_WORLD_QUESTS,
} from './grandWorldQuests';
import { MultiplayerRoomManager } from './multiplayerRoomManager';
import { createInitialProgress } from './progressEngine';
import { ServerAccountStore } from './serverAccountStore';
import {
  buildDeterministicCoHostTurn,
  computeLiveTimerRemaining,
  detectGentleCoachHint,
  filterSpeakingRoomsByLevel,
  getBreakoutPhysicsLayout,
  selectQuickJoinRoom,
  SPEAKING_CLUB_LEVEL_FILTERS,
  SPEAKING_CLUB_ROOMS,
  SPEAKING_ROUND_QUESTION_TARGET,
  SPEAKING_TIMER_DURATION_SEC,
} from './speakingClubCatalog';
import {
  getLocalizedCoHostCopy,
  getLocalizedKeywordGloss,
  getLocalizedLevelFilterLabel,
  getLocalizedRoomMetadata,
} from '../i18n/meowhubCatalogI18n.ts';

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
      roomId: PRESET_MULTIPLAYER_ROOMS[0].roomId,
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
    roomId: PRESET_MULTIPLAYER_ROOMS[0].roomId,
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
    roomId: PRESET_MULTIPLAYER_ROOMS[0].roomId,
    playerId: 'plyr_guest_00',
    nickname: 'UpdatedCat',
    catPersona: 'classic',
    equippedOutfits: [],
    professorAccessories: false,
  });
  assert.equal(reconnectRes.ok, true);

  // Out-of-bounds movement gets clamped cleanly to location bounds
  const moved = manager.handleMove(
    PRESET_MULTIPLAYER_ROOMS[0].roomId,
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

test('Grand Open World supports multiplayer friend rooms across 64x52m bounds, props, social FX, and co-op 5-district quests', () => {
  const manager = new MultiplayerRoomManager();
  const joinRes = manager.joinRoom({
    type: 'room:join',
    roomId: 'gw-cat-friends',
    locationId: 'grand-world',
    roomTitle: 'Grand Open World · Friends',
    playerId: 'plyr_gw_host',
    nickname: 'MochiHost',
    catPersona: 'classic',
    equippedOutfits: ['mint-scarf'],
    professorAccessories: false,
    equippedItemId: 'soft-brush',
  });
  assert.equal(joinRes.ok, true);
  if (joinRes.ok) {
    assert.equal(joinRes.welcome.room.locationId, 'grand-world');
    assert.equal(joinRes.welcome.players[0]?.equippedItemId, 'soft-brush');
    assert.ok(joinRes.welcome.coopQuests);
  }

  const friendJoin = manager.joinRoom({
    type: 'room:join',
    roomId: 'gw-cat-friends',
    locationId: 'grand-world',
    playerId: 'plyr_gw_friend',
    nickname: 'LunaBuddy',
    catPersona: 'pink-teacher',
    equippedOutfits: ['wizard-hat'],
    professorAccessories: false,
    equippedItemId: 'yarn-ball',
  });
  assert.equal(friendJoin.ok, true);

  const moved = manager.handleMove(
    'gw-cat-friends',
    'plyr_gw_host',
    { type: 'player:move', pos: { x: -24, y: 0, z: -18 }, yaw: 0.4, action: 'walk' },
    90_000
  );
  assert.ok(moved);
  assert.ok(moved.pos.x <= -22, 'Grand Open World rooms must preserve 64x52m bounds');
  const hostDistrictUpdates = manager.consumeCoopQuestBroadcasts('gw-cat-friends');
  assert.ok(
    hostDistrictUpdates.some((e) => e.type === 'coop:quest_state' && e.newlyCompletedSteps.includes('step-visit-cafe'))
  );

  // Place & remove prop (and advance shared blanket co-op step)
  const placed = manager.handlePlaceProp('gw-cat-friends', 'plyr_gw_host', {
    type: 'prop:place',
    propType: 'message-sign',
    pos: { x: 2.5, y: 0, z: 3.5 },
    yaw: 0.2,
    customText: '<b>Meow Plaza!</b>',
  });
  assert.ok(placed);
  assert.equal(placed.prop.customText, 'bMeow Plaza!/b');
  manager.consumeCoopQuestBroadcasts('gw-cat-friends');

  const removed = manager.handleRemoveProp('gw-cat-friends', 'plyr_gw_host', placed.prop.id);
  assert.ok(removed);
  assert.equal(removed.propId, placed.prop.id);

  // Friend-to-friend social interaction awards both cats +10 score & advances brush quest step
  const social = manager.handleSocialInteract('gw-cat-friends', 'plyr_gw_host', {
    type: 'social:interact',
    targetId: 'plyr_gw_friend',
    targetName: 'LunaBuddy',
    itemId: 'soft-brush',
    actionLabel: 'Brush Cat',
    verb: 'brush',
    fxKind: 'hearts',
    pos: { x: 1, y: 0, z: 2 },
  });
  assert.ok(social);
  assert.equal(social.interactionEvent.interaction.verb, 'brush');
  const socialCoopEvents = manager.consumeCoopQuestBroadcasts('gw-cat-friends');
  assert.ok(
    socialCoopEvents.some((e) => e.type === 'coop:quest_state' && e.newlyCompletedSteps.includes('step-cafe-brush'))
  );

  // Friend completes Sunny Park & Harbor districts while Host visits Library -> shared quest completes!
  manager.handleMove(
    'gw-cat-friends',
    'plyr_gw_friend',
    { type: 'player:move', pos: { x: 11, y: 0, z: 5 }, yaw: 0, action: 'walk' },
    91_000
  );
  manager.consumeCoopQuestBroadcasts('gw-cat-friends');
  manager.handleMove(
    'gw-cat-friends',
    'plyr_gw_friend',
    { type: 'player:move', pos: { x: -10.8, y: 0, z: 15 }, yaw: 0, action: 'walk' },
    92_000
  );
  manager.consumeCoopQuestBroadcasts('gw-cat-friends');
  manager.handleMove(
    'gw-cat-friends',
    'plyr_gw_host',
    { type: 'player:move', pos: { x: 9.8, y: 0, z: -6 }, yaw: 0, action: 'walk' },
    93_000
  );
  const tourCompleteBroadcasts = manager.consumeCoopQuestBroadcasts('gw-cat-friends');
  assert.ok(
    tourCompleteBroadcasts.some(
      (e) =>
        e.type === 'coop:quest_state' &&
        e.newlyCompletedQuests.some((q) => q.id === GRAND_WORLD_QUESTS[0].id)
    )
  );

  // Co-op quick check event syncs through handleCoopQuestAction
  const quickCheckBroadcasts = manager.handleCoopQuestAction('gw-cat-friends', 'plyr_gw_friend', {
    completedCheckId: 'chk-a2-do-make',
  });
  assert.ok(
    quickCheckBroadcasts.some(
      (e) => e.type === 'coop:quest_state' && e.newlyCompletedSteps.includes('step-park-check')
    )
  );

  const gather = manager.startMode('gw-cat-friends', 'spatial-gather', 94_000);
  assert.ok(gather && gather.activity.gather);
  assert.equal(gather.activity.gather.spot.locationId, 'grand-world');

  // Verify pure city quest evaluation completes the 5-district tour cleanly
  let qState = createInitialCityQuestState();
  qState = evaluateCityQuestProgress(qState, { pos: { x: -12, y: 0, z: -2 } }).next;
  qState = evaluateCityQuestProgress(qState, { pos: { x: 11, y: 0, z: 5 } }).next;
  qState = evaluateCityQuestProgress(qState, { pos: { x: -10.8, y: 0, z: 15 } }).next;
  const finalTour = evaluateCityQuestProgress(qState, { pos: { x: 9.8, y: 0, z: -6 } });
  assert.equal(finalTour.newlyCompletedQuests[0]?.id, GRAND_WORLD_QUESTS[0].id);
});

test('ServerAccountStore optionally links, authenticates, and syncs guest progress across devices', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'catenglish-acct-test-'));
  try {
    const store = new ServerAccountStore(new FileAccountPersistenceAdapter(tmpDir));
    const initial = createInitialProgress('teens');
    initial.xp = 240;
    initial.coins = 175;
    initial.ownedOutfitIds = ['wizard-hat'];
    initial.equippedOutfitIds = ['wizard-hat'];
    initial.activeCatPersona = 'pink-teacher';

    const linked = await store.linkAccount({
      email: 'Learner@Example.com',
      passcode: 'secret99',
      playerId: 'plyr_guest_save',
      nickname: 'MochiCat',
      progress: initial,
    });
    assert.equal(linked.ok, true);
    if (!linked.ok) return;

    // Duplicate email rejected cleanly
    const dup = await store.linkAccount({
      email: 'learner@example.com',
      passcode: 'other123',
      playerId: 'plyr_other',
      nickname: 'Other',
      progress: initial,
    });
    assert.equal(dup.ok, false);
    if (!dup.ok) assert.equal(dup.status, 409);

    // Wrong passcode fails
    const badLogin = await store.loginAccount({
      email: 'learner@example.com',
      passcode: 'wrongpass',
    });
    assert.equal(badLogin.ok, false);

    // Correct passcode restores saved progress
    const login = await store.loginAccount({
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
    const synced = await store.syncProgress(login.token, updatedProgress, 'MochiPro');
    assert.equal(synced.ok, true);

    const loginAfterSync = await store.loginAccount({
      email: 'learner@example.com',
      passcode: 'secret99',
    });
    assert.equal(loginAfterSync.ok, true);
    if (loginAfterSync.ok) {
      assert.equal(loginAfterSync.progress.xp, 390);
      assert.equal(loginAfterSync.account.nickname, 'MochiPro');
    }

    // Revoking token invalidates session
    await store.revokeToken(login.token);
    const rejectedSync = await store.syncProgress(login.token, updatedProgress);
    assert.equal(rejectedSync.ok, false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Speaking Club catalog provides 14 themed rooms across A1–C2, valid outfits, clickable dictionary keywords, and EN/RU/ES metadata', () => {
  assert.equal(SPEAKING_CLUB_ROOMS.length, 14);
  assert.equal(PRESET_MULTIPLAYER_ROOMS.length, 14);

  for (const flt of SPEAKING_CLUB_LEVEL_FILTERS) {
    for (const loc of ['en', 'ru', 'es'] as const) {
      assert.ok(getLocalizedLevelFilterLabel(flt.id, loc).length > 0);
    }
  }

  for (const spec of SPEAKING_CLUB_ROOMS) {
    assert.ok(spec.questions.length >= 3, `${spec.roomId} must have at least 3 questions`);
    assert.ok(spec.keywords.length >= 5, `${spec.roomId} must have at least 5 keywords`);
    assert.equal(spec.coHosts.length, 2, `${spec.roomId} must have 2 AI Co-Hosts`);
    assert.notEqual(spec.coHosts[0].id, spec.coHosts[1].id);

    for (const loc of ['en', 'ru', 'es'] as const) {
      const meta = getLocalizedRoomMetadata(spec.themeId, loc);
      assert.ok(meta.title.length > 0, `${spec.roomId} missing ${loc} title`);
      assert.ok(meta.topicTitle.length > 0, `${spec.roomId} missing ${loc} topicTitle`);
      assert.ok(meta.description.length > 0, `${spec.roomId} missing ${loc} description`);
      assert.ok(meta.envLabel.length > 0, `${spec.roomId} missing ${loc} envLabel`);
    }

    for (const host of spec.coHosts) {
      for (const loc of ['en', 'ru', 'es'] as const) {
        const copy = getLocalizedCoHostCopy(host.id, loc);
        assert.ok(copy && copy.roleLabel.length > 0 && copy.stanceLabel.length > 0, `Missing ${loc} copy for ${host.id}`);
      }
      for (const outfit of host.equippedOutfits) {
        assert.equal(
          isValidCatOutfitId(outfit),
          true,
          `Invalid outfit "${outfit}" on host ${host.name} in ${spec.roomId}`
        );
      }
    }

    for (const kw of spec.keywords) {
      const entry = lookupWord(kw);
      assert.ok(entry, `Keyword "${kw}" in ${spec.roomId} must exist in wordDictionary`);
      assert.ok(getLocalizedKeywordGloss(kw, 'ru'), `Missing RU gloss for "${kw}"`);
      assert.ok(getLocalizedKeywordGloss(kw, 'es'), `Missing ES gloss for "${kw}"`);
    }
  }

  const summaries = PRESET_MULTIPLAYER_ROOMS.map((r) => ({
    ...r,
    playerCount: 0,
    activeMode: 'speaking-club' as const,
  }));
  assert.equal(filterSpeakingRoomsByLevel(summaries, 'all').length, 14);
  assert.ok(filterSpeakingRoomsByLevel(summaries, 'A1').length >= 1);
  assert.ok(filterSpeakingRoomsByLevel(summaries, 'A2').length >= 3);
  assert.ok(filterSpeakingRoomsByLevel(summaries, 'B1').length >= 3);
  assert.ok(filterSpeakingRoomsByLevel(summaries, 'B2').length >= 1);
  assert.ok(filterSpeakingRoomsByLevel(summaries, 'C1').length >= 2);
  assert.ok(filterSpeakingRoomsByLevel(summaries, 'C2').length >= 2);

  const quickB1 = selectQuickJoinRoom(summaries, 'B1', 'all');
  assert.equal(quickB1?.level, 'B1');
  const quickC1 = selectQuickJoinRoom(summaries, 'C1', 'C1');
  assert.equal(quickC1?.level, 'C1');
  const quickC2 = selectQuickJoinRoom(summaries, 'C2', 'C2');
  assert.equal(quickC2?.level, 'C2');
});

test('MultiplayerRoomManager syncs topic prompts, 3:00 timer, round rewards, and contrasting AI co-host turns', () => {
  const manager = new MultiplayerRoomManager();
  const joined = manager.joinRoom({
    type: 'room:join',
    roomId: 'real-estate-lounge',
    playerId: 'plyr_speaker_1',
    nickname: 'Nora',
    catPersona: 'classic',
    equippedOutfits: [],
    professorAccessories: false,
  });
  assert.equal(joined.ok, true);
  if (!joined.ok) return;

  // Room welcome includes initial speaking topic state & AI Co-Host opener
  assert.ok(joined.welcome.topic);
  assert.equal(joined.welcome.topic.themeId, 'cozy-real-estate-lounge');
  assert.equal(joined.welcome.topic.timerSecondsRemaining, SPEAKING_TIMER_DURATION_SEC);
  assert.ok(
    joined.welcome.chatHistory.some((m) => m.kind === 'ai-cohost' && m.isAiCoHost === true)
  );

  // Start, tick, pause, and reset 3:00 timer
  const started = manager.toggleTopicTimer('real-estate-lounge', 'start', 100_000);
  assert.ok(started && started.type === 'topic:state');
  assert.equal(started.topic.timerRunning, true);
  assert.equal(computeLiveTimerRemaining(started.topic, 145_000), 135);

  const paused = manager.toggleTopicTimer('real-estate-lounge', 'pause', 145_000);
  assert.ok(paused && paused.type === 'topic:state');
  assert.equal(paused.topic.timerRunning, false);
  assert.equal(paused.topic.timerSecondsRemaining, 135);

  const reset = manager.toggleTopicTimer('real-estate-lounge', 'reset', 150_000);
  assert.ok(reset && reset.type === 'topic:state');
  assert.equal(reset.topic.timerSecondsRemaining, SPEAKING_TIMER_DURATION_SEC);

  // Advancing through 3 discussed questions completes a speaking round
  assert.equal(SPEAKING_ROUND_QUESTION_TARGET, 3);
  const adv1 = manager.advanceTopic('real-estate-lounge', 160_000);
  assert.ok(adv1);
  assert.equal(adv1.newlyCompletedRound, false);

  const adv2 = manager.advanceTopic('real-estate-lounge', 170_000);
  assert.ok(adv2);
  assert.equal(adv2.newlyCompletedRound, true);
  assert.equal(adv2.topicEvent.topic.roundCompletedCount, 1);
  assert.ok(adv2.topicEvent.rewardedPlayerIds?.includes('plyr_speaker_1'));
  assert.ok(adv2.systemEvent);

  // Shuffle moves to another question cleanly
  const shuffled = manager.shuffleTopic('real-estate-lounge', 180_001);
  assert.ok(shuffled && shuffled.type === 'topic:state');

  // Contrasting AI Co-Host alternation & gentle coach hint detection
  const hint = detectGentleCoachHint('I want to buy a housing near park', 'cozy-real-estate-lounge');
  assert.ok(hint && hint.includes('house'));

  const turn0 = buildDeterministicCoHostTurn({
    themeId: 'cozy-real-estate-lounge',
    questionIndex: 0,
    turnIndex: 0,
    userText: 'I prefer renting in the city for work.',
    speakerName: 'Nora',
    mode: 'reply',
  });
  const turn1 = buildDeterministicCoHostTurn({
    themeId: 'cozy-real-estate-lounge',
    questionIndex: 0,
    turnIndex: 1,
    userText: 'I love quiet suburbs with a housing.',
    speakerName: 'Nora',
    mode: 'reply',
  });
  assert.notEqual(turn0.host.id, turn1.host.id);
  assert.ok(turn1.coachHint);

  const recorded = manager.triggerDeterministicAiTurn(
    'real-estate-lounge',
    { mode: 'nudge' },
    190_000
  );
  assert.ok(recorded);
  assert.equal(recorded.chatEvent.message.kind, 'ai-cohost');
  assert.equal(recorded.topicEvent.topic.turnCount, 1);
});

test('Grand Open World supports elevated Pine Peaks Y bounds, Clue Tag, Scavenger Hunt, and clear meetup spots', () => {
  const gwLayout = getLocationPhysicsLayout('grand-world');
  for (const spot of MULTIPLAYER_GATHER_SPOTS['grand-world']) {
    const resolved = resolveCatWorldCollisions(spot.targetPos, gwLayout);
    const shift = Math.hypot(resolved.x - spot.targetPos.x, resolved.z - spot.targetPos.z);
    assert.ok(shift < 0.05, `Gather spot ${spot.id} collided with obstacle (shift=${shift.toFixed(3)}m)`);
  }
  for (const spot of MULTIPLAYER_CLUE_TAG_SPOTS) {
    const resolved = resolveCatWorldCollisions(spot.targetPos, gwLayout);
    const shift = Math.hypot(resolved.x - spot.targetPos.x, resolved.z - spot.targetPos.z);
    assert.ok(shift < 0.05, `Clue Tag spot ${spot.id} collided with obstacle (shift=${shift.toFixed(3)}m)`);
  }

  const manager = new MultiplayerRoomManager();
  manager.joinRoom({
    type: 'room:join',
    roomId: 'gw-mini-games',
    locationId: 'grand-world',
    playerId: 'plyr_summit_1',
    nickname: 'SummitCat',
    catPersona: 'classic',
    equippedOutfits: [],
    professorAccessories: false,
  });

  // Summit Overlook move (y=4.85) & Cove surf wade (y=-0.3) are preserved without Y-clipping
  const summitMove = manager.handleMove(
    'gw-mini-games',
    'plyr_summit_1',
    { type: 'player:move', pos: { x: 24, y: 4.85, z: -42 }, yaw: 0, action: 'walk' },
    200_000
  );
  assert.ok(summitMove);
  assert.ok(summitMove.pos.y >= 4.8);

  const summitProp = manager.handlePlaceProp('gw-mini-games', 'plyr_summit_1', {
    type: 'prop:place',
    propType: 'cozy-cushion',
    pos: { x: 24, y: 4.78, z: -41 },
    yaw: 0,
  });
  assert.ok(summitProp && summitProp.prop.pos.y >= 4.75);

  const surfY = getGrandWorldTerrainHeight(26, 34.0);
  const wadeMove = manager.handleMove(
    'gw-mini-games',
    'plyr_summit_1',
    { type: 'player:move', pos: { x: 26, y: surfY, z: 34.0 }, yaw: 0, action: 'walk' },
    201_000
  );
  assert.ok(wadeMove);
  assert.ok(wadeMove.pos.y < -0.15 && wadeMove.pos.y >= -0.5);
  assert.ok(Math.abs(wadeMove.pos.y - surfY) < 0.01);

  // Clue Tag server verification
  const clueRound = manager.startMode('gw-mini-games', 'clue-tag', 210_000);
  assert.ok(clueRound && clueRound.activity.clueTag);
  const earlyAttempt = manager.checkGatherTarget('gw-mini-games', 'plyr_summit_1', clueRound.activity.roundId);
  assert.equal(earlyAttempt, null);

  manager.handleMove(
    'gw-mini-games',
    'plyr_summit_1',
    { type: 'player:move', pos: clueRound.activity.clueTag.targetPos, yaw: 0, action: 'walk' },
    211_000
  );
  const tagged = manager.checkGatherTarget('gw-mini-games', 'plyr_summit_1', clueRound.activity.roundId);
  assert.ok(tagged?.newlyArrived);

  // Scavenger Hunt server verification
  const huntRound = manager.startMode('gw-mini-games', 'scavenger-hunt', 220_000);
  assert.ok(huntRound && huntRound.activity.scavenger);
  const targetId = huntRound.activity.scavenger.trinketId;
  manager.handleMove(
    'gw-mini-games',
    'plyr_summit_1',
    { type: 'player:move', pos: huntRound.activity.scavenger.targetPos, yaw: 0, action: 'walk' },
    221_000
  );
  const collected = manager.collectScavengerTarget(
    'gw-mini-games',
    'plyr_summit_1',
    huntRound.activity.roundId,
    targetId
  );
  assert.ok(collected?.newlyCollected);
});

test('All 14 Speaking Club breakout rooms keep spawn points and co-host anchors collision-free', () => {
  for (const room of SPEAKING_CLUB_ROOMS) {
    const layout = getBreakoutPhysicsLayout(room.themeId);
    const spawnRes = resolveCatWorldCollisions(room.spawn.position, layout);
    assert.equal(
      spawnRes.blockedByColliderId,
      null,
      `Spawn blocked in ${room.roomId} by ${spawnRes.blockedByColliderId}`
    );
    const spawnDist = Math.hypot(
      spawnRes.x - room.spawn.position.x,
      spawnRes.z - room.spawn.position.z
    );
    assert.ok(spawnDist < 0.01, `Spawn pushed in ${room.roomId} by ${spawnDist}`);

    for (const host of room.coHosts) {
      const hostRes = resolveCatWorldCollisions(host.anchorPos, layout);
      assert.equal(
        hostRes.blockedByColliderId,
        null,
        `Co-host ${host.name} blocked in ${room.roomId} by ${hostRes.blockedByColliderId}`
      );
      const hostDist = Math.hypot(
        hostRes.x - host.anchorPos.x,
        hostRes.z - host.anchorPos.z
      );
      assert.ok(hostDist < 0.01, `Co-host ${host.name} pushed in ${room.roomId} by ${hostDist}`);
    }
  }
});

test('Presence idempotency & cooldown stop joined/left spam loops for Lantern Night Market', () => {
  const manager = new MultiplayerRoomManager();
  const marketRoom = PRESET_MULTIPLAYER_ROOMS.find((r) => r.themeId === 'lantern-night-market');
  assert.ok(marketRoom, 'Lantern Night Market room must exist');

  const t0 = 1_700_000_000_000;
  // First join succeeds and emits exactly 1 join system message
  const firstJoin = manager.joinRoom(
    {
      type: 'room:join',
      roomId: marketRoom.roomId,
      playerId: 'plyr_cosmo_16',
      nickname: 'CosmoWhisker16',
      catPersona: 'classic',
      equippedOutfits: [],
      professorAccessories: false,
    },
    t0
  );
  assert.equal(firstJoin.ok, true);
  if (!firstJoin.ok) return;
  assert.equal(firstJoin.didJoin, true);
  assert.equal(firstJoin.didEmitSystemMessage, true);
  assert.equal(firstJoin.welcome.players.length, 1);

  // Repeated room:join (re-render / StrictMode / duplicate frame) emits NO extra join message
  const dupJoin = manager.joinRoom(
    {
      type: 'room:join',
      roomId: marketRoom.roomId,
      playerId: 'plyr_cosmo_16',
      nickname: 'CosmoWhisker16',
      catPersona: 'classic',
      equippedOutfits: [],
      professorAccessories: false,
    },
    t0 + 500
  );
  assert.equal(dupJoin.ok, true);
  if (!dupJoin.ok) return;
  assert.equal(dupJoin.didJoin, false);
  assert.equal(dupJoin.didEmitSystemMessage, false);
  assert.equal(dupJoin.welcome.players.length, 1);

  // Rapid leave + rejoin flap within cooldown suppresses spam logs and preserves 1/12 count
  const rapidLeave = manager.leaveRoom(marketRoom.roomId, 'plyr_cosmo_16', t0 + 1_200);
  assert.ok(rapidLeave);
  assert.equal(rapidLeave.didEmitSystemMessage, false);

  const rapidRejoin = manager.joinRoom(
    {
      type: 'room:join',
      roomId: marketRoom.roomId,
      playerId: 'plyr_cosmo_16',
      nickname: 'CosmoWhisker16',
      catPersona: 'classic',
      equippedOutfits: [],
      professorAccessories: false,
    },
    t0 + 1_600
  );
  assert.equal(rapidRejoin.ok, true);
  if (!rapidRejoin.ok) return;
  assert.equal(rapidRejoin.didEmitSystemMessage, false);
  assert.equal(rapidRejoin.welcome.players.length, 1);

  const sysCount = rapidRejoin.welcome.chatHistory.filter(
    (m) => m.kind === 'system' && m.text.includes('CosmoWhisker16')
  ).length;
  assert.equal(sysCount, 1, 'Chat history must contain only 1 presence log during rapid flap');

  // After cooldown passes, legitimate leave logs cleanly
  const realLeave = manager.leaveRoom(
    marketRoom.roomId,
    'plyr_cosmo_16',
    t0 + PRESENCE_SYSTEM_MSG_COOLDOWN_MS + 5_000
  );
  assert.ok(realLeave);
  assert.equal(realLeave.didEmitSystemMessage, true);

  // Pure helper checks: cooldown, socket reuse, backoff ceiling, chat dedupe
  assert.equal(
    shouldEmitPresenceSystemMessage({ kind: 'join', at: t0 }, 'join', t0 + 4_000),
    false
  );
  assert.equal(
    shouldEmitPresenceSystemMessage({ kind: 'join', at: t0 }, 'leave', t0 + 1_000),
    false
  );
  assert.equal(
    shouldEmitPresenceSystemMessage(
      { kind: 'join', at: t0 },
      'leave',
      t0 + PRESENCE_SYSTEM_MSG_COOLDOWN_MS + 1
    ),
    true
  );
  assert.equal(
    shouldReuseActiveSocket({
      activeRoomId: marketRoom.roomId,
      activePlayerId: 'plyr_cosmo_16',
      nextRoomId: marketRoom.roomId,
      nextPlayerId: 'plyr_cosmo_16',
      readyState: 1,
    }),
    true
  );
  assert.equal(
    shouldReuseActiveSocket({
      activeRoomId: marketRoom.roomId,
      activePlayerId: 'plyr_cosmo_16',
      nextRoomId: 'other-room',
      nextPlayerId: 'plyr_cosmo_16',
      readyState: 1,
    }),
    false
  );
  assert.equal(computeReconnectDelayMs(0), RECONNECT_BASE_DELAY_MS);
  assert.ok(computeReconnectDelayMs(2) > computeReconnectDelayMs(1));
  assert.equal(computeReconnectDelayMs(99), RECONNECT_MAX_DELAY_MS);

  const dupHistory = dedupeChatHistory([
    firstJoin.systemMessage.message,
    { ...firstJoin.systemMessage.message, id: 'sys_dup_2', createdAt: t0 + 1_500 },
    { ...firstJoin.systemMessage.message, id: 'sys_dup_3', createdAt: t0 + 3_000 },
  ]);
  assert.equal(dupHistory.length, 1);
  assert.equal(
    appendDedupedChatMessage(dupHistory, {
      ...firstJoin.systemMessage.message,
      id: 'sys_dup_4',
      createdAt: t0 + 4_000,
    }).length,
    1
  );
});

test('MultiplayerView and server.ts keep Chat/Split/Hide toggles detached from socket lifecycle', () => {
  const viewSource = fs.readFileSync(
    path.join(process.cwd(), 'src/components/MultiplayerView.tsx'),
    'utf8'
  );
  const serverSource = fs.readFileSync(path.join(process.cwd(), 'server.ts'), 'utf8');

  // Stale socket handlers must be nulled before close and verified against wsRef.current
  assert.ok(viewSource.includes('socket.onclose = null'));
  assert.ok(viewSource.includes('if (wsRef.current !== ws) return;'));
  assert.ok(viewSource.includes('shouldReuseActiveSocket('));
  assert.ok(viewSource.includes('computeReconnectDelayMs('));
  assert.ok(viewSource.includes('appendDedupedChatMessage('));
  assert.ok(viewSource.includes('dedupeChatHistory('));

  // Auto-open effect must respect intentionalLeaveRef
  assert.ok(
    viewSource.includes('if (!immersiveShell || activeRoom || launchIntent || intentionalLeaveRef.current) return;')
  );

  // connectAndJoin dependency array must not include volatile rooms or connectionState
  const connectIdx = viewSource.indexOf('const connectAndJoin = useCallback(');
  const connectEnd = viewSource.indexOf('// Execute Meowhub Cinema Hall launch intent');
  assert.ok(connectIdx > 0 && connectEnd > connectIdx);
  const connectBlock = viewSource.slice(connectIdx, connectEnd);
  assert.ok(connectBlock.includes('[detachSocket, handleServerEvent, resetModeration]'));

  // Split, Chat, Hide buttons must only flip local UI state — never reconnect or leave
  for (const testId of [
    'data-testid="meowhub-chat-drawer-toggle-btn"',
    'data-testid="meowhub-view-mode-toggle"',
    'data-testid="meowhub-overlay-collapse-btn"',
  ]) {
    const idx = viewSource.indexOf(testId);
    assert.ok(idx > 0, `Missing ${testId}`);
    const snippet = viewSource.slice(idx, idx + 360);
    assert.equal(snippet.includes('connectAndJoin'), false, `${testId} must not call connectAndJoin`);
    assert.equal(snippet.includes('handleLeaveRoom'), false, `${testId} must not call handleLeaveRoom`);
  }

  // Server must gate join/leave system message broadcasts on idempotency flags
  assert.ok(serverSource.includes('if (joined.didJoin)'));
  assert.ok(serverSource.includes('if (joined.didEmitSystemMessage)'));
  assert.ok(serverSource.includes('if (left.didEmitSystemMessage)'));
});

test('MULTIPLAYER_QUIZ_POOL provides 24+ unique A1-C2 strictly-English questions with 4 distinct options', () => {
  assert.ok(MULTIPLAYER_QUIZ_POOL.length >= 24, `Expected >= 24 quiz questions, got ${MULTIPLAYER_QUIZ_POOL.length}`);
  const seenIds = new Set<string>();
  const levelCounts: Record<string, number> = {};
  for (const q of MULTIPLAYER_QUIZ_POOL) {
    assert.equal(seenIds.has(q.id), false, `Duplicate quiz id: ${q.id}`);
    seenIds.add(q.id);
    assert.equal(q.options.length, 4);
    assert.equal(new Set(q.options).size, 4, `Duplicate options in ${q.id}`);
    assert.ok(q.options.includes(q.correctAnswer), `Missing correctAnswer in ${q.id}`);
    assert.ok(q.prompt.trim().length > 0);
    assert.ok(q.explanation.trim().length > 0);
    levelCounts[q.level] = (levelCounts[q.level] ?? 0) + 1;
  }
  for (const level of ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const) {
    assert.ok((levelCounts[level] ?? 0) >= 2, `Expected >= 2 multiplayer questions for ${level}, got ${levelCounts[level] ?? 0}`);
  }
});


