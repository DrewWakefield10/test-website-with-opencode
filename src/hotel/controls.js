import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { EYE_H, FLOOR_H } from './layout.js';

/* Stair geometry shared with the collision logic. The flight is treated as a
   ramp: its top surface is continuous, so feet height is a pure function of z. */
export const STAIR = { x1: -21.4, x2: -19.2, zBot: -9.2, zTop: -17.2 };

export function rampY(z) {
  const p = Math.max(0, Math.min(1, (STAIR.zBot - z) / (STAIR.zBot - STAIR.zTop)));
  return p * FLOOR_H;
}

const WALK = 2.6;
const SPRINT = 4.4;
const LOOK_KEY_SPEED = 1.9;
const PITCH_KEY_SPEED = 1.15;
const PITCH_LIMIT = 1.25;

/* First-person controller: WASD + Shift on desktop with PointerLockControls
   for looking; a virtual stick and drag-to-look on touch devices. Collision
   is a cheap circle against axis-aligned boxes, resolved per axis. */
export class PlayerControls {
  constructor({ camera, domElement, world, onLockChange = () => {} }) {
    this.camera = camera;
    this.dom = domElement;
    this.world = world;
    this.radius = 0.28;
    this.eyeHeight = EYE_H;
    this.enabled = false;
    this.x = -23.6;
    this.z = 7.4;
    this.layer = 0;           // 0 | 1 | 'stairs'
    this.yaw = Math.PI;       // face north (-Z) when yaw = 0, so PI faces the forecourt
    this.pitch = 0;
    this.velX = 0;
    this.velZ = 0;
    this.bobT = 0;
    this.bobAmt = 0;
    this.keys = new Set();
    this.touchMove = { x: 0, y: 0 };
    this.onInteract = null;
    this.onLock = onLockChange;

    this.plc = new PointerLockControls(camera, domElement);
    this.plc.pointerSpeed = 1.0;
    this.plc.addEventListener('change', () => {
      if (!this.enabled) return;
      const e = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
      this.yaw = e.y;
      this.pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, e.x));
    });
    this.plc.addEventListener('lock', () => this.onLock(true));
    this.plc.addEventListener('unlock', () => this.onLock(false));

    this._onKeyDown = (ev) => {
      if (!this.enabled) return;
      const tag = (ev.target && ev.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (ev.code === 'KeyE' && !ev.repeat) {
        if (this.onInteract) this.onInteract();
        return;
      }
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyQ', 'KeyR'].includes(ev.code)) {
        if (ev.code.startsWith('Arrow')) ev.preventDefault();
        this.keys.add(ev.code);
      }
    };
    this._onKeyUp = (ev) => { this.keys.delete(ev.code); };
    this._onBlur = () => { this.keys.clear(); this.touchMove.x = 0; this.touchMove.y = 0; };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
  }

  get isLocked() { return this.plc.isLocked; }
  lock() { try { this.plc.lock(); } catch { /* not available (touch / iframe) */ } }
  unlock() { if (this.plc.isLocked) this.plc.unlock(); }

  /* ---------------- Poses ---------------- */
  setEnabled(v) {
    this.enabled = !!v;
    if (!v) { this.keys.clear(); this.velX = 0; this.velZ = 0; }
  }
  feetY(layer = this.layer) {
    if (layer === 'stairs') return rampY(this.z);
    return layer * FLOOR_H;
  }
  cameraY() { return this.feetY() + this.eyeHeight; }

  yawPitchTo(tx, ty, tz, px = this.x, pz = this.z, py = this.cameraY()) {
    const dx = tx - px, dy = ty - py, dz = tz - pz;
    const yaw = Math.atan2(-dx, -dz);
    const pitch = Math.atan2(dy, Math.hypot(dx, dz));
    return { yaw, pitch: Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, pitch)) };
  }
  lookAt(tx, ty, tz) {
    const { yaw, pitch } = this.yawPitchTo(tx, ty, tz);
    this.yaw = yaw; this.pitch = pitch;
  }
  teleport({ x, z, floor = 0, look, yaw, pitch }) {
    this.x = x; this.z = z; this.layer = floor;
    this.velX = 0; this.velZ = 0; this.bobT = 0; this.bobAmt = 0;
    if (look) {
      const { yaw: y, pitch: p } = this.yawPitchTo(look[0], look[1], look[2], x, z, floor * FLOOR_H + this.eyeHeight);
      this.yaw = y; this.pitch = p;
    } else {
      if (typeof yaw === 'number') this.yaw = yaw;
      if (typeof pitch === 'number') this.pitch = pitch;
    }
    this.syncCamera(0);
  }
  setLayer(layer) {
    this.layer = layer;
    if (layer === 'stairs') this.x = Math.max(STAIR.x1 + 0.35, Math.min(STAIR.x2 - 0.35, this.x));
    this.velX = 0; this.velZ = 0;
  }
  getPose() {
    return { x: this.x, z: this.z, layer: this.layer, yaw: this.yaw, pitch: this.pitch };
  }
  lookDelta(dx, dy, sens = 0.0038) {
    if (!this.enabled) return;
    this.yaw -= dx * sens;
    this.pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, this.pitch - dy * sens));
  }

  /* ---------------- Movement ---------------- */
  inStairs(x, z) {
    return x > STAIR.x1 + 0.05 && x < STAIR.x2 - 0.05 && z < STAIR.zBot && z > STAIR.zTop;
  }

  moveAxis(dx, dz) {
    const nx = this.x + dx, nz = this.z + dz;
    const w = this.world;
    if (this.layer === 'stairs') {
      if (w.collides('stairs', nx, nz, this.radius)) return;
      if (nz <= STAIR.zTop) {
        if (!w.collides(1, nx, nz, this.radius)) { this.x = nx; this.z = nz; this.layer = 1; }
        return;
      }
      if (nz >= STAIR.zBot) {
        if (!w.collides(0, nx, nz, this.radius)) { this.x = nx; this.z = nz; this.layer = 0; }
        return;
      }
      this.x = nx; this.z = nz;
      return;
    }
    const layer = this.layer;
    if (w.collides(layer, nx, nz, this.radius)) return;
    this.x = nx; this.z = nz;
    if (this.inStairs(this.x, this.z)) this.layer = 'stairs';
  }

  update(dtRaw) {
    const dt = Math.min(0.05, dtRaw);
    if (!this.enabled) { this.syncCamera(0); return; }

    /* Keyboard look */
    if (this.keys.has('ArrowLeft')) this.yaw += LOOK_KEY_SPEED * dt;
    if (this.keys.has('ArrowRight')) this.yaw -= LOOK_KEY_SPEED * dt;
    if (this.keys.has('ArrowUp')) this.pitch += PITCH_KEY_SPEED * dt;
    if (this.keys.has('ArrowDown')) this.pitch -= PITCH_KEY_SPEED * dt;
    this.pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, this.pitch));

    /* Desired planar velocity from keyboard + touch stick */
    let ix = 0, iz = 0;
    if (this.keys.has('KeyW')) iz += 1;
    if (this.keys.has('KeyS')) iz -= 1;
    if (this.keys.has('KeyD')) ix += 1;
    if (this.keys.has('KeyA')) ix -= 1;
    ix += this.touchMove.x;
    iz += this.touchMove.y;
    const il = Math.hypot(ix, iz);
    if (il > 1) { ix /= il; iz /= il; }
    const sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const maxSpeed = (sprint ? SPRINT : WALK) * (this.touchMove.y !== 0 && !this.keys.has('KeyW') ? 0.95 : 1);
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw);
    const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
    const desX = (fx * iz + rx * ix) * maxSpeed;
    const desZ = (fz * iz + rz * ix) * maxSpeed;
    const k = 1 - Math.exp(-dt * 11);
    this.velX += (desX - this.velX) * k;
    this.velZ += (desZ - this.velZ) * k;
    if (Math.abs(this.velX) < 0.002) this.velX = 0;
    if (Math.abs(this.velZ) < 0.002) this.velZ = 0;

    /* Integrate in two sub-steps so fast frames cannot tunnel through doors */
    const steps = 2;
    for (let i = 0; i < steps; i++) {
      if (this.velX !== 0) this.moveAxis((this.velX * dt) / steps, 0);
      if (this.velZ !== 0) this.moveAxis(0, (this.velZ * dt) / steps);
    }

    /* Head bob */
    const speed = Math.hypot(this.velX, this.velZ);
    const moving = Math.min(1, speed / WALK);
    this.bobAmt += (moving - this.bobAmt) * (1 - Math.exp(-dt * 8));
    this.bobT += dt * (sprint ? 11.4 : 8.8) * Math.max(0.001, moving);
    this.syncCamera(dt);
  }

  syncCamera(dt) {
    const bobY = Math.sin(this.bobT) * 0.032 * this.bobAmt;
    const sway = Math.cos(this.bobT * 0.5) * 0.02 * this.bobAmt;
    const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
    const targetY = this.feetY() + this.eyeHeight + bobY;
    if (!this._camYInit) { this._camYInit = true; this._camY = targetY; }
    this._camY = dt > 0 ? this._camY + (targetY - this._camY) * (1 - Math.exp(-dt * 16)) : targetY;
    this.camera.position.set(this.x + rx * sway, this._camY, this.z + rz * sway);
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }

  dispose() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
    this.plc.dispose?.();
  }
}
