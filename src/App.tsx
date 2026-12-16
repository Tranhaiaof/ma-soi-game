// @ts-nocheck
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import {
  getFirestore, doc, setDoc, getDoc, onSnapshot, updateDoc, deleteField, collection, addDoc
} from 'firebase/firestore';
import {
  Moon, Sun, Volume2, VolumeX, Mic, MicOff, Eye,
  Sparkles, Users, Plus, Minus, Trash2, Play, Pause, RotateCcw,
  Lock, Unlock, AlertTriangle, Check, X, Award, Crosshair,
  Flame, Crown, Undo2, RefreshCw, Timer, ShieldAlert, Zap, QrCode,
  Smartphone, Copy, Share2, Wifi, WifiOff, LogIn, Fingerprint,
  SkipForward, Monitor, MessageSquare, Send, BookOpen, SunMedium, ArrowUp,
  ArrowDown, Music, LogOut
} from 'lucide-react';

// ============================================================================
// 1. FIREBASE INITIALIZATION & CONSTANTS
// ============================================================================

const FALLBACK_FIREBASE_CONFIG = {
  apiKey: "AIzaSyAo8MoF6mfVSDOypxXmES-Pf1KpqJoEXAU",
  authDomain: "werewolf-6868.firebaseapp.com",
  projectId: "werewolf-6868",
  storageBucket: "werewolf-6868.firebasestorage.app",
  messagingSenderId: "414187916989",
  appId: "1:414187916989:web:35d17b4ecc6bad0ad031d4"
};

const firebaseConfig = (() => {
  try {
    if (typeof __firebase_config !== 'undefined' && __firebase_config) return JSON.parse(__firebase_config);
  } catch (e) {
    console.error('Invalid __firebase_config, using fallback:', e);
  }
  return FALLBACK_FIREBASE_CONFIG;
})();

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'werewolf-6868';
const SESSION_KEY = 'masoi_agrou_session_v2';

// ============================================================================
// 2. QR CODE COMPONENT
// ============================================================================

function QrCodeSvg({ value, text, url, data, size = 160 }) {
  const qrData = value || text || url || data || (typeof window !== 'undefined' ? window.location.href : '');
  return (
    <div className="rounded-2xl bg-white p-2.5 shadow-inner inline-block">
      <img
        src={`https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=4&data=${encodeURIComponent(qrData)}`}
        alt="Mã QR vào phòng"
        width={size}
        height={size}
        className="rounded-lg block"
      />
    </div>
  );
}

// ============================================================================
// 3. AVATARS, NOTEBOOK TAGS, ROLES & PRESETS
// ============================================================================

const AVATARS = [
  { id: 'av1', icon: '🦊', bg: 'from-orange-600 to-amber-800', ring: 'border-orange-400' },
  { id: 'av2', icon: '🦉', bg: 'from-indigo-600 to-purple-900', ring: 'border-indigo-400' },
  { id: 'av3', icon: '🦌', bg: 'from-emerald-600 to-teal-900', ring: 'border-emerald-400' },
  { id: 'av4', icon: '🐈‍⬛', bg: 'from-slate-700 to-zinc-900', ring: 'border-slate-400' },
  { id: 'av5', icon: '🦅', bg: 'from-sky-600 to-blue-900', ring: 'border-sky-400' },
  { id: 'av6', icon: '🐻', bg: 'from-amber-700 to-stone-900', ring: 'border-amber-500' },
  { id: 'av7', icon: '🦇', bg: 'from-purple-700 to-fuchsia-950', ring: 'border-purple-400' },
  { id: 'av8', icon: '🐍', bg: 'from-lime-700 to-emerald-950', ring: 'border-lime-400' },
  { id: 'av9', icon: '🦁', bg: 'from-yellow-600 to-orange-900', ring: 'border-yellow-400' },
  { id: 'av10', icon: '🦝', bg: 'from-zinc-600 to-slate-900', ring: 'border-zinc-400' },
  { id: 'av11', icon: '🦢', bg: 'from-cyan-600 to-teal-900', ring: 'border-cyan-300' },
  { id: 'av12', icon: '🐗', bg: 'from-rose-700 to-red-950', ring: 'border-rose-400' },
  { id: 'av13', icon: '🦋', bg: 'from-violet-600 to-indigo-950', ring: 'border-violet-400' },
  { id: 'av14', icon: '🦂', bg: 'from-red-700 to-stone-950', ring: 'border-red-500' },
  { id: 'av15', icon: '🐉', bg: 'from-teal-600 to-emerald-950', ring: 'border-teal-300' },
  { id: 'av16', icon: '🦄', bg: 'from-pink-600 to-purple-900', ring: 'border-pink-400' },
];

const getAvatarMeta = (id) => AVATARS.find((a) => a.id === id) || AVATARS[0];

const SUSPICION_TAGS = [
  { id: 'wolf', icon: '🐺', label: 'Nghi Sói', cls: 'bg-red-950/90 border-red-500 text-red-200' },
  { id: 'trust', icon: '🛡️', label: 'Tin Dân', cls: 'bg-emerald-950/90 border-emerald-500 text-emerald-200' },
  { id: 'seer', icon: '🔮', label: 'Tiên Tri?', cls: 'bg-sky-950/90 border-sky-400 text-sky-200' },
  { id: 'witch', icon: '🧪', label: 'Phù Thủy?', cls: 'bg-teal-950/90 border-teal-400 text-teal-200' },
  { id: 'third', icon: '🃏', label: 'Phe Thứ 3', cls: 'bg-purple-950/90 border-purple-400 text-purple-200' },
  { id: 'unsure', icon: '❓', label: 'Mơ Hồ', cls: 'bg-slate-900/90 border-slate-500 text-slate-300' },
];

const FACTIONS = { VILLAGER: 'villager', WEREWOLF: 'werewolf', THIRD_PARTY: 'third_party' };

const ROLES = {
  villager: { id: 'villager', name: 'Dân làng', faction: FACTIONS.VILLAGER, icon: '🧑‍🌾', color: 'text-emerald-300', bg: 'bg-emerald-950/40 border-emerald-600/40', shortDesc: 'Không có kỹ năng đêm. Dùng suy luận & phiếu bầu diệt Sói.', fullDesc: 'Bạn là người dân lương thiện. Ban đêm hãy ngủ yên, ban ngày hãy quan sát, ghi chú Sổ tay và bỏ phiếu treo cổ Ma Sói.' },
  seer: { id: 'seer', name: 'Tiên tri', faction: FACTIONS.VILLAGER, icon: '🔮', color: 'text-sky-300', bg: 'bg-sky-950/50 border-sky-500/50', shortDesc: 'Mỗi đêm soi 1 người để biết phe hoặc vai trò.', fullDesc: 'Mỗi đêm bạn được thức dậy chọn 1 người chơi trên điện thoại để soi thấu bản chất thật của họ.' },
  guard: { id: 'guard', name: 'Bảo vệ', faction: FACTIONS.VILLAGER, icon: '🛡️', color: 'text-cyan-300', bg: 'bg-cyan-950/50 border-cyan-500/50', shortDesc: 'Bảo vệ 1 người/đêm. Không trùng 2 đêm liên tiếp.', fullDesc: 'Mỗi đêm bạn chọn 1 người che chở khỏi Ma Sói & Sát Thủ (không chọn cùng 1 người 2 đêm liên tiếp).' },
  witch: { id: 'witch', name: 'Phù thủy', faction: FACTIONS.VILLAGER, icon: '🧪', color: 'text-teal-300', bg: 'bg-teal-950/50 border-teal-500/50', shortDesc: 'Có 1 bình cứu và 1 bình độc dùng 1 lần cả ván.', fullDesc: 'Bạn có 1 bình hồi sinh để cứu nạn nhân bị Sói cắn trong đêm và 1 bình thuốc độc để kết liễu bất kỳ ai.' },
  hunter: { id: 'hunter', name: 'Thợ săn', faction: FACTIONS.VILLAGER, icon: '🏹', color: 'text-amber-300', bg: 'bg-amber-950/40 border-amber-500/50', shortDesc: 'Khi chết được bắn kéo theo 1 người trên điện thoại.', fullDesc: 'Dù chết ban đêm hay bị treo cổ ban ngày, điện thoại bạn lập tức hiện bảng ngắm bắn để kéo theo 1 người khác.' },
  cupid: { id: 'cupid', name: 'Cupid', faction: FACTIONS.VILLAGER, icon: '💘', color: 'text-pink-300', bg: 'bg-pink-950/50 border-pink-500/50', shortDesc: 'Đêm 1 ghép đôi 2 người yêu nhau. 1 chết, người kia chết theo.', fullDesc: 'Đêm đầu tiên bạn ghép đôi 2 người bất kỳ. Nếu 1 người chết, người kia chết theo. Cặp đôi có kênh Chat riêng!' },
  elder: { id: 'elder', name: 'Già làng', faction: FACTIONS.VILLAGER, icon: '🧙‍♂️', color: 'text-yellow-300', bg: 'bg-yellow-950/40 border-yellow-500/50', shortDesc: 'Chịu được 1 lần Ma Sói cắn đầu tiên.', fullDesc: 'Bạn sống sót qua lần bị Ma Sói cắn đầu tiên nhờ sức sống bền bỉ.' },
  little_girl: { id: 'little_girl', name: 'Cô bé', faction: FACTIONS.VILLAGER, icon: '👧', color: 'text-rose-200', bg: 'bg-rose-950/40 border-rose-500/40', shortDesc: 'Nhận cảnh báo khi Sói thức dậy để hé mắt nhìn lén.', fullDesc: 'Khi Ma Sói thức dậy, điện thoại bạn hiện thông báo bí mật để bạn có thể hé mắt quan sát ngoài đời thực.' },
  werewolf: { id: 'werewolf', name: 'Ma sói', faction: FACTIONS.WEREWOLF, icon: '🐺', color: 'text-red-400', bg: 'bg-red-950/50 border-red-600/60', shortDesc: 'Mỗi đêm cùng đồng bọn nhắn Chat Sói & cắn 1 người.', fullDesc: 'Bạn thuộc Phe Ma Sói. Mỗi đêm thức dậy cùng đồng bọn bàn mưu qua Chat Sói và thống nhất chọn 1 nạn nhân.' },
  wolf_cub: { id: 'wolf_cub', name: 'Sói con', faction: FACTIONS.WEREWOLF, icon: '🐾', color: 'text-red-300', bg: 'bg-red-950/50 border-red-500/60', shortDesc: 'Nếu Sói con chết, đêm sau bầy Sói được cắn 2 người.', fullDesc: 'Bạn thuộc Phe Ma Sói. Nếu bạn bị giết, đêm kế tiếp bầy Sói sẽ cuồng nộ và được cắn 2 nạn nhân.' },
  cursed_wolf: { id: 'cursed_wolf', name: 'Sói Nguyền', faction: FACTIONS.WEREWOLF, icon: '🩸🐺', color: 'text-rose-400', bg: 'bg-rose-950/60 border-red-500/70', shortDesc: '1 lần cả ván: biến nạn nhân bị cắn thành Ma Sói.', fullDesc: 'Một lần duy nhất trong ván đấu, bạn có thể nguyền rủa nạn nhân bị Sói cắn để kéo họ sang Phe Ma Sói.' },
  white_wolf: { id: 'white_wolf', name: 'Sói trắng', faction: FACTIONS.THIRD_PARTY, icon: '🤍🐺', color: 'text-slate-100', bg: 'bg-slate-800/80 border-purple-400/60', shortDesc: 'Đêm lẻ săn cùng Sói, đêm chẵn giết 1 Sói khác. Thắng 1 mình.', fullDesc: 'Bạn trà trộn trong bầy Sói nhưng muốn độc tôn. Vào các đêm chẵn (2, 4, 6...), bạn thức dậy riêng để ám sát 1 Sói khác.' },
  jester: { id: 'jester', name: 'Thằng ngố', faction: FACTIONS.THIRD_PARTY, icon: '🃏', color: 'text-purple-300', bg: 'bg-purple-950/60 border-purple-400/60', shortDesc: 'Thắng ngay lập tức nếu bị dân làng treo cổ ban ngày!', fullDesc: 'Mục tiêu duy nhất của bạn là diễn thật khéo để dân làng bỏ phiếu TREO CỔ bạn vào ban ngày.' },
  arsonist: { id: 'arsonist', name: 'Kẻ Đốt Đền', faction: FACTIONS.THIRD_PARTY, icon: '🔥', color: 'text-orange-400', bg: 'bg-orange-950/60 border-orange-500/60', shortDesc: 'Tẩm xăng 1 nhà hoặc Châm lửa thiêu rụi tất cả (xuyên Bảo vệ).', fullDesc: 'Mỗi đêm chọn Tẩm xăng 1 người hoặc Châm lửa thiêu rụi toàn bộ người đã tẩm xăng (xuyên qua Bảo vệ). Thắng khi sống cuối cùng.' },
  serial_killer: { id: 'serial_killer', name: 'Sát Thủ Bóng Đêm', faction: FACTIONS.THIRD_PARTY, icon: '🗡️', color: 'text-fuchsia-300', bg: 'bg-fuchsia-950/60 border-fuchsia-500/60', shortDesc: 'Giết 1 người/đêm. Miễn nhiễm Sói cắn & phản đòn 1 Sói.', fullDesc: 'Mỗi đêm hạ sát 1 người chơi. Nếu Sói cắn bạn, bạn miễn nhiễm và phản đòn giết 1 con Sói. Thắng khi sống cuối cùng.' },
  doppelganger: { id: 'doppelganger', name: 'Kẻ Nhân Bản', faction: FACTIONS.THIRD_PARTY, icon: '🎭', color: 'text-violet-300', bg: 'bg-violet-950/60 border-violet-400/60', shortDesc: 'Đêm 1 chọn 1 Bản gốc. Bản gốc chết -> kế thừa vai trò.', fullDesc: 'Đêm đầu tiên bạn chọn 1 người làm Bản gốc. Khi Bản gốc chết, bạn lập tức kế thừa vai trò và phe của họ.' },
};

const VILLAGER_IDS = ['villager', 'seer', 'guard', 'witch', 'hunter', 'cupid', 'elder', 'little_girl'];
const WOLF_IDS = ['werewolf', 'wolf_cub', 'cursed_wolf'];
const THIRD_IDS = ['white_wolf', 'jester', 'arsonist', 'serial_killer', 'doppelganger'];
const UNIQUE_ROLES = new Set(['seer', 'guard', 'witch', 'hunter', 'cupid', 'elder', 'little_girl', 'wolf_cub', 'cursed_wolf', 'white_wolf', 'jester', 'arsonist', 'serial_killer', 'doppelganger']);

const AGROU_PRESETS = [
  { id: 'p6', label: '6 người Kinh điển', count: 6, roles: { villager: 1, seer: 1, guard: 1, hunter: 1, werewolf: 1, jester: 1 } },
  { id: 'p8', label: '8 người Agrou Chuẩn', count: 8, roles: { villager: 1, seer: 1, guard: 1, witch: 1, hunter: 1, werewolf: 2, jester: 1 } },
  { id: 'p10', label: '10 người Loạn 3 Phe', count: 10, roles: { villager: 1, seer: 1, guard: 1, witch: 1, hunter: 1, cupid: 1, werewolf: 2, wolf_cub: 1, serial_killer: 1 } },
  { id: 'p12', label: '12 người Đại chiến', count: 12, roles: { villager: 1, seer: 1, guard: 1, witch: 1, hunter: 1, cupid: 1, elder: 1, werewolf: 2, cursed_wolf: 1, white_wolf: 1, arsonist: 1 } },
];

const SAMPLE_NAMES = ['Minh', 'Lan', 'Hùng', 'Thảo', 'Đức', 'Trang', 'Khánh', 'Linh'];

const DEFAULT_RULES = {
  autoMode: true,
  tabletopMode: false,
  physicalCards: false,
  agrouDefenseVerdict: true,
  bluffDeadRoles: true,
  seerRevealsExactRole: false,
  showDeathCause: false,
  secretVoting: false,
  mixedLoversSoloWin: true,
  nightStepSeconds: 20,
  nightRestSeconds: 5,
  discussionSeconds: 180,
  defenseSeconds: 25,
  verdictSeconds: 25,
  voteSeconds: 45,
  hunterSeconds: 25,
  tieHandling: 'revote',
};

// ============================================================================
// 4. WEB AUDIO SYNTHESIZER & VIETNAMESE TTS
// ============================================================================

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.sfxEnabled = true;
    this.ambientEnabled = false;
    this.ambientMode = null;
    this.ambientNodes = [];
    this.ambientTimer = null;
  }
  init() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }
  stopAmbient() {
    if (this.ambientTimer) { clearInterval(this.ambientTimer); this.ambientTimer = null; }
    this.ambientNodes.forEach((n) => { try { n.stop && n.stop(); n.disconnect && n.disconnect(); } catch (e) {} });
    this.ambientNodes = [];
    this.ambientMode = null;
  }
  startAmbient(mode) {
    if (!this.ambientEnabled) { this.stopAmbient(); return; }
    if (this.ambientMode === mode && this.ambientNodes.length) return;
    this.stopAmbient();
    try {
      this.init();
      if (!this.ctx) return;
      this.ambientMode = mode;
      const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < d.length; i++) {
        d[i] = ((last + 0.02 * (Math.random() * 2 - 1)) / 1.02) * 2.4;
        last = d[i] / 2.4;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf; noise.loop = true;
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      if (mode === 'day') {
        filter.type = 'lowpass'; filter.frequency.value = 320; gain.gain.value = 0.04;
        this.ambientTimer = setInterval(() => {
          if (!this.ctx || !this.ambientEnabled || Math.random() > 0.4) return;
          const now = this.ctx.currentTime;
          const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
          o.type = 'triangle'; o.frequency.setValueAtTime(1200 + Math.random() * 2400, now);
          g.gain.setValueAtTime(0.03, now); g.gain.exponentialRampToValueAtTime(0.0005, now + 0.035);
          o.connect(g); g.connect(this.ctx.destination); o.start(now); o.stop(now + 0.04);
        }, 300);
      } else {
        filter.type = 'bandpass'; filter.frequency.value = 420; filter.Q.value = 2.2; gain.gain.value = 0.035;
        this.ambientTimer = setInterval(() => {
          if (!this.ctx || !this.ambientEnabled || Math.random() > 0.25) return;
          const now = this.ctx.currentTime;
          [0, 0.35].forEach((off, i) => {
            const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
            o.type = 'sine'; o.frequency.setValueAtTime(i === 0 ? 440 : 380, now + off);
            o.frequency.exponentialRampToValueAtTime(i === 0 ? 360 : 310, now + off + 0.26);
            g.gain.setValueAtTime(0.001, now + off); g.gain.linearRampToValueAtTime(0.03, now + off + 0.05);
            g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.28);
            o.connect(g); g.connect(this.ctx.destination); o.start(now + off); o.stop(now + off + 0.3);
          });
        }, 4000);
      }
      noise.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination); noise.start();
      this.ambientNodes.push(noise, filter, gain);
    } catch (e) {}
  }
  playTone(fn) {
    if (!this.sfxEnabled) return;
    try { this.init(); if (this.ctx) fn(this.ctx, this.ctx.currentTime); } catch (e) {}
  }
  playClick() {
    this.playTone((ctx, now) => {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.frequency.setValueAtTime(640, now); o.frequency.exponentialRampToValueAtTime(320, now + 0.05);
      g.gain.setValueAtTime(0.06, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      o.connect(g); g.connect(ctx.destination); o.start(now); o.stop(now + 0.06);
    });
  }
  playWolfHowl() {
    this.playTone((ctx, now) => {
      const o = ctx.createOscillator(); const g = ctx.createGain(); const f = ctx.createBiquadFilter();
      o.type = 'sawtooth'; f.type = 'bandpass'; f.Q.value = 4;
      o.frequency.setValueAtTime(220, now); o.frequency.exponentialRampToValueAtTime(510, now + 0.7); o.frequency.exponentialRampToValueAtTime(190, now + 2.2);
      f.frequency.setValueAtTime(420, now); f.frequency.exponentialRampToValueAtTime(880, now + 0.8);
      g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.14, now + 0.45); g.gain.exponentialRampToValueAtTime(0.001, now + 2.3);
      o.connect(f); f.connect(g); g.connect(ctx.destination); o.start(now); o.stop(now + 2.35);
    });
  }
  playMorningBell() {
    this.playTone((ctx, now) => {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.frequency.setValueAtTime(freq, now + i * 0.13);
        g.gain.setValueAtTime(0.001, now + i * 0.13); g.gain.linearRampToValueAtTime(0.12, now + i * 0.13 + 0.03); g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.13 + 1.2);
        o.connect(g); g.connect(ctx.destination); o.start(now + i * 0.13); o.stop(now + i * 0.13 + 1.3);
      });
    });
  }
  playDeathGong() {
    this.playTone((ctx, now) => {
      [98, 146.83].forEach((freq, i) => {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.type = i === 0 ? 'sine' : 'triangle'; o.frequency.setValueAtTime(freq, now);
        g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.15 / (i + 1), now + 0.04); g.gain.exponentialRampToValueAtTime(0.001, now + 2.1);
        o.connect(g); g.connect(ctx.destination); o.start(now); o.stop(now + 2.2);
      });
    });
  }
  playGunshot() {
    this.playTone((ctx, now) => {
      const buf = ctx.createBuffer(1, ctx.sampleRate * 0.4, ctx.sampleRate);
      const out = buf.getChannelData(0);
      for (let i = 0; i < out.length; i++) out[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.07));
      const n = ctx.createBufferSource(); n.buffer = buf;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.3, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      n.connect(g); g.connect(ctx.destination); n.start(now); n.stop(now + 0.4);
    });
  }
  playHeartbeat() {
    this.playTone((ctx, now) => {
      [0, 0.22].forEach((off, i) => {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.frequency.setValueAtTime(i === 0 ? 74 : 60, now + off); o.frequency.exponentialRampToValueAtTime(34, now + off + 0.16);
        g.gain.setValueAtTime(0.18 - i * 0.05, now + off); g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.18);
        o.connect(g); g.connect(ctx.destination); o.start(now + off); o.stop(now + off + 0.2);
      });
    });
  }
  playGavel() {
    this.playTone((ctx, now) => {
      [0, 0.25].forEach((off) => {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.type = 'triangle'; o.frequency.setValueAtTime(210, now + off); o.frequency.exponentialRampToValueAtTime(65, now + off + 0.14);
        g.gain.setValueAtTime(0.22, now + off); g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.16);
        o.connect(g); g.connect(ctx.destination); o.start(now + off); o.stop(now + off + 0.18);
      });
    });
  }
  playVictory() {
    this.playTone((ctx, now) => {
      [392, 523.25, 659.25, 783.99].forEach((f, i) => {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.type = 'triangle'; o.frequency.setValueAtTime(f, now + i * 0.16);
        g.gain.setValueAtTime(0.13, now + i * 0.16); g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.16 + 0.5);
        o.connect(g); g.connect(ctx.destination); o.start(now + i * 0.16); o.stop(now + i * 0.16 + 0.55);
      });
    });
  }
}

const soundEngine = new SoundEngine();

function speakVietnamese(text, enabled = true) {
  if (!enabled || !text || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const vi = window.speechSynthesis.getVoices().find((v) => v.lang?.toLowerCase().includes('vi'));
    if (vi) u.voice = vi;
    u.lang = 'vi-VN'; u.rate = 0.98;
    window.speechSynthesis.speak(u);
  } catch (e) {}
}

// ============================================================================
// 5. PURE GAME LOGIC HELPERS
// ============================================================================

const generateRoomCode = () => {
  const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 6 }, () => c[Math.floor(Math.random() * c.length)]).join('');
};

const getJoinUrl = (code) => {
  if (typeof window === 'undefined') return `?room=${code}`;
  try {
    const u = new URL(window.location.href);
    u.searchParams.set('room', code);
    return u.toString();
  } catch (e) {
    return `${window.location.origin}${window.location.pathname}?room=${code}`;
  }
};

const getUrlRoomCode = () => {
  if (typeof window === 'undefined') return '';
  try {
    const p = new URLSearchParams(window.location.search).get('room');
    if (p && p.trim().length >= 4) return p.trim().toUpperCase();
  } catch (e) {}
  return '';
};

const emptyRoles = () => Object.fromEntries(Object.keys(ROLES).map((k) => [k, 0]));

function suggestRolesForCount(n) {
  const r = emptyRoles();
  if (n <= 4) { r.werewolf = 1; r.seer = 1; r.guard = 1; r.villager = Math.max(0, n - 3); }
  else if (n === 5) { r.werewolf = 1; r.seer = 1; r.guard = 1; r.hunter = 1; r.villager = 1; }
  else if (n === 6) { Object.assign(r, AGROU_PRESETS[0].roles); }
  else if (n === 7) { r.werewolf = 2; r.seer = 1; r.guard = 1; r.hunter = 1; r.jester = 1; r.villager = 1; }
  else if (n === 8) { Object.assign(r, AGROU_PRESETS[1].roles); }
  else if (n === 9) { r.werewolf = 2; r.seer = 1; r.guard = 1; r.witch = 1; r.hunter = 1; r.cupid = 1; r.arsonist = 1; r.villager = 1; }
  else if (n === 10) { Object.assign(r, AGROU_PRESETS[2].roles); }
  else { Object.assign(r, AGROU_PRESETS[3].roles); r.villager = Math.max(0, n - 11); }
  return r;
}

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const huntsWithWolves = (p) => Boolean(p && (p.faction === FACTIONS.WEREWOLF || p.role === 'white_wolf' || p.infected));
const hasRole = (players, id) => players.some((p) => p.role === id);
const isAliveRole = (players, id) => players.some((p) => p.role === id && p.alive);

function validateRoleClaims(players, roleClaimsMap, expectedRoleCounts) {
  const list = players || [];
  const claims = roleClaimsMap || {};
  const totalPlayers = list.length;
  const claimedCount = list.filter((p) => Boolean(claims[p.id] && ROLES[claims[p.id]])).length;
  const allClaimed = totalPlayers > 0 && claimedCount === totalPlayers;
  let isValid = false;
  if (allClaimed) {
    const actual = {};
    list.forEach((p) => {
      const rid = claims[p.id];
      if (rid) actual[rid] = (actual[rid] || 0) + 1;
    });
    const expected = expectedRoleCounts || {};
    const allKeys = new Set([...Object.keys(expected), ...Object.keys(actual)]);
    isValid = Array.from(allKeys).every((k) => (expected[k] || 0) === (actual[k] || 0));
  }
  return { claimedCount, totalPlayers, allClaimed, isValid };
}

function checkWolvesConsensus(aliveWolves, wolfActionsMap, requiredCount = 1) {
  const map = wolfActionsMap || {};
  const missingWolves = aliveWolves.filter((w) => !map[w.id] || (map[w.id].targets || []).length !== requiredCount);
  const allVoted = aliveWolves.length > 0 && missingWolves.length === 0;
  const keys = aliveWolves
    .filter((w) => map[w.id] && (map[w.id].targets || []).length === requiredCount)
    .map((w) => [...(map[w.id].targets || [])].sort().join('|'));
  const agreed = allVoted && new Set(keys).size === 1;
  return { allVoted, agreed, targetKey: agreed ? keys[0] : '', missingWolves };
}

function buildNightQueue(g) {
  const { nightNumber, players, rules, witchHealUsed, witchPoisonUsed, alphaInfectUsed } = g;
  const steps = ['night_intro'];
  const call = (roleId, exhausted = false) => {
    if (!hasRole(players, roleId)) return false;
    if (exhausted && !rules.bluffDeadRoles) return false;
    return isAliveRole(players, roleId) || rules.bluffDeadRoles;
  };
  if (nightNumber === 1) {
    if (call('cupid')) { steps.push('cupid', 'lovers_meet'); }
    if (call('doppelganger')) steps.push('doppelganger');
  }
  if (call('guard')) steps.push('guard');
  steps.push('wolves');
  if (call('cursed_wolf', alphaInfectUsed)) steps.push('cursed_wolf');
  if (nightNumber >= 2 && nightNumber % 2 === 0 && call('white_wolf')) steps.push('white_wolf');
  if (call('seer')) steps.push('seer');
  if (call('witch', witchHealUsed && witchPoisonUsed)) steps.push('witch');
  if (call('arsonist')) steps.push('arsonist');
  if (call('serial_killer')) steps.push('serial_killer');
  steps.push('night_outro');
  return steps;
}

function resolveDeathsWithChains(players, initialDeaths, lovers, doppelTargetId) {
  const updated = players.map((p) => ({ ...p }));
  const finalDeaths = [];
  const deadSet = new Set();
  let triggeredWolfCub = false;
  const triggeredHunters = [];
  const notes = [];
  const q = [...initialDeaths];

  while (q.length > 0) {
    const item = q.shift();
    const t = updated.find((p) => p.id === item.id);
    if (!t || !t.alive || deadSet.has(t.id)) continue;
    t.alive = false;
    t.deathReason = item.reason;
    deadSet.add(t.id);
    finalDeaths.push({ id: t.id, name: t.name, reason: item.reason });

    if (t.role === 'wolf_cub') triggeredWolfCub = true;
    if (t.role === 'hunter') triggeredHunters.push(t.id);

    if (doppelTargetId && t.id === doppelTargetId) {
      const dop = updated.find((p) => p.role === 'doppelganger' && p.alive);
      if (dop && t.role && ROLES[t.role]) {
        const m = ROLES[t.role];
        dop.role = t.role;
        dop.faction = t.infected ? FACTIONS.WEREWOLF : m.faction;
        dop.infected = t.infected;
        if (t.role === 'elder') dop.elderShieldIntact = true;
        notes.push(`🎭 Kẻ Nhân Bản ${dop.name} kế thừa vai ${m.name} từ ${t.name}!`);
      }
    }
    if (lovers?.length === 2 && lovers.includes(t.id)) {
      const pid = lovers.find((id) => id !== t.id);
      const partner = updated.find((p) => p.id === pid);
      if (partner && partner.alive && !deadSet.has(partner.id)) {
        q.push({ id: partner.id, reason: `Chết theo người yêu (${t.name})` });
      }
    }
  }
  return { updated, finalDeaths, triggeredWolfCub, triggeredHunters, notes };
}

function checkVictory(players, lovers, rules, lynchedJester = null) {
  if (lynchedJester) {
    return { winner: 'jester', title: 'THẰNG NGỐ CHIẾN THẮNG!', desc: `${lynchedJester.name} đã lừa cả làng treo cổ mình vào ban ngày!`, accent: 'from-purple-600 to-fuchsia-900' };
  }
  const alive = players.filter((p) => p.alive);
  if (alive.length === 0) {
    return { winner: 'draw', title: 'HÒA CẢ LÀNG', desc: 'Không còn ai sống sót sau biến cố kinh hoàng.', accent: 'from-slate-600 to-slate-800' };
  }
  if (rules.mixedLoversSoloWin && lovers?.length === 2 && alive.length === 2) {
    const [a, b] = lovers.map((id) => players.find((p) => p.id === id));
    if (a?.alive && b?.alive && (a.infected ? FACTIONS.WEREWOLF : a.faction) !== (b.infected ? FACTIONS.WEREWOLF : b.faction)) {
      return { winner: 'lovers', title: 'CẶP ĐÔI ĐỊNH MỆNH CHIẾN THẮNG!', desc: `${a.name} và ${b.name} đã sống sót bên nhau đến cuối cùng!`, accent: 'from-pink-600 to-rose-900' };
    }
  }
  const wolves = alive.filter((p) => huntsWithWolves(p));
  const arsons = alive.filter((p) => p.role === 'arsonist');
  const sks = alive.filter((p) => p.role === 'serial_killer');
  const whites = alive.filter((p) => p.role === 'white_wolf');
  const nonWolves = alive.filter((p) => !huntsWithWolves(p));

  if (alive.length <= 2) {
    if (arsons.length === 1 && sks.length === 0 && wolves.length === 0) {
      return { winner: 'arsonist', title: 'KẺ ĐỐT ĐỀN CHIẾN THẮNG!', desc: `${arsons[0].name} đã thiêu rụi toàn bộ ngôi làng!`, accent: 'from-orange-600 to-red-900' };
    }
    if (sks.length === 1 && arsons.length === 0 && wolves.length === 0) {
      return { winner: 'serial_killer', title: 'SÁT THỦ BÓNG ĐÊM CHIẾN THẮNG!', desc: `${sks[0].name} đã hạ gục mọi đối thủ trong bóng tối!`, accent: 'from-fuchsia-700 to-purple-950' };
    }
    if (whites.length === 1 && wolves.length === 1 && arsons.length === 0 && sks.length === 0) {
      return { winner: 'white_wolf', title: 'SÓI TRẮNG CHIẾN THẮNG!', desc: `${whites[0].name} đã độc chiếm ngôi làng!`, accent: 'from-slate-300 to-slate-600' };
    }
  }
  if (wolves.length === 0 && arsons.length === 0 && sks.length === 0) {
    return { winner: 'villager', title: 'PHE DÂN LÀNG CHIẾN THẮNG!', desc: 'Toàn bộ Ma Sói và Phe Thứ Ba đã bị tiêu diệt!', accent: 'from-emerald-600 to-teal-800' };
  }
  if (wolves.length > 0 && whites.length === 0 && arsons.length === 0 && sks.length === 0 && wolves.length >= nonWolves.length) {
    return { winner: 'werewolf', title: 'PHE MA SÓI CHIẾN THẮNG!', desc: 'Số lượng Ma Sói đã áp đảo hoàn toàn dân làng!', accent: 'from-red-700 to-rose-950' };
  }
  return null;
}

// ============================================================================
// 6. SUBCOMPONENT: AGROU CAMPFIRE CIRCLE
// ============================================================================

function CampfireCircle({
  players, phase, nightNumber, dayNumber, morningDeaths = [],
  accusedId = null, voteCounts = {}, lovers = [], showLovers = false,
  notebook = {}, onPlayerClick = null, compact = false,
}) {
  const isNight = phase === 'night' || phase === 'role_reveal' || phase === 'role_claim';
  const isDanger = phase === 'hunter_shoot' || phase === 'day_defense' || phase === 'day_verdict';
  const accused = accusedId ? players.find((p) => p.id === accusedId) : null;
  const freshDead = useMemo(() => new Set(morningDeaths.map((d) => d.id)), [morningDeaths]);

  return (
    <div
      className={`relative w-full ${compact ? 'h-[300px] sm:h-[330px]' : 'h-[350px] sm:h-[420px]'} rounded-3xl overflow-hidden border transition-all duration-1000 select-none ${
        isDanger
          ? 'bg-gradient-to-b from-[#2a0912] via-[#17060d] to-[#0a0408] border-red-500/60 shadow-[0_0_45px_rgba(220,38,38,0.28)]'
          : isNight
          ? 'bg-gradient-to-b from-[#0c0a1d] via-[#090714] to-[#05040b] border-purple-500/35 shadow-[0_0_45px_rgba(124,58,237,0.2)]'
          : 'bg-gradient-to-b from-[#2d181a] via-[#1c0f1b] to-[#0f0914] border-amber-500/45 shadow-[0_0_45px_rgba(245,158,11,0.2)]'
      }`}
    >
      {isNight ? (
        <>
          <div className="absolute top-4 right-5 w-10 h-10 rounded-full bg-gradient-to-br from-amber-100 to-amber-300/60 shadow-[0_0_28px_rgba(251,191,36,0.5)] opacity-85" />
          <div className="absolute top-6 left-8 w-1.5 h-1.5 rounded-full bg-amber-100/70 animate-pulse" />
          <div className="absolute top-14 left-1/4 w-1 h-1 rounded-full bg-purple-200/70 animate-ping" />
        </>
      ) : (
        <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-64 h-32 rounded-full bg-amber-500/20 blur-2xl" />
      )}

      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[74%] h-[74%] rounded-full border border-dashed border-amber-400/15 pointer-events-none" />

      {/* Center Campfire or Accused Spotlight */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center text-center">
        {accused && (phase === 'day_defense' || phase === 'day_verdict') ? (
          <div className="flex flex-col items-center animate-pulse">
            <div className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br ${getAvatarMeta(accused.avatar).bg} border-2 border-red-400 flex items-center justify-center text-3xl sm:text-4xl shadow-2xl`}>
              {getAvatarMeta(accused.avatar).icon}
            </div>
            <span className="mt-1.5 px-2.5 py-0.5 rounded-full bg-red-950/90 border border-red-400/60 text-red-200 text-[11px] font-black">
              ⚖️ {accused.name}
            </span>
          </div>
        ) : (
          <div className="relative flex flex-col items-center">
            <div className={`absolute -inset-6 rounded-full blur-2xl ${isDanger ? 'bg-red-600/45' : isNight ? 'bg-orange-700/25' : 'bg-amber-500/40'} animate-pulse`} />
            <div className={`relative text-4xl sm:text-5xl ${isNight ? 'scale-90 opacity-85' : 'scale-110'}`}>
              <span className="inline-block animate-bounce" style={{ animationDuration: isNight ? '3s' : '1.7s' }}>
                {isDanger ? '⚔️' : '🔥'}
              </span>
            </div>
            <div className="mt-1 px-2.5 py-0.5 rounded-full bg-black/55 border border-amber-400/30 text-[10px] font-bold text-amber-200">
              {isNight ? `ĐÊM ${nightNumber}` : `NGÀY ${dayNumber}`}
            </div>
          </div>
        )}
      </div>

      {/* Players Seated Around Circle */}
      {players.map((p, idx) => {
        const angle = (idx / Math.max(1, players.length)) * Math.PI * 2 - Math.PI / 2;
        const left = 50 + (compact ? 38 : 40) * Math.cos(angle);
        const top = 50 + (compact ? 38 : 40) * Math.sin(angle);
        const av = getAvatarMeta(p.avatar);
        const votes = voteCounts[p.id] || 0;
        const note = notebook[p.id];
        const tagMeta = note?.tag ? SUSPICION_TAGS.find((t) => t.id === note.tag) : null;
        const isVictim = phase === 'morning_report' && freshDead.has(p.id);
        const isAccused = accusedId === p.id;
        const isLoverMark = showLovers && lovers.includes(p.id);

        return (
          <button
            key={p.id}
            type="button"
            onClick={() => onPlayerClick && onPlayerClick(p)}
            style={{ left: `${left}%`, top: `${top}%` }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center transition-transform ${onPlayerClick ? 'cursor-pointer hover:scale-110' : 'cursor-default'}`}
          >
            <div className="relative">
              <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center text-lg sm:text-2xl border-2 shadow-lg ${
                !p.alive ? 'bg-slate-900/90 border-slate-700 grayscale opacity-55' : isAccused ? `bg-gradient-to-br ${av.bg} border-red-400 ring-2 ring-red-500/70` : `bg-gradient-to-br ${av.bg} ${av.ring}`
              }`}>
                {p.alive ? av.icon : '🪦'}
              </div>
              <span className="absolute -top-1 -left-1 w-4 h-4 rounded-full bg-slate-950 border border-amber-400/50 text-[9px] font-black text-amber-300 flex items-center justify-center">
                {idx + 1}
              </span>
              {isVictim && <span className="absolute -top-1 -right-1 text-sm animate-bounce">🩸</span>}
              {isLoverMark && <span className="absolute -bottom-1 -left-1 text-xs">💘</span>}
              {votes > 0 && phase === 'day_vote' && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-red-600 border border-amber-300 text-white text-[10px] font-black flex items-center justify-center animate-bounce">
                  {votes}
                </span>
              )}
              {tagMeta && (
                <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-slate-950 border border-amber-400/70 text-[10px] flex items-center justify-center">
                  {tagMeta.icon}
                </span>
              )}
            </div>
            <span className={`mt-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold max-w-[68px] sm:max-w-[82px] truncate ${
              !p.alive ? 'bg-black/60 text-slate-500 line-through' : isAccused ? 'bg-red-950/90 text-red-200 border border-red-500/50' : 'bg-black/70 text-slate-100 border border-white/10'
            }`}>
              {p.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// ============================================================================
// 7. SUBCOMPONENT: LOBBY VIEW (ALL 4 COMPLETE SECTIONS)
// ============================================================================

function LobbyView({
  roomCode, joinUrl, syncStatus, copiedLink, onCopyLink, onRefreshCode, onLeaveRoom,
  lobbyPlayers, offlineName, setOfflineName, onAddOffline, onLoadSample8,
  onCycleAvatar, onRenamePlayer, onMoveSeat, onPreviewPhone, onRemovePlayer,
  hostPlayerId, hostJoinName, setHostJoinName, onHostJoinAsPlayer, onHostClaimSeat, onHostLeaveSeat,
  roleCounts, totalRolesSelected, onApplyPreset, onAutoSuggest, onRoleChange,
  rules, setRules, setupError, onStartGame,
}) {
  const hostSeat = hostPlayerId ? lobbyPlayers.find((p) => p.id === hostPlayerId) : null;
  return (
    <div className="space-y-5">
      {/* SECTION A: ROOM CODE & QR */}
      <section className="rounded-3xl bg-gradient-to-r from-[#1a112b] via-[#150e24] to-[#1e101c] border border-amber-500/40 p-5 shadow-2xl">
        <div className="flex flex-col sm:flex-row items-center gap-5">
          <div className="flex flex-col items-center shrink-0">
            <QrCodeSvg value={joinUrl} size={156} />
            <span className="mt-1.5 text-[11px] font-bold text-amber-300">Quét bằng Camera điện thoại</span>
          </div>
          <div className="flex-1 text-center sm:text-left space-y-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 text-xs font-bold">
              {syncStatus === 'error' ? <WifiOff className="w-3.5 h-3.5 text-red-400" /> : <Wifi className="w-3.5 h-3.5" />}
              {syncStatus === 'error' ? 'Đang thử kết nối lại...' : 'Phòng trực tuyến đã sẵn sàng'}
            </div>
            <div>
              <p className="text-xs text-slate-400">Mã phòng mời người chơi:</p>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-1">
                <span className="text-3xl font-black font-mono tracking-widest text-amber-300">{roomCode}</span>
                <button onClick={onCopyLink} className="px-3.5 py-2 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 text-xs font-bold flex items-center gap-1.5 hover:bg-amber-500/30">
                  {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedLink ? 'Đã sao chép!' : 'Sao chép Link mời'}
                </button>
                <button onClick={onRefreshCode} className="p-2 rounded-xl bg-purple-950/80 border border-purple-500/40 text-purple-200 hover:text-amber-300" title="Tạo mã phòng mới">
                  <RefreshCw className="w-4 h-4" />
                </button>
                <button onClick={onLeaveRoom} className="p-2 rounded-xl bg-slate-900/80 border border-slate-700 text-slate-400 hover:text-red-400" title="Thoát phòng">
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
            <p className="text-xs text-slate-300">
              Bạn bè quét mã QR hoặc nhập mã <strong>{roomCode}</strong> để vào ghế ngồi bên dưới. Chủ phòng cũng có thể vừa làm Quản trò vừa chơi ngay trên máy này (xem ô bên dưới).
            </p>
          </div>
        </div>
      </section>

      {/* SECTION B: GHẾ NGỒI VÒNG TRÒN */}
      <section className="rounded-2xl bg-[#120e1e]/90 border border-purple-500/25 p-4 sm:p-5 shadow-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-base text-amber-100 flex items-center gap-2">
            <Users className="w-5 h-5 text-amber-400" /> Ghế Ngồi Vòng Tròn ({lobbyPlayers.length})
          </h3>
          <button
            type="button"
            onClick={onLoadSample8}
            className="px-3 py-1.5 rounded-xl bg-purple-900/70 border border-purple-400/40 text-xs font-bold text-amber-200 hover:bg-purple-800"
          >
            Nạp 8 người chơi mẫu
          </button>
        </div>

        {/* HOST-AS-PLAYER BANNER */}
        {hostSeat ? (
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-950/80 via-teal-950/60 to-purple-950/70 border-2 border-emerald-400/60 flex flex-wrap items-center justify-between gap-3 shadow-lg">
            <div className="flex items-start gap-3 min-w-0 flex-1">
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${getAvatarMeta(hostSeat.avatar).bg} border-2 border-amber-300 flex items-center justify-center text-xl shrink-0`}>
                {getAvatarMeta(hostSeat.avatar).icon}
              </div>
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-black text-emerald-200">🎮 Đang bật: Chủ phòng kiêm Người chơi ({hostSeat.name})</p>
                <p className="text-[11px] text-slate-300 leading-relaxed mt-0.5">
                  Khi vào ván, máy này hiện bài &amp; thao tác như một người chơi, đồng thời chạy ngầm Loa Quản trò tự động. Người chơi dùng chung máy sẽ được mở từ Bảng Quản Trò.
                </p>
              </div>
            </div>
            <button type="button" onClick={onHostLeaveSeat} className="px-3.5 py-2 rounded-xl bg-slate-950/90 border border-slate-600 hover:border-amber-400 text-xs font-bold text-slate-200 shrink-0">
              Chuyển về Chỉ làm Quản trò
            </button>
          </div>
        ) : (
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-950/50 via-purple-950/60 to-slate-950/80 border border-amber-400/45 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="flex-1 min-w-0">
              <p className="text-xs font-black text-amber-200">🎮 Bạn muốn vừa làm Quản trò vừa chơi trên chính máy này?</p>
              <p className="text-[11px] text-slate-400">Nhập tên của bạn rồi bấm tham gia, hoặc bấm &quot;Ngồi&quot; ở một ghế offline bên dưới.</p>
            </div>
            <div className="flex gap-2 shrink-0">
              <input
                type="text"
                value={hostJoinName}
                onChange={(e) => setHostJoinName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && onHostJoinAsPlayer()}
                placeholder="Tên của bạn..."
                className="w-36 sm:w-40 bg-slate-950/90 border border-amber-500/40 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-300"
              />
              <button type="button" onClick={onHostJoinAsPlayer} className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 font-black text-xs hover:brightness-110 shrink-0">
                🎮 Tôi tham gia chơi
              </button>
            </div>
          </div>
        )}

        <div className="flex gap-2">
          <input
            type="text"
            value={offlineName}
            onChange={(e) => setOfflineName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && onAddOffline()}
            placeholder="Thêm tên người chơi (dùng chung máy Quản trò)..."
            className="flex-1 bg-slate-950/80 border border-purple-500/30 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
          />
          <button
            type="button"
            onClick={onAddOffline}
            className="px-4 py-2.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 font-bold text-xs hover:bg-amber-500/30 flex items-center gap-1 shrink-0"
          >
            <Plus className="w-4 h-4" /> Thêm
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {lobbyPlayers.map((lp, idx) => {
            const av = getAvatarMeta(lp.avatar);
            const isHostSeat = lp.id === hostPlayerId;
            return (
              <div key={lp.id} className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${isHostSeat ? 'bg-emerald-950/45 border-emerald-400/65' : 'bg-slate-950/75 border-purple-500/30'}`}>
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span className="text-[10px] font-black text-amber-400 w-4 text-center shrink-0">{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => onCycleAvatar(lp)}
                    className={`w-8 h-8 rounded-lg bg-gradient-to-br ${av.bg} border ${av.ring} flex items-center justify-center text-base shrink-0 hover:scale-105`}
                    title="Chạm để đổi Avatar"
                  >
                    {av.icon}
                  </button>
                  <input
                    type="text"
                    key={`${lp.id}_${lp.name}`}
                    defaultValue={lp.name}
                    onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== lp.name) onRenamePlayer(lp.id, v); }}
                    onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && e.currentTarget.blur()}
                    className="bg-transparent text-xs font-bold text-white w-full min-w-0 focus:outline-none focus:text-amber-200"
                  />
                  {isHostSeat ? (
                    <span className="px-1.5 py-0.5 rounded-md bg-amber-500 text-slate-950 text-[9px] font-black shrink-0">👑 Bạn</span>
                  ) : (
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${lp.isRemote ? 'bg-emerald-400' : 'bg-slate-600'}`}
                      title={lp.isRemote ? 'Online (điện thoại riêng)' : 'Offline (dùng chung máy)'}
                    />
                  )}
                </div>
                <div className="flex items-center gap-0.5 shrink-0">
                  {!hostPlayerId && !lp.isRemote && (
                    <button type="button" onClick={() => onHostClaimSeat(lp.id)} className="px-1.5 py-1 rounded-md bg-amber-500/20 border border-amber-400/50 text-amber-200 hover:bg-amber-500/35 text-[10px] font-black" title="Ngồi ghế này để chơi trên máy Quản trò">
                      Ngồi
                    </button>
                  )}
                  <button type="button" disabled={idx === 0} onClick={() => onMoveSeat(idx, -1)} className="p-1 text-slate-400 hover:text-amber-300 disabled:opacity-25"><ArrowUp className="w-3.5 h-3.5" /></button>
                  <button type="button" disabled={idx === lobbyPlayers.length - 1} onClick={() => onMoveSeat(idx, 1)} className="p-1 text-slate-400 hover:text-amber-300 disabled:opacity-25"><ArrowDown className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => onPreviewPhone(lp.id)} className="p-1 text-purple-300 hover:text-amber-300" title="Xem thử màn hình điện thoại"><Smartphone className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => onRemovePlayer(lp.id)} className="p-1 text-slate-500 hover:text-red-400" title="Xóa"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION C: PHÂN BỔ VAI TRÒ (3 PHE) */}
      <section className="rounded-2xl bg-[#120e1e]/90 border border-purple-500/25 p-4 sm:p-5 shadow-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-base text-amber-100 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-400" /> Phân Bổ Vai Trò (3 Phe)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Đã chọn:{' '}
              <strong className={totalRolesSelected === lobbyPlayers.length ? 'text-emerald-400' : 'text-red-400'}>
                {totalRolesSelected}/{lobbyPlayers.length} lá
              </strong>
            </p>
          </div>
          <button type="button" onClick={onAutoSuggest} className="px-3 py-2 rounded-xl bg-purple-900/70 border border-purple-400/40 text-xs font-bold text-amber-200 hover:bg-purple-800 flex items-center gap-1.5">
            <RefreshCw className="w-3.5 h-3.5" /> Đề xuất tự động ({lobbyPlayers.length} người)
          </button>
        </div>

        {/* 4 Agrou Presets */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {AGROU_PRESETS.map((pr) => (
            <button key={pr.id} type="button" onClick={() => onApplyPreset(pr)} className="p-2.5 rounded-xl bg-purple-950/60 hover:bg-purple-900/70 border border-purple-500/35 text-xs font-bold text-left">
              <span className="block text-amber-300 font-black">{pr.label}</span>
              <span className="text-[10px] text-slate-400">{pr.count} lá chuẩn Agrou</span>
            </button>
          ))}
        </div>

        {[
          { title: '🛡️ PHE DÂN LÀNG', ids: VILLAGER_IDS, cls: 'text-emerald-300' },
          { title: '🐺 PHE MA SÓI', ids: WOLF_IDS, cls: 'text-red-400' },
          { title: '🎭 PHE THỨ BA (ĐỘC LẬP)', ids: THIRD_IDS, cls: 'text-purple-300' },
        ].map((group) => (
          <div key={group.title} className="space-y-2">
            <p className={`text-xs font-black tracking-wider ${group.cls}`}>{group.title}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {group.ids.map((id) => {
                const r = ROLES[id];
                const cnt = roleCounts[id] || 0;
                return (
                  <div key={id} className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${cnt > 0 ? r.bg : 'bg-slate-950/60 border-slate-800/80 opacity-75'}`}>
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-2xl shrink-0">{r.icon}</span>
                      <div className="min-w-0">
                        <p className={`text-xs font-black ${r.color}`}>{r.name}</p>
                        <p className="text-[10px] text-slate-400 line-clamp-1">{r.shortDesc}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button type="button" onClick={() => onRoleChange(id, -1)} className="w-7 h-7 rounded-lg bg-slate-900 border border-slate-700 hover:border-amber-400 flex items-center justify-center"><Minus className="w-3.5 h-3.5" /></button>
                      <span className="w-5 text-center text-xs font-black text-white">{cnt}</span>
                      <button type="button" onClick={() => onRoleChange(id, 1)} className="w-7 h-7 rounded-lg bg-slate-900 border border-slate-700 hover:border-amber-400 flex items-center justify-center"><Plus className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </section>

      {/* SECTION D: CÀI ĐẶT THỜI GIAN & LUẬT CHƠI */}
      <section className="rounded-2xl bg-[#120e1e]/90 border border-purple-500/25 p-4 sm:p-5 shadow-xl space-y-4">
        <h3 className="font-bold text-base text-amber-100 flex items-center gap-2">
          <Timer className="w-5 h-5 text-amber-400" /> Cài Đặt Thời Gian & Luật Chơi
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {[
            { key: 'nightStepSeconds', label: '🌙 Mỗi bước ban đêm', desc: 'Thời gian tối đa mỗi vai thao tác', min: 10, max: 60, step: 5, fmt: (v) => `${v}s` },
            { key: 'nightRestSeconds', label: '⏳ Nghỉ giữa các bước đêm', desc: 'Đọc "Hãy nhắm mắt lại..."', min: 2, max: 15, step: 1, fmt: (v) => `${v}s` },
            { key: 'discussionSeconds', label: '☀️ Thảo luận ban ngày', desc: 'Thời gian tranh luận trước bỏ phiếu', min: 60, max: 600, step: 60, fmt: (v) => `${Math.round(v / 60)} phút` },
            { key: 'defenseSeconds', label: '🎙️ Biện hộ cuối cùng', desc: 'Thời gian bị cáo thanh minh (Agrou)', min: 15, max: 60, step: 5, fmt: (v) => `${v}s` },
          ].map((t) => (
            <div key={t.key} className="p-3 rounded-xl bg-slate-950/70 border border-amber-500/25 flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-amber-200">{t.label}</p>
                <p className="text-[10px] text-slate-400">{t.desc}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button type="button" onClick={() => setRules((r) => ({ ...r, [t.key]: Math.max(t.min, r[t.key] - t.step) }))} className="w-7 h-7 rounded-lg bg-slate-900 border border-slate-700 hover:border-amber-400 flex items-center justify-center"><Minus className="w-3.5 h-3.5" /></button>
                <span className="min-w-[52px] text-center text-xs font-black text-amber-300 font-mono">{t.fmt(rules[t.key])}</span>
                <button type="button" onClick={() => setRules((r) => ({ ...r, [t.key]: Math.min(t.max, r[t.key] + t.step) }))} className="w-7 h-7 rounded-lg bg-slate-900 border border-slate-700 hover:border-amber-400 flex items-center justify-center"><Plus className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          ))}
        </div>

        {/* Physical Cards Highlight Toggle */}
        <label className="flex items-start justify-between gap-3 p-3.5 rounded-2xl bg-gradient-to-r from-amber-950/45 via-purple-950/55 to-slate-950/70 border border-amber-400/50 cursor-pointer">
          <div className="space-y-0.5">
            <span className="block text-xs sm:text-sm font-black text-amber-200">
              🃏 Chia bằng bài giấy thật (Tự khai báo vai trên điện thoại)
            </span>
            <span className="block text-[11px] text-slate-300 leading-relaxed">
              Cả nhóm xào &amp; chia bài giấy ngoài đời, rồi mỗi người tự chọn đúng vai mình bốc được trên máy. Web tự đối chiếu tổng số vai kín đáo mà không lộ bài.
            </span>
          </div>
          <input
            type="checkbox"
            checked={rules.physicalCards}
            onChange={(e) => setRules((r) => ({ ...r, physicalCards: e.target.checked }))}
            className="w-5 h-5 mt-0.5 accent-amber-500 shrink-0"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          {[
            { key: 'autoMode', label: 'Quản trò Tự động (Auto-GM)' },
            { key: 'tabletopMode', label: 'Chế độ Giữa bàn (Chống lộ bài)' },
            { key: 'agrouDefenseVerdict', label: 'Pha Biện hộ & Phán quyết (Treo cổ / Tha thứ)' },
            { key: 'bluffDeadRoles', label: 'Gọi giả vai đã chết vào ban đêm' },
            { key: 'seerRevealsExactRole', label: 'Tiên tri soi lộ chính xác Vai trò' },
            { key: 'showDeathCause', label: 'Hiển thị nguyên nhân chết buổi sáng' },
            { key: 'secretVoting', label: 'Bỏ phiếu kín (ẩn số phiếu tới lúc chốt)' },
            { key: 'mixedLoversSoloWin', label: 'Cặp đôi khác phe thắng riêng' },
          ].map((item) => (
            <label key={item.key} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-950/60 border border-purple-500/20 cursor-pointer">
              <span className="text-slate-200">{item.label}</span>
              <input type="checkbox" checked={rules[item.key]} onChange={(e) => setRules((r) => ({ ...r, [item.key]: e.target.checked }))} className="w-4 h-4 accent-amber-500" />
            </label>
          ))}
        </div>
      </section>

      {setupError && (
        <div className="p-3.5 rounded-xl bg-red-950/70 border border-red-500/60 text-red-200 text-sm flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
          <span>{setupError}</span>
        </div>
      )}

      <button onClick={onStartGame} className="w-full py-4 rounded-2xl bg-gradient-to-r from-red-700 via-red-600 to-amber-600 hover:brightness-110 text-white font-black text-lg tracking-wider shadow-[0_0_30px_rgba(220,38,38,0.45)] border border-amber-400/50 flex items-center justify-center gap-2.5">
        <Flame className="w-6 h-6 text-amber-200" /> BẮT ĐẦU VÁN CHƠI
      </button>
    </div>
  );
}

// ============================================================================
// 8. SUBCOMPONENT: CHAT DRAWER (4 CHANNELS)
// ============================================================================

function ChatDrawer({
  open, onClose, channels, activeChannel, setActiveChannel,
  chats, senderId, restriction, input, setInput, onSend,
}) {
  if (!open || channels.length === 0) return null;
  const visible = chats.filter((m) => m.channel === activeChannel);
  const wolfQuickMsgs = ['👍 Đồng ý', '🔄 Đổi mục tiêu', '🔮 Tôi giả Tiên tri', '🛡️ Chừa Bảo vệ'];

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-md h-[78vh] rounded-3xl bg-[#120d1f] border border-amber-500/40 flex flex-col overflow-hidden shadow-2xl">
        <div className="px-4 py-3 bg-purple-950/70 border-b border-purple-500/30 flex items-center justify-between gap-2">
          <div className="flex gap-1.5 overflow-x-auto">
            {channels.map((ch) => (
              <button
                key={ch.id}
                onClick={() => setActiveChannel(ch.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-black border shrink-0 ${
                  activeChannel === ch.id ? 'bg-amber-500 text-slate-950 border-amber-300' : 'bg-slate-950/60 text-slate-300 border-purple-500/20'
                }`}
              >
                {ch.label}
              </button>
            ))}
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white shrink-0"><X className="w-5 h-5" /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {visible.length === 0 ? (
            <p className="text-center text-xs text-slate-500 pt-10">
              {activeChannel === 'village' ? 'Chào mừng vào phòng! Hãy gửi lời chào cả làng...' : 'Chưa có tin nhắn nào trong kênh này...'}
            </p>
          ) : (
            visible.map((m) => {
              const isMe = m.senderId === senderId;
              return (
                <div key={m.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                  <span className={`text-[10px] mb-0.5 px-1 ${m.isHost ? 'text-amber-300 font-bold' : 'text-slate-400'}`}>
                    {m.isHost ? '' : `${getAvatarMeta(m.senderAvatar).icon} `}{m.senderName}
                  </span>
                  <div className={`px-3 py-2 rounded-2xl text-xs max-w-[82%] ${isMe ? 'bg-amber-500 text-slate-950 font-semibold' : 'bg-slate-900 border border-purple-500/30 text-slate-100'}`}>
                    {m.text}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="p-3 bg-slate-950/80 border-t border-purple-500/20 space-y-2">
          {restriction ? (
            <p className="text-center text-[11px] text-amber-300/90 py-1.5 font-semibold">{restriction}</p>
          ) : (
            <>
              {activeChannel === 'wolves' && (
                <div className="flex flex-wrap gap-1.5">
                  {wolfQuickMsgs.map((qm) => (
                    <button
                      key={qm}
                      type="button"
                      onClick={() => onSend(qm)}
                      className="px-2.5 py-1 rounded-lg bg-red-950/70 hover:bg-red-900/80 border border-red-500/40 text-[11px] font-bold text-red-100"
                    >
                      {qm}
                    </button>
                  ))}
                </div>
              )}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && onSend()}
                  placeholder={activeChannel === 'village' ? 'Nhắn tin cho cả làng...' : 'Nhắn tin bí mật trong kênh...'}
                  className="flex-1 bg-slate-900 border border-purple-500/30 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
                />
                <button onClick={() => onSend()} className="px-4 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-black">
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 9. SUBCOMPONENT: PRIVATE NOTEBOOK MODAL
// ============================================================================

function NotebookModal({ open, onClose, players, notebook, targetId, onUpdate }) {
  if (!open || !players) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="w-full max-w-md max-h-[85vh] rounded-3xl bg-[#130e21] border border-amber-500/40 flex flex-col overflow-hidden shadow-2xl">
        <div className="px-5 py-3.5 bg-purple-950/70 border-b border-purple-500/30 flex items-center justify-between">
          <h3 className="font-black text-amber-200 text-sm flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-amber-400" /> Sổ Tay Suy Luận Cá Nhân
          </h3>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-4 overflow-y-auto space-y-3">
          {players.map((p) => {
            const entry = notebook[p.id] || { tag: '', note: '' };
            return (
              <div key={p.id} className={`p-3 rounded-2xl border space-y-2 ${targetId === p.id ? 'bg-purple-950/70 border-amber-400' : 'bg-slate-950/70 border-purple-500/20'}`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-white">{getAvatarMeta(p.avatar).icon} {p.name} {!p.alive && '(Đã chết)'}</span>
                  {entry.tag && <button onClick={() => onUpdate(p.id, '', '')} className="text-[10px] text-slate-500 hover:text-red-400">Xóa nhãn</button>}
                </div>
                <div className="flex flex-wrap gap-1">
                  {SUSPICION_TAGS.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => onUpdate(p.id, entry.tag === t.id ? '' : t.id, entry.note)}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${entry.tag === t.id ? t.cls : 'bg-slate-900 border-slate-800 text-slate-400'}`}
                    >
                      {t.icon} {t.label}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={entry.note}
                  onChange={(e) => onUpdate(p.id, entry.tag, e.target.value)}
                  placeholder="Ghi chú riêng (chỉ mình bạn thấy)..."
                  className="w-full bg-slate-900/90 border border-slate-800 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-200 focus:outline-none focus:border-amber-400"
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 10. MAIN APPLICATION COMPONENT
// ============================================================================

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  // Entry & Session
  const [clientMode, setClientMode] = useState(() => (getUrlRoomCode() ? 'player' : 'landing'));
  const [roomCode, setRoomCode] = useState(() => getUrlRoomCode() || '');
  const [joinCode, setJoinCode] = useState(() => getUrlRoomCode() || '');
  const [joinName, setJoinName] = useState('');
  const [joinAvatar, setJoinAvatar] = useState(AVATARS[0].id);
  const [joinError, setJoinError] = useState('');
  const [savedSession, setSavedSession] = useState(null);
  const [reclaimMode, setReclaimMode] = useState(false);
  const [reclaimTargetId, setReclaimTargetId] = useState(null);
  const [myReclaimReqId, setMyReclaimReqId] = useState(null);

  // Firestore State
  const [roomData, setRoomData] = useState(null);
  const [syncStatus, setSyncStatus] = useState('idle');
  const [chats, setChats] = useState([]);

  // Identity
  const [myPlayerId, setMyPlayerId] = useState(null);
  const [simPlayerId, setSimPlayerId] = useState(null);
  const [hostPlayerId, setHostPlayerId] = useState(null);   // seat the host plays on this phone
  const [hostJoinName, setHostJoinName] = useState('');
  const hostSeatGraceRef = useRef(0);

  // Audio + WakeLock + Auto-GM
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [ambientEnabled, setAmbientEnabled] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const wakeLockRef = useRef(null);

  const [rules, setRules] = useState(DEFAULT_RULES);
  const [autoPaused, setAutoPaused] = useState(false);
  const [autoCountdown, setAutoCountdown] = useState(0);
  const [autoTotal, setAutoTotal] = useState(1);
  const [autoKey, setAutoKey] = useState('');

  // Lobby Local State
  const [offlineName, setOfflineName] = useState('');
  const [roleCounts, setRoleCounts] = useState(() => suggestRolesForCount(6));
  const [setupError, setSetupError] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);

  // Host Tools & Modals
  const [history, setHistory] = useState([]);
  const [gmOpen, setGmOpen] = useState(false);
  const [gmUnlocked, setGmUnlocked] = useState(false);
  const [gmTab, setGmTab] = useState('players');
  const [confirmModal, setConfirmModal] = useState(null);
  const [hostManualVotes, setHostManualVotes] = useState({});
  const [runoffIds, setRunoffIds] = useState(null);
  const [endTab, setEndTab] = useState('roles');

  // Player Local UI
  const [holdingCard, setHoldingCard] = useState(false);
  const [claimPick, setClaimPick] = useState(null);
  const [peekingClaim, setPeekingClaim] = useState(false);
  const [nightPick, setNightPick] = useState([]);
  const [arsonMode, setArsonMode] = useState('douse');
  const [witchHeal, setWitchHeal] = useState(false);
  const [witchPoison, setWitchPoison] = useState(null);
  const [seerPeeked, setSeerPeeked] = useState(false);
  const [hunterPick, setHunterPick] = useState(null);

  // Chat & Notebook
  const [chatOpen, setChatOpen] = useState(false);
  const [activeChatChannel, setActiveChatChannel] = useState('village');
  const [chatInput, setChatInput] = useState('');
  const [lastReadTs, setLastReadTs] = useState(0);
  const [notebook, setNotebook] = useState({});
  const [notebookOpen, setNotebookOpen] = useState(false);
  const [notebookTargetId, setNotebookTargetId] = useState(null);

  const lockRef = useRef('');
  const mismatchSpokenRef = useRef(false);

  // Firestore Paths (Strict RULE 1)
  const roomRef = useCallback((code) => doc(db, 'artifacts', appId, 'public', 'data', 'rooms', code), []);
  const chatColRef = useCallback((code) => collection(db, 'artifacts', appId, 'public', 'data', 'rooms', code, 'chats'), []);

  // Auth First (RULE 3)
  useEffect(() => {
    const init = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (e) { console.error('Auth error:', e); }
    };
    init();
    const unsub = onAuthStateChanged(auth, (u) => { setUser(u); setAuthReady(true); });
    return () => unsub();
  }, []);

  // Check Saved Session in localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.roomCode) setSavedSession(parsed);
        if (parsed?.mode === 'player' && parsed.playerId && parsed.roomCode === getUrlRoomCode()) setMyPlayerId(parsed.playerId);
      }
    } catch (e) {}
  }, []);

  const handleResumeSession = async () => {
    if (!savedSession || !user) return;
    try {
      const snap = await getDoc(roomRef(savedSession.roomCode));
      if (!snap.exists()) {
        localStorage.removeItem(SESSION_KEY);
        setSavedSession(null);
        return;
      }
      setRoomCode(savedSession.roomCode);
      setJoinCode(savedSession.roomCode);
      if (savedSession.mode === 'host') { setHostPlayerId(savedSession.hostPlayerId || null); setClientMode('host'); }
      else {
        setMyPlayerId(savedSession.playerId);
        setClientMode('player');
      }
    } catch (e) {}
  };

  // Realtime Listeners
  useEffect(() => {
    if (!user || !roomCode) return;
    setSyncStatus('syncing');
    const u1 = onSnapshot(roomRef(roomCode), (snap) => {
      if (snap.exists()) { setRoomData(snap.data()); setSyncStatus('connected'); }
      else { setRoomData(null); setSyncStatus('error'); }
    }, () => setSyncStatus('error'));

    const u2 = onSnapshot(chatColRef(roomCode), (snap) => {
      const arr = [];
      snap.forEach((d) => arr.push({ id: d.id, ...d.data() }));
      arr.sort((a, b) => (a.ts || 0) - (b.ts || 0));
      setChats(arr);
    }, () => {});

    return () => { u1(); u2(); };
  }, [user, roomCode, roomRef, chatColRef]);

  const patchRoom = useCallback(async (patch) => {
    if (!user || !roomCode) return;
    try { await updateDoc(roomRef(roomCode), { ...patch, updatedAt: Date.now() }); }
    catch (e) { console.error('Room patch error:', e); }
  }, [user, roomCode, roomRef]);

  // Wake Lock
  const toggleWakeLock = async () => {
    if (wakeLockActive) {
      try { await wakeLockRef.current?.release(); } catch (e) {}
      wakeLockRef.current = null;
      setWakeLockActive(false);
      return;
    }
    try {
      if ('wakeLock' in navigator) {
        wakeLockRef.current = await navigator.wakeLock.request('screen');
        setWakeLockActive(true);
        wakeLockRef.current.addEventListener('release', () => setWakeLockActive(false));
      }
    } catch (e) {}
  };

  // Audio Sync
  const game = roomData?.game || null;
  const nightResting = Boolean(game?.nightResting);
  const isNightVisual = !game || game.phase === 'role_reveal' || game.phase === 'role_claim' || game.phase === 'night';
  useEffect(() => { soundEngine.sfxEnabled = sfxEnabled; }, [sfxEnabled]);
  useEffect(() => {
    soundEngine.ambientEnabled = ambientEnabled;
    if (ambientEnabled) soundEngine.startAmbient(isNightVisual ? 'night' : 'day');
    else soundEngine.stopAmbient();
  }, [ambientEnabled, isNightVisual]);

  // Derived Players
  const lobbyPlayers = useMemo(() => {
    const m = roomData?.remotePlayers || {};
    return Object.values(m).sort((a, b) => (a.seatOrder ?? a.joinedAt ?? 0) - (b.seatOrder ?? b.joinedAt ?? 0));
  }, [roomData?.remotePlayers]);

  // Host roles on this phone:
  //  - isHostEngine : this phone runs the Auto-GM engine
  //  - isHostPlaying: host ALSO plays (sits on a seat) -> sees the player screen, GM tools live in the drawer
  //  - isPureHostView: host only moderates -> sees the full moderator dashboard
  //  - isHostView   : moderator console (header, QR, lobby, game over) = host and not previewing another phone
  //  - engineOn     : Auto-GM timers/voice keep running while the host plays (and pause only for a pure host previewing a phone)
  const isHostEngine = clientMode === 'host';
  const hostSeatInGame = Boolean(hostPlayerId) && (!game?.players || game.players.some((p) => p.id === hostPlayerId));
  const isHostPlaying = isHostEngine && !simPlayerId && hostSeatInGame;
  const isPureHostView = isHostEngine && !simPlayerId && !isHostPlaying;
  const isHostView = isHostEngine && !simPlayerId;
  const engineOn = isHostEngine && (!simPlayerId || hostSeatInGame);
  const activePlayerId = simPlayerId || (isHostPlaying ? hostPlayerId : myPlayerId);
  const activePlayer = game?.players?.find((p) => p.id === activePlayerId) || null;
  const activeLobbyPlayer = lobbyPlayers.find((p) => p.id === activePlayerId) || null;

  // Notebook localStorage
  const nbKey = roomCode && activePlayerId ? `masoi_nb_${roomCode}_${activePlayerId}` : null;
  useEffect(() => {
    if (!nbKey) return;
    try { setNotebook(JSON.parse(localStorage.getItem(nbKey) || '{}')); } catch (e) { setNotebook({}); }
  }, [nbKey]);

  const updateNotebook = (tid, tag, note) => {
    setNotebook((prev) => {
      const next = { ...prev };
      if (!tag && !note) delete next[tid]; else next[tid] = { tag: tag || '', note: note || '' };
      if (nbKey) try { localStorage.setItem(nbKey, JSON.stringify(next)); } catch (e) {}
      return next;
    });
  };

  // ==========================================================================
  // ROOM & LOBBY HANDLERS
  // ==========================================================================

  const createNewHostRoom = async () => {
    if (!user) return;
    soundEngine.playClick();
    setSetupError('');
    const code = generateRoomCode();
    const initial = {};
    for (let i = 0; i < 6; i++) {
      const id = `off_${i + 1}`;
      initial[id] = { id, name: `Người chơi ${i + 1}`, avatar: AVATARS[i % AVATARS.length].id, isRemote: false, seatOrder: i, joinedAt: Date.now() + i };
    }
    try {
      await setDoc(roomRef(code), {
        roomCode: code, hostUid: user.uid, status: 'lobby',
        remotePlayers: initial, game: null, roleAck: {}, roleClaims: {}, remoteActions: {},
        hunterAction: null, discussionReady: {}, votes: {}, verdictVotes: {}, runoffIds: null, reclaimRequests: {},
        createdAt: Date.now(), updatedAt: Date.now(),
      });
    } catch (e) {
      console.error('Create room error:', e);
      setSetupError('Không tạo được phòng. Vui lòng kiểm tra kết nối mạng hoặc quyền truy cập Firebase.');
      return;
    }
    setHistory([]);
    setRunoffIds(null);
    setHostManualVotes({});
    setSimPlayerId(null);
    setHostPlayerId(null);
    lockRef.current = '';
    setRoomCode(code);
    setClientMode('host');
    setRoleCounts(suggestRolesForCount(6));
    const sess = { mode: 'host', roomCode: code };
    setSavedSession(sess);
    try { localStorage.setItem(SESSION_KEY, JSON.stringify(sess)); } catch (e) {}
  };

  const handleJoinRoom = async () => {
    if (!user) return;
    const code = joinCode.trim().toUpperCase();
    const name = joinName.trim();
    if (code.length < 4) return setJoinError('Vui lòng nhập mã phòng hợp lệ.');
    setJoinError('');
    try {
      const snap = await getDoc(roomRef(code));
      if (!snap.exists()) return setJoinError(`Không tìm thấy phòng #${code}.`);
      const data = snap.data();
      if (data.status === 'playing' && data.game?.players) {
        setRoomCode(code);
        setReclaimMode(true);
        setReclaimTargetId(null);
        setMyReclaimReqId(null);
        setClientMode('player');
        return;
      }
      if (!name) return setJoinError('Vui lòng nhập tên hiển thị.');
      const pid = `rem_${user.uid.slice(0, 8)}_${Date.now().toString(36)}`;
      const existing = Object.values(data.remotePlayers || {});
      await updateDoc(roomRef(code), {
        [`remotePlayers.${pid}`]: { id: pid, name, avatar: joinAvatar, isRemote: true, seatOrder: existing.length, joinedAt: Date.now() },
        updatedAt: Date.now(),
      });
      setRoomCode(code);
      setMyPlayerId(pid);
      setReclaimMode(false);
      setClientMode('player');
      const sess = { mode: 'player', roomCode: code, playerId: pid, playerName: name, avatar: joinAvatar };
      setSavedSession(sess);
      try { localStorage.setItem(SESSION_KEY, JSON.stringify(sess)); } catch (e) {}
    } catch (e) { setJoinError('Lỗi kết nối phòng.'); }
  };

  const handleSendReclaimRequest = async () => {
    if (!user || !roomCode || !reclaimTargetId || !roomData?.game?.players) return;
    const target = roomData.game.players.find((p) => p.id === reclaimTargetId);
    if (!target) return;
    soundEngine.playClick();
    setJoinError('');
    const reqId = `req_${user.uid.slice(0, 8)}_${Date.now().toString(36)}`;
    setMyReclaimReqId(reqId);
    await patchRoom({
      [`reclaimRequests.${reqId}`]: {
        requestId: reqId,
        requesterUid: user.uid,
        targetPlayerId: target.id,
        targetPlayerName: target.name,
        targetAvatar: target.avatar,
        status: 'pending',
        createdAt: Date.now(),
      },
    });
  };

  const handleCancelReclaimRequest = async () => {
    soundEngine.playClick();
    if (myReclaimReqId) {
      await patchRoom({ [`reclaimRequests.${myReclaimReqId}`]: deleteField() });
    }
    setMyReclaimReqId(null);
  };

  useEffect(() => {
    if (!reclaimMode || !myReclaimReqId || !roomData?.reclaimRequests) return;
    const req = roomData.reclaimRequests[myReclaimReqId];
    if (!req) return;
    if (req.status === 'approved') {
      soundEngine.playClick();
      setMyPlayerId(req.targetPlayerId);
      setReclaimMode(false);
      setReclaimTargetId(null);
      setMyReclaimReqId(null);
      const sess = { mode: 'player', roomCode, playerId: req.targetPlayerId, playerName: req.targetPlayerName, avatar: req.targetAvatar };
      setSavedSession(sess);
      try { localStorage.setItem(SESSION_KEY, JSON.stringify(sess)); } catch (e) {}
      patchRoom({ [`reclaimRequests.${req.requestId}`]: deleteField() });
    } else if (req.status === 'rejected') {
      setJoinError('Chủ phòng đã từ chối yêu cầu nhận lại ghế này. Hãy chọn lại đúng tên hoặc liên hệ Quản trò.');
      setMyReclaimReqId(null);
      patchRoom({ [`reclaimRequests.${req.requestId}`]: deleteField() });
    }
  }, [reclaimMode, myReclaimReqId, roomData?.reclaimRequests, roomCode, patchRoom]);

  const pendingReclaims = useMemo(
    () => Object.values(roomData?.reclaimRequests || {}).filter((r) => r.status === 'pending'),
    [roomData?.reclaimRequests]
  );

  const handleApproveReclaim = async (req) => {
    if (!req) return;
    soundEngine.playClick();
    const patch = {
      [`reclaimRequests.${req.requestId}.status`]: 'approved',
      [`remotePlayers.${req.targetPlayerId}.isRemote`]: true,
    };
    Object.values(roomData?.reclaimRequests || {}).forEach((r) => {
      if (r.requestId !== req.requestId && r.targetPlayerId === req.targetPlayerId && r.status === 'pending') {
        patch[`reclaimRequests.${r.requestId}.status`] = 'rejected';
      }
    });
    try {
      const snap = await getDoc(roomRef(roomCode));
      const live = snap.data()?.game?.players;
      if (live) patch['game.players'] = live.map((p) => (p.id === req.targetPlayerId ? { ...p, isRemote: true } : p));
    } catch (e) {}
    await patchRoom(patch);
  };

  const handleRejectReclaim = async (req) => {
    if (!req) return;
    soundEngine.playClick();
    await patchRoom({ [`reclaimRequests.${req.requestId}.status`]: 'rejected' });
  };

  const handleLeaveRoom = () => {
    soundEngine.playClick();
    if (clientMode === 'player' && myPlayerId && roomCode && !game) {
      patchRoom({ [`remotePlayers.${myPlayerId}`]: deleteField() });
    }
    if (myReclaimReqId && roomCode) {
      patchRoom({ [`reclaimRequests.${myReclaimReqId}`]: deleteField() });
    }
    try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
    setSavedSession(null);
    setRoomCode('');
    setRoomData(null);
    setMyPlayerId(null);
    setSimPlayerId(null);
    setHostPlayerId(null);
    setReclaimMode(false);
    setReclaimTargetId(null);
    setMyReclaimReqId(null);
    setClientMode('landing');
  };

  const handleAddOffline = async () => {
    const name = offlineName.trim() || `Người chơi ${lobbyPlayers.length + 1}`;
    const id = `off_${Date.now().toString(36)}`;
    const av = AVATARS[lobbyPlayers.length % AVATARS.length].id;
    setOfflineName('');
    soundEngine.playClick();
    await patchRoom({ [`remotePlayers.${id}`]: { id, name, avatar: av, isRemote: false, seatOrder: lobbyPlayers.length, joinedAt: Date.now() } });
  };

  const handleLoadSample8 = async () => {
    soundEngine.playClick();
    const map = {};
    SAMPLE_NAMES.forEach((n, i) => {
      const id = `sample_${i + 1}`;
      map[id] = { id, name: n, avatar: AVATARS[i % AVATARS.length].id, isRemote: false, seatOrder: i, joinedAt: Date.now() + i };
    });
    setRoleCounts(suggestRolesForCount(8));
    const patch = {};
    const remoteCount = lobbyPlayers.filter((p) => p.isRemote).length;
    lobbyPlayers.filter((p) => !p.isRemote).forEach((p) => { patch[`remotePlayers.${p.id}`] = deleteField(); });
    Object.values(map).forEach((p, i) => { patch[`remotePlayers.${p.id}`] = { ...p, seatOrder: remoteCount + i }; });
    await patchRoom(patch);
  };

  const handleCycleAvatar = async (lp) => {
    soundEngine.playClick();
    const idx = AVATARS.findIndex((a) => a.id === lp.avatar);
    const next = AVATARS[(idx + 1) % AVATARS.length].id;
    await patchRoom({ [`remotePlayers.${lp.id}.avatar`]: next });
  };

  const handleRenamePlayer = async (id, name) => {
    await patchRoom({ [`remotePlayers.${id}.name`]: name });
  };

  const handleMoveSeat = async (idx, delta) => {
    const target = idx + delta;
    if (target < 0 || target >= lobbyPlayers.length) return;
    soundEngine.playClick();
    const arr = [...lobbyPlayers];
    [arr[idx], arr[target]] = [arr[target], arr[idx]];
    const patch = {};
    arr.forEach((p, i) => { patch[`remotePlayers.${p.id}.seatOrder`] = i; });
    await patchRoom(patch);
  };

  const handleRemovePlayer = async (id) => {
    soundEngine.playClick();
    if (id === hostPlayerId) setHostPlayerId(null);
    await patchRoom({ [`remotePlayers.${id}`]: deleteField() });
  };

  // ------------------------------------------------------------------------
  // HOST-AS-PLAYER (one phone = Game Master + player)
  // ------------------------------------------------------------------------

  // Persist the host seat so a page reload keeps the host in the game
  useEffect(() => {
    if (clientMode === 'host' && roomCode) {
      const sess = { mode: 'host', roomCode, hostPlayerId: hostPlayerId || null };
      setSavedSession(sess);
      try { localStorage.setItem(SESSION_KEY, JSON.stringify(sess)); } catch (e) {}
    }
  }, [clientMode, roomCode, hostPlayerId]);

  // Drop a stale seat (restored from localStorage but no longer in the room)
  useEffect(() => {
    if (!hostPlayerId || !roomData) return;
    if (Date.now() - hostSeatGraceRef.current < 5000) return; // just claimed: wait for the snapshot
    const inLobby = lobbyPlayers.some((p) => p.id === hostPlayerId);
    const inGame = Boolean(game?.players?.some((p) => p.id === hostPlayerId));
    if (!inLobby && !inGame) setHostPlayerId(null);
  }, [hostPlayerId, roomData, lobbyPlayers, game]);

  const handleHostJoinAsPlayer = async () => {
    if (!roomCode || game) return;
    soundEngine.playClick();
    const name = hostJoinName.trim() || 'Chủ phòng';
    const id = `hostp_${Date.now().toString(36)}`;
    const av = AVATARS[lobbyPlayers.length % AVATARS.length].id;
    setHostJoinName('');
    setRules((r) => ({ ...r, tabletopMode: false }));
    hostSeatGraceRef.current = Date.now();
    setHostPlayerId(id);
    try {
      await patchRoom({ [`remotePlayers.${id}`]: { id, name, avatar: av, isRemote: true, seatOrder: lobbyPlayers.length, joinedAt: Date.now() } });
    } catch (e) { setHostPlayerId(null); }
  };

  const handleHostClaimSeat = async (seatId) => {
    if (!roomCode || !seatId || game) return;
    soundEngine.playClick();
    setRules((r) => ({ ...r, tabletopMode: false }));
    hostSeatGraceRef.current = Date.now();
    setHostPlayerId(seatId);
    try {
      await patchRoom({ [`remotePlayers.${seatId}.isRemote`]: true });
    } catch (e) { setHostPlayerId(null); }
  };

  // Lobby: give the seat back (seat created by the host is removed, a claimed offline seat is restored)
  const handleHostLeaveSeat = async () => {
    soundEngine.playClick();
    const seat = lobbyPlayers.find((p) => p.id === hostPlayerId);
    setHostPlayerId(null);
    if (!seat) return;
    try {
      if (String(seat.id).startsWith('hostp_')) await patchRoom({ [`remotePlayers.${seat.id}`]: deleteField() });
      else await patchRoom({ [`remotePlayers.${seat.id}.isRemote`]: false });
    } catch (e) {}
  };

  // In game: stop playing, the host's player becomes an offline (shared-phone) player
  const handleHostReleaseSeatInGame = async () => {
    const id = hostPlayerId;
    if (!id || !roomCode) return;
    soundEngine.playClick();
    setHostPlayerId(null);
    setGmOpen(false);
    const patch = { [`remotePlayers.${id}.isRemote`]: false };
    try {
      const snap = await getDoc(roomRef(roomCode));
      const live = snap.data()?.game?.players;
      if (live) patch['game.players'] = live.map((p) => (p.id === id ? { ...p, isRemote: false } : p));
    } catch (e) {}
    await patchRoom(patch);
  };

  const openGmPanel = () => {
    const offlineCount = (game?.players || []).filter((p) => !p.isRemote).length;
    if (isHostPlaying) {
      setGmTab(offlineCount > 0 ? 'offline' : 'tools');
      setGmUnlocked(false);
      setGmOpen(true);
      return;
    }
    if (rules.tabletopMode) {
      setConfirmModal({ title: 'Tắt chế độ Giữa bàn?', message: 'Mở Bảng Quản Trò sẽ hiển thị vai trò bí mật.', onConfirm: () => { setRules((r) => ({ ...r, tabletopMode: false })); setConfirmModal(null); setGmTab('players'); setGmOpen(true); setGmUnlocked(false); } });
    } else { setGmTab('players'); setGmOpen(true); setGmUnlocked(false); }
  };

  const handleCancelGame = () => {
    setGmOpen(false);
    setConfirmModal({
      title: 'Hủy ván & về Sảnh Chờ?',
      message: 'Toàn bộ tiến trình ván hiện tại sẽ bị xóa và không thể hoàn tác.',
      onConfirm: () => {
        setConfirmModal(null);
        setRunoffIds(null);
        setHostManualVotes({});
        setHistory([]);
        lockRef.current = '';
        patchRoom({ status: 'lobby', game: null, roleAck: {}, roleClaims: {}, remoteActions: {}, hunterAction: null, discussionReady: {}, votes: {}, verdictVotes: {}, runoffIds: null, reclaimRequests: {} });
      },
    });
  };

  const totalRolesSelected = useMemo(() => Object.values(roleCounts).reduce((s, n) => s + n, 0), [roleCounts]);

  const handleRoleChange = (id, delta) => {
    soundEngine.playClick();
    setSetupError('');
    setRoleCounts((prev) => ({
      ...prev,
      [id]: Math.max(0, Math.min(UNIQUE_ROLES.has(id) ? 1 : 12, (prev[id] || 0) + delta)),
    }));
  };

  const handleApplyPreset = (pr) => {
    soundEngine.playClick();
    const next = emptyRoles();
    Object.assign(next, pr.roles);
    setRoleCounts(next);
    setSetupError('');
  };

  // ==========================================================================
  // CHAT SYSTEM (4 CHANNELS)
  // ==========================================================================

  const canUseChat = Boolean(roomCode) && (isPureHostView || Boolean(activeLobbyPlayer || activePlayer));

  const availableChannels = useMemo(() => {
    if (!canUseChat) return [];
    const list = [{ id: 'village', label: '💬 Chat Làng' }];
    if (isPureHostView && !rules.tabletopMode && game && game.phase !== 'role_claim') {
      list.push({ id: 'wolves', label: '🐺 Bầy Sói' }, { id: 'lovers', label: '💘 Cặp Đôi' }, { id: 'graveyard', label: '🪦 Nghĩa Địa' });
    } else if (!isPureHostView && game && game.phase !== 'role_claim' && activePlayer && activePlayer.role) {
      if (activePlayer.alive && huntsWithWolves(activePlayer)) list.push({ id: 'wolves', label: '🐺 Bầy Sói' });
      if (game.lovers?.includes(activePlayer.id)) list.push({ id: 'lovers', label: '💘 Cặp Đôi' });
      if (!activePlayer.alive) list.push({ id: 'graveyard', label: '🪦 Nghĩa Địa' });
    }
    return list;
  }, [canUseChat, isPureHostView, rules.tabletopMode, game, activePlayer]);

  useEffect(() => {
    if (availableChannels.length > 0 && !availableChannels.some((c) => c.id === activeChatChannel)) {
      setActiveChatChannel(availableChannels[0].id);
    }
  }, [availableChannels, activeChatChannel]);

  const chatSenderId = isPureHostView ? 'host_gm' : activePlayerId;
  const gameChats = useMemo(() => (game?.startedAt ? chats.filter((m) => (m.ts || 0) >= game.startedAt) : chats), [chats, game?.startedAt]);
  const unreadCount = useMemo(() => {
    const allowed = new Set(availableChannels.map((c) => c.id));
    return gameChats.filter((m) => allowed.has(m.channel) && (m.ts || 0) > lastReadTs && m.senderId !== chatSenderId).length;
  }, [gameChats, availableChannels, lastReadTs, chatSenderId]);

  const chatRestriction = useMemo(() => {
    if (activeChatChannel !== 'village' || isPureHostView || !game || game.phase === 'game_over') return null;
    if (activePlayer && !activePlayer.alive) return '🪦 Bạn đã chết — hãy chuyển sang kênh Nghĩa Địa.';
    if (game.phase === 'night') return '🌙 Ban đêm Chat Làng tạm khóa tới khi trời sáng.';
    return null;
  }, [activeChatChannel, isPureHostView, game, activePlayer]);

  const handleSendChat = async (quickText = null) => {
    const text = (typeof quickText === 'string' ? quickText : chatInput).trim();
    if (!text || !roomCode || chatRestriction) return;
    if (typeof quickText !== 'string') setChatInput('');
    soundEngine.playClick();
    try {
      await addDoc(chatColRef(roomCode), {
        channel: activeChatChannel,
        senderId: chatSenderId || 'guest',
        senderName: isPureHostView ? '👑 Quản trò' : activePlayer?.name || activeLobbyPlayer?.name || 'Người chơi',
        senderAvatar: isPureHostView ? 'av9' : activePlayer?.avatar || activeLobbyPlayer?.avatar || AVATARS[0].id,
        isHost: isPureHostView,
        text,
        ts: Date.now(),
      });
    } catch (e) {}
  };

  // ==========================================================================
  // CORE GAME ENGINE (HOST)
  // ==========================================================================

  const commitGame = useCallback(async (updater, extra = {}) => {
    if (!roomData?.game) return;
    const cur = roomData.game;
    setHistory((h) => [...h.slice(-15), cur]);
    const next = typeof updater === 'function' ? updater(cur) : updater;
    await patchRoom({ game: next, ...extra });
  }, [roomData, patchRoom]);

  const handleUndo = async () => {
    if (!history.length) return;
    soundEngine.playClick();
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setGmOpen(false);
    setRunoffIds(null);
    setHostManualVotes({});
    lockRef.current = '';
    await patchRoom({ game: prev, remoteActions: {}, hunterAction: null, votes: {}, verdictVotes: {}, discussionReady: {}, runoffIds: null });
  };

  const handleStartGame = async () => {
    if (lobbyPlayers.length < 4) return setSetupError('Cần ít nhất 4 người chơi để bắt đầu.');
    if (totalRolesSelected !== lobbyPlayers.length) return setSetupError(`Tổng số vai (${totalRolesSelected}) phải bằng số người chơi (${lobbyPlayers.length}).`);
    const threats = WOLF_IDS.reduce((s, id) => s + (roleCounts[id] || 0), 0) + (roleCounts.white_wolf || 0) + (roleCounts.arsonist || 0) + (roleCounts.serial_killer || 0);
    if (threats < 1) return setSetupError('Cần ít nhất 1 Ma Sói hoặc sát thủ Phe Thứ Ba.');

    const isPhysical = Boolean(rules.physicalCards);
    let players;
    if (isPhysical) {
      players = lobbyPlayers.map((lp, i) => ({
        id: lp.id, name: lp.name.trim() || `Người chơi ${i + 1}`, avatar: lp.avatar || AVATARS[i % AVATARS.length].id,
        isRemote: Boolean(lp.isRemote), role: null, faction: null,
        alive: true, infected: false, doused: false, elderShieldIntact: false, deathReason: null,
      }));
      soundEngine.playClick();
    } else {
      const deck = [];
      Object.entries(roleCounts).forEach(([id, c]) => { for (let i = 0; i < c; i++) deck.push(id); });
      const shuffled = shuffle(deck);
      players = lobbyPlayers.map((lp, i) => {
        const rid = shuffled[i];
        return {
          id: lp.id, name: lp.name.trim() || `Người chơi ${i + 1}`, avatar: lp.avatar || AVATARS[i % AVATARS.length].id,
          isRemote: Boolean(lp.isRemote), role: rid, faction: ROLES[rid].faction,
          alive: true, infected: false, doused: false, elderShieldIntact: rid === 'elder', deathReason: null,
        };
      });
      soundEngine.playWolfHowl();
    }

    setHistory([]);
    setRunoffIds(null);
    setHostManualVotes({});
    lockRef.current = '';
    mismatchSpokenRef.current = false;
    await patchRoom({
      status: 'playing',
      game: {
        phase: isPhysical ? 'role_claim' : 'role_reveal',
        nightNumber: 1, dayNumber: 1, players, rules: { ...rules },
        expectedRoleCounts: { ...roleCounts },
        startedAt: Date.now(), lovers: [], doppelgangerTargetId: null, lastProtectedId: null,
        witchHealUsed: false, witchPoisonUsed: false, alphaInfectUsed: false,
        wolvesDoubleBiteNextNight: false, wolvesDoubleBiteTonight: false,
        nightQueue: [], nightStepIndex: 0, nightResting: false, nightActions: {},
        morningDeaths: [], pendingHunters: [], hunterReturnPhase: 'day_discussion',
        lastHunterBanner: null, accusedId: null, logs: [], victory: null,
      },
      roleAck: {}, roleClaims: {}, remoteActions: {}, hunterAction: null, discussionReady: {}, votes: {}, verdictVotes: {}, runoffIds: null, reclaimRequests: {},
    });
  };

  const startNight = useCallback((g, nextNight) => {
    const next = {
      ...g, phase: 'night', nightNumber: nextNight, accusedId: null, lastHunterBanner: null,
      wolvesDoubleBiteTonight: g.wolvesDoubleBiteNextNight, wolvesDoubleBiteNextNight: false,
      nightActions: { protectedId: null, wolfTargets: [], alphaInfectedId: null, whiteWolfTarget: null, seerTarget: null, witchHealedId: null, witchPoisonedId: null, arsonistAction: null, skTarget: null },
      nightStepIndex: 0, nightResting: false,
    };
    next.nightQueue = buildNightQueue(next);
    soundEngine.playWolfHowl();
    return next;
  }, []);

  const currentNightStep = game?.phase === 'night' ? game.nightQueue[game.nightStepIndex] : null;
  const isDeadRoleStep = useMemo(() => {
    if (!game || game.phase !== 'night') return false;
    const roleSteps = ['cupid', 'doppelganger', 'guard', 'cursed_wolf', 'white_wolf', 'seer', 'witch', 'arsonist', 'serial_killer'];
    return roleSteps.includes(currentNightStep) ? !isAliveRole(game.players, currentNightStep) : false;
  }, [game, currentNightStep]);

  const getScript = useCallback((g) => {
    if (!g) return '';
    if (g.phase === 'role_claim') return 'Mọi người hãy xem lá bài giấy trên tay, sau đó chọn đúng vai trò của mình trên điện thoại.';
    if (g.phase === 'role_reveal') return 'Mọi người hãy nhấn giữ trên điện thoại để xem vai trò bí mật rồi bấm Đã hiểu vai.';
    if (g.phase === 'night') {
      if (g.nightResting) return 'Đã xong lượt. Hãy nhắm mắt lại...';
      const s = g.nightQueue[g.nightStepIndex];
      const map = {
        night_intro: `Đêm thứ ${g.nightNumber} buông xuống. Cả làng hãy nhắm mắt lại...`,
        cupid: 'Cupid ơi, hãy thức dậy và chọn hai người se duyên trên điện thoại.',
        lovers_meet: 'Hai người yêu nhau hãy xem tên đối phương trên điện thoại và xác nhận.',
        doppelganger: 'Kẻ Nhân Bản ơi, hãy thức dậy chọn một người làm Bản gốc.',
        guard: 'Bảo vệ ơi, hãy thức dậy chọn một người để che chở đêm nay.',
        wolves: g.wolvesDoubleBiteTonight ? 'Bầy Ma Sói ơi, Sói con đã ngã xuống! Đêm nay được cắn HAI người.' : 'Bầy Ma Sói ơi, hãy thức dậy bàn mưu và chọn một nạn nhân.',
        cursed_wolf: 'Sói Nguyền ơi, bạn có muốn nguyền nạn nhân đêm nay thành Ma Sói không?',
        white_wolf: 'Sói Trắng ơi, đêm chẵn đã đến. Bạn có muốn ám sát một con Sói khác không?',
        seer: 'Tiên tri ơi, hãy thức dậy và chọn một người để soi.',
        witch: 'Phù thủy ơi, hãy thức dậy xem ai bị Sói cắn và quyết định dùng thuốc.',
        arsonist: 'Kẻ Đốt Đền ơi, hãy chọn tẩm xăng một nhà hoặc châm lửa thiêu rụi.',
        serial_killer: 'Sát Thủ Bóng Đêm ơi, hãy thức dậy chọn mục tiêu ám sát đêm nay.',
        night_outro: 'Mọi chức năng hãy nhắm mắt lại. Trời sắp sáng...',
      };
      return map[s] || '';
    }
    if (g.phase === 'morning_report') {
      return g.morningDeaths.length === 0 ? `Trời đã sáng! Đêm thứ ${g.nightNumber} bình yên, không ai thiệt mạng.` : `Trời đã sáng! Đêm qua ngôi làng mất đi: ${g.morningDeaths.map((d) => d.name).join(', ')}.`;
    }
    if (g.phase === 'hunter_shoot') {
      const h = g.players.find((p) => p.id === g.pendingHunters[0]);
      return `Thợ săn ${h?.name || ''} đã ngã xuống! Hãy chọn ngay 1 người trên điện thoại để bắn kéo theo!`;
    }
    if (g.phase === 'day_discussion') return `Ngày thứ ${g.dayNumber} bắt đầu. Cả làng hãy thảo luận quanh lửa trại!`;
    if (g.phase === 'day_vote') return 'Bắt đầu bỏ phiếu! Mọi người hãy chọn người nghi ngờ trên điện thoại.';
    if (g.phase === 'day_defense') {
      const acc = g.players.find((p) => p.id === g.accusedId);
      return `${acc?.name || 'Bị cáo'} bước ra giữa lửa trại! Bạn có ${g.rules.defenseSeconds} giây để biện hộ lần cuối!`;
    }
    if (g.phase === 'day_verdict') {
      const acc = g.players.find((p) => p.id === g.accusedId);
      return `Hết giờ biện hộ! Cả làng hãy bấm phán quyết: Treo cổ hay Tha thứ cho ${acc?.name || 'bị cáo'}?`;
    }
    if (g.phase === 'game_over' && g.victory) return `Trò chơi kết thúc! ${g.victory.title}. ${g.victory.desc}`;
    return '';
  }, []);

  const lastSpokenKeyRef = useRef('');
  useEffect(() => {
    if (!engineOn || !game) return;
    const spokenKey = `${game.phase}_${game.nightStepIndex}_${game.nightResting ? 'r' : 'a'}_${game.nightNumber}_${game.dayNumber}_${game.pendingHunters?.[0] || ''}_${game.accusedId || ''}`;
    if (lastSpokenKeyRef.current === spokenKey) return;
    lastSpokenKeyRef.current = spokenKey;
    const sc = getScript(game);
    if (sc && voiceEnabled) speakVietnamese(sc, true);
    if (game.phase === 'day_defense') soundEngine.playHeartbeat();
    if (game.phase === 'day_verdict') soundEngine.playGavel();
  }, [engineOn, game?.phase, game?.nightStepIndex, game?.nightResting, game?.nightNumber, game?.dayNumber, voiceEnabled, getScript]);

  const resolveNight = useCallback((g) => {
    const wp = g.players.map((p) => ({ ...p }));
    const na = g.nightActions;
    const deaths = [];
    const logs = [];
    const nameOf = (id) => wp.find((p) => p.id === id)?.name || '?';

    if (na.protectedId) logs.push(`🛡️ Bảo vệ che chở ${nameOf(na.protectedId)}`);
    (na.wolfTargets || []).forEach((tid) => {
      const t = wp.find((p) => p.id === tid);
      if (!t || !t.alive) return;
      if (na.alphaInfectedId === tid) { t.infected = true; t.faction = FACTIONS.WEREWOLF; logs.push(`🩸 Sói Nguyền nguyền ${t.name} thành Sói!`); return; }
      if (t.role === 'serial_killer') {
        const w = wp.find((p) => huntsWithWolves(p) && p.alive);
        if (w) { deaths.push({ id: w.id, reason: `Bị Sát Thủ ${t.name} phản đòn` }); logs.push(`🗡️ Sát Thủ ${t.name} phản đòn hạ ${w.name}!`); }
        return;
      }
      if (na.protectedId === tid) { logs.push(`🐺 Sói cắn ${t.name} nhưng bị Bảo vệ chặn.`); return; }
      if (na.witchHealedId === tid) { logs.push(`🧪 Phù thủy cứu sống ${t.name}.`); return; }
      if (t.role === 'elder' && t.elderShieldIntact) { t.elderShieldIntact = false; logs.push(`🧙‍♂️ Già làng ${t.name} chịu được 1 lần Sói cắn.`); return; }
      deaths.push({ id: tid, reason: 'Bị Ma Sói cắn' });
      logs.push(`🐺 Ma Sói cắn ${t.name}.`);
    });

    if (na.whiteWolfTarget) { deaths.push({ id: na.whiteWolfTarget, reason: 'Bị Sói Trắng ám sát' }); logs.push(`🤍🐺 Sói Trắng giết ${nameOf(na.whiteWolfTarget)}.`); }
    if (na.skTarget) {
      if (na.protectedId === na.skTarget) logs.push(`🗡️ Sát Thủ tấn công ${nameOf(na.skTarget)} nhưng bị Bảo vệ chặn.`);
      else { deaths.push({ id: na.skTarget, reason: 'Bị Sát Thủ ám sát' }); logs.push(`🗡️ Sát Thủ hạ sát ${nameOf(na.skTarget)}.`); }
    }
    if (na.arsonistAction) {
      const { mode, targetId } = na.arsonistAction;
      if (mode === 'douse' && targetId) {
        const t = wp.find((p) => p.id === targetId);
        if (t?.alive) { t.doused = true; logs.push(`🛢️ Kẻ Đốt Đền tẩm xăng ${t.name}.`); }
      } else if (mode === 'ignite') {
        const victims = wp.filter((p) => p.alive && p.doused);
        victims.forEach((v) => { v.doused = false; deaths.push({ id: v.id, reason: 'Bị Kẻ Đốt Đền thiêu rụi' }); });
        if (victims.length) logs.push(`🔥 Kẻ Đốt Đền CHÂM LỬA thiêu rụi: ${victims.map((v) => v.name).join(', ')}.`);
      }
    }
    if (na.witchPoisonedId) { deaths.push({ id: na.witchPoisonedId, reason: 'Bị Phù thủy đầu độc' }); logs.push(`☠️ Phù thủy độc chết ${nameOf(na.witchPoisonedId)}.`); }

    const res = resolveDeathsWithChains(wp, deaths, g.lovers, g.doppelgangerTargetId);
    res.notes.forEach((n) => logs.push(n));
    if (res.finalDeaths.length) soundEngine.playDeathGong(); else soundEngine.playMorningBell();

    const newLogs = [...g.logs, { type: 'night', round: g.nightNumber, text: logs.length ? logs.join(' | ') : 'Đêm bình yên.' }];
    const victory = res.triggeredHunters.length === 0 ? checkVictory(res.updated, g.lovers, g.rules) : null;
    if (victory) soundEngine.playVictory();

    return {
      ...g, players: res.updated, lastProtectedId: na.protectedId || null,
      wolvesDoubleBiteNextNight: g.wolvesDoubleBiteNextNight || res.triggeredWolfCub,
      morningDeaths: res.finalDeaths, pendingHunters: res.triggeredHunters,
      hunterReturnPhase: 'day_discussion', nightResting: false, logs: newLogs, victory,
      phase: victory ? 'game_over' : 'morning_report',
    };
  }, []);

  const buildPatchFromRemote = useCallback((step, map) => {
    if (!map || !game) return {};
    const list = Object.values(map);
    if (!list.length) return {};
    if (step === 'wolves') {
      const max = game.wolvesDoubleBiteTonight ? 2 : 1;
      const cnt = {};
      list.forEach((e) => (e.targets || []).forEach((id) => { cnt[id] = (cnt[id] || 0) + 1; }));
      return { nightActions: { wolfTargets: Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, max).map(([id]) => id) } };
    }
    const f = list[0];
    if (step === 'cupid' && f.targets?.length === 2) return { lovers: f.targets };
    if (step === 'doppelganger' && f.targets?.[0]) return { doppelgangerTargetId: f.targets[0] };
    if (step === 'guard' && f.targets?.[0]) return { nightActions: { protectedId: f.targets[0] } };
    if (step === 'cursed_wolf') {
      const vid = game.nightActions?.wolfTargets?.[0];
      return { alphaInfectUsed: game.alphaInfectUsed || Boolean(f.infect && vid), nightActions: { alphaInfectedId: f.infect && vid ? vid : null } };
    }
    if (step === 'white_wolf') return { nightActions: { whiteWolfTarget: f.targets?.[0] || null } };
    if (step === 'seer' && f.targets?.[0]) return { nightActions: { seerTarget: f.targets[0] } };
    if (step === 'witch') {
      const vid = game.nightActions?.wolfTargets?.[0] || null;
      return { witchHealUsed: game.witchHealUsed || Boolean(f.useHeal), witchPoisonUsed: game.witchPoisonUsed || Boolean(f.poisonTarget), nightActions: { witchHealedId: f.useHeal ? vid : null, witchPoisonedId: f.poisonTarget || null } };
    }
    if (step === 'arsonist') return { nightActions: { arsonistAction: { mode: f.arsonMode || 'douse', targetId: f.targets?.[0] || null } } };
    if (step === 'serial_killer' && f.targets?.[0]) return { nightActions: { skTarget: f.targets[0] } };
    return {};
  }, [game]);

  const advanceNight = useCallback(async (patch = {}) => {
    soundEngine.playClick();
    const restSec = game?.rules?.nightRestSeconds ?? 5;
    const isRoleStep = game?.phase === 'night' && !['night_intro', 'night_outro'].includes(game.nightQueue[game.nightStepIndex]);
    if (isRoleStep && restSec > 0 && !nightResting && game?.rules?.autoMode) {
      await commitGame((prev) => ({ ...prev, ...patch, nightResting: true, nightActions: { ...prev.nightActions, ...(patch.nightActions || {}) } }), { remoteActions: {} });
      return;
    }
    await commitGame((prev) => {
      const m = { ...prev, ...patch, nightResting: false, nightActions: { ...prev.nightActions, ...(patch.nightActions || {}) } };
      return m.nightStepIndex + 1 < m.nightQueue.length ? { ...m, nightStepIndex: m.nightStepIndex + 1 } : resolveNight(m);
    }, { remoteActions: {} });
  }, [game, nightResting, commitGame, resolveNight]);

  const proceedMorning = useCallback(async () => {
    if (!game) return;
    soundEngine.playClick();
    if (game.pendingHunters.length > 0) {
      await commitGame((prev) => ({ ...prev, phase: 'hunter_shoot' }), { hunterAction: null });
      return;
    }
    const v = checkVictory(game.players, game.lovers, game.rules);
    if (v) { soundEngine.playVictory(); await commitGame((prev) => ({ ...prev, victory: v, phase: 'game_over' })); return; }
    await commitGame((prev) => ({ ...prev, phase: 'day_discussion' }), { discussionReady: {} });
  }, [game, commitGame]);

  const executeHunterShoot = useCallback(async (targetId) => {
    if (targetId) soundEngine.playGunshot(); else soundEngine.playClick();
    await commitGame((prev) => {
      const hid = prev.pendingHunters[0];
      const hunter = prev.players.find((p) => p.id === hid);
      const rest = prev.pendingHunters.slice(1);
      let players = prev.players;
      let wolfCub = false;
      let moreHunters = [];
      let log = `🏹 Thợ săn ${hunter?.name} không bắn ai.`;
      let banner = `Thợ săn ${hunter?.name} đã buông súng.`;
      if (targetId) {
        const res = resolveDeathsWithChains(prev.players, [{ id: targetId, reason: `Bị Thợ săn ${hunter?.name} bắn kéo theo` }], prev.lovers, prev.doppelgangerTargetId);
        players = res.updated; wolfCub = res.triggeredWolfCub; moreHunters = res.triggeredHunters;
        const names = res.finalDeaths.map((d) => d.name).join(', ');
        log = `🔫 Thợ săn ${hunter?.name} bắn kéo theo: ${names}.`;
        banner = `🔫 ĐOÀNG! Thợ săn ${hunter?.name} bắn kéo theo: ${names}!`;
        speakVietnamese(banner, voiceEnabled);
      }
      const nextPending = [...rest, ...moreHunters];
      const logs = [...prev.logs, { type: 'day', round: prev.dayNumber, text: log }];
      const v = nextPending.length === 0 ? checkVictory(players, prev.lovers, prev.rules) : null;
      if (v) { soundEngine.playVictory(); return { ...prev, players, pendingHunters: [], lastHunterBanner: banner, logs, victory: v, phase: 'game_over' }; }
      if (nextPending.length > 0) return { ...prev, players, wolvesDoubleBiteNextNight: prev.wolvesDoubleBiteNextNight || wolfCub, pendingHunters: nextPending, lastHunterBanner: banner, logs, phase: 'hunter_shoot' };
      if (prev.hunterReturnPhase === 'next_night') return startNight({ ...prev, players, wolvesDoubleBiteNextNight: prev.wolvesDoubleBiteNextNight || wolfCub, pendingHunters: [], lastHunterBanner: banner, logs, dayNumber: prev.dayNumber + 1 }, prev.nightNumber + 1);
      return { ...prev, players, wolvesDoubleBiteNextNight: prev.wolvesDoubleBiteNextNight || wolfCub, pendingHunters: [], lastHunterBanner: banner, logs, phase: 'day_discussion' };
    }, { hunterAction: null, discussionReady: {} });
  }, [commitGame, startNight, voiceEnabled]);

  const startVoting = useCallback(async () => {
    soundEngine.playClick();
    setHostManualVotes({});
    setRunoffIds(null);
    await commitGame((prev) => ({ ...prev, phase: 'day_vote', accusedId: null }), { votes: {}, discussionReady: {}, runoffIds: null });
  }, [commitGame]);

  const mergedVotes = useMemo(() => ({ ...(roomData?.votes || {}), ...hostManualVotes }), [roomData?.votes, hostManualVotes]);

  const executeLynch = useCallback(async (lynchedId) => {
    if (lynchedId) soundEngine.playDeathGong(); else soundEngine.playClick();
    await commitGame((prev) => {
      if (!lynchedId) {
        const logs = [...prev.logs, { type: 'vote', round: prev.dayNumber, text: `🕊️ Ngày ${prev.dayNumber}: Không ai bị treo cổ.` }];
        return startNight({ ...prev, accusedId: null, logs, dayNumber: prev.dayNumber + 1 }, prev.nightNumber + 1);
      }
      const t = prev.players.find((p) => p.id === lynchedId);
      if (t?.role === 'jester') {
        const jv = checkVictory(prev.players, prev.lovers, prev.rules, t);
        soundEngine.playVictory();
        return { ...prev, accusedId: null, players: prev.players.map((p) => (p.id === lynchedId ? { ...p, alive: false, deathReason: 'Treo cổ (Thằng Ngố thắng)' } : p)), logs: [...prev.logs, { type: 'vote', round: prev.dayNumber, text: `🃏 Treo cổ nhầm Thằng Ngố ${t.name}!` }], victory: jv, phase: 'game_over' };
      }
      const res = resolveDeathsWithChains(prev.players, [{ id: lynchedId, reason: 'Bị dân làng treo cổ' }], prev.lovers, prev.doppelgangerTargetId);
      const logs = [...prev.logs, { type: 'vote', round: prev.dayNumber, text: `⚖️ Ngày ${prev.dayNumber}: Treo cổ ${res.finalDeaths.map((d) => d.name).join(', ')}.` }];
      const v = res.triggeredHunters.length === 0 ? checkVictory(res.updated, prev.lovers, prev.rules) : null;
      if (v) { soundEngine.playVictory(); return { ...prev, accusedId: null, players: res.updated, logs, victory: v, phase: 'game_over' }; }
      if (res.triggeredHunters.length > 0) return { ...prev, accusedId: null, players: res.updated, wolvesDoubleBiteNextNight: prev.wolvesDoubleBiteNextNight || res.triggeredWolfCub, pendingHunters: res.triggeredHunters, hunterReturnPhase: 'next_night', logs, phase: 'hunter_shoot' };
      return startNight({ ...prev, accusedId: null, players: res.updated, wolvesDoubleBiteNextNight: prev.wolvesDoubleBiteNextNight || res.triggeredWolfCub, logs, dayNumber: prev.dayNumber + 1 }, prev.nightNumber + 1);
    }, { votes: {}, verdictVotes: {}, hunterAction: null, runoffIds: null });
  }, [commitGame, startNight]);

  const evaluateVotes = useCallback(async () => {
    if (!game) return;
    const tally = {};
    Object.values(mergedVotes).forEach((tid) => { if (tid && tid !== 'skip') tally[tid] = (tally[tid] || 0) + 1; });
    const sorted = Object.entries(tally).sort((a, b) => b[1] - a[1]);
    const max = sorted[0]?.[1] || 0;
    const top = sorted.filter(([, c]) => c === max).map(([id]) => id);

    if (top.length === 1 && max > 0) {
      if (game.rules.agrouDefenseVerdict) await commitGame((prev) => ({ ...prev, phase: 'day_defense', accusedId: top[0] }), { votes: {}, verdictVotes: {} });
      else await executeLynch(top[0]);
    } else if (top.length > 1 && max > 0 && game.rules.tieHandling === 'revote' && !runoffIds) {
      setRunoffIds(top);
      setHostManualVotes({});
      speakVietnamese('Hòa phiếu! Cả làng hãy bỏ phiếu lại.', voiceEnabled);
      await patchRoom({ votes: {}, runoffIds: top });
    } else {
      await executeLynch(null);
    }
  }, [game, mergedVotes, runoffIds, commitGame, executeLynch, patchRoom, voiceEnabled]);

  const startVerdict = useCallback(async () => {
    soundEngine.playGavel();
    await commitGame((prev) => ({ ...prev, phase: 'day_verdict' }), { verdictVotes: {} });
  }, [commitGame]);

  const evaluateVerdict = useCallback(async () => {
    if (!game) return;
    const vm = roomData?.verdictVotes || {};
    const guilty = Object.values(vm).filter((v) => v === 'guilty').length;
    const innocent = Object.values(vm).filter((v) => v === 'innocent').length;
    if (guilty > innocent) await executeLynch(game.accusedId);
    else {
      const acc = game.players.find((p) => p.id === game.accusedId);
      speakVietnamese(`Cả làng đã tha thứ cho ${acc?.name || 'bị cáo'}!`, voiceEnabled);
      await executeLynch(null);
    }
  }, [game, roomData?.verdictVotes, executeLynch, voiceEnabled]);

  // ==========================================================================
  // PHYSICAL CARD ROLE CLAIM VALIDATION & FINALIZATION
  // ==========================================================================

  const claimValidation = useMemo(
    () => validateRoleClaims(game?.players, roomData?.roleClaims, game?.expectedRoleCounts),
    [game?.players, roomData?.roleClaims, game?.expectedRoleCounts]
  );

  const finalizePhysicalRoles = useCallback(async () => {
    if (!game || game.phase !== 'role_claim') return;
    const claims = roomData?.roleClaims || {};
    const check = validateRoleClaims(game.players, claims, game.expectedRoleCounts);
    if (!check.allClaimed || !check.isValid) return;
    soundEngine.playClick();
    await commitGame((prev) => {
      const assignedPlayers = prev.players.map((p) => {
        const rid = claims[p.id];
        return {
          ...p,
          role: rid,
          faction: ROLES[rid].faction,
          elderShieldIntact: rid === 'elder',
        };
      });
      return startNight({ ...prev, players: assignedPlayers }, 1);
    }, { roleClaims: {}, roleAck: {} });
  }, [game, roomData?.roleClaims, commitGame, startNight]);

  useEffect(() => {
    if (!engineOn || !game || game.phase !== 'role_claim') {
      mismatchSpokenRef.current = false;
      return;
    }
    if (claimValidation.allClaimed && !claimValidation.isValid) {
      if (!mismatchSpokenRef.current) {
        mismatchSpokenRef.current = true;
        speakVietnamese('Số lượng vai khai báo chưa khớp với bộ bài. Mọi người hãy kiểm tra lại lá bài giấy trên tay và chọn lại.', voiceEnabled);
      }
    } else {
      mismatchSpokenRef.current = false;
    }
  }, [engineOn, game?.phase, claimValidation.allClaimed, claimValidation.isValid, voiceEnabled]);

  // ==========================================================================
  // AUTO-GM TIMER & EARLY ADVANCE
  // ==========================================================================

  const stepKey = game
    ? `${game.phase}_${game.nightNumber}_${game.dayNumber}_${game.nightStepIndex}_${nightResting ? 'r' : 'a'}_${game.pendingHunters?.[0] || ''}_${game.accusedId || ''}_${roomData?.runoffIds ? 'rv' : ''}`
    : 'none';

  useEffect(() => {
    if (!engineOn || !game) return;
    lockRef.current = '';
    let d = 0;
    if (nightResting) d = game.rules.nightRestSeconds ?? 5;
    else if (game.phase === 'role_claim') d = 0;
    else if (game.phase === 'role_reveal') d = 60;
    else if (game.phase === 'night') {
      if (currentNightStep === 'night_intro') d = 6;
      else if (currentNightStep === 'night_outro') d = 5;
      else if (isDeadRoleStep) d = 7;
      else d = game.rules.nightStepSeconds || 20;
    } else if (game.phase === 'morning_report') d = 7;
    else if (game.phase === 'hunter_shoot') d = game.rules.hunterSeconds || 25;
    else if (game.phase === 'day_discussion') d = game.rules.discussionSeconds || 180;
    else if (game.phase === 'day_vote') d = game.rules.voteSeconds || 45;
    else if (game.phase === 'day_defense') d = game.rules.defenseSeconds || 25;
    else if (game.phase === 'day_verdict') d = game.rules.verdictSeconds || 25;
    setAutoTotal(Math.max(1, d));
    setAutoCountdown(d);
    setAutoKey(stepKey);
  }, [engineOn, stepKey]);

  useEffect(() => {
    if (!engineOn || !game || !game.rules.autoMode || autoPaused || game.phase === 'game_over' || game.phase === 'role_claim' || autoCountdown <= 0) return;
    const t = setInterval(() => setAutoCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [engineOn, game?.phase, game?.rules?.autoMode, autoPaused, autoCountdown]);

  const skipStepNow = useCallback(() => {
    if (!game) return;
    if (game.phase === 'role_claim') {
      if (claimValidation.allClaimed && claimValidation.isValid) {
        lockRef.current = stepKey;
        finalizePhysicalRoles();
      }
      return;
    }
    lockRef.current = stepKey;
    if (nightResting) {
      commitGame((prev) => (prev.nightStepIndex + 1 < prev.nightQueue.length ? { ...prev, nightResting: false, nightStepIndex: prev.nightStepIndex + 1 } : resolveNight({ ...prev, nightResting: false })));
      return;
    }
    if (game.phase === 'role_reveal') commitGame((prev) => startNight(prev, 1), { roleAck: {} });
    else if (game.phase === 'night') {
      const m = roomData?.remoteActions?.[currentNightStep] || {};
      advanceNight(isDeadRoleStep ? {} : buildPatchFromRemote(currentNightStep, m));
    } else if (game.phase === 'morning_report') proceedMorning();
    else if (game.phase === 'hunter_shoot') executeHunterShoot(null);
    else if (game.phase === 'day_discussion') startVoting();
    else if (game.phase === 'day_vote') evaluateVotes();
    else if (game.phase === 'day_defense') startVerdict();
    else if (game.phase === 'day_verdict') evaluateVerdict();
  }, [game, stepKey, nightResting, claimValidation.allClaimed, claimValidation.isValid, finalizePhysicalRoles, commitGame, resolveNight, startNight, roomData?.remoteActions, currentNightStep, isDeadRoleStep, advanceNight, buildPatchFromRemote, proceedMorning, executeHunterShoot, startVoting, evaluateVotes, startVerdict, evaluateVerdict]);

  // Timeout auto-advance (never auto-timeout role_claim)
  useEffect(() => {
    if (!engineOn || !game || !game.rules.autoMode || autoPaused || game.phase === 'game_over' || game.phase === 'role_claim' || autoCountdown > 0 || autoKey !== stepKey) return;
    if (lockRef.current === stepKey) return;
    skipStepNow();
  }, [engineOn, game, autoPaused, autoCountdown, autoKey, stepKey, skipStepNow]);

  // Early auto-advance when all required players submitted
  useEffect(() => {
    if (!engineOn || !game || !game.rules.autoMode || autoPaused || nightResting || lockRef.current === stepKey) return;
    let fn = null;
    let delayMs = 1300;
    if (game.phase === 'role_claim') {
      if (claimValidation.allClaimed && claimValidation.isValid) {
        fn = finalizePhysicalRoles;
        delayMs = 1500;
      }
    } else if (game.phase === 'role_reveal') {
      const ack = roomData?.roleAck || {};
      if (game.players.length && game.players.every((p) => ack[p.id])) fn = () => commitGame((prev) => startNight(prev, 1), { roleAck: {} });
    } else if (game.phase === 'night' && !isDeadRoleStep) {
      const act = roomData?.remoteActions?.[currentNightStep] || {};
      if (currentNightStep === 'wolves') {
        const livingNow = game.players.filter((p) => p.alive);
        const nonWolvesNow = livingNow.filter((p) => !huntsWithWolves(p));
        const maxTargets = game.wolvesDoubleBiteTonight ? 2 : 1;
        const requiredCount = Math.min(maxTargets, nonWolvesNow.length > 0 ? nonWolvesNow.length : Math.max(1, livingNow.length - 1));
        const ws = livingNow.filter((p) => huntsWithWolves(p));
        if (checkWolvesConsensus(ws, act, requiredCount).agreed) {
          fn = () => advanceNight(buildPatchFromRemote('wolves', act));
        }
      } else if (currentNightStep === 'lovers_meet') {
        if (game.lovers.length === 2 && game.lovers.every((id) => act[id])) fn = () => advanceNight();
      } else if (['cupid', 'doppelganger', 'guard', 'cursed_wolf', 'white_wolf', 'seer', 'witch', 'arsonist', 'serial_killer'].includes(currentNightStep)) {
        const actor = game.players.find((p) => p.alive && p.role === currentNightStep);
        if (actor && act[actor.id]) fn = () => advanceNight(buildPatchFromRemote(currentNightStep, act));
      }
    } else if (game.phase === 'hunter_shoot') {
      const ha = roomData?.hunterAction;
      if (ha && ha.hunterId === game.pendingHunters[0]) fn = () => executeHunterShoot(ha.skipped ? null : ha.targetId);
    } else if (game.phase === 'day_discussion') {
      const alive = game.players.filter((p) => p.alive);
      if (alive.length && alive.every((p) => roomData?.discussionReady?.[p.id])) fn = startVoting;
    } else if (game.phase === 'day_vote') {
      const alive = game.players.filter((p) => p.alive);
      if (alive.length && alive.every((p) => mergedVotes[p.id])) fn = evaluateVotes;
    } else if (game.phase === 'day_verdict') {
      const jurors = game.players.filter((p) => p.alive && p.id !== game.accusedId);
      if (jurors.length && jurors.every((p) => roomData?.verdictVotes?.[p.id])) fn = evaluateVerdict;
    }
    if (fn) {
      const t = setTimeout(() => {
        if (lockRef.current === stepKey) return;
        lockRef.current = stepKey;
        fn();
      }, delayMs);
      return () => clearTimeout(t);
    }
  }, [engineOn, game, autoPaused, nightResting, stepKey, currentNightStep, isDeadRoleStep, claimValidation.allClaimed, claimValidation.isValid, finalizePhysicalRoles, roomData?.roleAck, roomData?.remoteActions, roomData?.hunterAction, roomData?.discussionReady, roomData?.verdictVotes, mergedVotes, commitGame, startNight, advanceNight, buildPatchFromRemote, executeHunterShoot, startVoting, evaluateVotes, evaluateVerdict]);

  // Reset player local picks on step change
  useEffect(() => {
    setNightPick([]); setArsonMode('douse'); setWitchHeal(false); setWitchPoison(null); setSeerPeeked(false); setHunterPick(null);
    setClaimPick(null); setPeekingClaim(false);
  }, [game?.phase, game?.nightStepIndex, game?.nightNumber, activePlayerId]);

  const liveVoteCounts = useMemo(() => {
    if (game?.rules?.secretVoting) return {};
    const c = {};
    Object.values(mergedVotes).forEach((tid) => { if (tid && tid !== 'skip') c[tid] = (c[tid] || 0) + 1; });
    return c;
  }, [mergedVotes, game?.rules?.secretVoting]);

  const joinUrl = roomCode ? getJoinUrl(roomCode) : '';
  const bgCls = isNightVisual ? 'bg-[#07060d] text-slate-100' : 'bg-gradient-to-b from-[#1f1019] via-[#140c1c] to-[#090711] text-amber-50';

  // ==========================================================================
  // PLAYER MOBILE VIEW RENDERER
  // ==========================================================================

  const renderPlayerScreen = () => {
    if (reclaimMode && roomCode && roomData?.game?.players) {
      const activeReq = myReclaimReqId ? roomData?.reclaimRequests?.[myReclaimReqId] : null;
      const targetPlayer = roomData.game.players.find((p) => p.id === (activeReq?.targetPlayerId || reclaimTargetId));
      return (
        <div className="max-w-md mx-auto pt-3">
          <div className="rounded-3xl bg-gradient-to-b from-[#181128] to-[#0d0917] border border-amber-500/50 p-6 shadow-2xl space-y-4">
            <div className="text-center space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 text-xs font-black">
                🔑 Vào Lại Ghế Giữa Ván • #{roomCode}
              </div>
              <h2 className="text-xl font-black text-white">Chọn Đúng Tên Của Bạn</h2>
              <p className="text-xs text-slate-300">
                Ván đấu tại phòng <strong>#{roomCode}</strong> đang diễn ra. Chọn đúng tên của bạn bên dưới để gửi yêu cầu cho Quản trò duyệt vào lại đúng vai đang chơi.
              </p>
            </div>

            {joinError && (
              <p className="p-2.5 rounded-xl bg-red-950/70 border border-red-500/50 text-red-200 text-xs">{joinError}</p>
            )}

            {myReclaimReqId ? (
              <div className="p-5 rounded-2xl bg-purple-950/60 border border-amber-400/50 text-center space-y-3">
                <div className="text-4xl animate-pulse">{getAvatarMeta(targetPlayer?.avatar).icon}</div>
                <p className="text-sm font-black text-amber-200">
                  ⏳ Đang chờ Quản trò duyệt yêu cầu nhận lại ghế {targetPlayer?.name || ''}...
                </p>
                <p className="text-[11px] text-slate-400">Hãy báo Quản trò bấm nút Duyệt trên màn hình chính.</p>
                <button
                  type="button"
                  onClick={handleCancelReclaimRequest}
                  className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-slate-300 hover:text-red-300"
                >
                  Hủy yêu cầu
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2">
                  {roomData.game.players.map((p) => {
                    const selected = reclaimTargetId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setReclaimTargetId(p.id)}
                        className={`p-3 rounded-xl border text-left transition flex items-center justify-between gap-2 ${
                          selected
                            ? 'bg-amber-500 text-slate-950 border-amber-300 font-black'
                            : 'bg-slate-950/80 border-purple-500/30 text-white hover:border-amber-400/50'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-lg shrink-0">{getAvatarMeta(p.avatar).icon}</span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold truncate">{p.name}</p>
                            <p className={`text-[10px] ${selected ? 'text-slate-800' : p.alive ? 'text-emerald-400' : 'text-slate-500'}`}>
                              {p.alive ? 'Đang sống' : 'Đã chết'}
                            </p>
                          </div>
                        </div>
                        {selected && <Check className="w-4 h-4 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  disabled={!reclaimTargetId}
                  onClick={handleSendReclaimRequest}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 disabled:opacity-40 text-slate-950 font-black text-sm"
                >
                  🔑 Gửi yêu cầu nhận lại ghế
                </button>
                <button
                  type="button"
                  onClick={() => { setReclaimMode(false); setReclaimTargetId(null); setRoomCode(''); setRoomData(null); }}
                  className="w-full py-1.5 text-xs text-slate-400 hover:text-white"
                >
                  ← Quay lại nhập mã khác
                </button>
              </>
            )}
          </div>
        </div>
      );
    }

    if (!roomCode || (!activeLobbyPlayer && !activePlayer)) {
      return (
        <div className="max-w-md mx-auto pt-3">
          <div className="rounded-3xl bg-gradient-to-b from-[#181128] to-[#0d0917] border border-amber-500/40 p-6 shadow-2xl space-y-5">
            <div className="text-center space-y-1.5">
              <div className={`w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br ${getAvatarMeta(joinAvatar).bg} border-2 ${getAvatarMeta(joinAvatar).ring} flex items-center justify-center text-3xl`}>
                {getAvatarMeta(joinAvatar).icon}
              </div>
              <h2 className="text-2xl font-black text-amber-200">Vào Phòng Chơi</h2>
              <p className="text-xs text-slate-400">Chọn Avatar, nhập mã phòng và tên hiển thị.</p>
            </div>
            <div className="grid grid-cols-8 gap-1.5">
              {AVATARS.map((av) => (
                <button key={av.id} type="button" onClick={() => setJoinAvatar(av.id)} className={`h-9 rounded-xl bg-gradient-to-br ${av.bg} flex items-center justify-center text-lg border-2 ${joinAvatar === av.id ? 'border-amber-300 scale-110' : 'border-transparent opacity-65'}`}>
                  {av.icon}
                </button>
              ))}
            </div>
            <div className="space-y-3">
              <input type="text" maxLength={8} value={joinCode} onChange={(e) => setJoinCode(e.target.value.toUpperCase())} placeholder="MÃ PHÒNG (6 KÝ TỰ)" className="w-full bg-slate-950 border border-purple-500/40 rounded-xl px-4 py-3 text-center text-xl font-black tracking-widest text-amber-300 uppercase focus:outline-none focus:border-amber-400" />
              <input type="text" value={joinName} onChange={(e) => setJoinName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleJoinRoom()} placeholder="Tên của bạn..." className="w-full bg-slate-950 border border-purple-500/40 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-amber-400" />
            </div>
            {joinError && <p className="p-2.5 rounded-xl bg-red-950/70 border border-red-500/50 text-red-200 text-xs">{joinError}</p>}
            <button onClick={handleJoinRoom} className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 font-black text-sm flex items-center justify-center gap-2">
              <LogIn className="w-4 h-4" /> VÀO PHÒNG NGAY
            </button>
            <button
              type="button"
              onClick={handleJoinRoom}
              className="w-full py-2 rounded-xl bg-purple-950/60 border border-purple-500/35 text-amber-200 text-xs font-bold hover:bg-purple-900/60"
            >
              🔑 Bị văng giữa ván? Nhập mã phòng ở trên để vào lại ghế
            </button>
            <button onClick={() => setClientMode('landing')} className="w-full py-1.5 text-xs text-slate-400 hover:text-white">← Quay lại</button>
          </div>
        </div>
      );
    }

    if (!game || roomData?.status === 'lobby') {
      return (
        <div className="max-w-md mx-auto pt-4 rounded-3xl bg-[#161026] border border-purple-500/40 p-6 text-center space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 text-xs font-bold">
            <Wifi className="w-3.5 h-3.5" /> Đã vào phòng #{roomCode}
          </div>
          <div className="text-5xl">{getAvatarMeta(activeLobbyPlayer?.avatar).icon}</div>
          <h2 className="text-2xl font-black text-white">Chào <span className="text-amber-300">{activeLobbyPlayer?.name}</span>!</h2>
          <p className="text-xs text-slate-400">Chờ Chủ phòng bấm Bắt đầu. Bạn có thể mở <strong>Chat Nhóm</strong> ở góc dưới phải để trò chuyện!</p>
          <div className="flex flex-wrap justify-center gap-1.5 pt-2">
            {lobbyPlayers.map((lp) => (
              <span key={lp.id} className={`px-2.5 py-1 rounded-lg text-xs font-bold ${lp.id === activePlayerId ? 'bg-amber-500 text-slate-950' : 'bg-purple-950/60 text-slate-200'}`}>
                {getAvatarMeta(lp.avatar).icon} {lp.name}
              </span>
            ))}
          </div>
          {!simPlayerId && <button onClick={handleLeaveRoom} className="text-xs text-slate-500 hover:text-red-400 underline">Rời phòng</button>}
        </div>
      );
    }

    if (!activePlayer) return <div className="text-center p-6 text-red-300 text-sm">Bạn không có trong ván đấu này.</div>;

    const myRole = activePlayer?.role ? ROLES[activePlayer.role] : null;
    const isLover = game.lovers?.includes(activePlayer.id);
    const partner = isLover ? game.players.find((p) => game.lovers.includes(p.id) && p.id !== activePlayer.id) : null;
    const teammates = huntsWithWolves(activePlayer) ? game.players.filter((p) => huntsWithWolves(p) && p.id !== activePlayer.id) : [];
    const step = game.phase === 'night' ? game.nightQueue[game.nightStepIndex] : null;
    const isMyTurn = game.phase === 'night' && activePlayer.alive && ((step === 'wolves' && huntsWithWolves(activePlayer)) || (step === 'lovers_meet' && isLover) || step === activePlayer.role);
    const living = game.players.filter((p) => p.alive);
    const submitted = step ? roomData?.remoteActions?.[step]?.[activePlayer.id] : null;
    const acked = Boolean(roomData?.roleAck?.[activePlayer.id]);

    const submitNight = (sKey, payload) => {
      soundEngine.playClick();
      patchRoom({ [`remoteActions.${sKey}.${activePlayer.id}`]: { playerId: activePlayer.id, playerName: activePlayer.name, ...payload, updatedAt: Date.now() } });
    };

    return (
      <div className="max-w-md mx-auto space-y-4">
        {/* Top Player Bar */}
        <div className="rounded-2xl bg-[#130e20] border border-purple-500/30 p-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${getAvatarMeta(activePlayer.avatar).bg} flex items-center justify-center text-xl shrink-0`}>
              {activePlayer.alive ? getAvatarMeta(activePlayer.avatar).icon : '🪦'}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-black text-white truncate">{activePlayer.name} {!activePlayer.alive && '(Chết)'}</p>
              <p className="text-[11px] text-purple-300">Phòng #{roomCode}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button onClick={() => setNotebookOpen(true)} className="p-2.5 rounded-xl bg-purple-950 border border-purple-500/40 text-purple-200" title="Sổ tay">
              <BookOpen className="w-4 h-4" />
            </button>
            {game.phase !== 'role_claim' && myRole && (
              <button
                onMouseDown={() => setHoldingCard(true)} onMouseUp={() => setHoldingCard(false)} onMouseLeave={() => setHoldingCard(false)}
                onTouchStart={() => setHoldingCard(true)} onTouchEnd={() => setHoldingCard(false)}
                className="px-3 py-2.5 rounded-xl bg-amber-500/20 border border-amber-400/60 text-amber-200 text-xs font-black flex items-center gap-1 select-none"
              >
                <Fingerprint className="w-4 h-4 text-amber-400" /> {holdingCard ? 'Đang soi' : 'Giữ soi bài'}
              </button>
            )}
          </div>
        </div>

        {/* PHYSICAL CARD ROLE CLAIM */}
        {game.phase === 'role_claim' && (() => {
          const myClaim = roomData?.roleClaims?.[activePlayer.id] || null;
          const myClaimRole = myClaim ? ROLES[myClaim] : null;
          const deckRoles = Object.entries(game.expectedRoleCounts || {}).filter(([, c]) => c > 0);
          return (
            <div className="rounded-3xl bg-gradient-to-b from-[#1a112b] to-[#0d0917] border-2 border-amber-500/50 p-5 space-y-4 shadow-2xl">
              <div className="text-center space-y-1">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[11px] font-black">
                  🃏 Khai Báo Lá Bài Giấy • {claimValidation.claimedCount}/{claimValidation.totalPlayers} người
                </div>
                <h3 className="text-xl font-black text-amber-200">Bạn Bốc Được Lá Bài Nào?</h3>
                <p className="text-xs text-slate-300">
                  Hãy hé xem lá bài giấy trên tay rồi chọn đúng vai trò bên dưới. Giữ kín màn hình điện thoại!
                </p>
              </div>

              {claimValidation.allClaimed && !claimValidation.isValid && (
                <div className="p-3 rounded-2xl bg-red-950/85 border-2 border-amber-400/75 text-amber-200 text-xs font-bold text-center animate-pulse">
                  ⚠️ Số lượng vai mọi người khai báo CHƯA KHỚP với bộ bài ở Sảnh chờ! Hãy kiểm tra lại lá bài giấy trên tay và bấm &quot;Đổi lại vai&quot; nếu chọn nhầm.
                </div>
              )}

              {claimValidation.allClaimed && claimValidation.isValid && (
                <div className="p-3 rounded-2xl bg-emerald-950/80 border border-emerald-400/70 text-emerald-200 text-xs font-black text-center">
                  ✅ Đã khớp 100% với bộ bài! Đang khóa vai và bắt đầu Đêm 1...
                </div>
              )}

              {!myClaim ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    {deckRoles.map(([rid, cnt]) => {
                      const r = ROLES[rid];
                      if (!r) return null;
                      const picked = claimPick === rid;
                      return (
                        <button
                          key={rid}
                          type="button"
                          onClick={() => { soundEngine.playClick(); setClaimPick(rid); }}
                          className={`p-3 rounded-xl border text-left transition flex items-center justify-between gap-1.5 ${
                            picked ? 'bg-amber-500 border-amber-200 text-slate-950 shadow-lg scale-[1.02]' : `${r.bg} hover:brightness-110`
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-xl shrink-0">{r.icon}</span>
                            <span className={`text-xs font-black truncate ${picked ? 'text-slate-950' : r.color}`}>{r.name}</span>
                          </div>
                          <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-black shrink-0 ${picked ? 'bg-slate-950/20 text-slate-950' : 'bg-black/45 text-amber-300'}`}>
                            x{cnt}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    disabled={!claimPick}
                    onClick={() => {
                      soundEngine.playClick();
                      patchRoom({ [`roleClaims.${activePlayer.id}`]: claimPick });
                      setClaimPick(null);
                    }}
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 disabled:opacity-40 text-slate-950 font-black text-xs"
                  >
                    🔒 Xác nhận vai từ bài giấy
                  </button>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-slate-950/80 border border-emerald-500/45 text-center space-y-3">
                  <div className="text-4xl">{peekingClaim && myClaimRole ? myClaimRole.icon : '🔒'}</div>
                  {peekingClaim && myClaimRole ? (
                    <p className={`text-lg font-black ${myClaimRole.color}`}>{myClaimRole.name}</p>
                  ) : (
                    <p className="text-sm font-black text-emerald-300">✓ Bạn đã khai báo lá bài bí mật!</p>
                  )}
                  <p className="text-[11px] text-slate-400">
                    Đã khai báo: <strong className="text-amber-300">{claimValidation.claimedCount}/{claimValidation.totalPlayers}</strong> người
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <button
                      type="button"
                      onMouseDown={() => setPeekingClaim(true)} onMouseUp={() => setPeekingClaim(false)} onMouseLeave={() => setPeekingClaim(false)}
                      onTouchStart={() => setPeekingClaim(true)} onTouchEnd={() => setPeekingClaim(false)}
                      className="flex-1 py-2.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 text-xs font-black select-none"
                    >
                      👆 Giữ để xem lại vai vừa chọn
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setClaimPick(null);
                        setPeekingClaim(false);
                        patchRoom({ [`roleClaims.${activePlayer.id}`]: deleteField() });
                      }}
                      className="px-4 py-2.5 rounded-xl bg-purple-950 border border-purple-500/40 text-purple-200 text-xs font-bold hover:text-amber-300"
                    >
                      🔄 Đổi lại vai
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* Secret Card */}
        {myRole && (holdingCard || game.phase === 'role_reveal') && (
          <div className="rounded-3xl bg-gradient-to-b from-[#1a112b] to-[#0d0917] border-2 border-amber-400/70 p-5 text-center space-y-3 shadow-2xl">
            <div className="text-6xl">{myRole.icon}</div>
            <h3 className={`text-2xl font-black ${myRole.color}`}>{activePlayer.infected ? `${myRole.name} (Bị Nguyền)` : myRole.name}</h3>
            <p className="text-xs text-slate-300 bg-slate-950/70 p-3 rounded-xl">{myRole.fullDesc}</p>
            {teammates.length > 0 && <p className="p-2 rounded-xl bg-red-950/60 text-xs text-red-200">🐺 Đồng đội Sói: <strong>{teammates.map((w) => w.name).join(', ')}</strong></p>}
            {isLover && partner && <p className="p-2 rounded-xl bg-pink-950/60 text-xs text-pink-200">💘 Người yêu: <strong>{partner.name}</strong></p>}
            {game.phase === 'role_reveal' && (
              <button disabled={acked} onClick={() => patchRoom({ [`roleAck.${activePlayer.id}`]: true })} className={`w-full py-3.5 rounded-xl font-black text-sm ${acked ? 'bg-emerald-900/60 text-emerald-300' : 'bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950'}`}>
                {acked ? '✓ Đã hiểu vai! Chờ người khác...' : 'ĐÃ HIỂU VAI & SẴN SÀNG'}
              </button>
            )}
          </div>
        )}

        {/* Campfire Circle */}
        {game.phase !== 'role_reveal' && game.phase !== 'role_claim' && (
          <CampfireCircle
            players={game.players} phase={game.phase} nightNumber={game.nightNumber} dayNumber={game.dayNumber}
            morningDeaths={game.morningDeaths} accusedId={game.accusedId} voteCounts={liveVoteCounts}
            lovers={game.lovers} showLovers={isLover} notebook={notebook} compact
            onPlayerClick={(p) => { setNotebookTargetId(p.id); setNotebookOpen(true); }}
          />
        )}

        {/* HUNTER SHOOT */}
        {game.phase === 'hunter_shoot' && (() => {
          const hid = game.pendingHunters[0];
          const isMe = activePlayer.id === hid;
          const already = roomData?.hunterAction?.hunterId === hid;
          if (!isMe) return <div className="p-5 rounded-3xl bg-orange-950/60 border border-orange-500/50 text-center text-sm font-bold text-orange-200">🔫 Thợ săn đang ngắm bắn mục tiêu cuối cùng...</div>;
          return (
            <div className="rounded-3xl bg-gradient-to-b from-red-950 to-[#14070d] border-2 border-red-500 p-5 space-y-4">
              <div className="text-center"><div className="text-5xl animate-bounce">🔫</div><h3 className="text-lg font-black text-red-300">BẠN ĐÃ NGÃ XUỐNG! BẮN KÉO THEO!</h3></div>
              {already ? <p className="text-center text-xs text-emerald-300 font-bold">✓ Đã gửi phát súng!</p> : (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    {living.filter((t) => t.id !== activePlayer.id).map((t) => (
                      <button key={t.id} onClick={() => setHunterPick(t.id)} className={`p-3 rounded-xl border text-left text-xs font-bold flex justify-between ${hunterPick === t.id ? 'bg-red-600 border-amber-300 text-white' : 'bg-slate-950 border-red-500/30 text-slate-200'}`}>
                        <span>{getAvatarMeta(t.avatar).icon} {t.name}</span>{hunterPick === t.id && <Crosshair className="w-4 h-4" />}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <button disabled={!hunterPick} onClick={() => patchRoom({ hunterAction: { hunterId: activePlayer.id, targetId: hunterPick, skipped: false, updatedAt: Date.now() } })} className="flex-1 py-3.5 rounded-xl bg-red-600 disabled:opacity-40 text-white font-black text-xs">🔫 XÁC NHẬN BẮN</button>
                    <button onClick={() => patchRoom({ hunterAction: { hunterId: activePlayer.id, targetId: null, skipped: true, updatedAt: Date.now() } })} className="px-4 py-3.5 rounded-xl bg-slate-800 text-slate-200 font-bold text-xs">Không bắn</button>
                  </div>
                </>
              )}
            </div>
          );
        })()}

        {/* NIGHT PHASE */}
        {game.phase === 'night' && (
          <div className="rounded-3xl bg-[#110c1d] border border-purple-500/35 p-5 space-y-4">
            {game.nightResting ? (
              <div className="text-center py-4 space-y-1.5">
                <div className="text-3xl animate-pulse">⏳</div>
                <h3 className="text-base font-black text-amber-300">Đã xong lượt — Hãy nhắm mắt lại...</h3>
                <p className="text-xs text-slate-400">Chuẩn bị gọi vai trò tiếp theo.</p>
              </div>
            ) : (
              <>
                {step === 'wolves' && activePlayer.role === 'little_girl' && activePlayer.alive && (
                  <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-400/50 text-xs text-rose-200 text-center">👧 <strong>Bầy Sói đang thức dậy!</strong> Bạn có thể hé mắt quan sát ngoài đời thực!</div>
                )}
                {!isMyTurn ? (
                  <div className="text-center py-3 space-y-1">
                    <h3 className="text-base font-black text-purple-200">🌙 Đêm {game.nightNumber} đang diễn ra...</h3>
                    <p className="text-xs text-slate-400">{activePlayer.alive ? 'Hãy nhắm mắt giữ im lặng cho tới khi đến lượt vai của bạn.' : 'Bạn đã chết — có thể mở Chat Nghĩa Địa để trò chuyện.'}</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-400/50 text-center text-xs font-black text-amber-300">
                      ⚡ ĐẾN LƯỢT BẠN ({step === 'lovers_meet' ? 'Cặp Đôi' : myRole?.name || ''})
                    </div>

                    {step === 'lovers_meet' && (
                      <div className="text-center space-y-3">
                        <p className="text-xl font-black text-pink-300">💘 Người yêu: {partner?.name}</p>
                        <button disabled={Boolean(submitted)} onClick={() => submitNight('lovers_meet', { ack: true })} className="w-full py-3 rounded-xl bg-pink-600 disabled:bg-emerald-800 text-white font-black text-xs">{submitted ? '✓ Đã xác nhận' : 'XÁC NHẬN ĐÃ NHẬN MẶT'}</button>
                      </div>
                    )}

                    {['cupid', 'doppelganger', 'guard', 'wolves', 'serial_killer'].includes(step) && (() => {
                      const targetCandidates =
                        step === 'wolves'
                          ? (() => {
                              const nonWolves = living.filter((t) => !huntsWithWolves(t));
                              return nonWolves.length > 0 ? nonWolves : living.filter((t) => t.id !== activePlayer.id);
                            })()
                          : step === 'doppelganger' || step === 'serial_killer'
                          ? living.filter((t) => t.id !== activePlayer.id)
                          : living;
                      const max =
                        step === 'cupid'
                          ? Math.min(2, targetCandidates.length)
                          : step === 'wolves' && game.wolvesDoubleBiteTonight
                          ? Math.min(2, targetCandidates.length)
                          : Math.min(1, targetCandidates.length);
                      const wolfActionsMap = step === 'wolves' ? (roomData?.remoteActions?.wolves || {}) : {};
                      const aliveWolves = step === 'wolves' ? living.filter((p) => huntsWithWolves(p)) : [];
                      const wolfConsensus = step === 'wolves' ? checkWolvesConsensus(aliveWolves, wolfActionsMap, max) : null;
                      const myPickKey = [...nightPick].sort().join('|');
                      const toggle = (id) => setNightPick((p) => (p.includes(id) ? p.filter((x) => x !== id) : max === 1 ? [id] : p.length >= max ? [...p.slice(1), id] : [...p, id]));
                      return (
                        <div className="space-y-3">
                          {step === 'wolves' && (
                            <div className="space-y-2">
                              <div className="p-3 rounded-xl bg-red-950/50 border border-red-500/35 space-y-1.5">
                                <p className="text-[11px] font-black text-red-300 uppercase">🐺 Phối hợp bầy Sói ({aliveWolves.length - wolfConsensus.missingWolves.length}/{aliveWolves.length})</p>
                                {aliveWolves.map((w) => {
                                  const wAct = wolfActionsMap[w.id];
                                  const wTargets = wAct?.targets || [];
                                  const wKey = [...wTargets].sort().join('|');
                                  const targetNames = wTargets.map((id) => game.players.find((p) => p.id === id)?.name).filter(Boolean).join(', ');
                                  const canFollow = w.id !== activePlayer.id && wTargets.length === max && wKey !== myPickKey;
                                  return (
                                    <div key={w.id} className="flex items-center justify-between gap-2 text-[11px] bg-slate-950/60 px-2.5 py-1.5 rounded-lg">
                                      <span className="text-red-100 truncate">
                                        🐺 <strong>{w.name}{w.id === activePlayer.id ? ' (Bạn)' : ''}</strong>:{' '}
                                        {targetNames ? <strong className="text-amber-300">{targetNames}</strong> : <span className="text-slate-400 italic">Đang suy nghĩ...</span>}
                                      </span>
                                      {canFollow && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setNightPick(wTargets);
                                            submitNight('wolves', { targets: wTargets });
                                          }}
                                          className="px-2 py-1 rounded-md bg-amber-500 text-slate-950 font-black text-[10px] shrink-0 hover:brightness-110"
                                        >
                                          Chọn theo
                                        </button>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>

                              {wolfConsensus.agreed ? (
                                <div className="p-2.5 rounded-xl bg-emerald-950/75 border border-emerald-500/60 text-emerald-200 text-xs font-bold text-center">
                                  ✅ Cả bầy Sói đã thống nhất mục tiêu! Đang tự động chốt lượt...
                                </div>
                              ) : wolfConsensus.allVoted ? (
                                <div className="p-2.5 rounded-xl bg-red-950/85 border border-amber-400/70 text-amber-200 text-xs font-bold text-center animate-pulse">
                                  ⚠️ Bầy Sói đang chọn lệch mục tiêu! Hãy thống nhất cùng 1 nạn nhân (hoặc bấm &apos;Chọn theo&apos;) để chốt bước ngay.
                                </div>
                              ) : (
                                <div className="p-2 rounded-xl bg-purple-950/60 border border-purple-500/35 text-purple-200 text-[11px] font-semibold text-center">
                                  ⏳ Đang chờ đồng đội Sói còn lại xác nhận...
                                </div>
                              )}
                            </div>
                          )}
                          <div className="grid grid-cols-2 gap-2">
                            {targetCandidates.map((t) => {
                              const locked = step === 'guard' && t.id === game.lastProtectedId;
                              const picked = nightPick.includes(t.id);
                              return (
                                <button key={t.id} disabled={locked} onClick={() => toggle(t.id)} className={`p-3 rounded-xl border text-left text-xs font-bold flex justify-between ${locked ? 'bg-slate-900/40 border-slate-800 text-slate-600' : picked ? 'bg-amber-500 text-slate-950 border-amber-300' : 'bg-slate-950 border-purple-500/30 text-white'}`}>
                                  <span>{getAvatarMeta(t.avatar).icon} {t.name}</span>{locked && <Lock className="w-3.5 h-3.5" />}{picked && <Check className="w-4 h-4" />}
                                </button>
                              );
                            })}
                          </div>
                          <button disabled={nightPick.length !== max} onClick={() => submitNight(step, { targets: nightPick })} className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 disabled:opacity-40 text-slate-950 font-black text-xs">
                            {submitted ? '✓ Đã xác nhận (Bấm để đổi)' : `XÁC NHẬN (${nightPick.length}/${max})`}
                          </button>
                        </div>
                      );
                    })()}

                    {step === 'cursed_wolf' && (() => {
                      const v = game.players.find((p) => p.id === game.nightActions?.wolfTargets?.[0]);
                      return (
                        <div className="space-y-3 text-center">
                          <p className="text-xs text-rose-200">Nạn nhân bị cắn: <strong>{v ? v.name : 'Không có'}</strong></p>
                          <div className="flex gap-2">
                            <button disabled={!v} onClick={() => submitNight('cursed_wolf', { infect: true })} className="flex-1 py-3 rounded-xl bg-rose-700 disabled:opacity-40 text-white font-bold text-xs">🩸 Nguyền hóa Sói</button>
                            <button onClick={() => submitNight('cursed_wolf', { infect: false })} className="flex-1 py-3 rounded-xl bg-slate-800 text-slate-200 font-bold text-xs">Không dùng</button>
                          </div>
                        </div>
                      );
                    })()}

                    {step === 'white_wolf' && (
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-2">
                          {living.filter((p) => huntsWithWolves(p) && p.id !== activePlayer.id).map((t) => (
                            <button key={t.id} onClick={() => setNightPick([t.id])} className={`p-3 rounded-xl border text-xs font-bold ${nightPick[0] === t.id ? 'bg-red-600 text-white' : 'bg-slate-950 border-purple-500/30 text-white'}`}>{t.name}</button>
                          ))}
                        </div>
                        <div className="flex gap-2">
                          <button disabled={nightPick.length !== 1} onClick={() => submitNight('white_wolf', { targets: nightPick })} className="flex-1 py-3 rounded-xl bg-red-600 disabled:opacity-40 text-white font-bold text-xs">Ám sát Sói này</button>
                          <button onClick={() => submitNight('white_wolf', { targets: [] })} className="px-4 py-3 rounded-xl bg-slate-800 text-slate-200 font-bold text-xs">Bỏ qua</button>
                        </div>
                      </div>
                    )}

                    {step === 'seer' && (
                      !seerPeeked ? (
                        <div className="space-y-3">
                          <div className="grid grid-cols-2 gap-2">
                            {living.filter((t) => t.id !== activePlayer.id).map((t) => (
                              <button key={t.id} onClick={() => setNightPick([t.id])} className={`p-3 rounded-xl border text-xs font-bold ${nightPick[0] === t.id ? 'bg-purple-700 text-white' : 'bg-slate-950 border-purple-500/30 text-white'}`}>{t.name}</button>
                            ))}
                          </div>
                          <button disabled={nightPick.length !== 1} onClick={() => setSeerPeeked(true)} className="w-full py-3 rounded-xl bg-purple-600 disabled:opacity-40 text-white font-bold text-xs">🔮 Soi người chơi này</button>
                        </div>
                      ) : (() => {
                        const t = game.players.find((p) => p.id === nightPick[0]);
                        const isW = t ? huntsWithWolves(t) : false;
                        return (
                          <div className={`p-4 rounded-2xl border-2 text-center space-y-3 ${isW ? 'bg-red-950/80 border-red-500' : 'bg-emerald-950/80 border-emerald-500'}`}>
                            <p className="text-xs text-slate-300">Kết quả soi <strong>{t?.name}</strong>:</p>
                            <p className={`text-2xl font-black ${isW ? 'text-red-400' : 'text-emerald-300'}`}>
                              {game.rules.seerRevealsExactRole ? `${ROLES[t?.role]?.icon || ''} ${ROLES[t?.role]?.name || ''}` : isW ? '🐺 PHE MA SÓI' : '🛡️ KHÔNG PHẢI SÓI'}
                            </p>
                            <button disabled={Boolean(submitted)} onClick={() => submitNight('seer', { targets: nightPick })} className="w-full py-3 rounded-xl bg-slate-950 border border-white/25 text-white font-black text-xs">{submitted ? '✓ Đã xong!' : 'ĐÃ XEM XONG'}</button>
                          </div>
                        );
                      })()
                    )}

                    {step === 'witch' && (() => {
                      const v = game.players.find((p) => p.id === game.nightActions?.wolfTargets?.[0]);
                      return (
                        <div className="space-y-3">
                          {!game.witchHealUsed && v && (
                            <button onClick={() => setWitchHeal((h) => !h)} className={`w-full p-3 rounded-xl border text-xs font-bold ${witchHeal ? 'bg-emerald-600 text-white' : 'bg-slate-950 border-emerald-500/40 text-emerald-300'}`}>
                              {witchHeal ? `✓ Đã chọn cứu ${v.name}` : `💚 Dùng bình cứu ${v.name}`}
                            </button>
                          )}
                          {!game.witchPoisonUsed && (
                            <div className="grid grid-cols-2 gap-1.5">
                              {living.filter((t) => t.id !== activePlayer.id).map((t) => (
                                <button key={t.id} onClick={() => setWitchPoison((p) => (p === t.id ? null : t.id))} className={`p-2.5 rounded-xl border text-xs font-bold text-left ${witchPoison === t.id ? 'bg-purple-700 text-white' : 'bg-slate-950 border-purple-500/20 text-slate-300'}`}>☠️ {t.name}</button>
                              ))}
                            </div>
                          )}
                          <button onClick={() => submitNight('witch', { useHeal: witchHeal, poisonTarget: witchPoison })} className="w-full py-3 rounded-xl bg-emerald-600 text-white font-black text-xs">{submitted ? '✓ Đã gửi!' : 'HOÀN TẤT LƯỢT PHÙ THỦY'}</button>
                        </div>
                      );
                    })()}

                    {step === 'arsonist' && (
                      <div className="space-y-3">
                        <div className="flex rounded-xl bg-slate-950 p-1 border border-orange-500/30">
                          <button onClick={() => setArsonMode('douse')} className={`flex-1 py-2 rounded-lg text-xs font-bold ${arsonMode === 'douse' ? 'bg-orange-600 text-white' : 'text-slate-400'}`}>🛢️ Tẩm xăng</button>
                          <button onClick={() => setArsonMode('ignite')} className={`flex-1 py-2 rounded-lg text-xs font-bold ${arsonMode === 'ignite' ? 'bg-red-600 text-white' : 'text-slate-400'}`}>🔥 Châm lửa ({living.filter((p) => p.doused).length})</button>
                        </div>
                        {arsonMode === 'douse' ? (
                          <>
                            <div className="grid grid-cols-2 gap-2">
                              {living.filter((t) => t.id !== activePlayer.id).map((t) => (
                                <button key={t.id} onClick={() => setNightPick([t.id])} className={`p-3 rounded-xl border text-xs font-bold flex justify-between ${nightPick[0] === t.id ? 'bg-orange-600 text-white' : 'bg-slate-950 border-orange-500/25 text-white'}`}>
                                  <span>{t.name}</span>{t.doused && <span>🛢️</span>}
                                </button>
                              ))}
                            </div>
                            <button disabled={nightPick.length !== 1} onClick={() => submitNight('arsonist', { arsonMode: 'douse', targets: nightPick })} className="w-full py-3 rounded-xl bg-orange-600 disabled:opacity-40 text-white font-bold text-xs">Xác nhận tẩm xăng</button>
                          </>
                        ) : (
                          <button onClick={() => submitNight('arsonist', { arsonMode: 'ignite', targets: [] })} className="w-full py-3.5 rounded-xl bg-red-600 text-white font-black text-xs">🔥 KÍCH NỔ CHÂM LỬA!</button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* DAY DISCUSSION */}
        {game.phase === 'day_discussion' && (
          <div className="rounded-3xl bg-[#161024] border border-amber-500/40 p-5 text-center space-y-3">
            <h3 className="text-base font-black text-amber-200">☀️ Thảo Luận Ngày {game.dayNumber}</h3>
            {game.lastHunterBanner && <p className="p-2.5 rounded-xl bg-red-950/60 text-xs text-red-200 font-bold">{game.lastHunterBanner}</p>}
            {activePlayer.alive && (
              <button disabled={Boolean(roomData?.discussionReady?.[activePlayer.id])} onClick={() => patchRoom({ [`discussionReady.${activePlayer.id}`]: true })} className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 disabled:bg-emerald-900 disabled:text-emerald-300 text-slate-950 font-black text-xs">
                {roomData?.discussionReady?.[activePlayer.id] ? '✓ Đã sẵn sàng bỏ phiếu!' : '✅ SẴN SÀNG BỎ PHIẾU'}
              </button>
            )}
          </div>
        )}

        {/* DAY VOTE */}
        {game.phase === 'day_vote' && activePlayer.alive && (() => {
          const myVote = roomData?.votes?.[activePlayer.id];
          return (
            <div className="rounded-3xl bg-[#161024] border border-amber-500/40 p-5 space-y-3">
              <h3 className="text-base font-black text-amber-300 text-center">⚖️ Bỏ Phiếu Treo Cổ</h3>
              <div className="grid grid-cols-2 gap-2">
                {(roomData?.runoffIds ? living.filter((t) => roomData.runoffIds.includes(t.id)) : living).map((t) => (
                  <button key={t.id} onClick={() => patchRoom({ [`votes.${activePlayer.id}`]: t.id })} className={`p-3 rounded-xl border text-left text-xs font-bold flex justify-between ${myVote === t.id ? 'bg-red-600 border-red-300 text-white' : 'bg-slate-950 border-purple-500/30 text-slate-200'}`}>
                    <span>{getAvatarMeta(t.avatar).icon} {t.name}</span>{myVote === t.id && <Check className="w-4 h-4" />}
                  </button>
                ))}
              </div>
              <button onClick={() => patchRoom({ [`votes.${activePlayer.id}`]: 'skip' })} className={`w-full py-2.5 rounded-xl border text-xs font-bold ${myVote === 'skip' ? 'bg-slate-600 text-white' : 'bg-slate-950 border-slate-800 text-slate-400'}`}>Bỏ phiếu trắng</button>
            </div>
          );
        })()}

        {/* AGROU DEFENSE & VERDICT */}
        {game.phase === 'day_defense' && (
          <div className="rounded-3xl bg-red-950/70 border-2 border-red-500/70 p-5 text-center space-y-1">
            <h3 className="text-lg font-black text-red-300">🎙️ {activePlayer.id === game.accusedId ? 'ĐẾN LƯỢT BẠN BIỆN HỘ!' : `${game.players.find((p) => p.id === game.accusedId)?.name} ĐANG BIỆN HỘ!`}</h3>
            <p className="text-xs text-slate-200">Lắng nghe lời thanh minh cuối cùng trước khi phán quyết.</p>
          </div>
        )}

        {game.phase === 'day_verdict' && (() => {
          const mv = roomData?.verdictVotes?.[activePlayer.id];
          return (
            <div className="rounded-3xl bg-[#24101a] border-2 border-amber-500/60 p-5 text-center space-y-3">
              <h3 className="text-lg font-black text-amber-300">⚖️ PHÁN QUYẾT: {game.players.find((p) => p.id === game.accusedId)?.name}</h3>
              {activePlayer.id === game.accusedId || !activePlayer.alive ? (
                <p className="text-xs text-slate-300">Cả làng đang bỏ phiếu phán quyết...</p>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <button onClick={() => patchRoom({ [`verdictVotes.${activePlayer.id}`]: 'guilty' })} className={`py-4 rounded-2xl border-2 font-black text-sm ${mv === 'guilty' ? 'bg-red-600 border-amber-300 text-white' : 'bg-red-950/60 border-red-500/50 text-red-200'}`}>⚖️ TREO CỔ</button>
                  <button onClick={() => patchRoom({ [`verdictVotes.${activePlayer.id}`]: 'innocent' })} className={`py-4 rounded-2xl border-2 font-black text-sm ${mv === 'innocent' ? 'bg-emerald-600 border-amber-300 text-white' : 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'}`}>🕊️ THA THỨ</button>
                </div>
              )}
            </div>
          );
        })()}

        {['morning_report', 'game_over'].includes(game.phase) && (
          <div className="rounded-3xl bg-[#140e21] border border-purple-500/30 p-5 text-center space-y-2">
            {game.phase === 'game_over' && game.victory ? (
              <><Award className="w-12 h-12 text-amber-400 mx-auto" /><h3 className="text-xl font-black text-amber-300">{game.victory.title}</h3><p className="text-xs text-slate-300">{game.victory.desc}</p></>
            ) : (
              <><Sun className="w-10 h-10 text-amber-400 mx-auto" /><h3 className="text-base font-black text-amber-200">Bình Minh Ngày {game.dayNumber}</h3><p className="text-xs text-slate-300">{getScript(game)}</p></>
            )}
          </div>
        )}
      </div>
    );
  };

  // ==========================================================================
  // MAIN RENDER
  // ==========================================================================

  return (
    <div className={`min-h-screen w-full relative overflow-x-hidden transition-colors duration-1000 font-sans ${bgCls}`}>
      {/* HEADER */}
      <header className="sticky top-0 z-30 backdrop-blur-md bg-[#0b0914]/90 border-b border-amber-500/20 px-3 sm:px-6 py-3">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <button onClick={() => simPlayerId && setSimPlayerId(null)} className="w-9 h-9 rounded-xl bg-gradient-to-br from-red-700 to-purple-900 border border-amber-400/50 flex items-center justify-center">
              {isNightVisual ? <Moon className="w-5 h-5 text-amber-300" /> : <Flame className="w-5 h-5 text-amber-300" />}
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-400 to-red-400">MA SÓI – GAME MASTER</h1>
                {roomCode && <span className="px-2 py-0.5 rounded-md bg-purple-950 border border-amber-400/40 text-amber-300 font-mono text-xs font-black">#{roomCode}</span>}
              </div>
              <p className="text-[11px] text-purple-300/80">Bàn Tròn Lửa Trại • Agrou Style • Auto-GM</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {canUseChat && (
              <button onClick={() => { setChatOpen(true); setLastReadTs(Date.now()); }} className="relative px-2.5 py-2 rounded-lg bg-purple-900/70 border border-amber-400/50 text-amber-200 text-xs font-bold flex items-center gap-1">
                <MessageSquare className="w-4 h-4 text-amber-300" /><span className="hidden sm:inline">Chat</span>
                {unreadCount > 0 && <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-black flex items-center justify-center">{unreadCount}</span>}
              </button>
            )}
            {isHostView && roomCode && (
              <button onClick={() => setShowQrModal(true)} className="px-2.5 py-2 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-200 text-xs font-bold flex items-center gap-1">
                <QrCode className="w-4 h-4 text-amber-400" /><span className="hidden sm:inline">Mã QR</span>
              </button>
            )}
            <button onClick={toggleWakeLock} className={`px-2 py-2 rounded-lg border text-xs font-bold flex items-center gap-1 ${wakeLockActive ? 'bg-amber-500/25 border-amber-400 text-amber-200' : 'bg-slate-900/60 border-slate-700 text-slate-400'}`} title="Giữ sáng màn hình">
              <SunMedium className="w-4 h-4" /><span className="hidden lg:inline">Giữ sáng</span>
            </button>
            <button onClick={() => setAmbientEnabled((a) => !a)} className={`p-2 rounded-lg border ${ambientEnabled ? 'bg-orange-900/60 border-orange-400/50 text-amber-300' : 'bg-slate-900/60 border-slate-700 text-slate-500'}`} title="Âm thanh môi trường"><Music className="w-4 h-4" /></button>
            <button onClick={() => setSfxEnabled((s) => !s)} className={`p-2 rounded-lg border ${sfxEnabled ? 'bg-purple-900/50 border-purple-500/40 text-amber-300' : 'bg-slate-900/60 border-slate-700 text-slate-500'}`} title="Hiệu ứng SFX">{sfxEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}</button>
            {isHostView && (
              <>
                <button onClick={() => setVoiceEnabled((v) => !v)} className={`p-2 rounded-lg border ${voiceEnabled ? 'bg-purple-900/50 border-purple-500/40 text-amber-300' : 'bg-slate-900/60 border-slate-700 text-slate-500'}`} title="Giọng đọc tiếng Việt">{voiceEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}</button>
                {!isHostPlaying && (
                  <button onClick={() => setRules((r) => ({ ...r, tabletopMode: !r.tabletopMode }))} className={`px-2.5 py-2 rounded-lg border text-xs font-bold flex items-center gap-1 ${rules.tabletopMode ? 'bg-emerald-700 border-emerald-400 text-white' : 'bg-slate-900/60 border-slate-700 text-slate-300'}`} title="Chế độ Giữa bàn chống lộ bài">
                    <Monitor className="w-4 h-4" /><span className="hidden sm:inline">{rules.tabletopMode ? 'Giữa bàn: BẬT' : 'Giữa bàn'}</span>
                  </button>
                )}
                {game && (
                  <button
                    onClick={openGmPanel}
                    className="px-2.5 py-2 rounded-lg bg-red-900/80 border border-amber-500/40 text-amber-200 text-xs font-bold flex items-center gap-1"
                  >
                    <ShieldAlert className="w-4 h-4 text-amber-400" /><span className="hidden sm:inline">Quản Trò</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Auto-GM Progress Bar */}
        {isHostView && game && game.phase !== 'game_over' && (
          <div className="max-w-5xl mx-auto mt-2.5 pt-2.5 border-t border-purple-500/20 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-1 min-w-[180px]">
              <span className="px-2.5 py-1 rounded-lg text-[11px] font-black bg-amber-500 text-slate-950 flex items-center gap-1"><Zap className="w-3.5 h-3.5" /> {game.rules.autoMode ? 'Auto-GM' : 'Thủ công'}</span>
              {game.rules.autoMode && game.phase !== 'role_claim' && (
                <div className="flex-1 flex items-center gap-2">
                  <div className="flex-1 h-2 rounded-full bg-slate-900 overflow-hidden">
                    <div className={`h-full transition-all duration-1000 ${nightResting ? 'bg-indigo-400' : 'bg-gradient-to-r from-amber-500 to-red-500'}`} style={{ width: `${Math.min(100, (autoCountdown / Math.max(1, autoTotal)) * 100)}%` }} />
                  </div>
                  <span className="text-xs font-mono font-black text-amber-300 w-9 text-right">{autoCountdown}s</span>
                </div>
              )}
              {game.phase === 'role_claim' && (
                <span className="text-xs font-bold text-amber-200">
                  🃏 Đang chờ khai báo bài giấy: {claimValidation.claimedCount}/{claimValidation.totalPlayers}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              {game.rules.autoMode && game.phase !== 'role_claim' && (
                <button onClick={() => setAutoPaused((p) => !p)} className="px-2.5 py-1 rounded-lg bg-purple-950 border border-purple-500/40 text-xs font-bold text-purple-200 flex items-center gap-1">
                  {autoPaused ? <Play className="w-3.5 h-3.5 text-emerald-400" /> : <Pause className="w-3.5 h-3.5 text-amber-300" />}
                  {autoPaused ? 'Tiếp tục' : 'Tạm dừng'}
                </button>
              )}
              <button
                disabled={game.phase === 'role_claim' && !(claimValidation.allClaimed && claimValidation.isValid)}
                onClick={skipStepNow}
                className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/40 text-xs font-bold text-amber-200 flex items-center gap-1 disabled:opacity-35 disabled:cursor-not-allowed"
              >
                <SkipForward className="w-3.5 h-3.5" /> Qua bước
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="relative z-10 max-w-5xl mx-auto px-3 sm:px-6 py-5 pb-28">
        {isHostView && pendingReclaims.length > 0 && (
          <div className="mb-4 space-y-2">
            {pendingReclaims.map((req) => (
              <div
                key={req.requestId}
                className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-950/90 via-emerald-950/80 to-purple-950/90 border-2 border-amber-400/80 shadow-xl flex flex-wrap items-center justify-between gap-3"
              >
                <p className="text-xs sm:text-sm font-bold text-amber-100">
                  🔑 Yêu cầu vào lại ghế giữa ván: <span className="text-base">{getAvatarMeta(req.targetAvatar).icon}</span>{' '}
                  <strong className="text-amber-300">{req.targetPlayerName}</strong> muốn nhận lại máy.
                </p>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleApproveReclaim(req)}
                    className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs"
                  >
                    ✅ Duyệt vào lại
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRejectReclaim(req)}
                    className="px-3 py-2 rounded-xl bg-red-950/90 border border-red-500/60 text-red-200 font-bold text-xs hover:bg-red-900"
                  >
                    ❌ Từ chối
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {simPlayerId && (
          <div className="mb-4 p-3 rounded-2xl bg-amber-500/20 border border-amber-400/60 flex items-center justify-between gap-2">
            <span className="text-xs text-amber-200 font-bold">📱 Đang xem màn hình của: <strong>{(game?.players || lobbyPlayers).find((p) => p.id === simPlayerId)?.name}</strong></span>
            <button onClick={() => setSimPlayerId(null)} className="px-3 py-1.5 rounded-xl bg-slate-950 text-amber-300 text-xs font-black">{hostPlayerId ? '← Về máy của tôi' : '← Về Quản trò'}</button>
          </div>
        )}

        {/* HOST-AS-PLAYER BAR */}
        {isHostPlaying && game && game.phase !== 'game_over' && (
          <div className="mb-4 p-3 rounded-2xl bg-gradient-to-r from-emerald-950/70 via-teal-950/50 to-purple-950/60 border border-emerald-400/50 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-emerald-200 min-w-0 flex-1">
              🎮 Bạn vừa làm Quản trò vừa chơi{activePlayer ? <> (<span className="text-amber-300">{activePlayer.name}</span>)</> : null}. Loa Quản trò vẫn tự động chạy ngầm trên máy này.
            </p>
            <button onClick={openGmPanel} className="px-3 py-2 rounded-xl bg-red-900/80 border border-amber-500/50 text-amber-200 text-xs font-black flex items-center gap-1.5 shrink-0">
              <ShieldAlert className="w-4 h-4 text-amber-400" /> Bảng Quản Trò
              {game.players.filter((p) => !p.isRemote).length > 0 && (
                <span className="px-1.5 py-0.5 rounded-md bg-amber-500 text-slate-950 text-[10px]">{game.players.filter((p) => !p.isRemote).length} máy chung</span>
              )}
            </button>
          </div>
        )}

        {/* LANDING */}
        {clientMode === 'landing' && !simPlayerId && (
          <div className="max-w-3xl mx-auto pt-4 sm:pt-8 space-y-6">
            {savedSession && (
              <div className="p-4 rounded-2xl bg-emerald-950/70 border border-emerald-500/50 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-emerald-200">🔄 Phát hiện phiên chơi trước tại phòng <strong>#{savedSession.roomCode}</strong> ({savedSession.mode === 'host' ? 'Quản trò' : savedSession.playerName}).</p>
                <div className="flex gap-2">
                  <button onClick={handleResumeSession} className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 text-xs font-black">Vào lại ngay</button>
                  <button onClick={() => { localStorage.removeItem(SESSION_KEY); setSavedSession(null); }} className="px-3 py-2 rounded-xl bg-slate-900 text-slate-400 text-xs">Bỏ qua</button>
                </div>
              </div>
            )}

            <div className="text-center space-y-3">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-purple-950 border border-amber-500/40 text-amber-300 text-xs font-bold">
                <Flame className="w-3.5 h-3.5 text-orange-400" /> Bàn Tròn Lửa Trại • Agrou Style • Đa Thiết Bị QR
              </div>
              <h2 className="text-3xl sm:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-b from-amber-100 via-amber-300 to-red-500">MA SÓI – GAME MASTER</h2>
              <p className="text-sm text-slate-300 max-w-xl mx-auto">Quản trò tự động bằng giọng nói tiếng Việt, 16 vai trò 3 phe, Chat Nhóm & Chat Phe bí mật, Biện hộ & Phán quyết kiểu Agrou.</p>
            </div>

            {setupError && (
              <div className="p-3.5 rounded-2xl bg-red-950/80 border border-red-500/60 text-red-200 text-xs flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                  <span>{setupError}</span>
                </div>
                <button type="button" onClick={() => setSetupError('')} className="p-1 text-red-300 hover:text-white shrink-0">
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button disabled={!authReady} onClick={createNewHostRoom} className="p-6 rounded-3xl bg-gradient-to-br from-red-950/90 to-[#110a1a] border-2 border-amber-500/50 hover:border-amber-300 text-left space-y-3 shadow-xl disabled:opacity-50">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center"><Crown className="w-6 h-6 text-amber-300" /></div>
                <h3 className="text-xl font-black text-amber-200">Tạo Phòng (Quản Trò)</h3>
                <p className="text-xs text-slate-300">Tạo mã QR mời bạn bè, xếp ghế vòng tròn, chọn 16 vai 3 phe và bật loa Quản trò tự động.</p>
              </button>
              <button onClick={() => { setSetupError(''); setClientMode('player'); }} className="p-6 rounded-3xl bg-gradient-to-br from-purple-950/80 to-[#0d0a18] border-2 border-purple-500/40 hover:border-purple-300 text-left space-y-3 shadow-xl">
                <div className="w-12 h-12 rounded-2xl bg-purple-500/20 border border-purple-400/50 flex items-center justify-center"><LogIn className="w-6 h-6 text-purple-300" /></div>
                <h3 className="text-xl font-black text-purple-200">Vào Phòng (Người Chơi)</h3>
                <p className="text-xs text-slate-300">Nhập mã phòng 6 ký tự, chọn Avatar, soi bài bí mật, chat phe và bỏ phiếu trực tiếp.</p>
              </button>
            </div>
          </div>
        )}

        {/* PLAYER VIEW OR SIMULATOR */}
        {(clientMode === 'player' || simPlayerId || (isHostPlaying && game && game.phase !== 'game_over')) && renderPlayerScreen()}

        {/* HOST LOBBY */}
        {isHostView && !game && (
          <LobbyView
            roomCode={roomCode} joinUrl={joinUrl} syncStatus={syncStatus} copiedLink={copiedLink}
            onCopyLink={() => { navigator.clipboard?.writeText(joinUrl); setCopiedLink(true); setTimeout(() => setCopiedLink(false), 2000); }}
            onRefreshCode={() => setConfirmModal({ title: 'Tạo mã phòng mới?', message: 'Người chơi đã vào phòng hiện tại sẽ phải vào lại bằng mã mới.', onConfirm: () => { setConfirmModal(null); createNewHostRoom(); } })} onLeaveRoom={handleLeaveRoom}
            lobbyPlayers={lobbyPlayers} offlineName={offlineName} setOfflineName={setOfflineName}
            onAddOffline={handleAddOffline} onLoadSample8={handleLoadSample8}
            onCycleAvatar={handleCycleAvatar} onRenamePlayer={handleRenamePlayer}
            onMoveSeat={handleMoveSeat} onPreviewPhone={setSimPlayerId} onRemovePlayer={handleRemovePlayer}
            hostPlayerId={hostPlayerId} hostJoinName={hostJoinName} setHostJoinName={setHostJoinName}
            onHostJoinAsPlayer={handleHostJoinAsPlayer} onHostClaimSeat={handleHostClaimSeat} onHostLeaveSeat={handleHostLeaveSeat}
            roleCounts={roleCounts} totalRolesSelected={totalRolesSelected}
            onApplyPreset={handleApplyPreset} onAutoSuggest={() => setRoleCounts(suggestRolesForCount(lobbyPlayers.length))}
            onRoleChange={handleRoleChange} rules={rules} setRules={setRules}
            setupError={setupError} onStartGame={handleStartGame}
          />
        )}

        {/* HOST ACTIVE GAME (PURE HOST ONLY) */}
        {isPureHostView && game && game.phase !== 'game_over' && (
          <div className="space-y-5">
            {game.phase !== 'role_reveal' && game.phase !== 'role_claim' && (
              <CampfireCircle
                players={game.players} phase={game.phase} nightNumber={game.nightNumber} dayNumber={game.dayNumber}
                morningDeaths={game.morningDeaths} accusedId={game.accusedId} voteCounts={liveVoteCounts}
                lovers={game.lovers} showLovers={!rules.tabletopMode}
              />
            )}

            {game.phase === 'role_claim' && (() => {
              const claims = roomData?.roleClaims || {};
              return (
                <div className="rounded-3xl bg-[#161026] border border-amber-500/40 p-6 space-y-4 shadow-2xl">
                  <div className="text-center space-y-1.5">
                    <h2 className="text-2xl font-black text-amber-300">
                      🃏 Khai Báo Lá Bài Giấy ({claimValidation.claimedCount}/{claimValidation.totalPlayers} người)
                    </h2>
                    <p className="text-xs text-slate-300">
                      Mọi người xem lá bài giấy trên tay rồi tự chọn vai trên điện thoại. Hệ thống đối chiếu kín đáo, tuyệt đối không lộ vai.
                    </p>
                  </div>

                  {claimValidation.allClaimed && !claimValidation.isValid && (
                    <div className="p-4 rounded-2xl bg-red-950/80 border-2 border-amber-400/75 text-center space-y-3">
                      <p className="text-xs sm:text-sm font-black text-amber-200">
                        ⚠️ Số lượng vai mọi người khai báo CHƯA KHỚP với bộ bài ở Sảnh chờ! Mọi người hãy kiểm tra lại lá bài giấy trên tay và bấm &quot;Đổi lại vai&quot; nếu chọn nhầm.
                      </p>
                      <button
                        type="button"
                        onClick={() => { soundEngine.playClick(); patchRoom({ roleClaims: {} }); }}
                        className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-black text-xs"
                      >
                        🔄 Xóa toàn bộ để mọi người chọn lại
                      </button>
                    </div>
                  )}

                  {claimValidation.allClaimed && claimValidation.isValid && (
                    <div className="p-4 rounded-2xl bg-emerald-950/80 border border-emerald-400/70 text-center space-y-3">
                      <p className="text-sm font-black text-emerald-200">
                        ✅ Bộ bài đã khớp 100%! Đang khóa vai và bắt đầu Đêm 1...
                      </p>
                      <button
                        type="button"
                        onClick={finalizePhysicalRoles}
                        className="px-6 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs"
                      >
                        🔒 Khóa vai &amp; Vào Đêm 1
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {game.players.map((p) => {
                      const hasClaimed = Boolean(claims[p.id]);
                      return (
                        <div key={p.id} className={`p-3 rounded-2xl border flex items-center justify-between gap-2 ${hasClaimed ? 'bg-emerald-950/40 border-emerald-500/50' : 'bg-slate-950/70 border-purple-500/30'}`}>
                          <div className="min-w-0">
                            <p className="font-bold text-sm text-white truncate">{getAvatarMeta(p.avatar).icon} {p.name}</p>
                            <p className={`text-[11px] font-bold ${hasClaimed ? 'text-emerald-300' : 'text-slate-400'}`}>
                              {hasClaimed ? '✓ Đã khai báo' : '⏳ Đang chọn'}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSimPlayerId(p.id)}
                            className="px-3 py-1.5 rounded-xl bg-purple-800/70 hover:bg-purple-700 text-xs font-bold text-white flex items-center gap-1 shrink-0"
                          >
                            📱 Mở khai báo
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {game.phase === 'role_reveal' && (() => {
              const ack = roomData?.roleAck || {};
              return (
                <div className="rounded-3xl bg-[#161026] border border-amber-500/40 p-6 space-y-4">
                  <h2 className="text-2xl font-black text-amber-300 text-center">Phát Bài Bí Mật ({game.players.filter((p) => ack[p.id]).length}/{game.players.length})</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {game.players.map((p) => (
                      <div key={p.id} className={`p-3 rounded-2xl border flex items-center justify-between ${ack[p.id] ? 'bg-emerald-950/40 border-emerald-500/50' : 'bg-slate-950/70 border-purple-500/30'}`}>
                        <span className="font-bold text-sm text-white">{getAvatarMeta(p.avatar).icon} {p.name}</span>
                        <button onClick={() => setSimPlayerId(p.id)} className="px-3 py-1.5 rounded-xl bg-purple-800/70 text-xs font-bold text-white flex items-center gap-1"><Eye className="w-3.5 h-3.5" /> Mở thẻ</button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            {game.phase === 'night' && (
              <div className="rounded-2xl bg-[#120e1e] border border-amber-500/35 p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] uppercase font-bold text-amber-400">Đêm {game.nightNumber} • {nightResting ? 'Nghỉ chuyển bước' : `Bước ${game.nightStepIndex + 1}/${game.nightQueue.length}`}</p>
                    <p className="mt-1 text-sm italic text-amber-100">“{nightResting ? 'Đã xong lượt. Hãy nhắm mắt lại...' : getScript(game)}”</p>
                  </div>
                  <button onClick={() => speakVietnamese(getScript(game), true)} className="p-2.5 rounded-xl bg-purple-800/60 text-amber-200"><Volume2 className="w-4 h-4" /></button>
                </div>
                {rules.tabletopMode ? (
                  <p className="text-xs text-emerald-300 pt-2 border-t border-emerald-500/20">🖥️ Chế độ <strong>Giữa bàn</strong> đang BẬT — ẩn toàn bộ tín hiệu bí mật.</p>
                ) : (
                  !nightResting && !isDeadRoleStep && (() => {
                    const stepAct = roomData?.remoteActions?.[currentNightStep] || {};
                    let wolfStatusNode = null;
                    if (currentNightStep === 'wolves') {
                      const livingNow = game.players.filter((p) => p.alive);
                      const nonWolvesNow = livingNow.filter((p) => !huntsWithWolves(p));
                      const maxTargets = game.wolvesDoubleBiteTonight ? 2 : 1;
                      const reqCnt = Math.min(maxTargets, nonWolvesNow.length > 0 ? nonWolvesNow.length : Math.max(1, livingNow.length - 1));
                      const ws = livingNow.filter((p) => huntsWithWolves(p));
                      const cons = checkWolvesConsensus(ws, stepAct, reqCnt);
                      const votedCnt = ws.length - cons.missingWolves.length;
                      wolfStatusNode = (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-emerald-300 font-bold">📱 Sói đã chọn: {votedCnt}/{ws.length}</span>
                          {cons.agreed && <span className="px-2 py-0.5 rounded-md bg-emerald-950 border border-emerald-500/50 text-emerald-300 text-[11px] font-black">✅ Đã thống nhất</span>}
                          {cons.allVoted && !cons.agreed && <span className="px-2 py-0.5 rounded-md bg-red-950 border border-amber-400/60 text-amber-300 text-[11px] font-black">⚠️ Đang chọn lệch mục tiêu</span>}
                        </div>
                      );
                    }
                    return (
                      <div className="flex items-center justify-between pt-2 border-t border-purple-500/20 text-xs">
                        {wolfStatusNode || <span className="text-emerald-300 font-bold">📱 Tín hiệu nhận được: {Object.keys(stepAct).length}</span>}
                        <button onClick={skipStepNow} className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-black">Chốt & Tiếp tục</button>
                      </div>
                    );
                  })()
                )}
              </div>
            )}

            {game.phase === 'morning_report' && (
              <div className="rounded-3xl bg-[#20111b] border border-amber-500/40 p-5 text-center space-y-4">
                <h2 className="text-2xl font-black text-amber-200">{game.morningDeaths.length === 0 ? '🌅 Đêm Bình Yên!' : '⚰️ Ngôi Làng Có Tang Sự!'}</h2>
                {game.morningDeaths.map((d) => (
                  <div key={d.id} className="p-3 rounded-xl bg-red-950/60 border border-red-500/50 flex justify-between text-sm">
                    <span className="font-black text-white">💀 {d.name}</span>
                    {game.rules.showDeathCause && <span className="text-xs text-red-300">{d.reason}</span>}
                  </div>
                ))}
                <button onClick={proceedMorning} className="w-full py-3 rounded-xl bg-amber-500 text-slate-950 font-black text-sm">Tiếp tục ({autoCountdown}s)</button>
              </div>
            )}

            {game.phase === 'hunter_shoot' && (() => {
              const h = game.players.find((p) => p.id === game.pendingHunters[0]);
              return (
                <div className="rounded-3xl bg-orange-950/70 border-2 border-orange-500 p-5 text-center space-y-3">
                  <h2 className="text-xl font-black text-orange-300">🔫 THỢ SĂN {h?.name} ĐANG NGẮM BẮN ({autoCountdown}s)</h2>
                  <p className="text-xs text-slate-200">Thợ săn chọn mục tiêu ngay trên điện thoại. Nếu Thợ săn chơi offline, bấm nút bên dưới:</p>
                  <button onClick={() => setSimPlayerId(h?.id)} className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-black">Mở bảng bắn cho {h?.name}</button>
                </div>
              );
            })()}

            {game.phase === 'day_discussion' && (
              <div className="rounded-3xl bg-[#181024] border border-amber-500/35 p-5 text-center space-y-3">
                <p className="text-xs font-bold text-amber-300">Thảo luận Ngày {game.dayNumber} • Sẵn sàng: {Object.keys(roomData?.discussionReady || {}).length}/{game.players.filter((p) => p.alive).length}</p>
                {game.lastHunterBanner && <p className="p-2.5 rounded-xl bg-red-950/60 text-xs text-red-200 font-bold">{game.lastHunterBanner}</p>}
                <div className="text-5xl font-black font-mono text-amber-300">{String(Math.floor(autoCountdown / 60)).padStart(2, '0')}:{String(autoCountdown % 60).padStart(2, '0')}</div>
                <button onClick={startVoting} className="w-full py-3.5 rounded-xl bg-gradient-to-r from-red-700 to-amber-600 text-white font-black text-sm">⚖️ CHUYỂN SANG BỎ PHIẾU</button>
              </div>
            )}

            {game.phase === 'day_vote' && (() => {
              const offlineVoters = game.players.filter((p) => !p.isRemote && p.alive);
              const voteCandidates = runoffIds
                ? game.players.filter((p) => p.alive && runoffIds.includes(p.id))
                : game.players.filter((p) => p.alive);
              return (
                <div className="rounded-2xl bg-[#181024] border border-amber-500/40 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-black text-amber-200">{runoffIds ? 'Bỏ Phiếu Lại (Hòa)' : `Bỏ Phiếu Ngày ${game.dayNumber}`}</h2>
                      <p className="text-xs text-slate-400">Đã bỏ phiếu: <strong className="text-amber-300">{Object.keys(mergedVotes).length}/{game.players.filter((p) => p.alive).length}</strong></p>
                    </div>
                    <button onClick={evaluateVotes} className="px-4 py-2.5 rounded-xl bg-red-600 text-white text-xs font-black">Chốt phiếu ngay</button>
                  </div>
                  {offlineVoters.length > 0 && (
                    <div className="pt-3 border-t border-purple-500/25 space-y-2">
                      <p className="text-xs font-black text-amber-300">📝 Nhập phiếu cho người chơi Offline</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {offlineVoters.map((p) => (
                          <div key={p.id} className="p-2.5 rounded-xl bg-slate-950/70 border border-purple-500/25 flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-white truncate">{getAvatarMeta(p.avatar).icon} {p.name}</span>
                            <select
                              value={roomData?.votes?.[p.id] || ''}
                              onChange={(e) => patchRoom({ [`votes.${p.id}`]: e.target.value ? e.target.value : deleteField() })}
                              className="bg-slate-900 border border-purple-500/40 rounded-lg px-2 py-1.5 text-xs text-amber-200 focus:outline-none focus:border-amber-400"
                            >
                              <option value="">-- Chưa bỏ phiếu --</option>
                              {voteCandidates.map((c) => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                              ))}
                              <option value="skip">Phiếu trắng</option>
                            </select>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {game.phase === 'day_defense' && (
              <div className="rounded-3xl bg-red-950/80 border-2 border-red-500/70 p-5 text-center space-y-3">
                <h2 className="text-2xl font-black text-red-300">🎙️ BIỆN HỘ: {game.players.find((p) => p.id === game.accusedId)?.name}</h2>
                <p className="text-xs text-slate-200">Còn <strong className="text-amber-300">{autoCountdown}s</strong> để thanh minh trước khi phán quyết!</p>
                <button onClick={startVerdict} className="px-6 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-black text-xs">Sang Phán quyết ngay</button>
              </div>
            )}

            {game.phase === 'day_verdict' && (() => {
              const vm = roomData?.verdictVotes || {};
              const offlineJurors = game.players.filter((p) => !p.isRemote && p.alive && p.id !== game.accusedId);
              return (
                <div className="rounded-3xl bg-[#180d1a] border-2 border-amber-500/60 p-5 text-center space-y-4">
                  <h2 className="text-xl font-black text-amber-300">⚖️ PHÁN QUYẾT: {game.players.find((p) => p.id === game.accusedId)?.name}</h2>
                  <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto">
                    <div className="p-3 rounded-2xl bg-red-950/70 border border-red-500/50"><p className="text-xs text-red-300 font-bold">⚖️ TREO CỔ</p><p className="text-3xl font-black text-white">{Object.values(vm).filter((v) => v === 'guilty').length}</p></div>
                    <div className="p-3 rounded-2xl bg-emerald-950/70 border border-emerald-500/50"><p className="text-xs text-emerald-300 font-bold">🕊️ THA THỨ</p><p className="text-3xl font-black text-white">{Object.values(vm).filter((v) => v === 'innocent').length}</p></div>
                  </div>
                  {offlineJurors.length > 0 && (
                    <div className="pt-3 border-t border-amber-500/25 text-left space-y-2">
                      <p className="text-xs font-black text-amber-300 text-center">📝 Phán quyết cho người chơi Offline</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {offlineJurors.map((p) => {
                          const curV = vm[p.id];
                          return (
                            <div key={p.id} className="p-2.5 rounded-xl bg-slate-950/75 border border-purple-500/25 flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-white truncate">{getAvatarMeta(p.avatar).icon} {p.name}</span>
                              <div className="flex gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => patchRoom({ [`verdictVotes.${p.id}`]: 'guilty' })}
                                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black border ${curV === 'guilty' ? 'bg-red-600 border-amber-300 text-white' : 'bg-red-950/60 border-red-500/40 text-red-200'}`}
                                >
                                  ⚖️ Treo cổ
                                </button>
                                <button
                                  type="button"
                                  onClick={() => patchRoom({ [`verdictVotes.${p.id}`]: 'innocent' })}
                                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black border ${curV === 'innocent' ? 'bg-emerald-600 border-amber-300 text-white' : 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'}`}
                                >
                                  🕊️ Tha thứ
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  <button onClick={evaluateVerdict} className="px-6 py-2.5 rounded-xl bg-red-600 text-white font-black text-xs">Công bố kết quả</button>
                </div>
              );
            })()}
          </div>
        )}

        {/* GAME OVER */}
        {isHostView && game?.phase === 'game_over' && game.victory && (
          <div className="space-y-5">
            <div className={`rounded-3xl bg-gradient-to-br ${game.victory.accent} p-7 text-center shadow-2xl border border-amber-300/40 space-y-3`}>
              <Award className="w-14 h-14 text-amber-200 mx-auto" />
              <h2 className="text-3xl font-black text-white">{game.victory.title}</h2>
              <p className="text-sm text-white/90">{game.victory.desc}</p>
            </div>
            <div className="flex gap-2 bg-slate-950/70 p-1 rounded-xl border border-purple-500/25">
              <button onClick={() => setEndTab('roles')} className={`flex-1 py-2.5 rounded-lg text-xs font-bold ${endTab === 'roles' ? 'bg-amber-500 text-slate-950' : 'text-slate-400'}`}>Lộ Diện Vai Trò</button>
              <button onClick={() => setEndTab('logs')} className={`flex-1 py-2.5 rounded-lg text-xs font-bold ${endTab === 'logs' ? 'bg-amber-500 text-slate-950' : 'text-slate-400'}`}>Lịch Sử ({game.logs.length})</button>
            </div>
            {endTab === 'roles' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {game.players.map((p) => (
                  <div key={p.id} className="p-3.5 rounded-xl bg-[#161024] border border-purple-500/35 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{ROLES[p.role]?.icon || '🃏'}</span>
                      <div><p className="font-bold text-sm text-white">{getAvatarMeta(p.avatar).icon} {p.name} {game.lovers.includes(p.id) ? '💘' : ''}</p><p className={`text-xs font-semibold ${ROLES[p.role]?.color || 'text-slate-400'}`}>{ROLES[p.role]?.name || 'Chưa khóa vai'}</p></div>
                    </div>
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${p.alive ? 'bg-emerald-950 text-emerald-300' : 'bg-red-950 text-red-300'}`}>{p.alive ? 'Sống sót' : 'Đã chết'}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {game.logs.map((l, i) => <div key={i} className="p-3 rounded-xl bg-slate-950/70 border border-purple-500/20 text-xs text-slate-200"><strong className="text-amber-400 mr-2">[{l.type === 'night' ? `Đêm ${l.round}` : `Ngày ${l.round}`}]</strong>{l.text}</div>)}
              </div>
            )}
            <button onClick={() => patchRoom({ status: 'lobby', game: null, roleAck: {}, roleClaims: {}, remoteActions: {}, hunterAction: null, discussionReady: {}, votes: {}, verdictVotes: {}, runoffIds: null, reclaimRequests: {} })} className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 font-black text-base">
              🔄 CHƠI VÁN MỚI (GIỮ PHÒNG #{roomCode})
            </button>
          </div>
        )}
      </main>

      {/* FLOATING CHAT BUTTON */}
      {canUseChat && availableChannels.length > 0 && (
        <button onClick={() => { setChatOpen(true); setLastReadTs(Date.now()); }} className="fixed bottom-5 right-5 z-40 px-4 py-3.5 rounded-2xl bg-gradient-to-r from-purple-700 to-red-700 border-2 border-amber-400/70 text-white font-black text-xs shadow-2xl flex items-center gap-2 hover:scale-105 transition">
          <MessageSquare className="w-4 h-4 text-amber-300" />
          <span>{availableChannels.length > 1 ? 'Chat Nhóm / Phe' : 'Chat Nhóm'}</span>
          {unreadCount > 0 && <span className="w-5 h-5 rounded-full bg-red-500 border border-white text-[10px] flex items-center justify-center animate-bounce">{unreadCount}</span>}
        </button>
      )}

      {/* MODALS */}
      <ChatDrawer
        open={chatOpen} onClose={() => { setChatOpen(false); setLastReadTs(Date.now()); }}
        channels={availableChannels} activeChannel={activeChatChannel} setActiveChannel={setActiveChatChannel}
        chats={gameChats} senderId={chatSenderId} restriction={chatRestriction}
        input={chatInput} setInput={setChatInput} onSend={handleSendChat}
      />

      <NotebookModal
        open={notebookOpen} onClose={() => { setNotebookOpen(false); setNotebookTargetId(null); }}
        players={game?.players} notebook={notebook} targetId={notebookTargetId} onUpdate={updateNotebook}
      />

      {showQrModal && roomCode && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-[#161026] border border-amber-500/50 p-6 text-center space-y-4">
            <div className="flex justify-between items-center"><span className="text-xs font-bold text-amber-300">MÃ QR VÀO PHÒNG</span><button onClick={() => setShowQrModal(false)}><X className="w-5 h-5 text-slate-400" /></button></div>
            <QrCodeSvg value={joinUrl} size={220} />
            <p className="text-2xl font-black font-mono tracking-widest text-amber-300">{roomCode}</p>
            <button onClick={() => { navigator.clipboard?.writeText(joinUrl); setCopiedLink(true); setTimeout(() => setCopiedLink(false), 2000); }} className="w-full py-3 rounded-xl bg-amber-500 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5">
              <Share2 className="w-4 h-4" /> {copiedLink ? 'Đã sao chép!' : 'Sao chép Link mời'}
            </button>
          </div>
        </div>
      )}

      {gmOpen && game && (() => {
        const offlineAll = game.players.filter((p) => !p.isRemote);
        const gmTabs = [
          ...(isHostPlaying ? [{ id: 'offline', label: `Máy chung (${offlineAll.length})` }] : []),
          { id: 'players', label: 'Vai trò & Kỹ năng' },
          { id: 'logs', label: `Lịch sử (${game.logs.length})` },
          { id: 'tools', label: 'Hoàn tác & Công cụ' },
        ];
        const tab = !isHostPlaying && gmTab === 'offline' ? 'players' : gmTab;
        const safeTab = isHostPlaying && (tab === 'offline' || tab === 'tools');
        const locked = !gmUnlocked && !safeTab;
        return (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3">
            <div className="w-full max-w-2xl max-h-[90vh] rounded-3xl bg-[#110c1c] border border-amber-500/40 flex flex-col overflow-hidden">
              <div className="px-5 py-4 bg-purple-950/60 border-b border-purple-500/30 flex justify-between items-center">
                <h3 className="font-black text-amber-200 text-base flex items-center gap-2"><ShieldAlert className="w-5 h-5 text-amber-400" /> BẢNG QUẢN TRÒ</h3>
                <button onClick={() => setGmOpen(false)} className="p-1.5 rounded-lg bg-slate-900 text-slate-300"><X className="w-5 h-5" /></button>
              </div>
              <div className="flex border-b border-purple-500/20 px-4 pt-2 gap-2 overflow-x-auto">
                {gmTabs.map((t) => (
                  <button key={t.id} onClick={() => setGmTab(t.id)} className={`px-3 py-2 text-xs font-bold border-b-2 whitespace-nowrap ${tab === t.id ? 'border-amber-400 text-amber-300' : 'border-transparent text-slate-400'}`}>{t.label}</button>
                ))}
              </div>
              <div className="p-4 overflow-y-auto space-y-2.5 flex-1">
                {locked ? (
                  <div className="p-8 text-center space-y-4">
                    <Lock className="w-12 h-12 text-amber-400 mx-auto" />
                    <p className="text-sm text-slate-300">
                      {isHostPlaying
                        ? 'Bạn đang tham gia chơi ván này! Mở khóa sẽ làm lộ toàn bộ vai trò bí mật của mọi người.'
                        : 'Chỉ dành cho Quản trò — chứa toàn bộ vai trò & trạng thái bí mật.'}
                    </p>
                    <button onClick={() => setGmUnlocked(true)} className="px-6 py-3 rounded-xl bg-amber-500 text-slate-950 font-black text-sm inline-flex items-center gap-2"><Unlock className="w-4 h-4" /> Mở khóa</button>
                  </div>
                ) : (
                  <>
                    {tab === 'offline' && isHostPlaying && (() => {
                      const claims = roomData?.roleClaims || {};
                      const ack = roomData?.roleAck || {};
                      const vm = roomData?.verdictVotes || {};
                      const voteCandidates = runoffIds ? game.players.filter((p) => p.alive && runoffIds.includes(p.id)) : game.players.filter((p) => p.alive);
                      const hunter = game.phase === 'hunter_shoot' ? game.players.find((p) => p.id === game.pendingHunters[0]) : null;
                      const statusOf = (p) => {
                        if (game.phase === 'role_claim') return claims[p.id] ? '✓ Đã khai báo' : '⏳ Chưa khai báo';
                        if (game.phase === 'role_reveal') return ack[p.id] ? '✓ Đã xem vai' : '⏳ Chưa xem vai';
                        return p.alive ? 'Đang sống' : 'Đã chết';
                      };
                      if (offlineAll.length === 0) {
                        return <p className="p-4 rounded-xl bg-slate-950/70 border border-purple-500/25 text-xs text-slate-300 text-center">Tất cả người chơi đều dùng điện thoại riêng — không có ai dùng chung máy này.</p>;
                      }
                      const offVoters = offlineAll.filter((p) => p.alive);
                      const offJurors = offlineAll.filter((p) => p.alive && p.id !== game.accusedId);
                      return (
                        <div className="space-y-3">
                          <p className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-400/30 text-[11px] text-amber-200 leading-relaxed">
                            📱 Đưa máy cho người chơi dùng chung, bấm &quot;Mở máy&quot;. Họ thao tác xong thì bấm &quot;← Về máy của tôi&quot; trước khi trả máy lại cho bạn, để không lộ vai của họ.
                          </p>
                          {hunter && !hunter.isRemote && (
                            <button onClick={() => { setGmOpen(false); setSimPlayerId(hunter.id); }} className="w-full py-3 rounded-xl bg-red-600 text-white text-xs font-black">🔫 Mở bảng bắn cho {hunter.name}</button>
                          )}
                          {offlineAll.map((p) => (
                            <div key={p.id} className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${p.alive ? 'bg-slate-950/70 border-purple-500/25' : 'bg-slate-950/40 border-slate-800 opacity-60'}`}>
                              <div className="min-w-0">
                                <p className="font-bold text-sm text-white truncate">{getAvatarMeta(p.avatar).icon} {p.name}</p>
                                <p className="text-[11px] text-slate-400">{statusOf(p)}</p>
                              </div>
                              <button onClick={() => { setGmOpen(false); setSimPlayerId(p.id); }} className="px-3 py-1.5 rounded-lg bg-purple-900/70 text-purple-200 text-xs font-bold flex items-center gap-1 shrink-0"><Smartphone className="w-3.5 h-3.5" /> Mở máy</button>
                            </div>
                          ))}
                          {game.phase === 'day_vote' && offVoters.length > 0 && (
                            <div className="pt-3 border-t border-purple-500/25 space-y-2">
                              <p className="text-xs font-black text-amber-300">📝 Nhập phiếu hộ người chơi dùng chung máy</p>
                              {offVoters.map((p) => (
                                <div key={p.id} className="p-2 rounded-xl bg-slate-950/75 border border-purple-500/25 flex items-center justify-between gap-2">
                                  <span className="text-xs font-bold text-white truncate">{getAvatarMeta(p.avatar).icon} {p.name}</span>
                                  <select
                                    value={roomData?.votes?.[p.id] || ''}
                                    onChange={(e) => patchRoom({ [`votes.${p.id}`]: e.target.value ? e.target.value : deleteField() })}
                                    className="bg-slate-900 border border-purple-500/40 rounded-lg px-2 py-1 text-xs text-amber-200 focus:outline-none"
                                  >
                                    <option value="">-- Chưa chọn --</option>
                                    {voteCandidates.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                                    <option value="skip">Phiếu trắng</option>
                                  </select>
                                </div>
                              ))}
                            </div>
                          )}
                          {game.phase === 'day_verdict' && offJurors.length > 0 && (
                            <div className="pt-3 border-t border-amber-500/25 space-y-2">
                              <p className="text-xs font-black text-amber-300">📝 Phán quyết hộ người chơi dùng chung máy</p>
                              {offJurors.map((p) => {
                                const curV = vm[p.id];
                                return (
                                  <div key={p.id} className="p-2 rounded-xl bg-slate-950/75 border border-purple-500/25 flex items-center justify-between gap-2">
                                    <span className="text-xs font-bold text-white truncate">{getAvatarMeta(p.avatar).icon} {p.name}</span>
                                    <div className="flex gap-1.5 shrink-0">
                                      <button type="button" onClick={() => patchRoom({ [`verdictVotes.${p.id}`]: 'guilty' })} className={`px-2 py-1 rounded-lg text-[10px] font-black border ${curV === 'guilty' ? 'bg-red-600 border-amber-300 text-white' : 'bg-red-950/60 border-red-500/40 text-red-200'}`}>⚖️ Treo cổ</button>
                                      <button type="button" onClick={() => patchRoom({ [`verdictVotes.${p.id}`]: 'innocent' })} className={`px-2 py-1 rounded-lg text-[10px] font-black border ${curV === 'innocent' ? 'bg-emerald-600 border-amber-300 text-white' : 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'}`}>🕊️ Tha thứ</button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                    {tab === 'players' && (
                      <>
                        <div className="p-2.5 rounded-xl bg-purple-950/50 border border-purple-500/30 text-xs text-purple-200 flex flex-wrap gap-3">
                          <span>🧪 Bình cứu: <strong>{game.witchHealUsed ? 'Đã dùng' : 'Còn'}</strong></span>
                          <span>☠️ Bình độc: <strong>{game.witchPoisonUsed ? 'Đã dùng' : 'Còn'}</strong></span>
                          <span>🛡️ Đêm qua bảo vệ: <strong>{game.players.find((p) => p.id === game.lastProtectedId)?.name || 'Không'}</strong></span>
                        </div>
                        {game.players.map((p) => (
                          <div key={p.id} className={`p-3 rounded-xl border flex items-center justify-between ${p.alive ? 'bg-slate-950/70 border-purple-500/25' : 'bg-slate-950/40 border-slate-800 opacity-60'}`}>
                            <div>
                              <p className="font-bold text-sm text-white">{ROLES[p.role]?.icon || '🃏'} {p.name} {game.lovers.includes(p.id) ? '💘' : ''} {p.doused ? '🛢️' : ''} {p.infected ? '🩸' : ''}</p>
                              <p className={`text-xs ${ROLES[p.role]?.color || 'text-slate-400'}`}>{ROLES[p.role]?.name || 'Chưa khóa vai'}</p>
                            </div>
                            <button onClick={() => { setGmOpen(false); setSimPlayerId(p.id); }} className="px-2.5 py-1.5 rounded-lg bg-purple-900/70 text-purple-200 text-xs font-bold flex items-center gap-1"><Smartphone className="w-3.5 h-3.5" /> Xem máy</button>
                          </div>
                        ))}
                      </>
                    )}
                    {tab === 'logs' && [...game.logs].reverse().map((l, i) => (
                      <div key={i} className="p-3 rounded-xl bg-slate-950/70 border border-purple-500/20 text-xs text-slate-200"><strong className="text-amber-400 mr-2">[{l.type === 'night' ? `Đêm ${l.round}` : `Ngày ${l.round}`}]</strong>{l.text}</div>
                    ))}
                    {tab === 'tools' && (
                      <div className="space-y-3">
                        <button disabled={!history.length} onClick={handleUndo} className="w-full p-3.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 font-bold text-sm disabled:opacity-40 flex items-center justify-center gap-2"><Undo2 className="w-4 h-4" /> Hoàn tác bước trước ({history.length})</button>
                        <button onClick={() => { setGmOpen(false); skipStepNow(); }} className="w-full p-3.5 rounded-xl bg-purple-900/60 border border-purple-400/40 text-purple-200 font-bold text-sm flex items-center justify-center gap-2"><SkipForward className="w-4 h-4" /> Bỏ qua bước hiện tại</button>
                        {isHostPlaying && (
                          <button
                            onClick={() => setConfirmModal({ title: 'Tạm rời ghế người chơi?', message: 'Nhân vật của bạn sẽ chuyển thành người chơi dùng chung máy (offline). Bạn quay về chỉ làm Quản trò và sẽ không thể tự ngồi lại ghế trong ván này.', onConfirm: () => { setConfirmModal(null); handleHostReleaseSeatInGame(); } })}
                            className="w-full p-3.5 rounded-xl bg-slate-900/80 border border-slate-600 text-slate-200 font-bold text-sm flex items-center justify-center gap-2"
                          >
                            <LogOut className="w-4 h-4" /> Tạm rời ghế (chỉ làm Quản trò)
                          </button>
                        )}
                        <button onClick={handleCancelGame} className="w-full p-3.5 rounded-xl bg-red-950/70 border border-red-500/50 text-red-300 font-bold text-sm flex items-center justify-center gap-2"><RotateCcw className="w-4 h-4" /> Hủy ván & Về Sảnh Chờ</button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {confirmModal && (
        <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#161026] border border-amber-500/50 p-6 space-y-4">
            <h3 className="font-black text-lg text-amber-200">{confirmModal.title}</h3>
            <p className="text-sm text-slate-300">{confirmModal.message}</p>
            <div className="flex gap-2.5">
              <button onClick={() => setConfirmModal(null)} className="flex-1 py-2.5 rounded-xl bg-slate-800 text-slate-300 font-bold text-sm">Hủy</button>
              <button onClick={confirmModal.onConfirm} className="flex-1 py-2.5 rounded-xl bg-red-600 text-white font-black text-sm">Xác nhận</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
