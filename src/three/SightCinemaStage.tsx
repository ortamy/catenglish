import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  createRoomEnvironmentTexture,
  createSafeWebGLRenderer,
  detectSoftwareWebGL,
  scheduleWebGLFrame,
} from './webglLifecycle';
import {
  evaluateSemanticCinemaFrame,
  normalizeClusterBeatId,
  resolveBeatOffsetSec,
  resolveSemanticBeatFromCycleTime,
  SEMANTIC_CINEMA_BEATS,
  type CinemaClusterId,
  type SemanticCinemaBeatId,
  type SemanticCinemaFrame,
} from './semanticCinemaMath';

import type { ScenePresetExportV1 } from '../types/semanticAtlas';

export interface SightCinemaStageProps {
  clusterId?: CinemaClusterId;
  activeBeat: SemanticCinemaBeatId;
  autoPlay: boolean;
  preset?: ScenePresetExportV1;
  onBeatChange?: (beat: SemanticCinemaBeatId) => void;
  onFrameProgress?: (progress: number, beatTimeSec: number, activityLabel: string) => void;
  reducedMotion?: boolean;
  staticSceneMode?: boolean;
  soundEnabled?: boolean;
  resetNonce?: number;
}

interface PresetBeatOverride {
  durationSec?: number;
  roomDimFactor?: number;
  beamIntensity?: number;
  zoom?: number;
  bgBlur?: number;
  subjectSoftness?: number;
  /** Mapped onto existing SCREEN_ASPECT = 2.39 without rebuilding screen geometry. */
  effectiveAspect: number;
}

function resolvePresetOverrides(
  clusterId: CinemaClusterId,
  preset?: ScenePresetExportV1
): Partial<Record<SemanticCinemaBeatId, PresetBeatOverride>> {
  if (!preset || preset.beats.length === 0) return {};
  const map: Partial<Record<SemanticCinemaBeatId, PresetBeatOverride>> = {};
  const beatsForCluster = SEMANTIC_CINEMA_BEATS[clusterId];
  preset.beats.forEach((beat, idx) => {
    const normalizedVerb = beat.verb.trim().toLowerCase().replace(/\s+/g, '-');
    const matched =
      beatsForCluster.find(
        (spec) =>
          spec.id === normalizedVerb ||
          spec.verb.toLowerCase() === beat.verb.trim().toLowerCase() ||
          beat.nodeId.endsWith(spec.id)
      ) ?? beatsForCluster[idx % beatsForCluster.length];
    map[matched.id] = {
      durationSec:
        Number.isFinite(beat.durationSec) && beat.durationSec > 0 ? beat.durationSec : undefined,
      roomDimFactor: beat.directive.hallLighting.roomDimFactor,
      beamIntensity: beat.directive.hallLighting.beamIntensity,
      zoom: beat.directive.optics.zoom,
      bgBlur: beat.directive.optics.bgBlur,
      subjectSoftness: beat.directive.optics.subjectSoftness,
      // 2.35:1 cleanly maps onto existing curved SCREEN_ASPECT = 2.39 screen geometry.
      effectiveAspect: SCREEN_ASPECT,
    };
  });
  return map;
}

const SCREEN_ASPECT = 2.39;
const SCREEN_WIDTH = 8.4;
const SCREEN_HEIGHT = SCREEN_WIDTH / SCREEN_ASPECT; // ~3.515m
const SCREEN_RADIUS = 13.5;
const SCREEN_ARC = SCREEN_WIDTH / SCREEN_RADIUS;
const SCREEN_CENTER_Y = 2.32;
const SCREEN_Z = -4.25;

/** Build a soft horizontal procedural tile texture for the sunlit sidewalk. */
function makeSidewalkTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#e6d6bd';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle sunlit paving grain
  for (let i = 0; i < 4800; i++) {
    const x = (i * 73) % 512;
    const y = (i * 197 + ((i >> 4) * 31)) % 512;
    const shade = i % 3 === 0 ? 'rgba(255,248,234,0.34)' : 'rgba(168,142,108,0.16)';
    ctx.fillStyle = shade;
    ctx.fillRect(x, y, 2 + (i % 3), 2);
  }

  // Flagstone joints
  ctx.strokeStyle = 'rgba(130, 108, 82, 0.34)';
  ctx.lineWidth = 4;
  for (let row = 0; row < 4; row++) {
    const y = row * 128;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();

    const offset = row % 2 === 0 ? 0 : 128;
    for (let col = 0; col < 3; col++) {
      const x = (col * 256 + offset) % 512;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 128);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 6);
  return tex;
}

/** Build a red-and-cream striped cafe awning texture. */
function makeAwningTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const stripes = 8;
  const w = 512 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#c44a3a' : '#fbf1df';
    ctx.fillRect(i * w, 0, w + 1, 256);
  }
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(255,245,220,0.16)');
  grad.addColorStop(0.85, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(60,20,10,0.22)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/** Build a soft vertical acoustic panel texture for screening-room walls. */
function makeAcousticWallTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0e1624';
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = x % 32 === 0 ? '#142033' : '#0b121e';
    ctx.fillRect(x, 0, 8, 256);
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.fillRect(x + 8, 0, 1, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  return tex;
}

/** Build a radial soft contact shadow / glow canvas sprite. */
function makeGoldenSkyTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, '#6aa6dc');
  g.addColorStop(0.42, '#a7d1ec');
  g.addColorStop(0.7, '#f6e1bb');
  g.addColorStop(0.86, '#fbd699');
  g.addColorStop(1.0, '#f0c387');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Build a composite 10-part sparrow group with articulated wings, head, and tail. */
function buildSparrowRig(): {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  tail: THREE.Mesh;
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[] };
} {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const bellyMat = trackMat(new THREE.MeshStandardMaterial({ color: '#e6d8c3', roughness: 0.88 }));
  const backMat = trackMat(new THREE.MeshStandardMaterial({ color: '#7a5236', roughness: 0.86 }));
  const wingMat = trackMat(new THREE.MeshStandardMaterial({ color: '#5c3d28', roughness: 0.84 }));
  const bibMat = trackMat(new THREE.MeshStandardMaterial({ color: '#2b221e', roughness: 0.85 }));
  const beakMat = trackMat(new THREE.MeshStandardMaterial({ color: '#3b3330', roughness: 0.55 }));
  const eyeMat = trackMat(new THREE.MeshStandardMaterial({ color: '#0f1014', roughness: 0.14, metalness: 0.25 }));
  const legMat = trackMat(new THREE.MeshStandardMaterial({ color: '#8f6950', roughness: 0.78 }));

  // Plump chest/belly
  const torso = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 16, 12)), bellyMat);
  torso.scale.set(0.86, 0.92, 1.32);
  torso.position.set(0, 0.13, 0);
  body.add(torso);

  // Chestnut mantle over back
  const mantle = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.108, 16, 12)), backMat);
  mantle.scale.set(0.82, 0.72, 1.2);
  mantle.position.set(0, 0.165, -0.02);
  body.add(mantle);

  // Head group
  const head = new THREE.Group();
  head.position.set(0, 0.22, 0.115);
  body.add(head);

  const cranium = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.072, 14, 12)), backMat);
  head.add(cranium);

  const cheek = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.06, 12, 10)), bellyMat);
  cheek.position.set(0, -0.015, 0.016);
  cheek.scale.set(1.06, 0.78, 0.92);
  head.add(cheek);

  const bib = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.036, 10, 8)), bibMat);
  bib.position.set(0, -0.044, 0.048);
  bib.scale.set(1.0, 1.15, 0.55);
  head.add(bib);

  const beak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.018, 0.062, 8)), beakMat);
  beak.rotation.x = Math.PI * 0.5;
  beak.position.set(0, -0.008, 0.088);
  head.add(beak);

  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.012, 8, 8));
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.045, 0.015, 0.048);
  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(0.045, 0.015, 0.048);
  head.add(leftEye, rightEye);

  // Articulated wings
  const wingGeo = trackGeo(new THREE.SphereGeometry(0.095, 12, 8));
  const leftWing = new THREE.Group();
  leftWing.position.set(-0.085, 0.16, 0.01);
  const leftWingMesh = new THREE.Mesh(wingGeo, wingMat);
  leftWingMesh.scale.set(0.28, 0.55, 1.35);
  leftWingMesh.position.set(-0.02, -0.01, -0.05);
  leftWing.add(leftWingMesh);
  body.add(leftWing);

  const rightWing = new THREE.Group();
  rightWing.position.set(0.085, 0.16, 0.01);
  const rightWingMesh = new THREE.Mesh(wingGeo, wingMat);
  rightWingMesh.scale.set(0.28, 0.55, 1.35);
  rightWingMesh.position.set(0.02, -0.01, -0.05);
  rightWing.add(rightWingMesh);
  body.add(rightWing);

  // Tail feathers
  const tail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.068, 0.016, 0.18)), wingMat);
  tail.position.set(0, 0.155, -0.2);
  tail.rotation.x = 0.24;
  body.add(tail);

  // Legs
  const legGeo = trackGeo(new THREE.CylinderGeometry(0.009, 0.007, 0.085, 6));
  const leftLeg = new THREE.Mesh(legGeo, legMat);
  leftLeg.position.set(-0.036, 0.042, 0.01);
  const rightLeg = new THREE.Mesh(legGeo, legMat);
  rightLeg.position.set(0.036, 0.042, 0.01);
  body.add(leftLeg, rightLeg);

  return {
    root,
    body,
    head,
    leftWing,
    rightWing,
    tail,
    disposables: { geometries, materials },
  };
}

/** Paint the mirrored cat eye-reflection plane onto a 1024x256 canvas texture. */
function paintEyeReflectionCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  frame: SemanticCinemaFrame
) {
  ctx.clearRect(0, 0, w, h);

  // Dark beveled optical-glass backdrop tinted softly by cluster & beat warmth
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  const warmth = frame.beat === 'watch' ? 0.22 : frame.beat === 'look-at' ? 0.18 : 0.12;
  const bandTint =
    frame.clusterId === 'hearing'
      ? `rgba(118, 198, 245, ${warmth})`
      : frame.clusterId === 'movement'
        ? `rgba(242, 188, 114, ${warmth})`
        : `rgba(196, 165, 128, ${warmth})`;
  bg.addColorStop(0, bandTint);
  bg.addColorStop(0.28, 'rgba(18, 24, 38, 0.96)');
  bg.addColorStop(1, 'rgba(5, 8, 15, 1.0)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Soft reflected street glow horizon band near top of glass ledge
  const band = ctx.createLinearGradient(w * 0.1, 0, w * 0.9, 0);
  band.addColorStop(0, 'rgba(255,215,155,0)');
  band.addColorStop(0.35, 'rgba(255,220,165,0.14)');
  band.addColorStop(0.65, 'rgba(255,226,178,0.18)');
  band.addColorStop(1, 'rgba(255,215,155,0)');
  ctx.fillStyle = band;
  ctx.fillRect(0, 0, w, h * 0.34);

  // Subtle reflected head silhouette & ears (react dynamically to cluster ear swivel & head tilts)
  const cx = w * 0.5 + frame.headYaw * 68;
  const cy = h * 0.58 - frame.headPitch * 28 - frame.cameraDropY * 95;
  const leftEarAngle = frame.earSwivelL;
  const rightEarAngle = frame.earSwivelR;

  ctx.save();
  ctx.translate(cx, cy + 16);
  ctx.fillStyle = 'rgba(10, 12, 20, 0.72)';

  // Forehead curve
  ctx.beginPath();
  ctx.ellipse(0, 32, 215, 118, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  // Left ear silhouette
  ctx.save();
  ctx.translate(-138, -28);
  ctx.rotate(leftEarAngle);
  ctx.beginPath();
  ctx.moveTo(-48, 38);
  ctx.lineTo(-10, -56);
  ctx.lineTo(42, 22);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Right ear silhouette
  ctx.save();
  ctx.translate(138, -28);
  ctx.rotate(rightEarAngle);
  ctx.beginPath();
  ctx.moveTo(-42, 22);
  ctx.lineTo(12, -56 - frame.earFlick * 14);
  ctx.lineTo(48, 38);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.restore();

  // Draw pair of mirrored cat eyes looking upward into the curved screen
  const eyeSpacing = 128;
  const eyeBaseW = 92;
  const eyeBaseH = 62;
  const openH = Math.max(8, eyeBaseH * (0.28 + frame.eyelidOpen * 0.78));

  for (let side = -1; side <= 1; side += 2) {
    const ex = cx + side * eyeSpacing;
    const ey = cy;

    // Subtle socket glow reflecting warm screen
    const socket = ctx.createRadialGradient(ex, ey, 8, ex, ey, 86);
    socket.addColorStop(0, 'rgba(255, 206, 130, 0.14)');
    socket.addColorStop(1, 'rgba(255, 206, 130, 0)');
    ctx.fillStyle = socket;
    ctx.beginPath();
    ctx.arc(ex, ey, 86, 0, Math.PI * 2);
    ctx.fill();

    // Almond eye aperture clip
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ex - eyeBaseW * 0.56, ey + 4);
    ctx.quadraticCurveTo(ex, ey - openH * 1.15, ex + eyeBaseW * 0.56, ey + 4);
    ctx.quadraticCurveTo(ex, ey + openH * 0.85, ex - eyeBaseW * 0.56, ey + 4);
    ctx.closePath();

    // Warm sclera rim inside reflection
    ctx.fillStyle = '#e7ddc9';
    ctx.fill();
    ctx.clip();

    // Iris center shifted smoothly upward & laterally toward bird
    const ix = ex + frame.irisX * 22;
    const iy = ey - 4 - frame.irisY * 14;
    const irisR = 34;

    const irisGrad = ctx.createRadialGradient(ix, iy - 4, 6, ix, iy, irisR);
    irisGrad.addColorStop(0, '#c8f29e');
    irisGrad.addColorStop(0.55, '#68b46e');
    irisGrad.addColorStop(1, '#265c42');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(ix, iy, irisR, 0, Math.PI * 2);
    ctx.fill();

    // Dilating vertical-almond cat pupil
    const pupilW = 10.5 * Math.pow(frame.pupilScale, 1.55);
    const pupilH = 26 * (0.9 + (frame.pupilScale - 1) * 0.45);
    ctx.fillStyle = '#090d10';
    ctx.beginPath();
    ctx.ellipse(ix, iy, Math.min(irisR * 0.82, pupilW), Math.min(irisR * 0.88, pupilH), 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp warm cinema screen catchlights inside each eye
    ctx.fillStyle = 'rgba(255, 245, 224, 0.9)';
    ctx.beginPath();
    ctx.roundRect(ix - 15, iy - 16, 16, 8, 3);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 240, 200, 0.6)';
    ctx.beginPath();
    ctx.arc(ix + 11, iy + 10, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Neutral upper-lid shadow droop (clears wide open in look-at / watch)
    const droop = Math.max(0, 1 - frame.eyelidOpen) * 26;
    if (droop > 1) {
      ctx.fillStyle = 'rgba(12, 16, 26, 0.86)';
      ctx.fillRect(ex - eyeBaseW, ey - eyeBaseH, eyeBaseW * 2, droop + 14);
    }

    ctx.restore();

    // Crisp dark lash rim line
    ctx.strokeStyle = 'rgba(8, 12, 20, 0.92)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(ex - eyeBaseW * 0.56, ey + 4);
    ctx.quadraticCurveTo(ex, ey - openH * 1.15, ex + eyeBaseW * 0.56, ey + 4);
    ctx.stroke();
  }

  // Faint mirrored upper nose bridge tip below eyes
  ctx.fillStyle = 'rgba(195, 134, 130, 0.34)';
  ctx.beginPath();
  ctx.moveTo(cx - 18, h - 10);
  ctx.quadraticCurveTo(cx, h - 38, cx + 18, h - 10);
  ctx.closePath();
  ctx.fill();

  // Subtle horizontal glass sheen streak
  ctx.strokeStyle = 'rgba(255, 242, 220, 0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(32, 12);
  ctx.lineTo(w - 32, 12);
  ctx.stroke();

  // Soft outer rim vignette along bezel edges
  const vig = ctx.createLinearGradient(0, 0, w, 0);
  vig.addColorStop(0, 'rgba(6, 10, 18, 0.85)');
  vig.addColorStop(0.14, 'rgba(6, 10, 18, 0)');
  vig.addColorStop(0.86, 'rgba(6, 10, 18, 0)');
  vig.addColorStop(1, 'rgba(6, 10, 18, 0.85)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);
}

/** Play a subtle procedural sparrow chirp + soft cat chitter cue via Web Audio. */
function triggerChirpAudio(ctx: AudioContext) {
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1920, now);
    osc.frequency.exponentialRampToValueAtTime(3280, now + 0.065);
    osc.frequency.exponentialRampToValueAtTime(2480, now + 0.14);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);

    // Second gentle chirp harmonic
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(2650, now + 0.09);
    osc2.frequency.exponentialRampToValueAtTime(3620, now + 0.15);
    gain2.gain.setValueAtTime(0.0001, now + 0.09);
    gain2.gain.linearRampToValueAtTime(0.024, now + 0.11);
    gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.09);
    osc2.stop(now + 0.22);
  } catch {
    // Ignore audio context autoplay errors
  }
}

function triggerSemanticAudioCue(
  ctx: AudioContext,
  kind: SemanticCinemaFrame['audioTriggerKind']
) {
  if (kind === 'none') return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    if (kind === 'bell') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1046.5, now);
      osc.frequency.exponentialRampToValueAtTime(987.8, now + 0.35);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.04, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.44);
    } else if (kind === 'piano') {
      const freqs = [523.25, 659.25, 783.99];
      freqs.forEach((f, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(f, now + idx * 0.08);
        g.gain.setValueAtTime(0.0001, now + idx * 0.08);
        g.gain.linearRampToValueAtTime(0.03, now + idx * 0.08 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.36);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(now + idx * 0.08);
        o.stop(now + idx * 0.08 + 0.38);
      });
    } else if (kind === 'whisper') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.14);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.016, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
    } else {
      osc.type = 'triangle';
      const baseHz = kind === 'step-pace' ? 210 : kind === 'step-sneak' ? 140 : 175;
      osc.frequency.setValueAtTime(baseHz, now);
      osc.frequency.exponentialRampToValueAtTime(baseHz * 0.72, now + 0.07);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(kind === 'step-sneak' ? 0.012 : 0.024, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
    }
  } catch {
    // Ignore audio context autoplay errors
  }
}

export const SightCinemaStage: React.FC<SightCinemaStageProps> = ({
  clusterId = 'sight',
  activeBeat,
  autoPlay,
  preset,
  onBeatChange,
  onFrameProgress,
  reducedMotion = false,
  staticSceneMode = false,
  soundEnabled = true,
  resetNonce = 0,
}) => {
  const normalizedBeat = normalizeClusterBeatId(clusterId, activeBeat);
  const containerRef = useRef<HTMLDivElement>(null);
  const propsRef = useRef({
    clusterId,
    activeBeat: normalizedBeat,
    autoPlay,
    preset,
    onBeatChange,
    onFrameProgress,
    reducedMotion,
    staticSceneMode,
    soundEnabled,
  });

  useEffect(() => {
    propsRef.current = {
      clusterId,
      activeBeat: normalizeClusterBeatId(clusterId, activeBeat),
      autoPlay,
      preset,
      onBeatChange,
      onFrameProgress,
      reducedMotion,
      staticSceneMode,
      soundEnabled,
    };
  }, [
    clusterId,
    activeBeat,
    autoPlay,
    preset,
    onBeatChange,
    onFrameProgress,
    reducedMotion,
    staticSceneMode,
    soundEnabled,
  ]);

  const beatStateRef = useRef<{
    clusterId: CinemaClusterId;
    currentBeat: SemanticCinemaBeatId;
    beatTimeSec: number;
    cycleTimeSec: number;
    lastSoundStamp: string;
  }>({
    clusterId,
    currentBeat: normalizedBeat,
    beatTimeSec: 0,
    cycleTimeSec: resolveBeatOffsetSec(clusterId, normalizedBeat),
    lastSoundStamp: '',
  });

  // Sync manual beat jumps, cluster switches, or replay resets cleanly
  useEffect(() => {
    const nextBeat = normalizeClusterBeatId(clusterId, activeBeat);
    beatStateRef.current.clusterId = clusterId;
    beatStateRef.current.currentBeat = nextBeat;
    beatStateRef.current.beatTimeSec = 0;
    beatStateRef.current.cycleTimeSec = resolveBeatOffsetSec(clusterId, nextBeat);
    beatStateRef.current.lastSoundStamp = '';
  }, [clusterId, activeBeat, resetNonce]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };
    const trackTex = <T extends THREE.Texture>(t: T): T => {
      textures.push(t);
      return t;
    };

    // Detect software WebGL renderer (SwiftShader / llvmpipe / WARP) for pacing & DPR only
    const isSoftwareGl = detectSoftwareWebGL();

    const renderer = createSafeWebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: false,
      powerPreference: 'default',
    });
    if (!renderer) return;
    const initW = Math.max(320, container.clientWidth || 1280);
    const initH = Math.max(240, container.clientHeight || 720);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initW, initH);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy?.() || 1);

    // Subtle PBR environment reflections for brass armrests, glass ledge, and projector lens
    const envTex = createRoomEnvironmentTexture(renderer);

    // =========================================================================
    // 1. OFFSCREEN SUNLIT STREET-WALK POV SCENE
    // =========================================================================
    const targetW = isSoftwareGl ? 768 : 1152;
    const targetH = Math.round(targetW / SCREEN_ASPECT);
    const streetTarget = new THREE.WebGLRenderTarget(targetW, targetH, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      type: THREE.UnsignedByteType,
      samples: 0,
    });

    const sceneStreet = new THREE.Scene();
    sceneStreet.fog = new THREE.Fog('#f0d8b2', 9, 28);

    const cameraStreet = new THREE.PerspectiveCamera(46, SCREEN_ASPECT, 0.04, 45);
    cameraStreet.position.set(0, 0.34, 0.0); // cat shoulder height ~34cm
    sceneStreet.add(cameraStreet);

    // Sky dome
    const skyTex = trackTex(makeGoldenSkyTexture());
    const skyDome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(32, 24, 16)),
      trackMat(new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false }))
    );
    sceneStreet.add(skyDome);

    // Warm sunlit lighting
    const streetHemi = new THREE.HemisphereLight('#b7dbf5', '#d2a773', 1.15);
    sceneStreet.add(streetHemi);
    const streetSun = new THREE.DirectionalLight('#fff1d0', 2.2);
    streetSun.position.set(-7, 10, 4);
    sceneStreet.add(streetSun);
    const streetBounce = new THREE.DirectionalLight('#c4daf4', 0.45);
    streetBounce.position.set(6, 3, -5);
    sceneStreet.add(streetBounce);

    // Sidewalk scrolling ground
    const sidewalkTex = trackTex(makeSidewalkTexture());
    sidewalkTex.anisotropy = maxAniso;
    const sidewalk = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(5.6, 36)),
      trackMat(new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.88, metalness: 0.02 }))
    );
    sidewalk.rotation.x = -Math.PI / 2;
    sidewalk.position.set(0, 0, -10);
    sceneStreet.add(sidewalk);

    // Glossy wet sidewalk strip along left-center reflecting the warm sky & movement
    const wetStrip = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(1.15, 24)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: '#cbb698',
          roughness: 0.09,
          metalness: 0.38,
          transparent: true,
          opacity: 0.48,
        })
      )
    );
    wetStrip.rotation.x = -Math.PI / 2;
    wetStrip.position.set(-0.65, 0.004, -8);
    sceneStreet.add(wetStrip);

    // Curb + sunny asphalt lane on left
    const curb = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.28, 0.12, 36)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#c4b8a6', roughness: 0.9 }))
    );
    curb.position.set(-2.9, 0.06, -10);
    sceneStreet.add(curb);

    const road = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(8, 36)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#5b5e66', roughness: 0.92 }))
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(-7.0, -0.02, -10);
    sceneStreet.add(road);

    // Warm sunlit storefronts & wooden fence on the right
    const storefrontGroup = new THREE.Group();
    sceneStreet.add(storefrontGroup);

    const wallMat1 = trackMat(new THREE.MeshStandardMaterial({ color: '#ecd5b5', roughness: 0.88 }));
    const wallMat2 = trackMat(new THREE.MeshStandardMaterial({ color: '#dfc0a0', roughness: 0.88 }));
    const windowGlassMat = trackMat(new THREE.MeshStandardMaterial({ color: '#6b94ad', roughness: 0.14, metalness: 0.55 }));
    const frameMat = trackMat(new THREE.MeshStandardMaterial({ color: '#4c382c', roughness: 0.72 }));
    const fenceMat = trackMat(new THREE.MeshStandardMaterial({ color: '#9c734c', roughness: 0.86 }));
    const awningTex = trackTex(makeAwningTexture());
    awningTex.anisotropy = maxAniso;
    const awningMat = trackMat(new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.78 }));

    for (let i = 0; i < 4; i++) {
      const bz = -3.8 - i * 4.8;
      const facade = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.4, 3.8, 4.6)),
        i % 2 === 0 ? wallMat1 : wallMat2
      );
      facade.position.set(3.45, 1.9, bz);
      storefrontGroup.add(facade);

      const win = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 1.45, 1.9)), windowGlassMat);
      win.position.set(2.74, 1.15, bz);
      storefrontGroup.add(win);

      const winSill = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.1, 2.05)), frameMat);
      winSill.position.set(2.72, 0.42, bz);
      storefrontGroup.add(winSill);
    }

    // Hero cafe awning on upper-right (Beat 1 & 2 sparrow perch)
    const awning = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.55, 0.08, 2.9)), awningMat);
    awning.position.set(2.15, 1.21, -5.05);
    awning.rotation.z = 0.04;
    sceneStreet.add(awning);

    // Repeating wooden fence pickets along midground right
    const picketGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.96, 0.16));
    const fenceGroup = new THREE.Group();
    for (let i = 0; i < 18; i++) {
      const p = new THREE.Mesh(picketGeo, fenceMat);
      p.position.set(2.62, 0.48, -1.6 - i * 0.55);
      fenceGroup.add(p);
    }
    const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.08, 10.5)), fenceMat);
    rail.position.set(2.62, 0.72, -6.2);
    fenceGroup.add(rail);
    sceneStreet.add(fenceGroup);

    // Slatted park bench (right-mid perch for Beat 3 "watch")
    const bench = new THREE.Group();
    bench.position.set(0.95, 0, -4.55);
    const benchWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: '#9f6a3f', roughness: 0.76 }));
    const castIronMat = trackMat(new THREE.MeshStandardMaterial({ color: '#2b3238', roughness: 0.52, metalness: 0.65 }));
    for (let s = 0; s < 3; s++) {
      const slat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.72, 0.05, 0.14)), benchWoodMat);
      slat.position.set(0, 0.52, -0.18 + s * 0.18);
      bench.add(slat);
    }
    const backSlat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.72, 0.24, 0.05)), benchWoodMat);
    backSlat.position.set(0, 0.74, -0.28);
    backSlat.rotation.x = -0.18;
    bench.add(backSlat);
    for (const lx of [-0.72, 0.72]) {
      const leg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.54, 0.46)), castIronMat);
      leg.position.set(lx, 0.27, 0);
      bench.add(leg);
    }
    sceneStreet.add(bench);

    // Cast-iron lamppost with warm glowing lantern globe (left-mid perch for Beat 3 "watch")
    const lamp = new THREE.Group();
    lamp.position.set(-1.12, 0, -5.1);
    const lampPost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.085, 2.25, 10)), castIronMat);
    lampPost.position.set(0, 1.125, 0);
    lamp.add(lampPost);
    const lampArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.05, 0.05)), castIronMat);
    lampArm.position.set(0.08, 1.54, 0);
    lamp.add(lampArm);
    const globe = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.18, 14, 12)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#fff3cf', emissive: '#ffcf7a', emissiveIntensity: 0.75, roughness: 0.22 }))
    );
    globe.position.set(0, 2.28, 0);
    lamp.add(globe);
    sceneStreet.add(lamp);

    // Sun-dappled street trees behind sidewalk for cozy parallax depth
    const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: '#6b4c35', roughness: 0.9 }));
    const foliageMat = trackMat(new THREE.MeshStandardMaterial({ color: '#6b9454', roughness: 0.85 }));
    for (const tz of [-6.5, -11.5, -16.5]) {
      const tr = new THREE.Group();
      tr.position.set(-2.35, 0, tz);
      const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.19, 2.8, 8)), trunkMat);
      trunk.position.y = 1.4;
      tr.add(trunk);
      const crown = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.18, 12, 10)), foliageMat);
      crown.position.y = 3.2;
      tr.add(crown);
      sceneStreet.add(tr);
    }

    // Animated composite sparrow ('sight')
    const sparrow = buildSparrowRig();
    geometries.push(...sparrow.disposables.geometries);
    materials.push(...sparrow.disposables.materials);
    sceneStreet.add(sparrow.root);

    // -------------------------------------------------------------------------
    // Hearing cluster props ('hear' courtyard bell, 'listen' piano window, 'eavesdrop' curtain)
    // -------------------------------------------------------------------------
    const hearingPropsGroup = new THREE.Group();
    hearingPropsGroup.visible = false;
    sceneStreet.add(hearingPropsGroup);

    const brassBellMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#e0b354', roughness: 0.28, metalness: 0.86 })
    );
    const ringGlowMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#7dd3fc',
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
      })
    );
    const bellPivot = new THREE.Group();
    bellPivot.position.set(1.75, 1.56, -4.85);
    const bellBracket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 0.04, 0.04)), castIronMat);
    bellBracket.position.set(0.22, 0.14, 0);
    bellPivot.add(bellBracket);
    const bellCone = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.06, 0.14, 0.19, 14)),
      brassBellMat
    );
    bellCone.position.set(0, -0.04, 0);
    bellPivot.add(bellCone);
    const bellClapper = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.035, 10, 8)), brassBellMat);
    bellClapper.position.set(0, -0.15, 0);
    bellPivot.add(bellClapper);
    const acousticRing1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.015, 8, 24)), ringGlowMat);
    const acousticRing2 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.38, 0.012, 8, 24)), ringGlowMat);
    bellPivot.add(acousticRing1, acousticRing2);
    hearingPropsGroup.add(bellPivot);

    const pianoWindowGroup = new THREE.Group();
    pianoWindowGroup.position.set(1.48, 1.56, -4.6);
    const pianoGlowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#fde68a',
        emissive: '#f59e0b',
        emissiveIntensity: 0.35,
        roughness: 0.3,
      })
    );
    const pFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.85, 0.08)), frameMat);
    const pPane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.82, 0.72)), pianoGlowMat);
    pPane.position.z = 0.045;
    pianoWindowGroup.add(pFrame, pPane);
    const pianoBars: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.36, 0.03)), ringGlowMat);
      bar.position.set(-0.22 + i * 0.145, -0.08, 0.06);
      pianoWindowGroup.add(bar);
      pianoBars.push(bar);
    }
    hearingPropsGroup.add(pianoWindowGroup);

    const curtainGroup = new THREE.Group();
    curtainGroup.position.set(-0.95, 0.76, -4.15);
    const corridorMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#fef08a',
        emissive: '#f59e0b',
        emissiveIntensity: 0.65,
        roughness: 0.6,
      })
    );
    const curtainMat = trackMat(new THREE.MeshStandardMaterial({ color: '#681a2f', roughness: 0.9 }));
    const doorwayFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 1.65, 0.14)), frameMat);
    doorwayFrame.position.z = -0.06;
    const corridorSlit = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.92, 1.48)), corridorMat);
    corridorSlit.position.z = 0.02;
    const curtainLeft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 1.48, 0.06)), curtainMat);
    curtainLeft.position.set(-0.24, 0, 0.06);
    const curtainRight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 1.48, 0.06)), curtainMat);
    curtainRight.position.set(0.24, 0, 0.06);
    curtainGroup.add(doorwayFrame, corridorSlit, curtainLeft, curtainRight);
    hearingPropsGroup.add(curtainGroup);

    // -------------------------------------------------------------------------
    // Movement cluster props ('pace' porch turnaround bollards, 'sneak' sleeping hound)
    // -------------------------------------------------------------------------
    const movementPropsGroup = new THREE.Group();
    movementPropsGroup.visible = false;
    sceneStreet.add(movementPropsGroup);

    const paceBollardGeo = trackGeo(new THREE.CylinderGeometry(0.075, 0.095, 0.88, 10));
    const paceBollardL = new THREE.Mesh(paceBollardGeo, benchWoodMat);
    paceBollardL.position.set(-1.32, 0.44, -4.15);
    const paceBollardR = new THREE.Mesh(paceBollardGeo, benchWoodMat);
    paceBollardR.position.set(1.32, 0.44, -4.15);
    const porchRunner = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(2.6, 0.55)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#9c3d32', roughness: 0.92 }))
    );
    porchRunner.rotation.x = -Math.PI / 2;
    porchRunner.position.set(0, 0.012, -3.55);
    movementPropsGroup.add(paceBollardL, paceBollardR, porchRunner);

    const sleepyHoundGroup = new THREE.Group();
    sleepyHoundGroup.position.set(0.52, 0, -4.25);
    const houndMat = trackMat(new THREE.MeshStandardMaterial({ color: '#5c4132', roughness: 0.88 }));
    const houndMuzzleMat = trackMat(new THREE.MeshStandardMaterial({ color: '#9e7858', roughness: 0.85 }));
    const matPad = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.56, 0.58, 0.04, 18)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#2e4c4f', roughness: 0.95 }))
    );
    matPad.position.y = 0.02;
    const houndBody = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 14, 10)), houndMat);
    houndBody.scale.set(1.35, 0.68, 1.0);
    houndBody.position.set(0, 0.16, 0);
    const houndHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 12, 10)), houndMuzzleMat);
    houndHead.position.set(-0.28, 0.15, 0.12);
    const houndEar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.14, 0.05)), houndMat);
    houndEar.position.set(-0.25, 0.18, 0.21);
    sleepyHoundGroup.add(matPad, houndBody, houndHead, houndEar);
    movementPropsGroup.add(sleepyHoundGroup);

    // -------------------------------------------------------------------------
    // Camera-attached LOW-MUZZLE ANCHOR (defocused nose + sweeping whiskers)
    // -------------------------------------------------------------------------
    const muzzleGroup = new THREE.Group();
    muzzleGroup.position.set(0, -0.072, -0.175);
    cameraStreet.add(muzzleGroup);

    const furWarmMat = trackMat(new THREE.MeshStandardMaterial({ color: '#ebd2b2', roughness: 0.92 }));
    const noseMat = trackMat(new THREE.MeshStandardMaterial({ color: '#d48284', roughness: 0.65 }));
    const whiskerMat = trackMat(new THREE.MeshBasicMaterial({ color: '#fdf6ea', transparent: true, opacity: 0.82 }));

    const noseBridge = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.022, 12, 10)), furWarmMat);
    noseBridge.scale.set(1.05, 0.65, 1.45);
    noseBridge.position.set(0, -0.008, 0.015);
    muzzleGroup.add(noseBridge);

    const noseTip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.012, 10, 8)), noseMat);
    noseTip.scale.set(1.15, 0.72, 0.75);
    noseTip.position.set(0, -0.004, 0.0);
    muzzleGroup.add(noseTip);

    const padGeo = trackGeo(new THREE.SphereGeometry(0.021, 10, 8));
    const leftPad = new THREE.Mesh(padGeo, furWarmMat);
    leftPad.position.set(-0.024, -0.014, 0.004);
    leftPad.scale.set(1.25, 0.85, 0.88);
    const rightPad = new THREE.Mesh(padGeo, furWarmMat);
    rightPad.position.set(0.024, -0.014, 0.004);
    rightPad.scale.set(1.25, 0.85, 0.88);
    muzzleGroup.add(leftPad, rightPad);

    const leftWhiskersGroup = new THREE.Group();
    const rightWhiskersGroup = new THREE.Group();
    leftWhiskersGroup.position.set(-0.028, -0.011, 0.002);
    rightWhiskersGroup.position.set(0.028, -0.011, 0.002);
    muzzleGroup.add(leftWhiskersGroup, rightWhiskersGroup);

    const whiskerConfigs = [
      { y: 0.007, tipX: 0.145, tipY: 0.056, tipZ: -0.015, r: 0.0014 },
      { y: 0.002, tipX: 0.168, tipY: 0.036, tipZ: -0.008, r: 0.0015 },
      { y: -0.004, tipX: 0.155, tipY: 0.012, tipZ: 0.004, r: 0.0013 },
      { y: -0.009, tipX: 0.128, tipY: -0.008, tipZ: 0.014, r: 0.0011 },
    ];
    for (const cfg of whiskerConfigs) {
      const curveR = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, cfg.y, 0),
        new THREE.Vector3(cfg.tipX * 0.45, cfg.y + cfg.tipY * 0.36, cfg.tipZ * 0.45 + 0.01),
        new THREE.Vector3(cfg.tipX, cfg.y + cfg.tipY, cfg.tipZ),
      ]);
      const geoR = trackGeo(new THREE.TubeGeometry(curveR, 12, cfg.r, 5, false));
      rightWhiskersGroup.add(new THREE.Mesh(geoR, whiskerMat));

      const curveL = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, cfg.y, 0),
        new THREE.Vector3(-cfg.tipX * 0.45, cfg.y + cfg.tipY * 0.36, cfg.tipZ * 0.45 + 0.01),
        new THREE.Vector3(-cfg.tipX, cfg.y + cfg.tipY, cfg.tipZ),
      ]);
      const geoL = trackGeo(new THREE.TubeGeometry(curveL, 12, cfg.r, 5, false));
      leftWhiskersGroup.add(new THREE.Mesh(geoL, whiskerMat));
    }

    // =========================================================================
    // 2. SCREENING ROOM SCENE (Curved 2.39:1 Screen + Velvet Seating + Projector)
    // =========================================================================
    const sceneRoom = new THREE.Scene();
    sceneRoom.background = new THREE.Color('#070b14');
    sceneRoom.environment = envTex;
    sceneRoom.environmentIntensity = 0.25;
    sceneRoom.fog = new THREE.Fog('#070b14', 10, 26);

    const cameraRoom = new THREE.PerspectiveCamera(46, initW / initH, 0.2, 40);
    // Front-center sweet spot framing curved 2.39:1 screen in upper 2/3 & velvet seats in lower foreground
    cameraRoom.position.set(0, 1.82, 3.65);
    cameraRoom.lookAt(0, 1.72, -4.2);

    // Room lighting: cool dim base + warm screen bounce wash + aisle amber glow
    const roomHemi = new THREE.HemisphereLight('#243354', '#16111c', 0.46);
    sceneRoom.add(roomHemi);

    const bounceLight = new THREE.PointLight('#ffdfaa', 2.4, 15, 1.5);
    bounceLight.position.set(0, 2.3, -2.55);
    sceneRoom.add(bounceLight);

    const armrestRimLight = new THREE.PointLight('#ffd69a', 0.85, 8, 2);
    armrestRimLight.position.set(0, 1.15, 1.25);
    sceneRoom.add(armrestRimLight);

    // Theater architecture: acoustic walls, dark soffit ceiling, sloped carpeted floor
    const wallTex = trackTex(makeAcousticWallTexture());
    wallTex.anisotropy = maxAniso;
    const acousticWallMat = trackMat(
      new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.94, metalness: 0.04 })
    );
    const floorMat = trackMat(new THREE.MeshStandardMaterial({ color: '#0c1018', roughness: 0.95 }));
    const ceilingMat = trackMat(new THREE.MeshStandardMaterial({ color: '#080c13', roughness: 0.96 }));

    const backWall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(16, 8)), acousticWallMat);
    backWall.position.set(0, 2.6, -5.05);
    sceneRoom.add(backWall);

    const leftWall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(16, 8)), acousticWallMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-6.4, 2.6, 1.5);
    sceneRoom.add(leftWall);

    const rightWall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(16, 8)), acousticWallMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(6.4, 2.6, 1.5);
    sceneRoom.add(rightWall);

    const ceiling = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(14, 15)), ceilingMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, 5.15, 1.5);
    sceneRoom.add(ceiling);

    const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(14, 15)), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -0.35, 1.5);
    sceneRoom.add(floor);

    // Tiered velvet seating rows in lower foreground + warm recessed amber aisle step-lights
    const velvetMat = trackMat(new THREE.MeshStandardMaterial({ color: '#451829', roughness: 0.92, metalness: 0.04 }));
    const velvetDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: '#2b101b', roughness: 0.95 }));
    const brassMat = trackMat(new THREE.MeshStandardMaterial({ color: '#b48b53', roughness: 0.34, metalness: 0.85 }));
    const stepLightMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#ffcf82', emissive: '#ffaa44', emissiveIntensity: 1.8, roughness: 0.2 })
    );

    const seatGeo = trackGeo(new THREE.BoxGeometry(0.68, 0.22, 0.56));
    const backGeo = trackGeo(new THREE.BoxGeometry(0.68, 0.72, 0.16));
    const armGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.1, 0.5));
    const stepGlowGeo = trackGeo(new THREE.BoxGeometry(0.26, 0.035, 0.06));

    const rowSpecs = [
      { z: 0.35, y: -0.05, seats: [-2.7, -1.9, -1.1, 1.1, 1.9, 2.7] },
      { z: 1.55, y: 0.36, seats: [-2.85, -2.05, -1.25, -0.45, 0.45, 1.25, 2.05, 2.85] },
      { z: 2.72, y: 0.78, seats: [-2.4, -1.6, -0.8, 0.8, 1.6, 2.4] },
    ];
    for (const row of rowSpecs) {
      const riser = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.5, 0.42, 1.18)), velvetDarkMat);
      riser.position.set(0, row.y - 0.18, row.z + 0.08);
      sceneRoom.add(riser);

      // Recessed aisle step lights flanking center walkway
      for (const sx of [-0.62, 0.62]) {
        const glow = new THREE.Mesh(stepGlowGeo, stepLightMat);
        glow.position.set(sx, row.y + 0.04, row.z - 0.5);
        sceneRoom.add(glow);
      }

      for (const sx of row.seats) {
        const chair = new THREE.Group();
        chair.position.set(sx, row.y + 0.16, row.z);
        chair.rotation.y = -sx * 0.045;
        const cushion = new THREE.Mesh(seatGeo, velvetMat);
        chair.add(cushion);
        const backrest = new THREE.Mesh(backGeo, velvetMat);
        backrest.position.set(0, 0.36, 0.24);
        backrest.rotation.x = -0.14;
        chair.add(backrest);
        const leftArm = new THREE.Mesh(armGeo, brassMat);
        leftArm.position.set(-0.36, 0.24, 0.02);
        const rightArm = new THREE.Mesh(armGeo, brassMat);
        rightArm.position.set(0.36, 0.24, 0.02);
        chair.add(leftArm, rightArm);
        sceneRoom.add(chair);
      }
    }

    // Subtle front-center armrest silhouette reinforcing "sweet spot" viewer seat
    const viewerArmL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.08, 0.62)), brassMat);
    viewerArmL.position.set(-0.92, 1.05, 2.75);
    const viewerArmR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.08, 0.62)), brassMat);
    viewerArmR.position.set(0.92, 1.05, 2.75);
    sceneRoom.add(viewerArmL, viewerArmR);

    // -------------------------------------------------------------------------
    // High Rear Projector Rig + Volumetric Beam Cone + Dust Motes
    // -------------------------------------------------------------------------
    const projectorGroup = new THREE.Group();
    projectorGroup.position.set(0, 4.18, 4.25);
    sceneRoom.add(projectorGroup);

    const projBody = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.92, 0.38, 0.85)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#1b2230', roughness: 0.45, metalness: 0.6 }))
    );
    projectorGroup.add(projBody);
    const projLens = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 0.22, 16)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffcf86', emissiveIntensity: 2.2, roughness: 0.12 }))
    );
    projLens.rotation.x = Math.PI / 2;
    projLens.position.set(0, -0.02, -0.45);
    projectorGroup.add(projLens);

    // Custom GLSL Volumetric Projector Cone
    const coneUniforms = {
      uIntensity: { value: 1.0 },
      uFocusOffset: { value: new THREE.Vector2(0, 0) },
      uTime: { value: 0 },
    };
    const coneMat = trackMat(
      new THREE.ShaderMaterial({
        uniforms: coneUniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewPos;
          void main() {
            vUv = uv;
            vNormal = normalize(normalMatrix * normal);
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mv.xyz;
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uIntensity;
          uniform vec2 uFocusOffset;
          uniform float uTime;
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewPos;
          void main() {
            vec3 viewDir = normalize(vViewPos);
            float fresnel = pow(abs(dot(vNormal, viewDir)), 1.6);
            float lengthFade = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
            float shimmer = 0.92 + 0.08 * sin(vUv.y * 12.0 - uTime * 1.1 + vUv.x * 6.283);
            vec3 warmTint = mix(vec3(0.68, 0.80, 1.0), vec3(1.0, 0.90, 0.72), 0.72);
            float alpha = fresnel * lengthFade * shimmer * 0.085 * uIntensity;
            gl_FragColor = vec4(warmTint, alpha);
          }
        `,
      })
    );
    const beamCone = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.18, 4.1, 8.6, 36, 1, true)),
      coneMat
    );
    beamCone.position.set(0, 3.22, -0.05);
    beamCone.rotation.x = Math.PI * 0.5 + 0.22;
    sceneRoom.add(beamCone);

    // Slow drifting dust motes inside projector beam (InstancedMesh)
    const moteCount = 64;
    const moteGeo = trackGeo(new THREE.SphereGeometry(0.018, 5, 5));
    const moteMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#ffe6bd',
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const dustMotes = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
    const moteSeeds = new Float32Array(moteCount * 4);
    for (let i = 0; i < moteCount; i++) {
      moteSeeds[i * 4 + 0] = (Math.sin(i * 12.9898) * 43758.5453) % 1; // x seed
      moteSeeds[i * 4 + 1] = (Math.sin(i * 78.233) * 19341.123) % 1; // y seed
      moteSeeds[i * 4 + 2] = (i + 0.5) / moteCount; // z depth
      moteSeeds[i * 4 + 3] = 0.6 + ((i * 37) % 100) / 120; // speed
    }
    sceneRoom.add(dustMotes);

    // -------------------------------------------------------------------------
    // Curved 2.39:1 Cinema Screen + Matte Velvet Masking Frame
    // -------------------------------------------------------------------------
    const screenUniforms = {
      uMap: { value: streetTarget.texture },
      uResolution: { value: new THREE.Vector2(targetW, targetH) },
      uZoom: { value: 1.0 },
      uBirdUV: { value: new THREE.Vector2(0.78, 0.72) },
      uBirdSoftness: { value: 0.65 },
      uStreetBlur: { value: 0.0 },
      uPeripheralGlint: { value: 0.0 },
      uReticleOpacity: { value: 0.0 },
      uReticlePulse: { value: 0.0 },
      uRoomDim: { value: 0.0 },
    };

    const screenMat = trackMat(
      new THREE.ShaderMaterial({
        uniforms: screenUniforms,
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform sampler2D uMap;
          uniform vec2 uResolution;
          uniform float uZoom;
          uniform vec2 uBirdUV;
          uniform float uBirdSoftness;
          uniform float uStreetBlur;
          uniform float uPeripheralGlint;
          uniform float uReticleOpacity;
          uniform float uReticlePulse;
          uniform float uRoomDim;
          varying vec2 vUv;

          void main() {
            // Subtle focal zoom gently biased toward the bird quadrant
            vec2 focusAnchor = mix(vec2(0.5, 0.5), uBirdUV, clamp((uZoom - 1.0) * 8.0, 0.0, 0.65));
            vec2 uv = (vUv - focusAnchor) / uZoom + focusAnchor;
            uv = clamp(uv, vec2(0.002), vec2(0.998));

            float aspect = ${SCREEN_ASPECT.toFixed(3)};
            vec2 dVec = (vUv - uBirdUV) * vec2(aspect, 1.0);
            float distToBird = length(dVec);

            // Selective rack focus:
            // - In "see", bird region starts softly defocused while street is sharp.
            // - In "look-at" / "watch", bird sharpens crisply while distant street blurs softly.
            float birdMask = 1.0 - smoothstep(0.08, 0.34, distToBird);
            float lowerMuzzleSoft = smoothstep(0.28, 0.02, vUv.y) * 0.85;
            float blurAmt = mix(uStreetBlur * 0.72, uBirdSoftness * 0.9, birdMask);
            blurAmt = max(blurAmt, lowerMuzzleSoft * 0.62);

            vec2 px = (vec2(1.0) / uResolution) * (1.2 + blurAmt * 5.2);
            vec3 col = texture2D(uMap, uv).rgb * 0.28;
            col += texture2D(uMap, clamp(uv + vec2(px.x, 0.0), 0.002, 0.998)).rgb * 0.12;
            col += texture2D(uMap, clamp(uv - vec2(px.x, 0.0), 0.002, 0.998)).rgb * 0.12;
            col += texture2D(uMap, clamp(uv + vec2(0.0, px.y), 0.002, 0.998)).rgb * 0.12;
            col += texture2D(uMap, clamp(uv - vec2(0.0, px.y), 0.002, 0.998)).rgb * 0.12;
            col += texture2D(uMap, clamp(uv + px * 0.75, 0.002, 0.998)).rgb * 0.06;
            col += texture2D(uMap, clamp(uv - px * 0.75, 0.002, 0.998)).rgb * 0.06;
            col += texture2D(uMap, clamp(uv + vec2(px.x, -px.y) * 0.75, 0.002, 0.998)).rgb * 0.06;
            col += texture2D(uMap, clamp(uv + vec2(-px.x, px.y) * 0.75, 0.002, 0.998)).rgb * 0.06;

            // Brief 0.3s soft peripheral glint halo in "see"
            float glintRing = exp(-pow((distToBird - 0.11) / 0.09, 2.0));
            col += vec3(1.0, 0.94, 0.74) * glintRing * uPeripheralGlint * 0.38;

            // Crisp single-frame focus lock reticle ring in "look-at"
            float retR = mix(0.24, 0.115, uReticlePulse);
            float retRing = smoothstep(0.011, 0.002, abs(distToBird - retR));
            float retInner = smoothstep(0.004, 0.0, abs(distToBird - retR * 0.62)) * 0.4;
            col += vec3(0.76, 0.98, 0.88) * (retRing + retInner) * uReticleOpacity * 0.95;

            // Subtle tunnel-vision edge vignette during "watch"
            vec2 vc = (vUv - 0.5) * vec2(1.0, 1.15);
            float vig = smoothstep(0.95, 0.25, dot(vc, vc));
            float vigStrength = mix(0.18, 0.42, clamp(uRoomDim * 5.0, 0.0, 1.0));
            col *= mix(1.0 - vigStrength, 1.0, vig);

            gl_FragColor = vec4(col, 1.0);
          }
        `,
      })
    );

    // Curved cinema screen geometry (concave facing viewer at +Z)
    const screenGeo = trackGeo(
      new THREE.CylinderGeometry(
        SCREEN_RADIUS,
        SCREEN_RADIUS,
        SCREEN_HEIGHT,
        48,
        1,
        true,
        Math.PI - SCREEN_ARC / 2,
        SCREEN_ARC
      )
    );
    screenGeo.scale(-1, 1, 1);

    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.set(0, SCREEN_CENTER_Y, SCREEN_Z + SCREEN_RADIUS);
    sceneRoom.add(screenMesh);

    // Matte velvet screen frame bars top/bottom/sides
    const maskMat = trackMat(new THREE.MeshStandardMaterial({ color: '#090b10', roughness: 0.96 }));
    const topMask = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(SCREEN_WIDTH + 0.6, 0.16, 0.3)), maskMat);
    topMask.position.set(0, SCREEN_CENTER_Y + SCREEN_HEIGHT / 2 + 0.06, SCREEN_Z + 0.52);
    const botMask = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(SCREEN_WIDTH + 0.6, 0.14, 0.3)), maskMat);
    botMask.position.set(0, SCREEN_CENTER_Y - SCREEN_HEIGHT / 2 - 0.05, SCREEN_Z + 0.52);
    const leftMask = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, SCREEN_HEIGHT + 0.3, 0.35)), maskMat);
    leftMask.position.set(-SCREEN_WIDTH / 2 - 0.06, SCREEN_CENTER_Y, SCREEN_Z + 0.65);
    const rightMask = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, SCREEN_HEIGHT + 0.3, 0.35)), maskMat);
    rightMask.position.set(SCREEN_WIDTH / 2 + 0.06, SCREEN_CENTER_Y, SCREEN_Z + 0.65);
    sceneRoom.add(topMask, botMask, leftMask, rightMask);

    // -------------------------------------------------------------------------
    // Beveled Dark-Glass Eye-Reflection Ledge Directly Beneath the Screen
    // -------------------------------------------------------------------------
    const eyeCanvas = document.createElement('canvas');
    eyeCanvas.width = 1024;
    eyeCanvas.height = 256;
    const eyeCtx = eyeCanvas.getContext('2d')!;
    const eyeTex = trackTex(new THREE.CanvasTexture(eyeCanvas));
    eyeTex.colorSpace = THREE.SRGBColorSpace;
    eyeTex.anisotropy = maxAniso;

    const ledgeGroup = new THREE.Group();
    ledgeGroup.position.set(0, 0.25, SCREEN_Z + 0.92);
    sceneRoom.add(ledgeGroup);

    // Dark anodized housing behind beveled glass
    const ledgeHousing = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.45, 0.72, 0.22)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#0c111b', roughness: 0.42, metalness: 0.55 }))
    );
    ledgeHousing.rotation.x = -0.18;
    ledgeGroup.add(ledgeHousing);

    // Painted reflection plane showing cat eyes + ear silhouette reacting continuously
    const eyePlaneMat = trackMat(
      new THREE.MeshBasicMaterial({ map: eyeTex, transparent: false })
    );
    const eyePlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.2, 0.62)), eyePlaneMat);
    eyePlane.position.set(0, 0.008, 0.118);
    eyePlane.rotation.x = -0.18;
    ledgeGroup.add(eyePlane);

    // Specular beveled glass overlay catching theater warmth
    const glassOverlay = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(4.24, 0.66)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: '#d8e4f2',
          transparent: true,
          opacity: 0.09,
          roughness: 0.08,
          metalness: 0.72,
          depthWrite: false,
        })
      )
    );
    glassOverlay.position.set(0, 0.008, 0.126);
    glassOverlay.rotation.x = -0.18;
    ledgeGroup.add(glassOverlay);

    // Brushed brass edge trim caps flanking the eye-reflection plane
    const trimL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.74, 0.24)), brassMat);
    trimL.position.set(-2.22, 0, 0);
    trimL.rotation.x = -0.18;
    const trimR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.74, 0.24)), brassMat);
    trimR.position.set(2.22, 0, 0);
    trimR.rotation.x = -0.18;
    ledgeGroup.add(trimL, trimR);

    // Pre-allocated scratch objects for zero per-frame allocations
    const scratchMatrix = new THREE.Matrix4();
    const scratchPos = new THREE.Vector3();
    const scratchScale = new THREE.Vector3(1, 1, 1);
    const scratchQuat = new THREE.Quaternion();
    const scratchBirdWorld = new THREE.Vector3();
    const scratchBirdNdc = new THREE.Vector3();

    // Audio context (created lazily on chirp only if soundEnabled)
    let audioCtx: AudioContext | null = null;
    const playChirpSafe = () => {
      if (!propsRef.current.soundEnabled) return;
      try {
        if (!audioCtx) {
          const AC =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          if (!AC) return;
          audioCtx = new AC();
        }
        if (audioCtx.state === 'suspended') {
          void audioCtx.resume().catch(() => {});
        }
        triggerChirpAudio(audioCtx);
      } catch {
        // Ignore audio init errors
      }
    };

    // ResizeObserver keeping camera aspect sharp without layout thrash
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect || rect.width < 10 || rect.height < 10) return;
      cameraRoom.aspect = rect.width / rect.height;
      cameraRoom.updateProjectionMatrix();
      renderer.setSize(rect.width, rect.height, false);
    });
    ro.observe(container);

    let cancelPending: (() => void) | null = null;
    let disposed = false;
    let contextLost = false;
    let pausedForHidden = typeof document !== 'undefined' ? document.hidden : false;
    let lastTimeMs = performance.now();
    let elapsedSec = 0;
    let lastProgressPushMs = 0;

    const scheduleNext = () => {
      if (disposed || pausedForHidden || contextLost || propsRef.current.staticSceneMode) return;
      cancelPending?.();
      cancelPending = scheduleWebGLFrame(
        renderer,
        isSoftwareGl,
        () => disposed || pausedForHidden || contextLost || Boolean(propsRef.current.staticSceneMode),
        tick,
        32
      );
    };

    let lastPresetRef: ScenePresetExportV1 | undefined = propsRef.current.preset;
    let lastPresetCluster: CinemaClusterId = propsRef.current.clusterId;
    let cachedPresetOverrides = resolvePresetOverrides(lastPresetCluster, lastPresetRef);

    const tick = () => {
      if (disposed || pausedForHidden || contextLost) return;
      const nowMs = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastTimeMs) / 1000));
      lastTimeMs = nowMs;

      const p = propsRef.current;
      const activeCluster = p.clusterId;
      const isStatic = Boolean(p.reducedMotion || p.staticSceneMode);
      const st = beatStateRef.current;
      if (st.clusterId !== activeCluster) {
        st.clusterId = activeCluster;
        st.currentBeat = normalizeClusterBeatId(activeCluster, p.activeBeat);
        st.beatTimeSec = 0;
        st.cycleTimeSec = resolveBeatOffsetSec(activeCluster, st.currentBeat);
        st.lastSoundStamp = '';
      }

      if (!isStatic) {
        elapsedSec += dt;
      }

      if (p.preset !== lastPresetRef || lastPresetCluster !== activeCluster) {
        lastPresetRef = p.preset;
        lastPresetCluster = activeCluster;
        cachedPresetOverrides = resolvePresetOverrides(activeCluster, p.preset);
      }
      const presetOverrides = cachedPresetOverrides;
      const activePreset = presetOverrides[st.currentBeat];
      const clusterBeats = SEMANTIC_CINEMA_BEATS[activeCluster];
      const currentSpec =
        clusterBeats.find((b) => b.id === st.currentBeat) ?? clusterBeats[0];

      if (p.autoPlay && !isStatic) {
        st.cycleTimeSec += dt;
        const resolved = resolveSemanticBeatFromCycleTime(activeCluster, st.cycleTimeSec);
        if (resolved.beat !== st.currentBeat) {
          st.currentBeat = resolved.beat;
          st.beatTimeSec = resolved.beatTimeSec;
          p.onBeatChange?.(resolved.beat);
        } else {
          st.beatTimeSec = resolved.beatTimeSec;
        }
      } else {
        const dur = activePreset?.durationSec ?? currentSpec.durationSec;
        st.beatTimeSec = (st.beatTimeSec + (p.reducedMotion ? 0 : dt)) % dur;
      }

      const rawFrame = evaluateSemanticCinemaFrame(
        activeCluster,
        st.currentBeat,
        st.beatTimeSec,
        elapsedSec,
        p.reducedMotion
      );
      const beatOverride = presetOverrides[st.currentBeat];
      const frame: SemanticCinemaFrame = beatOverride
        ? {
            ...rawFrame,
            roomDimFactor: beatOverride.roomDimFactor ?? rawFrame.roomDimFactor,
            beamIntensity: beatOverride.beamIntensity ?? rawFrame.beamIntensity,
            screenZoom: beatOverride.zoom ?? rawFrame.screenZoom,
            streetBlur: beatOverride.bgBlur ?? rawFrame.streetBlur,
            birdSoftness: beatOverride.subjectSoftness ?? rawFrame.birdSoftness,
          }
        : rawFrame;

      // Update offscreen sunlit street POV camera & scrolling sidewalk
      sidewalkTex.offset.y = -frame.walkScrollZ * 0.72;
      cameraStreet.position.set(
        frame.strideSwayX,
        0.34 + frame.strideBobY + frame.cameraDropY,
        0
      );
      cameraStreet.rotation.order = 'YXZ';
      cameraStreet.rotation.set(frame.headPitch, -frame.headYaw, frame.headRoll);

      // Shift low-muzzle nose & whiskers smoothly so micro-tilts show against street
      muzzleGroup.position.set(
        frame.muzzleOffsetX * 0.085,
        -0.072 + frame.muzzleOffsetY * 0.065,
        -0.175
      );
      const fanRad = frame.whiskerFan * 0.34 + frame.whiskerQuiver;
      leftWhiskersGroup.rotation.y = fanRad;
      rightWhiskersGroup.rotation.y = -fanRad;
      leftWhiskersGroup.rotation.z = -frame.whiskerFan * 0.08;
      rightWhiskersGroup.rotation.z = frame.whiskerFan * 0.08;

      // Toggle cluster-specific 3D stage props cleanly without allocations
      const isSight = activeCluster === 'sight';
      const isHearing = activeCluster === 'hearing';
      const isMovement = activeCluster === 'movement';

      sparrow.root.visible = isSight;
      hearingPropsGroup.visible = isHearing;
      movementPropsGroup.visible = isMovement;

      if (isSight) {
        sparrow.root.position.set(frame.birdWorldX, frame.birdWorldY, frame.birdWorldZ);
        sparrow.root.rotation.y =
          frame.birdState === 'hop-bench'
            ? -1.2
            : frame.birdState === 'flutter-lamp'
              ? -1.55
              : -0.75;
        sparrow.head.rotation.z = frame.birdHeadTilt;
        sparrow.head.rotation.x = frame.birdState === 'preen' ? 0.42 : 0.06;
        const wingSpread = frame.birdWingSpread;
        sparrow.leftWing.rotation.z = wingSpread * 1.15;
        sparrow.rightWing.rotation.z = -wingSpread * 1.15;
        sparrow.leftWing.rotation.x = wingSpread * 0.35;
        sparrow.rightWing.rotation.x = wingSpread * 0.35;
      }

      if (isHearing) {
        bellPivot.visible = frame.semanticBeatId === 'hear';
        pianoWindowGroup.visible = frame.semanticBeatId === 'listen';
        curtainGroup.visible = frame.semanticBeatId === 'eavesdrop';

        bellPivot.rotation.z = frame.bellSwing;
        ringGlowMat.opacity =
          frame.semanticBeatId === 'hear'
            ? 0.25 + frame.bellPulse * 0.55
            : 0.72;
        const ringScale = 1 + frame.bellPulse * 0.75;
        acousticRing1.scale.setScalar(ringScale);
        acousticRing2.scale.setScalar(ringScale * 1.28);

        pianoGlowMat.emissiveIntensity = 0.25 + frame.pianoGlow * 1.15;
        for (let i = 0; i < pianoBars.length; i++) {
          const barWave = p.reducedMotion
            ? 0.65
            : 0.35 + 0.65 * Math.abs(Math.sin(elapsedSec * (3.2 + i * 0.7) + i));
          pianoBars[i].scale.y = barWave * (0.4 + frame.pianoGlow * 0.8);
        }

        const curtainGap = frame.curtainPart * 0.22;
        curtainLeft.position.x = -0.24 - curtainGap;
        curtainRight.position.x = 0.24 + curtainGap;
      }

      if (isMovement) {
        const showPorch = frame.semanticBeatId === 'pace';
        const showHound = frame.semanticBeatId === 'sneak';
        paceBollardL.visible = showPorch;
        paceBollardR.visible = showPorch;
        porchRunner.visible = showPorch;
        sleepyHoundGroup.visible = showHound;
        if (showHound) {
          houndBody.scale.y = 0.68 + frame.dogAlertLevel * 0.09;
        }
      }

      // Project focal target screen UV for crisp shader rack-focus & reticle alignment
      cameraStreet.updateMatrixWorld();
      scratchBirdWorld.set(frame.birdWorldX, frame.birdWorldY + 0.14, frame.birdWorldZ);
      scratchBirdNdc.copy(scratchBirdWorld).project(cameraStreet);
      const projU = THREE.MathUtils.clamp(scratchBirdNdc.x * 0.5 + 0.5, 0.06, 0.94);
      const projV = THREE.MathUtils.clamp(scratchBirdNdc.y * 0.5 + 0.5, 0.12, 0.9);

      // Render offscreen street POV into curved screen texture
      renderer.setRenderTarget(streetTarget);
      renderer.render(sceneStreet, cameraStreet);
      renderer.setRenderTarget(null);

      // Update screen shader uniforms
      screenUniforms.uZoom.value = frame.screenZoom;
      screenUniforms.uBirdUV.value.set(projU, projV);
      screenUniforms.uBirdSoftness.value = frame.birdSoftness;
      screenUniforms.uStreetBlur.value = frame.streetBlur;
      screenUniforms.uPeripheralGlint.value = frame.peripheralGlint;
      screenUniforms.uReticleOpacity.value = frame.reticleOpacity;
      screenUniforms.uReticlePulse.value = frame.reticlePulse;
      screenUniforms.uRoomDim.value = frame.roomDimFactor;

      // Update screening room bounce lights & dimming tunnel-vision effect
      const dimMult = 1 - frame.roomDimFactor * 3.1;
      roomHemi.intensity = Math.max(0.18, 0.46 * dimMult);
      bounceLight.intensity = Math.max(1.25, 2.4 * dimMult);
      armrestRimLight.intensity = Math.max(0.38, 0.85 * dimMult);

      // Update volumetric projector beam cone
      coneUniforms.uIntensity.value = frame.beamIntensity;
      coneUniforms.uFocusOffset.value.set(frame.beamFocusX, frame.beamFocusY);
      coneUniforms.uTime.value = elapsedSec;
      beamCone.rotation.z = -frame.beamFocusX * 0.04;

      // Update floating dust motes inside projector beam cone
      for (let i = 0; i < moteCount; i++) {
        const sx = moteSeeds[i * 4 + 0];
        const sy = moteSeeds[i * 4 + 1];
        const sz = moteSeeds[i * 4 + 2];
        const spd = moteSeeds[i * 4 + 3];
        const z = THREE.MathUtils.lerp(3.6, -3.5, sz);
        const coneWidth = THREE.MathUtils.lerp(0.35, 3.3, sz);
        const driftX = p.reducedMotion ? 0 : Math.sin(elapsedSec * 0.42 * spd + i) * 0.25;
        const driftY = p.reducedMotion ? 0 : Math.cos(elapsedSec * 0.34 * spd + i * 2.1) * 0.18;
        scratchPos.set(
          sx * coneWidth + driftX,
          THREE.MathUtils.lerp(3.9, 2.2, sz) + sy * coneWidth * 0.42 + driftY,
          z
        );
        scratchMatrix.compose(scratchPos, scratchQuat, scratchScale);
        dustMotes.setMatrixAt(i, scratchMatrix);
      }
      dustMotes.instanceMatrix.needsUpdate = true;

      // Update mirrored cat eye-reflection plane texture
      paintEyeReflectionCanvas(eyeCtx, eyeCanvas.width, eyeCanvas.height, frame);
      eyeTex.needsUpdate = true;

      // Trigger cluster-specific audio cue cleanly once per trigger window
      if (isSight) {
        if (frame.chirpTrigger && st.lastSoundStamp !== st.currentBeat) {
          st.lastSoundStamp = st.currentBeat;
          playChirpSafe();
        } else if (!frame.chirpTrigger && st.beatTimeSec < 0.2) {
          st.lastSoundStamp = '';
        }
      } else if (frame.audioTriggerKind !== 'none') {
        const triggerKey = `${st.currentBeat}:${Math.floor(st.beatTimeSec * 2)}`;
        if (st.lastSoundStamp !== triggerKey) {
          st.lastSoundStamp = triggerKey;
          if (propsRef.current.soundEnabled) {
            try {
              if (!audioCtx) {
                const AC =
                  window.AudioContext ||
                  (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
                if (AC) audioCtx = new AC();
              }
              if (audioCtx) {
                if (audioCtx.state === 'suspended') {
                  void audioCtx.resume().catch(() => {});
                }
                triggerSemanticAudioCue(audioCtx, frame.audioTriggerKind);
              }
            } catch {
              // Ignore audio errors
            }
          }
        }
      } else if (st.beatTimeSec < 0.2) {
        st.lastSoundStamp = '';
      }

      // Render outer screening room
      renderer.render(sceneRoom, cameraRoom);

      // Throttled progress push to React HUD (~12 Hz)
      if (nowMs - lastProgressPushMs > 85) {
        lastProgressPushMs = nowMs;
        p.onFrameProgress?.(frame.continuityProgress, frame.beatTimeSec, frame.activityLabel);
      }

      scheduleNext();
    };

    const onVisibilityChange = () => {
      pausedForHidden = typeof document !== 'undefined' && document.hidden;
      if (pausedForHidden) {
        cancelPending?.();
        cancelPending = null;
      } else if (!contextLost) {
        lastTimeMs = performance.now();
        tick();
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      cancelPending?.();
      cancelPending = null;
    };

    const onContextRestored = () => {
      contextLost = false;
      lastTimeMs = performance.now();
      tick();
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibilityChange);
    }
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    tick();

    return () => {
      disposed = true;
      cancelPending?.();
      cancelPending = null;
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      ro.disconnect();
      if (audioCtx) {
        void audioCtx.close().catch(() => {});
      }
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      streetTarget.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      data-testid="sight-cinema-stage"
      className="w-full h-full relative overflow-hidden bg-[#070b14]"
    />
  );
};
