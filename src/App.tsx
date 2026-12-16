// @ts-nocheck
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import {
  getFirestore, doc, setDoc, getDoc, onSnapshot, updateDoc, deleteField, collection, addDoc
} from 'firebase/firestore';
import {
  Moon, Sun, Volume2, VolumeX, Mic, MicOff, Shield, Eye, Skull, Heart,
  Sparkles, Users, Plus, Minus, Trash2, Play, Pause, RotateCcw, ChevronRight,
  Lock, Unlock, AlertTriangle, Check, X, Settings, Award, Crosshair,
  Flame, Crown, Undo2, RefreshCw, Gavel, Timer, ShieldAlert, Zap, QrCode,
  Smartphone, Copy, Share2, Wifi, WifiOff, LogIn, ArrowLeft, Fingerprint,
  SkipForward, Monitor, MessageSquare, Send, BookOpen, SunMedium, ArrowUp,
  ArrowDown, Music, LogOut
} from 'lucide-react';

// ============================================================================
// 1. FIREBASE INITIALIZATION (SMART FALLBACK FOR VERCEL / GITHUB)
// ============================================================================

const FALLBACK_FIREBASE_CONFIG = {
  apiKey: "AIzaSyAo8MoF6mfVSDOypxXmES-Pf1KpqJoEXAU",
  authDomain: "werewolf-6868.firebaseapp.com",
  projectId: "werewolf-6868",
  storageBucket: "werewolf-6868.firebasestorage.app",
  messagingSenderId: "414187916989",
  appId: "1:414187916989:web:35d17b4ecc6bad0ad031d4"
};

const firebaseConfig =
  typeof __firebase_config !== 'undefined' && __firebase_config
    ? JSON.parse(__firebase_config)
    : FALLBACK_FIREBASE_CONFIG;

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'werewolf-6868';

const SESSION_STORAGE_KEY = 'masoi_session_agrou_v1';

// ============================================================================
// 2. QR CODE COMPONENT
// ============================================================================

function QrCodeSvg({ value, text, url, data, size = 180 }) {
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
// 3. AVATARS, NOTEBOOK TAGS, PRESETS & 16 ROLES (3 FACTIONS)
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

function getAvatarMeta(avatarId) {
  return AVATARS.find((a) => a.id === avatarId) || AVATARS[0];
}

const SUSPICION_TAGS = [
  { id: 'wolf', icon: '🐺', label: 'Nghi Sói', cls: 'bg-red-950/90 border-red-500 text-red-200' },
  { id: 'trust', icon: '🛡️', label: 'Tin Dân', cls: 'bg-emerald-950/90 border-emerald-500 text-emerald-200' },
  { id: 'seer', icon: '🔮', label: 'Tiên tri?', cls: 'bg-sky-950/90 border-sky-400 text-sky-200' },
  { id: 'witch', icon: '🧪', label: 'Phù thủy?', cls: 'bg-teal-950/90 border-teal-400 text-teal-200' },
  { id: 'third', icon: '🃏', label: 'Phe 3?', cls: 'bg-purple-950/90 border-purple-400 text-purple-200' },
  { id: 'unsure', icon: '❓', label: 'Mơ hồ', cls: 'bg-slate-900/90 border-slate-500 text-slate-300' },
];

const FACTIONS = {
  VILLAGER: 'villager',
  WEREWOLF: 'werewolf',
  THIRD_PARTY: 'third_party',
};

const ROLES = {
  villager: {
    id: 'villager', name: 'Dân làng', faction: FACTIONS.VILLAGER, icon: '🧑‍🌾',
    color: 'text-emerald-300', bg: 'bg-emerald-950/40 border-emerald-600/40',
    shortDesc: 'Không có kỹ năng ban đêm. Dùng suy luận và phiếu bầu để diệt Sói.',
    fullDesc: 'Bạn là người dân lương thiện của ngôi làng. Ban đêm hãy ngủ yên, ban ngày hãy quan sát, ghi chú vào Sổ tay và bỏ phiếu treo cổ Ma Sói.',
  },
  seer: {
    id: 'seer', name: 'Tiên tri', faction: FACTIONS.VILLAGER, icon: '🔮',
    color: 'text-sky-300', bg: 'bg-sky-950/50 border-sky-500/50',
    shortDesc: 'Mỗi đêm soi 1 người để biết phe hoặc vai trò chính xác của họ.',
    fullDesc: 'Mỗi đêm bạn được thức dậy chọn 1 người chơi trên điện thoại để soi thấu bản chất của họ.',
  },
  guard: {
    id: 'guard', name: 'Bảo vệ', faction: FACTIONS.VILLAGER, icon: '🛡️',
    color: 'text-cyan-300', bg: 'bg-cyan-950/50 border-cyan-500/50',
    shortDesc: 'Mỗi đêm bảo vệ 1 người khỏi Sói & Sát thủ. Không bảo vệ trùng 2 đêm liên tiếp.',
    fullDesc: 'Mỗi đêm bạn chọn 1 người để che chở (có thể tự bảo vệ mình), nhưng không được chọn cùng một người trong hai đêm liên tiếp.',
  },
  witch: {
    id: 'witch', name: 'Phù thủy', faction: FACTIONS.VILLAGER, icon: '🧪',
    color: 'text-teal-300', bg: 'bg-teal-950/50 border-teal-500/50',
    shortDesc: 'Có 1 bình cứu và 1 bình độc, mỗi loại chỉ dùng 1 lần cả ván.',
    fullDesc: 'Bạn sở hữu 1 bình thuốc hồi sinh để cứu nạn nhân bị Sói cắn trong đêm và 1 bình thuốc độc để kết liễu bất kỳ ai.',
  },
  hunter: {
    id: 'hunter', name: 'Thợ săn', faction: FACTIONS.VILLAGER, icon: '🏹',
    color: 'text-amber-300', bg: 'bg-amber-950/40 border-amber-500/50',
    shortDesc: 'Khi chết (đêm hoặc bị treo cổ), được bắn kéo theo 1 người ngay trên điện thoại.',
    fullDesc: 'Nếu bạn bị giết trong đêm hoặc bị treo cổ ban ngày, điện thoại của bạn lập tức hiện bảng ngắm bắn để kéo theo 1 người chơi khác.',
  },
  cupid: {
    id: 'cupid', name: 'Cupid', faction: FACTIONS.VILLAGER, icon: '💘',
    color: 'text-pink-300', bg: 'bg-pink-950/50 border-pink-500/50',
    shortDesc: 'Đêm đầu tiên ghép đôi 2 người yêu nhau. 1 người chết, người kia chết theo.',
    fullDesc: 'Đêm đầu tiên bạn bắn mũi tên se duyên 2 người bất kỳ. Nếu 1 người chết, người kia chết theo. Hai người yêu nhau có kênh Chat riêng!',
  },
  elder: {
    id: 'elder', name: 'Già làng', faction: FACTIONS.VILLAGER, icon: '🧙‍♂️',
    color: 'text-yellow-300', bg: 'bg-yellow-950/40 border-yellow-500/50',
    shortDesc: 'Chịu được 1 lần Ma Sói cắn đầu tiên. Cẩn thận nếu bị Dân treo cổ!',
    fullDesc: 'Bạn sống sót qua lần bị Ma Sói cắn đầu tiên. Tuy nhiên, nếu bị chính Dân làng treo cổ hoặc Phù thủy đầu độc, cả làng sẽ mất hết kỹ năng đặc biệt (nếu luật bật).',
  },
  little_girl: {
    id: 'little_girl', name: 'Cô bé', faction: FACTIONS.VILLAGER, icon: '👧',
    color: 'text-rose-200', bg: 'bg-rose-950/40 border-rose-500/40',
    shortDesc: 'Nhận cảnh báo khi Sói thức dậy để lén hé mắt quan sát ngoài đời thực.',
    fullDesc: 'Khi Ma Sói thức dậy, điện thoại bạn sẽ hiện thông báo bí mật để bạn có thể hé mắt nhìn lén ngoài đời thực, nhưng đừng để bị phát hiện!',
  },
  werewolf: {
    id: 'werewolf', name: 'Ma sói', faction: FACTIONS.WEREWOLF, icon: '🐺',
    color: 'text-red-400', bg: 'bg-red-950/50 border-red-600/60',
    shortDesc: 'Mỗi đêm cùng đồng bọn nhắn Chat Sói & thống nhất cắn 1 nạn nhân.',
    fullDesc: 'Bạn thuộc Phe Ma Sói. Mỗi đêm thức dậy cùng đồng bọn bàn mưu qua Chat Sói bí mật và chọn 1 người để săn mồi.',
  },
  wolf_cub: {
    id: 'wolf_cub', name: 'Sói con', faction: FACTIONS.WEREWOLF, icon: '🐾',
    color: 'text-red-300', bg: 'bg-red-950/50 border-red-500/60',
    shortDesc: 'Thuộc phe Sói. Nếu Sói con chết, đêm tiếp theo bầy Sói được cắn 2 người.',
    fullDesc: 'Nếu bạn bị giết (ban ngày hoặc ban đêm), cơn thịnh nộ của cả đàn sẽ giúp bầy Sói cắn 2 nạn nhân vào đêm kế tiếp.',
  },
  cursed_wolf: {
    id: 'cursed_wolf', name: 'Sói Nguyền', faction: FACTIONS.WEREWOLF, icon: '🩸🐺',
    color: 'text-rose-400', bg: 'bg-rose-950/60 border-red-500/70',
    shortDesc: '1 lần duy nhất cả ván, biến nạn nhân bị Sói cắn thành Ma Sói thay vì giết.',
    fullDesc: 'Một lần duy nhất trong ván đấu, bạn có thể nguyền rủa nạn nhân bị Sói cắn đêm đó để kéo họ gia nhập Phe Ma Sói.',
  },
  jester: {
    id: 'jester', name: 'Thằng Ngố (Chán Đời)', faction: FACTIONS.THIRD_PARTY, icon: '🃏',
    color: 'text-purple-300', bg: 'bg-purple-950/60 border-purple-400/60',
    shortDesc: 'Phe Thứ Ba: Thắng ngay lập tức nếu lừa được dân làng treo cổ mình ban ngày!',
    fullDesc: 'Mục tiêu duy nhất của bạn là diễn thật khéo để dân làng bỏ phiếu TREO CỔ bạn vào ban ngày. Nếu chết ban đêm, bạn sẽ thua.',
  },
  arsonist: {
    id: 'arsonist', name: 'Kẻ Đốt Đền', faction: FACTIONS.THIRD_PARTY, icon: '🔥',
    color: 'text-orange-400', bg: 'bg-orange-950/60 border-orange-500/60',
    shortDesc: 'Phe Thứ Ba: Đêm chọn Tẩm xăng 1 nhà hoặc Châm lửa thiêu rụi tất cả.',
    fullDesc: 'Mỗi đêm bạn chọn Tẩm xăng vào nhà 1 người chơi hoặc Châm lửa kích nổ toàn bộ những người đã bị tẩm xăng (xuyên qua Bảo vệ). Thắng khi sống sót cuối cùng.',
  },
  serial_killer: {
    id: 'serial_killer', name: 'Sát Thủ Bóng Đêm', faction: FACTIONS.THIRD_PARTY, icon: '🗡️',
    color: 'text-fuchsia-300', bg: 'bg-fuchsia-950/60 border-fuchsia-500/60',
    shortDesc: 'Phe Thứ Ba: Mỗi đêm ám sát riêng 1 người. Miễn nhiễm Sói cắn & phản đòn.',
    fullDesc: 'Mỗi đêm bạn hạ sát 1 người chơi. Tiên tri soi bạn ra không phải Sói; nếu Sói cắn bạn sẽ bị phản đòn. Thắng khi sống sót cuối cùng.',
  },
  doppelganger: {
    id: 'doppelganger', name: 'Kẻ Nhân Bản', faction: FACTIONS.THIRD_PARTY, icon: '🎭',
    color: 'text-violet-300', bg: 'bg-violet-950/60 border-violet-400/60',
    shortDesc: 'Phe Thứ Ba: Đêm 1 chọn 1 Bản gốc. Khi Bản gốc chết, kế thừa vai trò & phe.',
    fullDesc: 'Đêm đầu tiên bạn chọn 1 người làm Bản gốc. Ngay khoảnh khắc Bản gốc chết, bạn biến thành vai trò của họ và tiếp tục chiến đấu theo phe mới.',
  },
  white_wolf: {
    id: 'white_wolf', name: 'Sói Trắng', faction: FACTIONS.THIRD_PARTY, icon: '🤍🐺',
    color: 'text-slate-100', bg: 'bg-slate-800/80 border-purple-400/60',
    shortDesc: 'Phe Thứ Ba: Đêm lẻ săn cùng Sói, đêm chẵn giết 1 Sói khác. Thắng khi sống cuối cùng.',
    fullDesc: 'Bạn trà trộn trong bầy Sói nhưng mang dã tâm độc tôn. Vào các đêm chẵn (2, 4, 6...), bạn thức dậy riêng để ám sát 1 con Sói khác.',
  },
};

const VILLAGER_ROLE_IDS = ['villager', 'seer', 'guard', 'witch', 'hunter', 'cupid', 'elder', 'little_girl'];
const WOLF_ROLE_IDS = ['werewolf', 'wolf_cub', 'cursed_wolf'];
const THIRD_PARTY_ROLE_IDS = ['jester', 'arsonist', 'serial_killer', 'doppelganger', 'white_wolf'];

const AGROU_PRESETS = [
  {
    id: 'p6', label: '6 người Kinh điển', count: 6,
    roles: { villager: 1, seer: 1, guard: 1, hunter: 1, werewolf: 1, jester: 1 },
  },
  {
    id: 'p8', label: '8 người Agrou Chuẩn', count: 8,
    roles: { villager: 1, seer: 1, guard: 1, witch: 1, hunter: 1, werewolf: 2, jester: 1 },
  },
  {
    id: 'p10', label: '10 người Loạn 3 Phe', count: 10,
    roles: { villager: 1, seer: 1, guard: 1, witch: 1, hunter: 1, cupid: 1, werewolf: 2, wolf_cub: 1, serial_killer: 1 },
  },
  {
    id: 'p12', label: '12 người Đại chiến', count: 12,
    roles: { villager: 1, seer: 1, guard: 1, witch: 1, hunter: 1, cupid: 1, elder: 1, werewolf: 2, cursed_wolf: 1, white_wolf: 1, arsonist: 1 },
  },
];

const DEFAULT_SAMPLE_PLAYERS = ['Minh', 'Lan', 'Hùng', 'Thảo', 'Đức', 'Trang', 'Khánh', 'Linh'];

const DEFAULT_RULES = {
  mode: 'traditional',
  agrouDefenseVerdict: true,
  seerRevealsExactRole: false,
  bluffDeadRoles: true,
  showDeathCause: false,
  elderShield: true,
  elderCurseOnVillagerKill: false,
  littleGirlPeek: true,
  wolfCubDoubleBite: true,
  mixedLoversSoloWin: true,
  skCounterKillsWolf: true,
  witchCanSelfHeal: true,
  witchOnePotionPerNight: false,
  tieHandling: 'revote',
  discussionSeconds: 180,
  nightStepSeconds: 20,
  nightRestSeconds: 5,
  hunterSeconds: 25,
  voteSeconds: 45,
  defenseSeconds: 25,
  verdictSeconds: 25,
};

// ============================================================================
// 4. WEB AUDIO API ENGINE (AMBIENT CAMPFIRE / NIGHT WIND + SFX + TTS)
// ============================================================================

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.sfxEnabled = true;
    this.ambientEnabled = false;
    this.ambientMode = null; // 'day' | 'night'
    this.ambientNodes = [];
    this.ambientInterval = null;
  }

  init() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  stopAmbient() {
    if (this.ambientInterval) {
      clearInterval(this.ambientInterval);
      this.ambientInterval = null;
    }
    this.ambientNodes.forEach((n) => {
      try { n.stop && n.stop(); } catch (e) {}
      try { n.disconnect && n.disconnect(); } catch (e) {}
    });
    this.ambientNodes = [];
    this.ambientMode = null;
  }

  startAmbient(mode) {
    if (!this.ambientEnabled) {
      this.stopAmbient();
      return;
    }
    if (this.ambientMode === mode && this.ambientNodes.length > 0) return;
    this.stopAmbient();
    try {
      this.init();
      if (!this.ctx) return;
      this.ambientMode = mode;

      // Brown/pink noise buffer for base wind or fire rumble
      const bufSize = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 2.5;
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;

      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      if (mode === 'day') {
        // Warm campfire rumble + random crackles
        filter.type = 'lowpass';
        filter.frequency.value = 320;
        gain.gain.value = 0.045;
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        noise.start();
        this.ambientNodes.push(noise, filter, gain);

        this.ambientInterval = setInterval(() => {
          if (!this.ctx || !this.ambientEnabled) return;
          if (Math.random() > 0.45) return;
          const now = this.ctx.currentTime;
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(1200 + Math.random() * 2600, now);
          g.gain.setValueAtTime(0.035, now);
          g.gain.exponentialRampToValueAtTime(0.0005, now + 0.035);
          osc.connect(g);
          g.connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + 0.04);
        }, 280);
      } else {
        // Eerie night forest wind + occasional owl hoot
        filter.type = 'bandpass';
        filter.frequency.value = 420;
        filter.Q.value = 2.2;
        gain.gain.value = 0.038;
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        noise.start();
        this.ambientNodes.push(noise, filter, gain);

        this.ambientInterval = setInterval(() => {
          if (!this.ctx || !this.ambientEnabled) return;
          if (Math.random() > 0.25) return;
          const now = this.ctx.currentTime;
          // Owl "hoo-hoo"
          [0, 0.35].forEach((offset, idx) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(idx === 0 ? 440 : 390, now + offset);
            osc.frequency.exponentialRampToValueAtTime(idx === 0 ? 370 : 320, now + offset + 0.28);
            g.gain.setValueAtTime(0.001, now + offset);
            g.gain.linearRampToValueAtTime(0.035, now + offset + 0.06);
            g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.3);
            osc.connect(g);
            g.connect(this.ctx.destination);
            osc.start(now + offset);
            osc.stop(now + offset + 0.32);
          });
        }, 3800);
      }
    } catch (e) {}
  }

  playWolfHowl() {
    if (!this.sfxEnabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      osc.type = 'sawtooth'; osc2.type = 'triangle';
      filter.type = 'bandpass'; filter.Q.value = 4;
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.7);
      osc.frequency.exponentialRampToValueAtTime(190, now + 2.3);
      osc2.frequency.setValueAtTime(223, now);
      osc2.frequency.exponentialRampToValueAtTime(525, now + 0.7);
      osc2.frequency.exponentialRampToValueAtTime(192, now + 2.3);
      filter.frequency.setValueAtTime(400, now);
      filter.frequency.exponentialRampToValueAtTime(900, now + 0.8);
      filter.frequency.exponentialRampToValueAtTime(300, now + 2.3);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.15, now + 0.5);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 2.4);
      osc.connect(filter); osc2.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination);
      osc.start(now); osc2.start(now); osc.stop(now + 2.5); osc2.stop(now + 2.5);
    } catch (e) {}
  }

  playMorningBell() {
    if (!this.sfxEnabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + idx * 0.14);
        gain.gain.setValueAtTime(0.001, now + idx * 0.14);
        gain.gain.linearRampToValueAtTime(0.13, now + idx * 0.14 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 1.4);
        osc.connect(gain); gain.connect(this.ctx.destination);
        osc.start(now + idx * 0.14); osc.stop(now + idx * 0.14 + 1.5);
      });
    } catch (e) {}
  }

  playDeathGong() {
    if (!this.sfxEnabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      [98, 146.83, 196].forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 0.95, now + 2.2);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.16 / (idx + 1), now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 2.3);
        osc.connect(gain); gain.connect(this.ctx.destination);
        osc.start(now); osc.stop(now + 2.4);
      });
    } catch (e) {}
  }

  playGunshot() {
    if (!this.sfxEnabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const bufferSize = this.ctx.sampleRate * 0.45;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.08));
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1600, now);
      filter.frequency.exponentialRampToValueAtTime(120, now + 0.4);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      noise.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination);
      noise.start(now); noise.stop(now + 0.45);
    } catch (e) {}
  }

  playHeartbeat() {
    if (!this.sfxEnabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      [0, 0.22].forEach((offset, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(i === 0 ? 75 : 62, now + offset);
        osc.frequency.exponentialRampToValueAtTime(35, now + offset + 0.16);
        g.gain.setValueAtTime(0.001, now + offset);
        g.gain.linearRampToValueAtTime(i === 0 ? 0.2 : 0.13, now + offset + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.18);
        osc.connect(g); g.connect(this.ctx.destination);
        osc.start(now + offset); osc.stop(now + offset + 0.2);
      });
    } catch (e) {}
  }

  playGavel() {
    if (!this.sfxEnabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      [0, 0.28].forEach((offset) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, now + offset);
        osc.frequency.exponentialRampToValueAtTime(70, now + offset + 0.15);
        g.gain.setValueAtTime(0.24, now + offset);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.18);
        osc.connect(g); g.connect(this.ctx.destination);
        osc.start(now + offset); osc.stop(now + offset + 0.2);
      });
    } catch (e) {}
  }

  playVictoryFanfare() {
    if (!this.sfxEnabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      [{ f: 392, t: 0, d: 0.2 }, { f: 523.25, t: 0.18, d: 0.2 }, { f: 659.25, t: 0.36, d: 0.2 }, { f: 783.99, t: 0.54, d: 0.8 }].forEach((n) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(n.f, now + n.t);
        gain.gain.setValueAtTime(0.001, now + n.t);
        gain.gain.linearRampToValueAtTime(0.14, now + n.t + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
        osc.connect(gain); gain.connect(this.ctx.destination);
        osc.start(now + n.t); osc.stop(now + n.t + n.d + 0.1);
      });
    } catch (e) {}
  }

  playClick() {
    if (!this.sfxEnabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.06);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(gain); gain.connect(this.ctx.destination);
      osc.start(now); osc.stop(now + 0.07);
    } catch (e) {}
  }
}

const soundEngine = new SoundEngine();

function speakVietnamese(text, enabled = true) {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const viVoice = voices.find((v) => v.lang && v.lang.toLowerCase().includes('vi'));
    if (viVoice) utter.voice = viVoice;
    utter.lang = 'vi-VN';
    utter.rate = 0.98;
    utter.pitch = 0.95;
    window.speechSynthesis.speak(utter);
  } catch (e) {}
}

// ============================================================================
// 5. PURE GAME LOGIC & HELPERS
// ============================================================================

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

function getJoinUrlForRoom(roomCode) {
  if (typeof window === 'undefined') return `?room=${roomCode}`;
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('room', roomCode);
    url.hash = `room=${roomCode}`;
    return url.toString();
  } catch (e) {
    return `${window.location.origin}${window.location.pathname}?room=${roomCode}`;
  }
}

function getInitialRoomCodeFromUrl() {
  if (typeof window === 'undefined') return '';
  try {
    const params = new URLSearchParams(window.location.search);
    const qRoom = params.get('room');
    if (qRoom && qRoom.trim().length >= 4) return qRoom.trim().toUpperCase();
    const hash = window.location.hash || '';
    const match = hash.match(/room=([A-Za-z0-9]{4,8})/);
    if (match) return match[1].toUpperCase();
  } catch (e) {}
  return '';
}

function emptyRoleCounts() {
  const r = {};
  Object.keys(ROLES).forEach((k) => { r[k] = 0; });
  return r;
}

function suggestRolesForCount(count) {
  const r = emptyRoleCounts();
  if (count <= 5) {
    r.werewolf = 1; r.seer = 1; r.guard = 1; r.villager = Math.max(0, count - 3);
  } else if (count === 6) {
    r.werewolf = 1; r.seer = 1; r.guard = 1; r.hunter = 1; r.jester = 1; r.villager = 1;
  } else if (count === 7) {
    r.werewolf = 2; r.seer = 1; r.guard = 1; r.hunter = 1; r.jester = 1; r.villager = 1;
  } else if (count === 8) {
    r.werewolf = 2; r.seer = 1; r.guard = 1; r.witch = 1; r.hunter = 1; r.jester = 1; r.villager = 1;
  } else if (count === 9) {
    r.werewolf = 2; r.seer = 1; r.guard = 1; r.witch = 1; r.hunter = 1; r.cupid = 1; r.arsonist = 1; r.villager = 1;
  } else if (count === 10) {
    r.werewolf = 2; r.wolf_cub = 1; r.seer = 1; r.guard = 1; r.witch = 1; r.hunter = 1; r.cupid = 1; r.serial_killer = 1; r.villager = 1;
  } else {
    r.werewolf = 2; r.cursed_wolf = 1; r.white_wolf = 1; r.seer = 1; r.guard = 1; r.witch = 1; r.hunter = 1; r.cupid = 1; r.doppelganger = 1; r.elder = 1;
    r.villager = Math.max(0, count - 11);
  }
  return r;
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function huntsWithWolves(player) {
  return player.faction === FACTIONS.WEREWOLF || player.role === 'white_wolf' || player.infected;
}

function hasRoleInGame(players, roleId) {
  return players.some((p) => p.role === roleId);
}

function isRoleAlive(players, roleId) {
  return players.some((p) => p.role === roleId && p.alive);
}

function buildNightQueue(gameState) {
  const { nightNumber, players, rules, witchHealUsed, witchPoisonUsed, alphaInfectUsed, villagerPowersLost } = gameState;
  const steps = ['night_intro'];

  const shouldCallRole = (roleId, skillExhausted = false) => {
    if (!hasRoleInGame(players, roleId)) return false;
    if (skillExhausted) return false;
    const meta = ROLES[roleId];
    if (villagerPowersLost && meta.faction === FACTIONS.VILLAGER) return false;
    const alive = isRoleAlive(players, roleId);
    if (!alive && !rules.bluffDeadRoles) return false;
    return true;
  };

  if (nightNumber === 1) {
    if (shouldCallRole('cupid')) { steps.push('cupid'); steps.push('lovers_meet'); }
    if (shouldCallRole('doppelganger')) steps.push('doppelganger');
  }
  if (shouldCallRole('guard')) steps.push('guard');
  steps.push('wolves');
  if (shouldCallRole('cursed_wolf', alphaInfectUsed)) steps.push('cursed_wolf');
  if (nightNumber >= 2 && nightNumber % 2 === 0 && shouldCallRole('white_wolf')) steps.push('white_wolf');
  if (shouldCallRole('serial_killer')) steps.push('serial_killer');
  if (shouldCallRole('arsonist')) steps.push('arsonist');
  if (shouldCallRole('seer')) steps.push('seer');
  if (shouldCallRole('witch', witchHealUsed && witchPoisonUsed)) steps.push('witch');
  steps.push('night_outro');
  return steps;
}

function resolveDeathsWithChains(players, initialDeaths, lovers, rules, doppelgangerTargetId) {
  const updatedPlayers = players.map((p) => ({ ...p }));
  const finalDeaths = [];
  const deadSet = new Set();
  let triggeredWolfCub = false;
  const triggeredHunters = [];
  const inheritanceEvents = [];
  const queue = [...initialDeaths];

  while (queue.length > 0) {
    const item = queue.shift();
    const target = updatedPlayers.find((p) => p.id === item.id);
    if (!target || !target.alive || deadSet.has(target.id)) continue;

    target.alive = false;
    target.deathReason = item.reason;
    deadSet.add(target.id);
    finalDeaths.push({ id: target.id, name: target.name, reason: item.reason });

    if (target.role === 'wolf_cub' && rules.wolfCubDoubleBite) triggeredWolfCub = true;
    if (target.role === 'hunter') triggeredHunters.push(target.id);

    if (doppelgangerTargetId && target.id === doppelgangerTargetId) {
      const doppel = updatedPlayers.find((p) => p.role === 'doppelganger' && p.alive);
      if (doppel) {
        const inheritedMeta = ROLES[target.role];
        doppel.role = target.role;
        doppel.faction = target.infected ? FACTIONS.WEREWOLF : inheritedMeta.faction;
        doppel.infected = target.infected;
        if (target.role === 'elder' && rules.elderShield) doppel.elderShieldIntact = true;
        inheritanceEvents.push(`🎭 Kẻ Nhân Bản ${doppel.name} đã kế thừa vai trò ${inheritedMeta.name} từ ${target.name}!`);
      }
    }

    if (lovers && lovers.length === 2 && lovers.includes(target.id)) {
      const partnerId = lovers.find((id) => id !== target.id);
      const partner = updatedPlayers.find((p) => p.id === partnerId);
      if (partner && partner.alive && !deadSet.has(partner.id)) {
        queue.push({ id: partner.id, reason: `Chết theo người yêu (${target.name})` });
      }
    }
  }
  return { updatedPlayers, finalDeaths, triggeredWolfCub, triggeredHunters, inheritanceEvents };
}

function checkVictoryCondition(players, lovers, rules, lynchedJester = null) {
  if (lynchedJester) {
    return {
      winner: 'jester',
      title: 'THẰNG NGỐ CHIẾN THẮNG!',
      description: `${lynchedJester.name} (Thằng Ngố) đã lừa thành công cả làng treo cổ mình vào ban ngày và giành chiến thắng độc lập!`,
      accent: 'from-purple-600 via-fuchsia-700 to-indigo-900',
    };
  }

  const alivePlayers = players.filter((p) => p.alive);
  if (alivePlayers.length === 0) {
    return {
      winner: 'draw',
      title: 'HÒA CẢ LÀNG',
      description: 'Không còn ai sống sót sau biến cố kinh hoàng. Ngôi làng chìm vào cõi vĩnh hằng.',
      accent: 'from-slate-600 to-slate-800',
    };
  }

  if (rules.mixedLoversSoloWin && lovers && lovers.length === 2 && alivePlayers.length === 2) {
    const [l1, l2] = lovers.map((id) => players.find((p) => p.id === id));
    if (l1 && l2 && l1.alive && l2.alive) {
      const f1 = l1.infected ? FACTIONS.WEREWOLF : l1.faction;
      const f2 = l2.infected ? FACTIONS.WEREWOLF : l2.faction;
      if (f1 !== f2) {
        return {
          winner: 'lovers',
          title: 'CẶP ĐÔI ĐỊNH MỆNH CHIẾN THẮNG!',
          description: `${l1.name} và ${l2.name} đã vượt qua ranh giới hai phe để sống sót bên nhau đến cuối cùng!`,
          accent: 'from-pink-600 to-rose-800',
        };
      }
    }
  }

  const alivePackWolves = alivePlayers.filter((p) => huntsWithWolves(p));
  const aliveArsonists = alivePlayers.filter((p) => p.role === 'arsonist');
  const aliveSerialKillers = alivePlayers.filter((p) => p.role === 'serial_killer');
  const aliveWhiteWolves = alivePlayers.filter((p) => p.role === 'white_wolf');
  const aliveVillagers = alivePlayers.filter((p) => p.faction === FACTIONS.VILLAGER && !p.infected);

  if (alivePlayers.length <= 2) {
    if (aliveArsonists.length === 1 && aliveSerialKillers.length === 0 && alivePackWolves.length === 0) {
      return {
        winner: 'arsonist',
        title: 'KẺ ĐỐT ĐỀN CHIẾN THẮNG!',
        description: `${aliveArsonists[0].name} đã biến toàn bộ ngôi làng thành tro tàn và sống sót cuối cùng!`,
        accent: 'from-orange-600 to-red-900',
      };
    }
    if (aliveSerialKillers.length === 1 && aliveArsonists.length === 0 && alivePackWolves.length === 0) {
      return {
        winner: 'serial_killer',
        title: 'SÁT THỦ BÓNG ĐÊM CHIẾN THẮNG!',
        description: `${aliveSerialKillers[0].name} đã hạ gục mọi đối thủ trong bóng tối và thống trị ngôi làng!`,
        accent: 'from-fuchsia-700 to-purple-950',
      };
    }
    if (aliveWhiteWolves.length === 1 && alivePackWolves.length === 1 && aliveArsonists.length === 0 && aliveSerialKillers.length === 0) {
      return {
        winner: 'white_wolf',
        title: 'SÓI TRẮNG CHIẾN THẮNG!',
        description: `${aliveWhiteWolves[0].name} (Sói Trắng) đã phản bội cả bầy Sói lẫn dân làng để độc chiếm ngôi làng!`,
        accent: 'from-slate-300 to-slate-600',
      };
    }
  }

  if (alivePackWolves.length === 0 && aliveArsonists.length === 0 && aliveSerialKillers.length === 0) {
    return {
      winner: 'villager',
      title: 'PHE DÂN LÀNG CHIẾN THẮNG!',
      description: 'Toàn bộ Ma Sói và các mối hiểm họa Phe Thứ Ba đã bị tiêu diệt. Ánh bình minh trở lại!',
      accent: 'from-emerald-600 to-teal-800',
    };
  }

  if (
    alivePackWolves.length > 0 &&
    aliveWhiteWolves.length === 0 &&
    aliveArsonists.length === 0 &&
    aliveSerialKillers.length === 0 &&
    alivePackWolves.length >= aliveVillagers.length + alivePlayers.filter((p) => p.faction === FACTIONS.THIRD_PARTY).length
  ) {
    return {
      winner: 'werewolf',
      title: 'PHE MA SÓI CHIẾN THẮNG!',
      description: 'Số lượng Ma Sói đã áp đảo hoàn toàn dân làng. Bóng tối bao trùm ngôi làng!',
      accent: 'from-red-700 to-rose-950',
    };
  }

  return null;
}

// ============================================================================
// 6. CAMPFIRE CIRCLE STAGE COMPONENT (AGROU-STYLE VISUAL ARENA)
// ============================================================================

function CampfireCircleStage({
  players,
  phase,
  nightNumber,
  dayNumber,
  morningDeaths = [],
  accusedId = null,
  voteCounts = {},
  notebook = {},
  onPlayerClick = null,
  compact = false,
}) {
  const isNight = phase === 'night' || phase === 'role_reveal';
  const isDanger = phase === 'hunter_shoot' || phase === 'day_defense' || phase === 'day_verdict';
  const accused = accusedId ? players.find((p) => p.id === accusedId) : null;
  const recentDeathIds = useMemo(() => new Set(morningDeaths.map((d) => d.id)), [morningDeaths]);

  const sizeClass = compact ? 'h-[310px] sm:h-[340px]' : 'h-[360px] sm:h-[430px]';
  const radiusPct = compact ? 39 : 40;

  return (
    <div
      className={`relative w-full ${sizeClass} rounded-3xl overflow-hidden border transition-all duration-1000 select-none ${
        isDanger
          ? 'bg-gradient-to-b from-[#2a0912] via-[#17060d] to-[#0a0408] border-red-500/60 shadow-[0_0_50px_rgba(220,38,38,0.28)]'
          : isNight
          ? 'bg-gradient-to-b from-[#0c0a1d] via-[#090714] to-[#05040b] border-purple-500/35 shadow-[0_0_50px_rgba(124,58,237,0.2)]'
          : 'bg-gradient-to-b from-[#2d181a] via-[#1c0f1b] to-[#0f0914] border-amber-500/45 shadow-[0_0_50px_rgba(245,158,11,0.2)]'
      }`}
    >
      {/* Animated Sky Elements */}
      {isNight ? (
        <>
          <div className="absolute top-4 right-5 w-10 h-10 rounded-full bg-gradient-to-br from-amber-100 to-amber-300/60 shadow-[0_0_30px_rgba(251,191,36,0.5)] opacity-80" />
          <div className="absolute top-6 left-8 w-1.5 h-1.5 rounded-full bg-amber-100/70 animate-pulse" />
          <div className="absolute top-14 left-1/4 w-1 h-1 rounded-full bg-purple-200/70 animate-ping" />
          <div className="absolute top-10 right-1/4 w-1.5 h-1.5 rounded-full bg-amber-200/60 animate-pulse" />
        </>
      ) : (
        <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-64 h-32 rounded-full bg-amber-500/20 blur-2xl" />
      )}

      {/* Subtle Village Circle Ring */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[74%] h-[74%] rounded-full border border-dashed border-amber-400/15 pointer-events-none" />

      {/* CENTER: CAMPFIRE OR ACCUSED SPOTLIGHT */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center justify-center text-center">
        {accused && (phase === 'day_defense' || phase === 'day_verdict') ? (
          <div className="flex flex-col items-center animate-pulse">
            <div className="relative">
              <div className="absolute -inset-3 rounded-full bg-red-600/35 blur-xl" />
              <div className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br ${getAvatarMeta(accused.avatar).bg} border-2 border-red-400 flex items-center justify-center text-3xl sm:text-4xl shadow-2xl`}>
                {getAvatarMeta(accused.avatar).icon}
              </div>
            </div>
            <span className="mt-1.5 px-2.5 py-0.5 rounded-full bg-red-950/90 border border-red-400/60 text-red-200 text-[11px] font-black">
              ⚖️ {accused.name}
            </span>
          </div>
        ) : (
          <div className="relative flex flex-col items-center">
            {/* Fire glow */}
            <div
              className={`absolute -inset-6 rounded-full blur-2xl transition-all duration-1000 ${
                isDanger
                  ? 'bg-red-600/45 animate-pulse'
                  : isNight
                  ? 'bg-orange-700/25 animate-pulse'
                  : 'bg-amber-500/40 animate-pulse'
              }`}
            />
            {/* Fire icon */}
            <div className={`relative text-4xl sm:text-5xl transition-transform duration-700 ${isNight ? 'scale-90 opacity-85' : 'scale-110'}`}>
              <span className="inline-block animate-bounce" style={{ animationDuration: isNight ? '3s' : '1.7s' }}>
                {isDanger ? '⚔️' : isNight ? '🔥' : '🔥'}
              </span>
            </div>
            <div className="mt-1 px-2.5 py-0.5 rounded-full bg-black/55 border border-amber-400/30 text-[10px] font-bold text-amber-200 tracking-wider">
              {isNight ? `ĐÊM ${nightNumber}` : `NGÀY ${dayNumber}`}
            </div>
          </div>
        )}
      </div>

      {/* PLAYERS AROUND THE CIRCLE */}
      {players.map((p, idx) => {
        const angle = (idx / Math.max(1, players.length)) * Math.PI * 2 - Math.PI / 2;
        const leftPct = 50 + radiusPct * Math.cos(angle);
        const topPct = 50 + radiusPct * Math.sin(angle);
        const av = getAvatarMeta(p.avatar);
        const votes = voteCounts[p.id] || 0;
        const note = notebook[p.id];
        const tagMeta = note?.tag ? SUSPICION_TAGS.find((t) => t.id === note.tag) : null;
        const isFreshVictim = phase === 'morning_report' && recentDeathIds.has(p.id);
        const isAccused = accusedId === p.id;

        return (
          <button
            key={p.id}
            type="button"
            onClick={() => onPlayerClick && onPlayerClick(p)}
            style={{ left: `${leftPct}%`, top: `${topPct}%` }}
            className={`absolute -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center group transition-transform ${
              onPlayerClick ? 'cursor-pointer hover:scale-110' : 'cursor-default'
            }`}
          >
            <div className="relative">
              {/* Avatar Circle */}
              <div
                className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center text-lg sm:text-2xl border-2 shadow-lg transition-all ${
                  !p.alive
                    ? 'bg-slate-900/90 border-slate-700 grayscale opacity-55'
                    : isAccused
                    ? `bg-gradient-to-br ${av.bg} border-red-400 ring-2 ring-red-500/70`
                    : `bg-gradient-to-br ${av.bg} ${av.ring}`
                }`}
              >
                {p.alive ? av.icon : '🪦'}
              </div>

              {/* Seat Number Badge */}
              <span className="absolute -top-1 -left-1 w-4 h-4 rounded-full bg-slate-950 border border-amber-400/50 text-[9px] font-black text-amber-300 flex items-center justify-center">
                {idx + 1}
              </span>

              {/* Fresh Claw Mark on Morning Victim */}
              {isFreshVictim && (
                <span className="absolute -top-1 -right-1 text-sm animate-bounce" title="Vừa thiệt mạng đêm qua">
                  🩸
                </span>
              )}

              {/* Live Vote Count Badge */}
              {votes > 0 && phase === 'day_vote' && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-red-600 border border-amber-300 text-white text-[10px] font-black flex items-center justify-center shadow-md animate-bounce">
                  {votes}
                </span>
              )}

              {/* Private Notebook Tag Badge */}
              {tagMeta && (
                <span
                  title={note.note ? `${tagMeta.label}: ${note.note}` : tagMeta.label}
                  className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-slate-950 border border-amber-400/70 text-[10px] flex items-center justify-center shadow"
                >
                  {tagMeta.icon}
                </span>
              )}
            </div>

            {/* Name Pill */}
            <span
              className={`mt-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold max-w-[68px] sm:max-w-[82px] truncate ${
                !p.alive
                  ? 'bg-black/60 text-slate-500 line-through'
                  : isAccused
                  ? 'bg-red-950/90 text-red-200 border border-red-500/50'
                  : 'bg-black/70 text-slate-100 border border-white/10'
              }`}
            >
              {p.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// ============================================================================
// 7. MAIN APPLICATION COMPONENT
// ============================================================================

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  // Entry Mode & Session
  const [clientMode, setClientMode] = useState(() => (getInitialRoomCodeFromUrl() ? 'player' : 'landing'));
  const [roomCode, setRoomCode] = useState(() => getInitialRoomCodeFromUrl() || '');
  const [joinInputCode, setJoinInputCode] = useState(() => getInitialRoomCodeFromUrl() || '');
  const [joinInputName, setJoinInputName] = useState('');
  const [joinAvatar, setJoinAvatar] = useState(AVATARS[0].id);
  const [joinError, setJoinError] = useState('');
  const [reconnecting, setReconnecting] = useState(false);

  // Firestore Room & Chats
  const [roomData, setRoomData] = useState(null);
  const [syncStatus, setSyncStatus] = useState('idle');
  const [chats, setChats] = useState([]);

  // Player Identity (Real or Simulated)
  const [myPlayerId, setMyPlayerId] = useState(null);
  const [simulatedPlayerId, setSimulatedPlayerId] = useState(null);

  // Audio (3 independent toggles) + Wake Lock + Auto-GM
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [ambientEnabled, setAmbientEnabled] = useState(false);
  const [autoVoice, setAutoVoice] = useState(true);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const wakeLockRef = useRef(null);

  const [autoMode, setAutoMode] = useState(true);
  const [autoPaused, setAutoPaused] = useState(false);
  const [publicScreenMode, setPublicScreenMode] = useState(false);
  const [autoCountdown, setAutoCountdown] = useState(0);
  const [autoTotalSec, setAutoTotalSec] = useState(1);
  const [nightResting, setNightResting] = useState(false);
  // Host Setup Local State
  const [offlinePlayerName, setOfflinePlayerName] = useState('');
  const [roleCounts, setRoleCounts] = useState(() => suggestRolesForCount(6));
  const [rules, setRules] = useState(DEFAULT_RULES);
  const [setupError, setSetupError] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);

  // Host Undo History & Dashboard
  const [history, setHistory] = useState([]);
  const [dashboardOpen, setDashboardOpen] = useState(false);
  const [dashboardUnlocked, setDashboardUnlocked] = useState(false);
  const [dashboardTab, setDashboardTab] = useState('players');
  const [dashboardChatChannel, setDashboardChatChannel] = useState('wolves');
  const [confirmModal, setConfirmModal] = useState(null);

  // Host Manual Overrides
  const [selectedTargets, setSelectedTargets] = useState([]);
  const [hostManualVotes, setHostManualVotes] = useState({});
  const [runoffCandidates, setRunoffCandidates] = useState(null);
  const [endgameTab, setEndgameTab] = useState('roles');

  // Player Client Local UI State
  const [holdingCard, setHoldingCard] = useState(false);
  const [playerNightPick, setPlayerNightPick] = useState([]);
  const [playerArsonMode, setPlayerArsonMode] = useState('douse');
  const [playerWitchHeal, setPlayerWitchHeal] = useState(false);
  const [playerWitchPoison, setPlayerWitchPoison] = useState(null);
  const [playerSeerPeeked, setPlayerSeerPeeked] = useState(false);
  const [playerHunterPick, setPlayerHunterPick] = useState(null);

  // Chat Drawer & Unread Tracking
  const [chatOpen, setChatOpen] = useState(false);
  const [activeChatChannel, setActiveChatChannel] = useState('village');
  const [chatInput, setChatInput] = useState('');
  const [lastReadChatTs, setLastReadChatTs] = useState(0);

  // Suspicion Notebook (Local per Player)
  const [notebook, setNotebook] = useState({});
  const [notebookOpen, setNotebookOpen] = useState(false);
  const [notebookTargetId, setNotebookTargetId] = useState(null);

  const transitionLockRef = useRef('');

  // Firestore Refs Helper (Strict RULE 1 path)
  const getRoomDocRef = useCallback(
    (code) => doc(db, 'artifacts', appId, 'public', 'data', 'werewolf_rooms', code),
    []
  );
  const getChatColRef = useCallback(
    (code) => collection(db, 'artifacts', appId, 'public', 'data', 'werewolf_rooms', code, 'chats'),
    []
  );

  // --------------------------------------------------------------------------
  // WAKE LOCK API (KEEP SCREEN AWAKE)
  // --------------------------------------------------------------------------
  const toggleWakeLock = useCallback(async () => {
    if (wakeLockActive) {
      try {
        await wakeLockRef.current?.release();
        wakeLockRef.current = null;
      } catch (e) {}
      setWakeLockActive(false);
      return;
    }
    try {
      if ('wakeLock' in navigator) {
        wakeLockRef.current = await navigator.wakeLock.request('screen');
        setWakeLockActive(true);
        wakeLockRef.current.addEventListener('release', () => setWakeLockActive(false));
      }
    } catch (e) {
      console.warn('WakeLock unavailable:', e);
    }
  }, [wakeLockActive]);

  useEffect(() => {
    const handleVisibility = async () => {
      if (document.visibilityState === 'visible' && wakeLockActive && 'wakeLock' in navigator) {
        try {
          wakeLockRef.current = await navigator.wakeLock.request('screen');
        } catch (e) {}
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [wakeLockActive]);

  // --------------------------------------------------------------------------
  // AUDIO & AMBIENT SYNC
  // --------------------------------------------------------------------------
  useEffect(() => {
    soundEngine.sfxEnabled = sfxEnabled;
  }, [sfxEnabled]);

  const game = roomData?.game || null;
  const isNightVisual = !game || game.phase === 'role_reveal' || game.phase === 'night';

  useEffect(() => {
    soundEngine.ambientEnabled = ambientEnabled;
    if (ambientEnabled) {
      soundEngine.startAmbient(isNightVisual ? 'night' : 'day');
    } else {
      soundEngine.stopAmbient();
    }
    return () => {
      if (!ambientEnabled) soundEngine.stopAmbient();
    };
  }, [ambientEnabled, isNightVisual]);

  // --------------------------------------------------------------------------
  // STEP A: FIREBASE AUTH (RULE 3)
  // --------------------------------------------------------------------------
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (e) {
        console.error('Auth error:', e);
      }
    };
    initAuth();
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // --------------------------------------------------------------------------
  // AUTO-RECONNECT FROM LOCALSTORAGE (BOTH HOST & PLAYER)
  // --------------------------------------------------------------------------
  useEffect(() => {
    if (!user) return;
    const urlCode = getInitialRoomCodeFromUrl();
    try {
      const raw = localStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (!saved?.roomCode) return;

      // If URL explicitly points to a different room, prefill name/avatar only
      if (urlCode && urlCode !== saved.roomCode) {
        setJoinInputName(saved.playerName || '');
        if (saved.avatar) setJoinAvatar(saved.avatar);
        return;
      }

      setReconnecting(true);
      getDoc(getRoomDocRef(saved.roomCode))
        .then((snap) => {
          if (snap.exists()) {
            setRoomCode(saved.roomCode);
            setJoinInputCode(saved.roomCode);
            setJoinInputName(saved.playerName || '');
            if (saved.avatar) setJoinAvatar(saved.avatar);
            if (saved.mode === 'host') {
              setClientMode('host');
            } else if (saved.mode === 'player' && saved.playerId) {
              setMyPlayerId(saved.playerId);
              setClientMode('player');
            }
          } else {
            localStorage.removeItem(SESSION_STORAGE_KEY);
          }
        })
        .catch(() => {})
        .finally(() => setReconnecting(false));
    } catch (e) {}
  }, [user, getRoomDocRef]);

  // --------------------------------------------------------------------------
  // STEP B: FIRESTORE REALTIME LISTENERS (ROOM + CHATS)
  // --------------------------------------------------------------------------
  useEffect(() => {
    if (!user || !roomCode) return;
    setSyncStatus('syncing');

    const unsubRoom = onSnapshot(
      getRoomDocRef(roomCode),
      (snap) => {
        if (snap.exists()) {
          setRoomData(snap.data());
          setSyncStatus('connected');
        } else {
          setRoomData(null);
          setSyncStatus('error');
        }
      },
      (err) => {
        console.error('Room snapshot error:', err);
        setSyncStatus('error');
      }
    );

    const unsubChats = onSnapshot(
      getChatColRef(roomCode),
      (snap) => {
        const list = [];
        snap.forEach((d) => list.push({ id: d.id, ...d.data() }));
        list.sort((a, b) => (a.ts || 0) - (b.ts || 0));
        setChats(list);
      },
      (err) => console.error('Chat snapshot error:', err)
    );

    return () => {
      unsubRoom();
      unsubChats();
    };
  }, [user, roomCode, getRoomDocRef, getChatColRef]);

  const writeRoomPatch = useCallback(
    async (patch) => {
      if (!user || !roomCode) return;
      try {
        await updateDoc(getRoomDocRef(roomCode), { ...patch, updatedAt: Date.now() });
      } catch (e) {
        console.error('Failed to update room:', e);
      }
    },
    [user, roomCode, getRoomDocRef]
  );

  // Sorted lobby players by seatOrder (for real-life circle matching)
  const lobbyPlayers = useMemo(() => {
    const map = roomData?.remotePlayers || {};
    return Object.values(map).sort((a, b) => (a.seatOrder ?? a.joinedAt ?? 0) - (b.seatOrder ?? b.joinedAt ?? 0));
  }, [roomData?.remotePlayers]);

  // Active client player identity
  const activeClientPlayerId = simulatedPlayerId || myPlayerId;
  const activeClientPlayer = game?.players?.find((p) => p.id === activeClientPlayerId) || null;
  const activeLobbyPlayer = lobbyPlayers.find((p) => p.id === activeClientPlayerId) || null;

  // Load & Save Personal Suspicion Notebook
  const notebookKey = roomCode && activeClientPlayerId ? `masoi_notebook_${roomCode}_${activeClientPlayerId}` : null;
  useEffect(() => {
    if (!notebookKey) return;
    try {
      const raw = localStorage.getItem(notebookKey);
      setNotebook(raw ? JSON.parse(raw) : {});
    } catch (e) {
      setNotebook({});
    }
  }, [notebookKey]);

  const updateNotebookEntry = (targetId, tag, noteText) => {
    setNotebook((prev) => {
      const next = { ...prev };
      if (!tag && !noteText) delete next[targetId];
      else next[targetId] = { tag: tag || '', note: noteText || '' };
      if (notebookKey) {
        try { localStorage.setItem(notebookKey, JSON.stringify(next)); } catch (e) {}
      }
      return next;
    });
  };

  // ==========================================================================
  // CHAT SYSTEM (VILLAGE GROUP CHAT + WOLVES / LOVERS / GRAVEYARD)
  // ==========================================================================

  const isHostView = clientMode === 'host' && !simulatedPlayerId;
  const canUseRoomChat = Boolean(roomCode) && (isHostView || Boolean(activeLobbyPlayer || activeClientPlayer));

  const availableChatChannels = useMemo(() => {
    if (!canUseRoomChat) return [];
    const list = [
      { id: 'village', label: '💬 Chat Làng', cls: 'text-amber-200 border-amber-400/50' },
    ];
    if (!isHostView && game && activeClientPlayer) {
      if (activeClientPlayer.alive && huntsWithWolves(activeClientPlayer)) {
        list.push({ id: 'wolves', label: '🐺 Bầy Sói', cls: 'text-red-300 border-red-500/50' });
      }
      if (game.lovers?.includes(activeClientPlayer.id)) {
        list.push({ id: 'lovers', label: '💘 Cặp Đôi', cls: 'text-pink-300 border-pink-500/50' });
      }
      if (!activeClientPlayer.alive) {
        list.push({ id: 'graveyard', label: '🪦 Nghĩa Địa', cls: 'text-slate-300 border-slate-500/50' });
      }
    }
    return list;
  }, [canUseRoomChat, isHostView, game, activeClientPlayer]);

  useEffect(() => {
    if (availableChatChannels.length > 0 && !availableChatChannels.some((c) => c.id === activeChatChannel)) {
      setActiveChatChannel(availableChatChannels[0].id);
    }
  }, [availableChatChannels, activeChatChannel]);

  const chatSenderId = isHostView ? 'host_gm' : activeClientPlayerId;

  const unreadChatCount = useMemo(() => {
    if (availableChatChannels.length === 0) return 0;
    const allowedIds = new Set(availableChatChannels.map((c) => c.id));
    return chats.filter(
      (m) => allowedIds.has(m.channel) && (m.ts || 0) > lastReadChatTs && m.senderId !== chatSenderId
    ).length;
  }, [chats, availableChatChannels, lastReadChatTs, chatSenderId]);

  const chatSendRestriction = useMemo(() => {
    if (activeChatChannel !== 'village') return null;
    if (isHostView) return null;
    if (!game || roomData?.status === 'lobby' || game.phase === 'game_over') return null;
    if (activeClientPlayer && !activeClientPlayer.alive) {
      return '🪦 Bạn đã chết — hãy chuyển sang kênh Nghĩa Địa để trò chuyện.';
    }
    if (game.phase === 'night') {
      return '🌙 Ban đêm Chat Làng tạm khóa tới khi trời sáng (Sói & Cặp đôi vẫn chat ở kênh riêng).';
    }
    return null;
  }, [activeChatChannel, isHostView, game, roomData?.status, activeClientPlayer]);

  const handleSendChat = async () => {
    const text = chatInput.trim();
    if (!text || !roomCode || chatSendRestriction) return;
    const senderName = isHostView
      ? '👑 Quản trò'
      : activeClientPlayer?.name || activeLobbyPlayer?.name || 'Người chơi';
    const senderAvatar = isHostView
      ? 'av9'
      : activeClientPlayer?.avatar || activeLobbyPlayer?.avatar || AVATARS[0].id;
    setChatInput('');
    soundEngine.playClick();
    try {
      await addDoc(getChatColRef(roomCode), {
        channel: activeChatChannel,
        senderId: chatSenderId || 'unknown',
        senderName,
        senderAvatar,
        isHost: isHostView,
        text,
        ts: Date.now(),
      });
    } catch (e) {
      console.error('Chat send error:', e);
    }
  };

  // ==========================================================================
  // CORE GAME ENGINE (HOST)
  // ==========================================================================

  const totalRolesSelected = useMemo(
    () => Object.values(roleCounts).reduce((sum, n) => sum + n, 0),
    [roleCounts]
  );

  const handleRoleCountChange = (roleId, delta) => {
    const isUnique = [
      'seer', 'guard', 'witch', 'hunter', 'cupid', 'elder', 'little_girl',
      'wolf_cub', 'cursed_wolf', 'jester', 'arsonist', 'serial_killer', 'doppelganger', 'white_wolf',
    ].includes(roleId);
    setRoleCounts((prev) => {
      const current = prev[roleId] || 0;
      return { ...prev, [roleId]: Math.max(0, Math.min(isUnique ? 1 : 12, current + delta)) };
    });
    setSetupError('');
    soundEngine.playClick();
  };

  const commitGameUpdate = useCallback(
    async (updater, extraRoomPatch = {}) => {
      if (!roomData?.game) return;
      const current = roomData.game;
      setHistory((h) => [...h.slice(-20), current]);
      const nextGame = typeof updater === 'function' ? updater(current) : updater;
      await writeRoomPatch({ game: nextGame, ...extraRoomPatch });
    },
    [roomData, writeRoomPatch]
  );

  const handleUndo = async () => {
    if (history.length === 0) return;
    soundEngine.playClick();
    const prevSnapshot = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setSelectedTargets([]);
    setDashboardOpen(false);
    transitionLockRef.current = '';
    await writeRoomPatch({
      game: prevSnapshot,
      remoteActions: {},
      hunterAction: null,
      votes: {},
      verdictVotes: {},
    });
  };

  const handleStartGame = async () => {
    if (lobbyPlayers.length < 5) return setSetupError('Cần ít nhất 5 người chơi để bắt đầu.');
    if (totalRolesSelected !== lobbyPlayers.length) {
      return setSetupError(`Tổng số vai (${totalRolesSelected}) phải bằng số người chơi (${lobbyPlayers.length}).`);
    }
    const threatCount =
      WOLF_ROLE_IDS.reduce((s, id) => s + (roleCounts[id] || 0), 0) +
      (roleCounts.arsonist || 0) + (roleCounts.serial_killer || 0) + (roleCounts.white_wolf || 0);
    if (threatCount < 1) return setSetupError('Cần ít nhất 1 Ma Sói hoặc sát thủ Phe Thứ Ba.');

    const deck = [];
    Object.entries(roleCounts).forEach(([roleId, count]) => {
      for (let i = 0; i < count; i++) deck.push(roleId);
    });
    const shuffledRoles = shuffleArray(deck);

    const players = lobbyPlayers.map((lp, idx) => {
      const roleId = shuffledRoles[idx];
      const meta = ROLES[roleId];
      return {
        id: lp.id,
        name: lp.name.trim() || `Người chơi ${idx + 1}`,
        avatar: lp.avatar || AVATARS[idx % AVATARS.length].id,
        isRemote: Boolean(lp.isRemote),
        role: roleId,
        faction: meta.faction,
        alive: true,
        infected: false,
        doused: false,
        elderShieldIntact: roleId === 'elder' && rules.elderShield,
        deathReason: null,
      };
    });

    const newGame = {
      phase: 'role_reveal',
      nightNumber: 1,
      dayNumber: 1,
      players,
      rules: { ...rules },
      lovers: [],
      doppelgangerTargetId: null,
      lastProtectedId: null,
      witchHealUsed: false,
      witchPoisonUsed: false,
      alphaInfectUsed: false,
      villagerPowersLost: false,
      wolvesDoubleBiteNextNight: false,
      wolvesDoubleBiteTonight: false,
      nightQueue: [],
      nightStepIndex: 0,
      nightActions: {},
      morningDeaths: [],
      pendingHunters: [],
      hunterReturnPhase: 'day_discussion',
      lastHunterBanner: null,
      accusedId: null,
      logs: [],
      victory: null,
    };

    soundEngine.playWolfHowl();
    setHistory([]);
    setSelectedTargets([]);
    transitionLockRef.current = '';
    await writeRoomPatch({
      status: 'playing',
      game: newGame,
      roleAck: {},
      remoteActions: {},
      hunterAction: null,
      discussionReady: {},
      votes: {},
      verdictVotes: {},
    });
  };

  // ==========================================================================
  // NIGHT ORCHESTRATION & RESOLUTION
  // ==========================================================================

  const startNightPhase = useCallback((currentGame, nextNightNum) => {
    const updated = {
      ...currentGame,
      phase: 'night',
      nightNumber: nextNightNum,
      accusedId: null,
      wolvesDoubleBiteTonight: currentGame.wolvesDoubleBiteNextNight,
      wolvesDoubleBiteNextNight: false,
      lastHunterBanner: null,
      nightActions: {
        protectedId: null, wolfTargets: [], alphaInfectedId: null,
        whiteWolfTarget: null, skTarget: null, arsonistAction: null,
        seerTarget: null, witchHealedId: null, witchPoisonedId: null,
      },
      nightStepIndex: 0,
    };
    updated.nightQueue = buildNightQueue(updated);
    soundEngine.playWolfHowl();
    return updated;
  }, []);

  const currentNightStep = game?.phase === 'night' ? game.nightQueue[game.nightStepIndex] : null;
  const isCurrentNightRoleDead = useMemo(() => {
    if (!game || game.phase !== 'night') return false;
    const roleSteps = ['cupid', 'doppelganger', 'guard', 'cursed_wolf', 'white_wolf', 'serial_killer', 'arsonist', 'seer', 'witch'];
    return roleSteps.includes(currentNightStep) ? !isRoleAlive(game.players, currentNightStep) : false;
  }, [game, currentNightStep]);

  const getModeratorScript = useCallback((g) => {
    if (!g) return '';
    if (g.phase === 'role_reveal') return 'Mọi người hãy nhấn giữ trên điện thoại để xem vai trò bí mật rồi bấm Sẵn sàng.';
    if (g.phase === 'night') {
      const step = g.nightQueue[g.nightStepIndex];
      const map = {
        night_intro: `Đêm thứ ${g.nightNumber} buông xuống. Cả làng hãy nhắm mắt lại, trời đã tối...`,
        cupid: 'Thần Tình Yêu Cupid ơi, hãy thức dậy và chọn hai người se duyên trên điện thoại.',
        lovers_meet: 'Hai người yêu nhau hãy xem tên đối phương trên điện thoại và bấm xác nhận.',
        doppelganger: 'Kẻ Nhân Bản ơi, hãy thức dậy và chọn một người làm Bản gốc.',
        guard: 'Bảo vệ ơi, hãy thức dậy và chọn một người để che chở đêm nay.',
        wolves: g.wolvesDoubleBiteTonight
          ? 'Bầy Ma Sói ơi, Sói con đã ngã xuống! Đêm nay các ngươi được cắn HAI người.'
          : 'Bầy Ma Sói ơi, hãy thức dậy, trao đổi qua Chat Sói và thống nhất chọn một nạn nhân.',
        cursed_wolf: 'Sói Nguyền ơi, bạn có muốn nguyền rủa nạn nhân đêm nay thành Ma Sói không?',
        white_wolf: 'Sói Trắng ơi, đêm chẵn đã đến. Bạn có muốn bí mật ám sát một con Sói khác không?',
        serial_killer: 'Sát Thủ Bóng Đêm ơi, hãy thức dậy và chọn mục tiêu ám sát đêm nay.',
        arsonist: 'Kẻ Đốt Đền ơi, hãy chọn tẩm xăng một nhà hoặc châm lửa thiêu rụi tất cả.',
        seer: 'Tiên tri ơi, hãy thức dậy và chọn một người để soi thấu tâm can họ.',
        witch: 'Phù thủy ơi, hãy thức dậy. Xem ai vừa bị Sói cắn và quyết định dùng bình thuốc.',
        night_outro: 'Mọi chức năng hãy nhắm mắt lại. Chuẩn bị đón ánh bình minh...',
      };
      return map[step] || '';
    }
    if (g.phase === 'morning_report') {
      return g.morningDeaths.length === 0
        ? `Trời đã sáng! Đêm thứ ${g.nightNumber} bình yên, không có ai thiệt mạng.`
        : `Trời đã sáng! Đêm qua ngôi làng đã mất đi: ${g.morningDeaths.map((d) => d.name).join(', ')}.`;
    }
    if (g.phase === 'hunter_shoot') {
      const hunter = g.players.find((p) => p.id === g.pendingHunters[0]);
      return `Thợ săn ${hunter?.name || ''} đã ngã xuống! Hãy chọn ngay 1 người còn sống trên điện thoại để bắn kéo theo!`;
    }
    if (g.phase === 'day_discussion') {
      return `Ngày thứ ${g.dayNumber} bắt đầu. Cả làng hãy thảo luận quanh lửa trại và bấm Sẵn sàng bỏ phiếu!`;
    }
    if (g.phase === 'day_vote') {
      return 'Bắt đầu bỏ phiếu! Mọi người hãy chọn người nghi ngờ trực tiếp trên điện thoại.';
    }
    if (g.phase === 'day_defense') {
      const acc = g.players.find((p) => p.id === g.accusedId);
      return `${acc?.name || 'Bị cáo'} đang đứng giữa vòng tròn lửa trại! Bạn có ${g.rules.defenseSeconds || 25} giây để biện hộ lần cuối!`;
    }
    if (g.phase === 'day_verdict') {
      const acc = g.players.find((p) => p.id === g.accusedId);
      return `Hết giờ biện hộ! Cả làng hãy bấm phán quyết trên điện thoại: Treo cổ hay Tha thứ cho ${acc?.name || 'bị cáo'}?`;
    }
    if (g.phase === 'game_over' && g.victory) {
      return `Trò chơi kết thúc! ${g.victory.title}. ${g.victory.description}`;
    }
    return '';
  }, []);

  useEffect(() => {
    if (clientMode !== 'host' || !game) return;
    const script = getModeratorScript(game);
    if (script && autoVoice) speakVietnamese(script, true);
    if (game.phase === 'day_defense') soundEngine.playHeartbeat();
    if (game.phase === 'day_verdict') soundEngine.playGavel();
  }, [clientMode, game?.phase, game?.nightStepIndex, game?.nightNumber, game?.dayNumber, autoVoice, getModeratorScript]);

  const resolveNightPhase = useCallback((g) => {
    const { players, nightActions, rules, lovers, nightNumber, doppelgangerTargetId } = g;
    const workingPlayers = players.map((p) => ({ ...p }));
    const initialDeaths = [];
    const nightLogEntries = [];
    let villagerPowersLost = g.villagerPowersLost || false;
    const getName = (id) => workingPlayers.find((p) => p.id === id)?.name || 'Không rõ';

    if (nightActions.protectedId) nightLogEntries.push(`🛡️ Bảo vệ che chở cho ${getName(nightActions.protectedId)}`);

    (nightActions.wolfTargets || []).forEach((targetId) => {
      const target = workingPlayers.find((p) => p.id === targetId);
      if (!target || !target.alive) return;
      if (nightActions.alphaInfectedId === targetId) {
        target.infected = true;
        target.faction = FACTIONS.WEREWOLF;
        nightLogEntries.push(`🩸 Sói Nguyền nguyền rủa ${target.name} gia nhập Phe Ma Sói!`);
        return;
      }
      if (target.role === 'serial_killer') {
        nightLogEntries.push(`🗡️ Sói cắn nhầm Sát Thủ ${target.name}!`);
        if (rules.skCounterKillsWolf) {
          const aliveWolf = workingPlayers.find((p) => huntsWithWolves(p) && p.alive);
          if (aliveWolf) {
            initialDeaths.push({ id: aliveWolf.id, reason: `Bị Sát Thủ ${target.name} phản đòn` });
            nightLogEntries.push(`🗡️ Sát Thủ ${target.name} phản đòn hạ sát ${aliveWolf.name}!`);
          }
        }
        return;
      }
      if (nightActions.protectedId === targetId) {
        nightLogEntries.push(`🐺 Sói cắn ${target.name} nhưng được Bảo vệ chặn đứng.`);
        return;
      }
      if (nightActions.witchHealedId === targetId) {
        nightLogEntries.push(`🧪 Phù thủy cứu sống ${target.name}.`);
        return;
      }
      if (target.role === 'elder' && target.elderShieldIntact && rules.elderShield) {
        target.elderShieldIntact = false;
        nightLogEntries.push(`🧙‍♂️ Già làng ${target.name} chịu được 1 lần Sói cắn!`);
        return;
      }
      initialDeaths.push({ id: targetId, reason: 'Bị Ma Sói cắn' });
      nightLogEntries.push(`🐺 Ma Sói cắn chết ${target.name}.`);
    });

    if (nightActions.whiteWolfTarget) {
      initialDeaths.push({ id: nightActions.whiteWolfTarget, reason: 'Bị Sói Trắng ám sát' });
      nightLogEntries.push(`🤍🐺 Sói Trắng ám sát ${getName(nightActions.whiteWolfTarget)}.`);
    }
    if (nightActions.skTarget) {
      if (nightActions.protectedId === nightActions.skTarget) {
        nightLogEntries.push(`🗡️ Sát Thủ tấn công ${getName(nightActions.skTarget)} nhưng được Bảo vệ cứu.`);
      } else {
        initialDeaths.push({ id: nightActions.skTarget, reason: 'Bị Sát Thủ Bóng Đêm ám sát' });
        nightLogEntries.push(`🗡️ Sát Thủ hạ sát ${getName(nightActions.skTarget)}.`);
      }
    }
    if (nightActions.arsonistAction) {
      const { mode, targetId } = nightActions.arsonistAction;
      if (mode === 'douse' && targetId) {
        const target = workingPlayers.find((p) => p.id === targetId);
        if (target && target.alive) {
          target.doused = true;
          nightLogEntries.push(`🛢️ Kẻ Đốt Đền tẩm xăng nhà ${target.name}.`);
        }
      } else if (mode === 'ignite') {
        const dousedVictims = workingPlayers.filter((p) => p.alive && p.doused);
        if (dousedVictims.length > 0) {
          dousedVictims.forEach((v) => {
            v.doused = false;
            initialDeaths.push({ id: v.id, reason: 'Bị thiêu rụi bởi Kẻ Đốt Đền' });
          });
          nightLogEntries.push(`🔥 Kẻ Đốt Đền CHÂM LỬA! Thiêu rụi: ${dousedVictims.map((v) => v.name).join(', ')}.`);
        }
      }
    }
    if (nightActions.witchPoisonedId) {
      const pTarget = workingPlayers.find((p) => p.id === nightActions.witchPoisonedId);
      initialDeaths.push({ id: nightActions.witchPoisonedId, reason: 'Bị Phù thủy đầu độc' });
      nightLogEntries.push(`☠️ Phù thủy đầu độc ${getName(nightActions.witchPoisonedId)}.`);
      if (pTarget?.role === 'elder' && rules.elderCurseOnVillagerKill) villagerPowersLost = true;
    }
    if (nightActions.seerTarget) nightLogEntries.push(`🔮 Tiên tri đã soi ${getName(nightActions.seerTarget)}.`);

    const { updatedPlayers, finalDeaths, triggeredWolfCub, triggeredHunters, inheritanceEvents } =
      resolveDeathsWithChains(workingPlayers, initialDeaths, lovers, rules, doppelgangerTargetId);

    inheritanceEvents.forEach((msg) => nightLogEntries.push(msg));
    if (finalDeaths.length > 0) soundEngine.playDeathGong();
    else soundEngine.playMorningBell();

    const newLogs = [
      ...g.logs,
      { type: 'night', round: nightNumber, text: nightLogEntries.length > 0 ? nightLogEntries.join(' | ') : 'Đêm yên ắng.' },
    ];
    const victory = triggeredHunters.length === 0 ? checkVictoryCondition(updatedPlayers, lovers, rules) : null;
    if (victory) soundEngine.playVictoryFanfare();

    return {
      ...g,
      players: updatedPlayers,
      villagerPowersLost,
      lastProtectedId: nightActions.protectedId || null,
      wolvesDoubleBiteNextNight: g.wolvesDoubleBiteNextNight || triggeredWolfCub,
      morningDeaths: finalDeaths,
      pendingHunters: triggeredHunters,
      hunterReturnPhase: 'day_discussion',
      logs: newLogs,
      victory,
      phase: victory ? 'game_over' : 'morning_report',
    };
  }, []);

  const advanceNightStep = useCallback(
    async (customPatch = {}) => {
      soundEngine.playClick();
      setSelectedTargets([]);
      const restSec = game?.rules?.nightRestSeconds ?? 5;
      const isRoleStep =
        game?.phase === 'night' &&
        !['night_intro', 'night_outro'].includes(game.nightQueue[game.nightStepIndex]);

      if (isRoleStep && restSec > 0 && !nightResting && autoMode) {
        setNightResting(true);
        setAutoTotalSec(restSec);
        setAutoCountdown(restSec);
        speakVietnamese('Đã xong lượt. Hãy nhắm mắt lại...', autoVoice);
        await commitGameUpdate(
          (prev) => ({
            ...prev,
            ...customPatch,
            nightActions: { ...prev.nightActions, ...(customPatch.nightActions || {}) },
          }),
          { remoteActions: {} }
        );
        return;
      }

      setNightResting(false);
      await commitGameUpdate(
        (prev) => {
          const merged = {
            ...prev,
            ...customPatch,
            nightActions: { ...prev.nightActions, ...(customPatch.nightActions || {}) },
          };
          const nextIdx = merged.nightStepIndex + 1;
          return nextIdx < merged.nightQueue.length
            ? { ...merged, nightStepIndex: nextIdx }
            : resolveNightPhase(merged);
        },
        { remoteActions: {} }
      );
    },
    [commitGameUpdate, resolveNightPhase, game, nightResting, autoMode, autoVoice]
  );

  const buildNightPatchFromRemote = useCallback(
    (step, actionsMap) => {
      if (!actionsMap || !game) return {};
      const entries = Object.values(actionsMap);
      if (entries.length === 0) return {};
      if (step === 'wolves') {
        const maxTargets = game.wolvesDoubleBiteTonight ? 2 : 1;
        const counts = {};
        entries.forEach((e) => (e.targets || []).forEach((tid) => { counts[tid] = (counts[tid] || 0) + 1; }));
        const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, maxTargets).map(([id]) => id);
        return { nightActions: { wolfTargets: sorted } };
      }
      const first = entries[0];
      if (step === 'cupid' && first.targets?.length === 2) return { lovers: first.targets };
      if (step === 'doppelganger' && first.targets?.[0]) return { doppelgangerTargetId: first.targets[0] };
      if (step === 'guard' && first.targets?.[0]) return { nightActions: { protectedId: first.targets[0] } };
      if (step === 'cursed_wolf') {
        const victimId = game.nightActions?.wolfTargets?.[0];
        return {
          alphaInfectUsed: game.alphaInfectUsed || Boolean(first.infect && victimId),
          nightActions: { alphaInfectedId: first.infect && victimId ? victimId : null },
        };
      }
      if (step === 'white_wolf') return { nightActions: { whiteWolfTarget: first.targets?.[0] || null } };
      if (step === 'serial_killer' && first.targets?.[0]) return { nightActions: { skTarget: first.targets[0] } };
      if (step === 'arsonist') {
        return { nightActions: { arsonistAction: { mode: first.arsonMode || 'douse', targetId: first.targets?.[0] || null } } };
      }
      if (step === 'seer' && first.targets?.[0]) return { nightActions: { seerTarget: first.targets[0] } };
      if (step === 'witch') {
        const victimId = game.nightActions?.wolfTargets?.[0] || null;
        return {
          witchHealUsed: game.witchHealUsed || Boolean(first.useHeal),
          witchPoisonUsed: game.witchPoisonUsed || Boolean(first.poisonTarget),
          nightActions: { witchHealedId: first.useHeal ? victimId : null, witchPoisonedId: first.poisonTarget || null },
        };
      }
      return {};
    },
    [game]
  );

  // ==========================================================================
  // DAY, HUNTER, VOTING, AGROU DEFENSE & VERDICT HANDLERS
  // ==========================================================================

  const handleProceedFromMorning = useCallback(async () => {
    if (!game) return;
    soundEngine.playClick();
    if (game.pendingHunters.length > 0) {
      await commitGameUpdate((prev) => ({ ...prev, phase: 'hunter_shoot' }), { hunterAction: null });
      return;
    }
    const victory = checkVictoryCondition(game.players, game.lovers, game.rules);
    if (victory) {
      soundEngine.playVictoryFanfare();
      await commitGameUpdate((prev) => ({ ...prev, victory, phase: 'game_over' }));
      return;
    }
    await commitGameUpdate((prev) => ({ ...prev, phase: 'day_discussion' }), { discussionReady: {} });
  }, [game, commitGameUpdate]);

  const handleHunterShoot = useCallback(
    async (targetId) => {
      if (targetId) soundEngine.playGunshot();
      else soundEngine.playClick();

      await commitGameUpdate(
        (prev) => {
          const hunterId = prev.pendingHunters[0];
          const hunter = prev.players.find((p) => p.id === hunterId);
          const remainingHunters = prev.pendingHunters.slice(1);
          let updatedPlayers = prev.players;
          let triggeredWolfCub = false;
          let newHunters = [];
          let logText = `🏹 Thợ săn ${hunter?.name} đã quyết định không bắn ai.`;
          let bannerText = `Thợ săn ${hunter?.name} đã buông súng, không kéo theo ai.`;

          if (targetId) {
            const res = resolveDeathsWithChains(
              prev.players,
              [{ id: targetId, reason: `Bị Thợ săn ${hunter?.name} bắn kéo theo` }],
              prev.lovers,
              prev.rules,
              prev.doppelgangerTargetId
            );
            updatedPlayers = res.updatedPlayers;
            triggeredWolfCub = res.triggeredWolfCub;
            newHunters = res.triggeredHunters;
            const shotNames = res.finalDeaths.map((d) => d.name).join(', ');
            logText = `🔫 Thợ săn ${hunter?.name} bắn kéo theo: ${shotNames}. ${res.inheritanceEvents.join(' ')}`;
            bannerText = `🔫 ĐOÀNG! Thợ săn ${hunter?.name} đã bắn kéo theo: ${shotNames}!`;
            speakVietnamese(bannerText, autoVoice);
          }

          const nextPending = [...remainingHunters, ...newHunters];
          const newLogs = [...prev.logs, { type: 'day', round: prev.dayNumber, text: logText }];
          const victory = nextPending.length === 0 ? checkVictoryCondition(updatedPlayers, prev.lovers, prev.rules) : null;
          if (victory) soundEngine.playVictoryFanfare();

          if (victory) {
            return { ...prev, players: updatedPlayers, wolvesDoubleBiteNextNight: prev.wolvesDoubleBiteNextNight || triggeredWolfCub, pendingHunters: [], lastHunterBanner: bannerText, logs: newLogs, victory, phase: 'game_over' };
          }
          if (nextPending.length > 0) {
            return { ...prev, players: updatedPlayers, wolvesDoubleBiteNextNight: prev.wolvesDoubleBiteNextNight || triggeredWolfCub, pendingHunters: nextPending, lastHunterBanner: bannerText, logs: newLogs, phase: 'hunter_shoot' };
          }
          if (prev.hunterReturnPhase === 'next_night') {
            return startNightPhase({ ...prev, players: updatedPlayers, wolvesDoubleBiteNextNight: prev.wolvesDoubleBiteNextNight || triggeredWolfCub, pendingHunters: [], lastHunterBanner: bannerText, logs: newLogs, dayNumber: prev.dayNumber + 1 }, prev.nightNumber + 1);
          }
          return { ...prev, players: updatedPlayers, wolvesDoubleBiteNextNight: prev.wolvesDoubleBiteNextNight || triggeredWolfCub, pendingHunters: [], lastHunterBanner: bannerText, logs: newLogs, phase: 'day_discussion' };
        },
        { hunterAction: null, discussionReady: {} }
      );
    },
    [commitGameUpdate, startNightPhase, autoVoice]
  );

  const handleStartVoting = useCallback(async () => {
    soundEngine.playClick();
    setHostManualVotes({});
    setRunoffCandidates(null);
    await commitGameUpdate((prev) => ({ ...prev, phase: 'day_vote', accusedId: null }), { votes: {}, discussionReady: {} });
  }, [commitGameUpdate]);

  const mergedVotesMap = useMemo(() => ({ ...(roomData?.votes || {}), ...hostManualVotes }), [roomData?.votes, hostManualVotes]);

  const handleExecuteLynch = useCallback(
    async (lynchedId) => {
      if (lynchedId) soundEngine.playDeathGong();
      else soundEngine.playClick();

      await commitGameUpdate(
        (prev) => {
          if (!lynchedId) {
            const newLogs = [...prev.logs, { type: 'vote', round: prev.dayNumber, text: `🕊️ Ngày ${prev.dayNumber}: Không có ai bị treo cổ.` }];
            return startNightPhase({ ...prev, accusedId: null, logs: newLogs, dayNumber: prev.dayNumber + 1 }, prev.nightNumber + 1);
          }

          const lynchedTarget = prev.players.find((p) => p.id === lynchedId);
          if (lynchedTarget && lynchedTarget.role === 'jester') {
            const jesterWin = checkVictoryCondition(prev.players, prev.lovers, prev.rules, lynchedTarget);
            soundEngine.playVictoryFanfare();
            return {
              ...prev,
              accusedId: null,
              players: prev.players.map((p) => (p.id === lynchedId ? { ...p, alive: false, deathReason: 'Bị treo cổ (Thằng Ngố thắng)' } : p)),
              logs: [...prev.logs, { type: 'vote', round: prev.dayNumber, text: `🃏 Ngày ${prev.dayNumber}: Treo cổ nhầm Thằng Ngố ${lynchedTarget.name}!` }],
              victory: jesterWin,
              phase: 'game_over',
            };
          }

          let villagerPowersLost = prev.villagerPowersLost || false;
          if (lynchedTarget?.role === 'elder' && prev.rules.elderCurseOnVillagerKill) villagerPowersLost = true;

          const res = resolveDeathsWithChains(
            prev.players,
            [{ id: lynchedId, reason: 'Bị dân làng treo cổ' }],
            prev.lovers,
            prev.rules,
            prev.doppelgangerTargetId
          );

          const deadSummary = res.finalDeaths.map((d) => `${d.name} (${d.reason})`).join(', ');
          const newLogs = [...prev.logs, { type: 'vote', round: prev.dayNumber, text: `⚖️ Ngày ${prev.dayNumber}: Treo cổ → ${deadSummary}. ${res.inheritanceEvents.join(' ')}` }];
          const victory = res.triggeredHunters.length === 0 ? checkVictoryCondition(res.updatedPlayers, prev.lovers, prev.rules) : null;

          if (victory) {
            soundEngine.playVictoryFanfare();
            return { ...prev, accusedId: null, players: res.updatedPlayers, villagerPowersLost, wolvesDoubleBiteNextNight: prev.wolvesDoubleBiteNextNight || res.triggeredWolfCub, logs: newLogs, victory, phase: 'game_over' };
          }
          if (res.triggeredHunters.length > 0) {
            return { ...prev, accusedId: null, players: res.updatedPlayers, villagerPowersLost, wolvesDoubleBiteNextNight: prev.wolvesDoubleBiteNextNight || res.triggeredWolfCub, pendingHunters: res.triggeredHunters, hunterReturnPhase: 'next_night', logs: newLogs, phase: 'hunter_shoot' };
          }
          return startNightPhase({ ...prev, accusedId: null, players: res.updatedPlayers, villagerPowersLost, wolvesDoubleBiteNextNight: prev.wolvesDoubleBiteNextNight || res.triggeredWolfCub, logs: newLogs, dayNumber: prev.dayNumber + 1 }, prev.nightNumber + 1);
        },
        { votes: {}, verdictVotes: {}, hunterAction: null }
      );
    },
    [commitGameUpdate, startNightPhase]
  );

  const evaluateVotesAndProceed = useCallback(async () => {
    if (!game) return;
    const tally = {};
    Object.values(mergedVotesMap).forEach((tid) => {
      if (tid && tid !== 'skip') tally[tid] = (tally[tid] || 0) + 1;
    });
    const sorted = Object.entries(tally).sort((a, b) => b[1] - a[1]);
    const maxVotes = sorted.length > 0 ? sorted[0][1] : 0;
    const topIds = sorted.filter(([, c]) => c === maxVotes).map(([id]) => id);

    if (topIds.length === 1 && maxVotes > 0) {
      if (game.rules.agrouDefenseVerdict) {
        await commitGameUpdate((prev) => ({ ...prev, phase: 'day_defense', accusedId: topIds[0] }), { votes: {}, verdictVotes: {} });
      } else {
        await handleExecuteLynch(topIds[0]);
      }
    } else if (topIds.length > 1 && maxVotes > 0 && game.rules.tieHandling === 'revote' && !runoffCandidates) {
      setRunoffCandidates(topIds);
      setHostManualVotes({});
      speakVietnamese('Hòa phiếu! Cả làng hãy bỏ phiếu lại giữa những người bằng phiếu.', autoVoice);
      await writeRoomPatch({ votes: {} });
    } else {
      await handleExecuteLynch(null);
    }
  }, [game, mergedVotesMap, runoffCandidates, commitGameUpdate, handleExecuteLynch, writeRoomPatch, autoVoice]);

  const handleStartVerdict = useCallback(async () => {
    soundEngine.playGavel();
    await commitGameUpdate((prev) => ({ ...prev, phase: 'day_verdict' }), { verdictVotes: {} });
  }, [commitGameUpdate]);

  const evaluateVerdictAndProceed = useCallback(async () => {
    if (!game) return;
    const vMap = roomData?.verdictVotes || {};
    let guilty = 0;
    let innocent = 0;
    Object.values(vMap).forEach((v) => {
      if (v === 'guilty') guilty++;
      else if (v === 'innocent') innocent++;
    });

    if (guilty > innocent) {
      await handleExecuteLynch(game.accusedId);
    } else {
      const acc = game.players.find((p) => p.id === game.accusedId);
      speakVietnamese(`Cả làng đã tha thứ cho ${acc?.name || 'bị cáo'}! Trời chuẩn bị tối...`, autoVoice);
      await handleExecuteLynch(null);
    }
  }, [game, roomData?.verdictVotes, handleExecuteLynch, autoVoice]);

  // ==========================================================================
  // HANDS-FREE AUTO-GM STATE MACHINE
  // ==========================================================================

  const currentStepKey = game
    ? `${game.phase}_${game.nightNumber}_${game.dayNumber}_${game.nightStepIndex}_${nightResting ? 'rest' : 'act'}_${game.pendingHunters?.[0] || ''}_${game.accusedId || ''}_${runoffCandidates ? 'r' : 'm'}`
    : 'none';

  useEffect(() => {
    if (clientMode !== 'host' || !game) return;
    transitionLockRef.current = '';
    if (game.phase !== 'night' && nightResting) {
      setNightResting(false);
      return;
    }
    let duration = 0;
    if (nightResting) duration = game.rules.nightRestSeconds ?? 5;
    else if (game.phase === 'role_reveal') duration = 60;
    else if (game.phase === 'night') {
      if (currentNightStep === 'night_intro') duration = 6;
      else if (currentNightStep === 'night_outro') duration = 5;
      else if (isCurrentNightRoleDead) duration = 7 + Math.floor(Math.random() * 3);
      else duration = game.rules.nightStepSeconds || 20;
    } else if (game.phase === 'morning_report') duration = 7;
    else if (game.phase === 'hunter_shoot') duration = game.rules.hunterSeconds || 25;
    else if (game.phase === 'day_discussion') duration = game.rules.discussionSeconds || 180;
    else if (game.phase === 'day_vote') duration = game.rules.voteSeconds || 45;
    else if (game.phase === 'day_defense') duration = game.rules.defenseSeconds || 25;
    else if (game.phase === 'day_verdict') duration = game.rules.verdictSeconds || 25;

    setAutoTotalSec(Math.max(1, duration));
    setAutoCountdown(duration);
  }, [clientMode, currentStepKey]);

  useEffect(() => {
    if (clientMode !== 'host' || !game || !autoMode || autoPaused) return;
    if (game.phase === 'game_over' || autoCountdown <= 0) return;
    const timer = setInterval(() => setAutoCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(timer);
  }, [clientMode, game?.phase, autoMode, autoPaused, autoCountdown]);

  // Auto-advance early when all required players submitted
  useEffect(() => {
    if (clientMode !== 'host' || !game || !autoMode || autoPaused || nightResting) return;
    if (transitionLockRef.current === currentStepKey) return;

    let triggerAction = null;

    if (game.phase === 'role_reveal') {
      const ackMap = roomData?.roleAck || {};
      if (game.players.length > 0 && game.players.every((p) => ackMap[p.id])) {
        triggerAction = () => commitGameUpdate((prev) => startNightPhase(prev, 1), { roleAck: {} });
      }
    } else if (game.phase === 'night' && !isCurrentNightRoleDead) {
      const step = currentNightStep;
      const stepActions = roomData?.remoteActions?.[step] || {};
      if (step === 'wolves') {
        const aliveWolves = game.players.filter((p) => p.alive && huntsWithWolves(p));
        if (aliveWolves.length > 0 && aliveWolves.every((w) => stepActions[w.id])) {
          triggerAction = () => advanceNightStep(buildNightPatchFromRemote(step, stepActions));
        }
      } else if (step === 'lovers_meet') {
        if (game.lovers.length === 2 && game.lovers.every((id) => stepActions[id])) {
          triggerAction = () => advanceNightStep();
        }
      } else if (['cupid', 'doppelganger', 'guard', 'cursed_wolf', 'white_wolf', 'serial_killer', 'arsonist', 'seer', 'witch'].includes(step)) {
        const actor = game.players.find((p) => p.alive && p.role === step);
        if (actor && stepActions[actor.id]) {
          triggerAction = () => advanceNightStep(buildNightPatchFromRemote(step, stepActions));
        }
      }
    } else if (game.phase === 'hunter_shoot') {
      const hAct = roomData?.hunterAction;
      if (hAct && hAct.hunterId === game.pendingHunters[0]) {
        triggerAction = () => handleHunterShoot(hAct.skipped ? null : hAct.targetId);
      }
    } else if (game.phase === 'day_discussion') {
      const alive = game.players.filter((p) => p.alive);
      if (alive.length > 0 && alive.every((p) => roomData?.discussionReady?.[p.id])) {
        triggerAction = () => handleStartVoting();
      }
    } else if (game.phase === 'day_vote') {
      const alive = game.players.filter((p) => p.alive);
      if (alive.length > 0 && alive.every((p) => mergedVotesMap[p.id])) {
        triggerAction = () => evaluateVotesAndProceed();
      }
    } else if (game.phase === 'day_verdict') {
      const jurors = game.players.filter((p) => p.alive && p.id !== game.accusedId);
      if (jurors.length > 0 && jurors.every((p) => roomData?.verdictVotes?.[p.id])) {
        triggerAction = () => evaluateVerdictAndProceed();
      }
    }

    if (triggerAction) {
      transitionLockRef.current = currentStepKey;
      const t = setTimeout(triggerAction, 1400);
      return () => clearTimeout(t);
    }
  }, [
    clientMode, game, autoMode, autoPaused, currentStepKey, currentNightStep, isCurrentNightRoleDead,
    roomData?.roleAck, roomData?.remoteActions, roomData?.hunterAction, roomData?.discussionReady,
    roomData?.verdictVotes, mergedVotesMap, commitGameUpdate, startNightPhase, advanceNightStep,
    buildNightPatchFromRemote, handleHunterShoot, handleStartVoting, evaluateVotesAndProceed, evaluateVerdictAndProceed
  ]);

  // Auto-advance on timeout
  useEffect(() => {
    if (clientMode !== 'host' || !game || !autoMode || autoPaused) return;
    if (game.phase === 'game_over' || autoCountdown > 0) return;
    if (transitionLockRef.current === currentStepKey) return;

    transitionLockRef.current = currentStepKey;
    if (nightResting) {
      setNightResting(false);
      commitGameUpdate((prev) => {
        const nextIdx = prev.nightStepIndex + 1;
        return nextIdx < prev.nightQueue.length
          ? { ...prev, nightStepIndex: nextIdx }
          : resolveNightPhase(prev);
      });
    } else if (game.phase === 'role_reveal') commitGameUpdate((prev) => startNightPhase(prev, 1), { roleAck: {} });
    else if (game.phase === 'night') {
      const stepActions = roomData?.remoteActions?.[currentNightStep] || {};
      advanceNightStep(isCurrentNightRoleDead ? {} : buildNightPatchFromRemote(currentNightStep, stepActions));
    } else if (game.phase === 'morning_report') handleProceedFromMorning();
    else if (game.phase === 'hunter_shoot') handleHunterShoot(null);
    else if (game.phase === 'day_discussion') handleStartVoting();
    else if (game.phase === 'day_vote') evaluateVotesAndProceed();
    else if (game.phase === 'day_defense') handleStartVerdict();
    else if (game.phase === 'day_verdict') evaluateVerdictAndProceed();
  }, [
    clientMode, game, autoMode, autoPaused, autoCountdown, nightResting, currentStepKey, currentNightStep, isCurrentNightRoleDead,
    roomData?.remoteActions, commitGameUpdate, resolveNightPhase, startNightPhase, advanceNightStep, buildNightPatchFromRemote,
    handleProceedFromMorning, handleHunterShoot, handleStartVoting, evaluateVotesAndProceed, handleStartVerdict, evaluateVerdictAndProceed
  ]);

  const handleSkipCurrentStepNow = () => {
    if (!game) return;
    transitionLockRef.current = currentStepKey;
    if (nightResting) {
      setNightResting(false);
      commitGameUpdate((prev) => {
        const nextIdx = prev.nightStepIndex + 1;
        return nextIdx < prev.nightQueue.length
          ? { ...prev, nightStepIndex: nextIdx }
          : resolveNightPhase(prev);
      });
      return;
    }
    if (game.phase === 'role_reveal') commitGameUpdate((prev) => startNightPhase(prev, 1), { roleAck: {} });
    else if (game.phase === 'night') {
      const stepActions = roomData?.remoteActions?.[currentNightStep] || {};
      advanceNightStep(isCurrentNightRoleDead ? {} : buildNightPatchFromRemote(currentNightStep, stepActions));
    } else if (game.phase === 'morning_report') handleProceedFromMorning();
    else if (game.phase === 'hunter_shoot') handleHunterShoot(null);
    else if (game.phase === 'day_discussion') handleStartVoting();
    else if (game.phase === 'day_vote') evaluateVotesAndProceed();
    else if (game.phase === 'day_defense') handleStartVerdict();
    else if (game.phase === 'day_verdict') evaluateVerdictAndProceed();
  };

  const handleManualToggleAlive = async (playerId) => {
    soundEngine.playClick();
    await commitGameUpdate((prev) => {
      const target = prev.players.find((p) => p.id === playerId);
      if (!target) return prev;
      if (target.alive) {
        const res = resolveDeathsWithChains(prev.players, [{ id: playerId, reason: 'Bị loại bởi Quản trò' }], prev.lovers, prev.rules, prev.doppelgangerTargetId);
        const victory = checkVictoryCondition(res.updatedPlayers, prev.lovers, prev.rules);
        return { ...prev, players: res.updatedPlayers, wolvesDoubleBiteNextNight: prev.wolvesDoubleBiteNextNight || res.triggeredWolfCub, logs: [...prev.logs, { type: 'special', round: prev.dayNumber, text: `⚡ Quản trò loại ${target.name}.` }], victory, phase: victory ? 'game_over' : prev.phase };
      }
      return { ...prev, players: prev.players.map((p) => (p.id === playerId ? { ...p, alive: true, deathReason: null } : p)), logs: [...prev.logs, { type: 'special', round: prev.dayNumber, text: `✨ Quản trò hồi sinh ${target.name}.` }] };
    });
  };

  const handleBackToLobby = async () => {
    soundEngine.playClick();
    setHistory([]);
    setDashboardOpen(false);
    transitionLockRef.current = '';
    await writeRoomPatch({ status: 'lobby', game: null, roleAck: {}, remoteActions: {}, hunterAction: null, discussionReady: {}, votes: {}, verdictVotes: {} });
  };

  // ==========================================================================
  // PLAYER REMOTE CLIENT ACTIONS
  // ==========================================================================

  useEffect(() => {
    setPlayerNightPick([]);
    setPlayerArsonMode('douse');
    setPlayerWitchHeal(false);
    setPlayerWitchPoison(null);
    setPlayerSeerPeeked(false);
    setPlayerHunterPick(null);
  }, [game?.phase, game?.nightStepIndex, game?.nightNumber, activeClientPlayerId]);

  const handlePlayerAckRole = async () => {
    if (!activeClientPlayerId) return;
    soundEngine.playClick();
    await writeRoomPatch({ [`roleAck.${activeClientPlayerId}`]: true });
  };

  const handlePlayerSubmitNight = async (stepKey, payload) => {
    if (!activeClientPlayerId) return;
    soundEngine.playClick();
    await writeRoomPatch({
      [`remoteActions.${stepKey}.${activeClientPlayerId}`]: {
        playerId: activeClientPlayerId,
        playerName: activeClientPlayer?.name || '',
        ...payload,
        updatedAt: Date.now(),
      },
    });
  };

  const handlePlayerHunterSubmit = async (targetId, skipped = false) => {
    if (!activeClientPlayerId) return;
    soundEngine.playClick();
    await writeRoomPatch({
      hunterAction: { hunterId: activeClientPlayerId, targetId: skipped ? null : targetId, skipped, updatedAt: Date.now() },
    });
  };

  const handlePlayerDiscussionReady = async () => {
    if (!activeClientPlayerId) return;
    soundEngine.playClick();
    await writeRoomPatch({ [`discussionReady.${activeClientPlayerId}`]: true });
  };

  const handlePlayerVote = async (targetId) => {
    if (!activeClientPlayerId) return;
    soundEngine.playClick();
    await writeRoomPatch({ [`votes.${activeClientPlayerId}`]: targetId });
  };

  const handlePlayerVerdict = async (choice) => {
    if (!activeClientPlayerId) return;
    soundEngine.playClick();
    await writeRoomPatch({ [`verdictVotes.${activeClientPlayerId}`]: choice });
  };

  // Live Vote Counts for Campfire Circle
  const liveVoteCounts = useMemo(() => {
    const counts = {};
    Object.values(mergedVotesMap).forEach((tid) => {
      if (tid && tid !== 'skip') counts[tid] = (counts[tid] || 0) + 1;
    });
    return counts;
  }, [mergedVotesMap]);

  const bgClasses = isNightVisual
    ? 'bg-[#07060d] text-slate-100'
    : 'bg-gradient-to-b from-[#1f1019] via-[#140c1c] to-[#090711] text-amber-50';

  const joinUrl = roomCode ? getJoinUrlForRoom(roomCode) : '';

  // ==========================================================================
  // RENDER: PLAYER PHONE INTERFACE
  // ==========================================================================

  const renderPlayerDeviceScreen = (isSimulation = false) => {
    if (!roomCode || (!activeLobbyPlayer && !activeClientPlayer)) {
      return (
        <div className="max-w-md mx-auto pt-3 space-y-5">
          <div className="rounded-3xl bg-gradient-to-b from-[#181128] to-[#0d0917] border border-amber-500/40 p-6 shadow-2xl space-y-5">
            <div className="text-center space-y-1.5">
              <div className={`w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br ${getAvatarMeta(joinAvatar).bg} border-2 ${getAvatarMeta(joinAvatar).ring} flex items-center justify-center text-3xl shadow-lg`}>
                {getAvatarMeta(joinAvatar).icon}
              </div>
              <h2 className="text-2xl font-black text-amber-200">Tham Gia Ngôi Làng</h2>
              <p className="text-xs text-slate-400">Chọn Avatar, nhập mã phòng 6 ký tự và tên của bạn.</p>
            </div>

            {/* Avatar Picker */}
            <div>
              <label className="text-xs font-bold text-purple-300 block mb-1.5">Chọn Avatar của bạn</label>
              <div className="grid grid-cols-8 gap-1.5">
                {AVATARS.map((av) => (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => { soundEngine.playClick(); setJoinAvatar(av.id); }}
                    className={`h-9 rounded-xl bg-gradient-to-br ${av.bg} flex items-center justify-center text-lg border-2 transition ${
                      joinAvatar === av.id ? 'border-amber-300 scale-110 shadow-md' : 'border-transparent opacity-65 hover:opacity-100'
                    }`}
                  >
                    {av.icon}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-purple-300 block mb-1">Mã Phòng (6 ký tự)</label>
                <input
                  type="text"
                  maxLength={8}
                  value={joinInputCode}
                  onChange={(e) => setJoinInputCode(e.target.value.toUpperCase())}
                  placeholder="VD: SOI868"
                  className="w-full bg-slate-950/90 border border-purple-500/40 rounded-xl px-4 py-3 text-center text-xl font-black tracking-widest text-amber-300 uppercase focus:outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-purple-300 block mb-1">Tên hiển thị</label>
                <input
                  type="text"
                  value={joinInputName}
                  onChange={(e) => setJoinInputName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handlePlayerJoinRoom()}
                  placeholder="Nhập tên của bạn..."
                  className="w-full bg-slate-950/90 border border-purple-500/40 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            {joinError && (
              <div className="p-3 rounded-xl bg-red-950/70 border border-red-500/50 text-red-200 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                <span>{joinError}</span>
              </div>
            )}

            <button
              onClick={handlePlayerJoinRoom}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 font-black text-sm hover:brightness-110 transition flex items-center justify-center gap-2"
            >
              <LogIn className="w-4 h-4" /> VÀO PHÒNG NGAY
            </button>

            <button onClick={() => setClientMode('landing')} className="w-full py-2 text-xs text-slate-400 hover:text-white flex items-center justify-center gap-1">
              <ArrowLeft className="w-3.5 h-3.5" /> Quay lại màn hình chính
            </button>
          </div>
        </div>
      );
    }

    if (!game || roomData?.status === 'lobby') {
      return (
        <div className="max-w-md mx-auto pt-4 space-y-5">
          <div className="rounded-3xl bg-gradient-to-b from-[#181128] to-[#0d0917] border border-purple-500/40 p-6 text-center space-y-4 shadow-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 text-xs font-bold">
              <Wifi className="w-3.5 h-3.5" /> Đã kết nối phòng #{roomCode}
            </div>
            <div className={`w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br ${getAvatarMeta(activeLobbyPlayer?.avatar).bg} border-2 ${getAvatarMeta(activeLobbyPlayer?.avatar).ring} flex items-center justify-center text-3xl`}>
              {getAvatarMeta(activeLobbyPlayer?.avatar).icon}
            </div>
            <h2 className="text-2xl font-black text-white">
              Xin chào, <span className="text-amber-300">{activeLobbyPlayer?.name}</span>!
            </h2>
            <p className="text-xs text-slate-400">
              Khi Chủ phòng bấm <strong>Bắt đầu</strong>, lá bài bí mật và Bàn tròn lửa trại sẽ tự động hiện lên tại đây.
            </p>
            <div className="bg-slate-950/70 rounded-2xl p-4 border border-purple-500/20 text-left space-y-2">
              <p className="text-xs font-bold text-purple-300">Người chơi trong phòng ({lobbyPlayers.length}):</p>
              <div className="flex flex-wrap gap-1.5">
                {lobbyPlayers.map((lp) => (
                  <span
                    key={lp.id}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                      lp.id === activeClientPlayerId ? 'bg-amber-500 text-slate-950' : 'bg-purple-950/60 text-slate-200 border border-purple-500/25'
                    }`}
                  >
                    {getAvatarMeta(lp.avatar).icon} {lp.name}
                  </span>
                ))}
              </div>
            </div>
            {!isSimulation && (
              <button onClick={handleLeaveRoom} className="text-xs text-slate-500 hover:text-red-400 underline flex items-center justify-center gap-1 mx-auto">
                <LogOut className="w-3.5 h-3.5" /> Rời khỏi phòng này
              </button>
            )}
          </div>
        </div>
      );
    }

    if (!activeClientPlayer) {
      return (
        <div className="max-w-md mx-auto p-6 rounded-2xl bg-red-950/60 border border-red-500/50 text-center space-y-3">
          <p className="text-sm text-red-200">Bạn không có tên trong ván đấu hiện tại.</p>
          <button onClick={handleLeaveRoom} className="px-4 py-2 rounded-xl bg-slate-800 text-xs text-white">Quay lại</button>
        </div>
      );
    }

    const myRole = ROLES[activeClientPlayer.role];
    const effectiveFaction = activeClientPlayer.infected ? FACTIONS.WEREWOLF : myRole.faction;
    const isLover = game.lovers?.includes(activeClientPlayer.id);
    const partnerName = isLover ? game.players.find((p) => game.lovers.includes(p.id) && p.id !== activeClientPlayer.id)?.name : null;
    const wolfTeammates = huntsWithWolves(activeClientPlayer) ? game.players.filter((p) => huntsWithWolves(p) && p.id !== activeClientPlayer.id) : [];

    const factionBadge =
      effectiveFaction === FACTIONS.WEREWOLF
        ? { label: 'PHE MA SÓI', cls: 'bg-red-950 text-red-300 border-red-500/50' }
        : effectiveFaction === FACTIONS.THIRD_PARTY
        ? { label: 'PHE THỨ BA (ĐỘC LẬP)', cls: 'bg-purple-950 text-purple-200 border-purple-400/60' }
        : { label: 'PHE DÂN LÀNG', cls: 'bg-emerald-950 text-emerald-300 border-emerald-500/50' };

    const step = game.phase === 'night' ? game.nightQueue[game.nightStepIndex] : null;
    const isMyNightTurn =
      game.phase === 'night' &&
      activeClientPlayer.alive &&
      ((step === 'wolves' && huntsWithWolves(activeClientPlayer)) || (step === 'lovers_meet' && isLover) || step === activeClientPlayer.role);

    const livingTargets = game.players.filter((p) => p.alive);
    const mySubmittedNight = step ? roomData?.remoteActions?.[step]?.[activeClientPlayer.id] : null;
    const myRoleAcked = Boolean(roomData?.roleAck?.[activeClientPlayer.id]);

    return (
      <div className="max-w-md mx-auto space-y-4">
        {/* Player Top Bar */}
        <div className="rounded-2xl bg-[#130e20]/95 border border-purple-500/30 p-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${getAvatarMeta(activeClientPlayer.avatar).bg} border ${getAvatarMeta(activeClientPlayer.avatar).ring} flex items-center justify-center text-xl shrink-0`}>
              {activeClientPlayer.alive ? getAvatarMeta(activeClientPlayer.avatar).icon : '🪦'}
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-black text-white truncate flex items-center gap-1.5">
                {activeClientPlayer.name}
                {!activeClientPlayer.alive && <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-950 text-red-300">Đã chết</span>}
              </h2>
              <p className="text-[11px] text-purple-300 font-semibold">Phòng #{roomCode}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => { soundEngine.playClick(); setNotebookOpen(true); }}
              className="p-2.5 rounded-xl bg-purple-950/80 border border-purple-500/40 text-purple-200 hover:text-amber-300"
              title="Sổ tay suy luận cá nhân"
            >
              <BookOpen className="w-4 h-4" />
            </button>
            <button
              onMouseDown={() => setHoldingCard(true)}
              onMouseUp={() => setHoldingCard(false)}
              onMouseLeave={() => setHoldingCard(false)}
              onTouchStart={() => setHoldingCard(true)}
              onTouchEnd={() => setHoldingCard(false)}
              className="px-3 py-2.5 rounded-xl bg-amber-500/20 border border-amber-400/60 text-amber-200 text-xs font-black flex items-center gap-1 select-none active:scale-95"
            >
              <Fingerprint className="w-4 h-4 text-amber-400" />
              {holdingCard ? 'Đang soi' : 'Giữ soi bài'}
            </button>
          </div>
        </div>

        {/* Hold-to-Reveal Card */}
        {(holdingCard || game.phase === 'role_reveal') && (
          <div className="rounded-3xl bg-gradient-to-b from-[#1a112b] to-[#0d0917] border-2 border-amber-400/70 p-5 text-center space-y-3.5 shadow-2xl">
            <p className="text-[11px] uppercase tracking-widest text-slate-400 font-bold">
              {game.phase === 'role_reveal' ? 'Lá bài vai trò bí mật của bạn' : 'Thả tay ra để úp bài lại'}
            </p>
            <div className="text-6xl">{myRole.icon}</div>
            <div>
              <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold border mb-2 ${factionBadge.cls}`}>
                {factionBadge.label}
              </span>
              <h3 className={`text-2xl font-black ${myRole.color}`}>
                {activeClientPlayer.infected ? `${myRole.name} (Bị Sói Nguyền)` : myRole.name}
              </h3>
            </div>
            <p className="text-xs text-slate-300 bg-slate-950/70 p-3 rounded-xl border border-white/10 leading-relaxed">
              {myRole.fullDesc}
            </p>
            {wolfTeammates.length > 0 && (
              <div className="p-2.5 rounded-xl bg-red-950/50 border border-red-500/40 text-xs text-red-200">
                🐺 Đồng đội bầy Sói: <strong>{wolfTeammates.map((w) => w.name).join(', ')}</strong>
              </div>
            )}
            {isLover && partnerName && (
              <div className="p-2.5 rounded-xl bg-pink-950/50 border border-pink-500/40 text-xs text-pink-200">
                💘 Người yêu của bạn là: <strong>{partnerName}</strong>
              </div>
            )}
            {game.phase === 'role_reveal' && (
              <button
                onClick={handlePlayerAckRole}
                disabled={myRoleAcked}
                className={`w-full py-3.5 rounded-xl font-black text-sm flex items-center justify-center gap-2 ${
                  myRoleAcked ? 'bg-emerald-900/60 text-emerald-300 border border-emerald-500/40' : 'bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950'
                }`}
              >
                <Check className="w-4 h-4" />
                {myRoleAcked ? '✓ Đã sẵn sàng! Đang chờ người khác...' : 'TÔI ĐÃ XEM XONG & SẴN SÀNG'}
              </button>
            )}
          </div>
        )}

        {/* Campfire Circle Stage on Player Phone (Click avatar to tag in Notebook) */}
        {game.phase !== 'role_reveal' && (
          <CampfireCircleStage
            players={game.players}
            phase={game.phase}
            nightNumber={game.nightNumber}
            dayNumber={game.dayNumber}
            morningDeaths={game.morningDeaths}
            accusedId={game.accusedId}
            voteCounts={liveVoteCounts}
            notebook={notebook}
            compact
            onPlayerClick={(p) => {
              soundEngine.playClick();
              setNotebookTargetId(p.id);
              setNotebookOpen(true);
            }}
          />
        )}

        {/* HUNTER EMERGENCY SHOOT ON HUNTER'S PHONE */}
        {game.phase === 'hunter_shoot' && (() => {
          const activeHunterId = game.pendingHunters[0];
          const activeHunter = game.players.find((p) => p.id === activeHunterId);
          const isMeTheHunter = activeClientPlayer.id === activeHunterId;
          const alreadyShot = roomData?.hunterAction?.hunterId === activeHunterId;

          if (isMeTheHunter) {
            return (
              <div className="rounded-3xl bg-gradient-to-b from-red-950/90 to-[#14070d] border-2 border-red-500 p-5 space-y-4 shadow-[0_0_40px_rgba(239,68,68,0.45)]">
                <div className="text-center space-y-1">
                  <div className="text-5xl animate-bounce">🔫</div>
                  <h3 className="text-lg font-black text-red-300 uppercase">BẠN ĐÃ NGÃ XUỐNG!</h3>
                  <p className="text-xs text-red-100">Chọn ngay 1 người còn sống để bắn kéo theo!</p>
                </div>
                {alreadyShot ? (
                  <div className="p-4 rounded-2xl bg-emerald-950/70 border border-emerald-400/50 text-center text-xs text-emerald-200 font-bold">
                    ✓ Đã gửi phát súng! Đang xử lý kết quả...
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      {livingTargets.map((t) => (
                        <button
                          key={t.id}
                          onClick={() => { soundEngine.playClick(); setPlayerHunterPick(t.id); }}
                          className={`p-3 rounded-xl border text-left text-xs font-bold flex items-center justify-between ${
                            playerHunterPick === t.id ? 'bg-red-600 border-amber-300 text-white' : 'bg-slate-950/80 border-red-500/30 text-slate-200'
                          }`}
                        >
                          <span>{getAvatarMeta(t.avatar).icon} {t.name}</span>
                          {playerHunterPick === t.id && <Crosshair className="w-4 h-4 text-amber-200" />}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <button
                        disabled={!playerHunterPick}
                        onClick={() => handlePlayerHunterSubmit(playerHunterPick, false)}
                        className="flex-1 py-3.5 rounded-xl bg-red-600 disabled:opacity-40 text-white font-black text-xs"
                      >
                        🔫 XÁC NHẬN BẮN
                      </button>
                      <button onClick={() => handlePlayerHunterSubmit(null, true)} className="px-4 py-3.5 rounded-xl bg-slate-800 text-slate-200 font-bold text-xs">
                        Không bắn
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          }

          return (
            <div className="rounded-3xl bg-orange-950/50 border border-orange-500/50 p-5 text-center space-y-2">
              <h3 className="text-base font-black text-orange-300">🔫 Thợ săn {activeHunter?.name} đang ngắm bắn!</h3>
              <p className="text-xs text-slate-300">Chờ Thợ săn chọn mục tiêu trước khi tắt thở...</p>
            </div>
          );
        })()}

        {/* NIGHT PHASE ON PLAYER PHONE */}
        {game.phase === 'night' && (
          <div className="rounded-3xl bg-[#110c1d] border border-purple-500/35 p-5 space-y-4 shadow-xl">
            {step === 'wolves' && activeClientPlayer.role === 'little_girl' && activeClientPlayer.alive && game.rules.littleGirlPeek && (
              <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-400/50 text-xs text-rose-200 text-center">
                👧 <strong>Bầy Sói đang thức dậy!</strong> Bạn có thể khẽ hé mắt quan sát ngoài đời thực!
              </div>
            )}

            {!isMyNightTurn ? (
              <div className="text-center py-4 space-y-2">
                <h3 className="text-base font-black text-purple-200">🌙 Đêm thứ {game.nightNumber} đang diễn ra...</h3>
                <p className="text-xs text-slate-400">
                  {activeClientPlayer.alive
                    ? 'Hãy nhắm mắt giữ im lặng. Khi đến lượt vai của bạn, bảng thao tác sẽ tự hiện lên tại đây.'
                    : 'Bạn đã chết — bạn có thể mở hộp Chat Nghĩa Địa ở góc dưới phải để trò chuyện!'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/50 text-center">
                  <p className="text-xs font-black text-amber-300 uppercase">
                    ⚡ ĐẾN LƯỢT BẠN ({step === 'lovers_meet' ? 'Cặp Đôi' : myRole.name})
                  </p>
                </div>

                {step === 'lovers_meet' && (
                  <div className="text-center space-y-3">
                    <div className="p-4 rounded-2xl bg-pink-950/60 border border-pink-400/50">
                      <p className="text-xs text-pink-200">Người yêu định mệnh của bạn:</p>
                      <p className="text-2xl font-black text-pink-300 mt-1">💘 {partnerName}</p>
                    </div>
                    <button
                      disabled={Boolean(mySubmittedNight)}
                      onClick={() => handlePlayerSubmitNight('lovers_meet', { ack: true })}
                      className="w-full py-3.5 rounded-xl bg-pink-600 disabled:bg-emerald-800 text-white font-black text-xs"
                    >
                      {mySubmittedNight ? '✓ Đã xác nhận!' : 'ĐÃ NHẬN BIẾT NGƯỜI YÊU'}
                    </button>
                  </div>
                )}

                {['cupid', 'doppelganger', 'guard', 'wolves', 'serial_killer'].includes(step) && (() => {
                  const maxPick = step === 'cupid' ? 2 : step === 'wolves' && game.wolvesDoubleBiteTonight ? 2 : 1;
                  const liveWolfPicks = step === 'wolves' ? Object.values(roomData?.remoteActions?.wolves || {}) : [];
                  const togglePick = (id) => {
                    soundEngine.playClick();
                    setPlayerNightPick((prev) =>
                      prev.includes(id) ? prev.filter((x) => x !== id) : maxPick === 1 ? [id] : prev.length >= maxPick ? [...prev.slice(1), id] : [...prev, id]
                    );
                  };
                  return (
                    <div className="space-y-3">
                      {step === 'wolves' && liveWolfPicks.length > 0 && (
                        <div className="p-2.5 rounded-xl bg-red-950/50 border border-red-500/30 text-[11px] text-red-200 space-y-1">
                          <p className="font-bold text-red-300">🐺 Đồng đội Sói đang chọn:</p>
                          {liveWolfPicks.map((w) => (
                            <p key={w.playerId}>
                              • {w.playerName} → <strong>{(w.targets || []).map((tid) => game.players.find((p) => p.id === tid)?.name).join(', ')}</strong>
                            </p>
                          ))}
                        </div>
                      )}
                      <div className="grid grid-cols-2 gap-2">
                        {livingTargets.map((t) => {
                          const locked = step === 'guard' && t.id === game.lastProtectedId;
                          const picked = playerNightPick.includes(t.id);
                          return (
                            <button
                              key={t.id}
                              disabled={locked}
                              onClick={() => togglePick(t.id)}
                              className={`p-3 rounded-xl border text-left text-xs font-bold flex items-center justify-between ${
                                locked ? 'bg-slate-900/40 border-slate-800 text-slate-600' : picked ? 'bg-amber-500 text-slate-950 border-amber-300' : 'bg-slate-950/80 border-purple-500/30 text-white'
                              }`}
                            >
                              <span>{getAvatarMeta(t.avatar).icon} {t.name}</span>
                              {locked && <Lock className="w-3.5 h-3.5" />}
                              {picked && <Check className="w-4 h-4" />}
                            </button>
                          );
                        })}
                      </div>
                      <button
                        disabled={playerNightPick.length !== maxPick}
                        onClick={() => handlePlayerSubmitNight(step, { targets: playerNightPick })}
                        className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 disabled:opacity-40 text-slate-950 font-black text-xs"
                      >
                        {mySubmittedNight ? '✓ Đã xác nhận (Bấm để đổi)' : `XÁC NHẬN (${playerNightPick.length}/${maxPick})`}
                      </button>
                    </div>
                  );
                })()}

                {step === 'white_wolf' && (() => {
                  const otherWolves = livingTargets.filter((p) => huntsWithWolves(p) && p.id !== activeClientPlayer.id);
                  return (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-2">
                        {otherWolves.map((t) => (
                          <button key={t.id} onClick={() => setPlayerNightPick([t.id])} className={`p-3 rounded-xl border text-left text-xs font-bold ${playerNightPick[0] === t.id ? 'bg-red-600 border-white text-white' : 'bg-slate-950/80 border-purple-500/30 text-white'}`}>
                            {t.name}
                          </button>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <button disabled={playerNightPick.length !== 1} onClick={() => handlePlayerSubmitNight('white_wolf', { targets: playerNightPick })} className="flex-1 py-3 rounded-xl bg-red-600 disabled:opacity-40 text-white font-bold text-xs">Ám sát Sói này</button>
                        <button onClick={() => handlePlayerSubmitNight('white_wolf', { targets: [] })} className="px-4 py-3 rounded-xl bg-slate-800 text-slate-200 font-bold text-xs">Bỏ qua</button>
                      </div>
                    </div>
                  );
                })()}

                {step === 'cursed_wolf' && (() => {
                  const victim = game.players.find((p) => p.id === game.nightActions?.wolfTargets?.[0]);
                  return (
                    <div className="space-y-3 text-center">
                      <p className="text-xs text-rose-200">Nạn nhân đêm nay: <strong>{victim ? victim.name : 'Không có'}</strong></p>
                      <div className="flex gap-2">
                        <button disabled={!victim} onClick={() => handlePlayerSubmitNight('cursed_wolf', { infect: true })} className="flex-1 py-3 rounded-xl bg-rose-700 disabled:opacity-40 text-white font-bold text-xs">🩸 Nguyền hóa Sói</button>
                        <button onClick={() => handlePlayerSubmitNight('cursed_wolf', { infect: false })} className="flex-1 py-3 rounded-xl bg-slate-800 text-slate-200 font-bold text-xs">Không dùng</button>
                      </div>
                    </div>
                  );
                })()}

                {step === 'arsonist' && (() => {
                  const dousedCount = livingTargets.filter((p) => p.doused).length;
                  return (
                    <div className="space-y-3">
                      <div className="flex rounded-xl bg-slate-950 p-1 border border-orange-500/30">
                        <button onClick={() => setPlayerArsonMode('douse')} className={`flex-1 py-2 rounded-lg text-xs font-bold ${playerArsonMode === 'douse' ? 'bg-orange-600 text-white' : 'text-slate-400'}`}>🛢️ Tẩm xăng</button>
                        <button onClick={() => setPlayerArsonMode('ignite')} className={`flex-1 py-2 rounded-lg text-xs font-bold ${playerArsonMode === 'ignite' ? 'bg-red-600 text-white' : 'text-slate-400'}`}>🔥 Châm lửa ({dousedCount})</button>
                      </div>
                      {playerArsonMode === 'douse' ? (
                        <>
                          <div className="grid grid-cols-2 gap-2">
                            {livingTargets.map((t) => (
                              <button key={t.id} onClick={() => setPlayerNightPick([t.id])} className={`p-3 rounded-xl border text-left text-xs font-bold flex items-center justify-between ${playerNightPick[0] === t.id ? 'bg-orange-600 border-amber-300 text-white' : 'bg-slate-950/80 border-orange-500/25 text-white'}`}>
                                <span>{t.name}</span>
                                {t.doused && <span className="text-[10px] text-orange-300">🛢️</span>}
                              </button>
                            ))}
                          </div>
                          <button disabled={playerNightPick.length !== 1} onClick={() => handlePlayerSubmitNight('arsonist', { arsonMode: 'douse', targets: playerNightPick })} className="w-full py-3 rounded-xl bg-orange-600 disabled:opacity-40 text-white font-bold text-xs">Xác nhận tẩm xăng</button>
                        </>
                      ) : (
                        <button onClick={() => handlePlayerSubmitNight('arsonist', { arsonMode: 'ignite', targets: [] })} className="w-full py-3.5 rounded-xl bg-red-600 text-white font-black text-xs">🔥 KÍCH NỔ CHÂM LỬA NGAY!</button>
                      )}
                    </div>
                  );
                })()}

                {step === 'seer' && (
                  <div className="space-y-3">
                    {!playerSeerPeeked ? (
                      <>
                        <div className="grid grid-cols-2 gap-2">
                          {livingTargets.map((t) => (
                            <button key={t.id} onClick={() => setPlayerNightPick([t.id])} className={`p-3 rounded-xl border text-left text-xs font-bold ${playerNightPick[0] === t.id ? 'bg-purple-700 border-purple-300 text-white' : 'bg-slate-950/80 border-purple-500/30 text-white'}`}>
                              {t.name}
                            </button>
                          ))}
                        </div>
                        <button disabled={playerNightPick.length !== 1} onClick={() => { soundEngine.playClick(); setPlayerSeerPeeked(true); }} className="w-full py-3 rounded-xl bg-purple-600 disabled:opacity-40 text-white font-bold text-xs">🔮 Soi người chơi này</button>
                      </>
                    ) : (() => {
                      const target = game.players.find((p) => p.id === playerNightPick[0]);
                      const tRole = target ? ROLES[target.role] : null;
                      const isWolfSide = target ? huntsWithWolves(target) : false;
                      return (
                        <div className={`p-5 rounded-2xl border-2 text-center space-y-3 ${isWolfSide ? 'bg-red-950/80 border-red-500' : 'bg-emerald-950/80 border-emerald-500'}`}>
                          <p className="text-xs text-slate-300">Kết quả soi <strong>{target?.name}</strong>:</p>
                          <p className={`text-2xl font-black ${isWolfSide ? 'text-red-400' : 'text-emerald-300'}`}>
                            {game.rules.seerRevealsExactRole ? `${tRole?.icon} ${tRole?.name}` : isWolfSide ? '🐺 PHE MA SÓI' : '🛡️ KHÔNG PHẢI SÓI'}
                          </p>
                          <button disabled={Boolean(mySubmittedNight)} onClick={() => handlePlayerSubmitNight('seer', { targets: playerNightPick })} className="w-full py-3 rounded-xl bg-slate-950 border border-white/25 text-white font-black text-xs">
                            {mySubmittedNight ? '✓ Đã xong!' : 'ĐÃ XEM XONG & NHẮM MẮT'}
                          </button>
                        </div>
                      );
                    })()}
                  </div>
                )}

                {step === 'witch' && (() => {
                  const victim = game.players.find((p) => p.id === game.nightActions?.wolfTargets?.[0]);
                  const canHeal = !game.witchHealUsed && victim && (game.rules.witchCanSelfHeal || victim.id !== activeClientPlayer.id);
                  const canPoison = !game.witchPoisonUsed && (!game.rules.witchOnePotionPerNight || !playerWitchHeal);
                  return (
                    <div className="space-y-3">
                      {canHeal && (
                        <button onClick={() => { setPlayerWitchHeal((v) => !v); if (game.rules.witchOnePotionPerNight) setPlayerWitchPoison(null); }} className={`w-full p-3 rounded-xl border text-xs font-bold ${playerWitchHeal ? 'bg-emerald-600 border-emerald-300 text-white' : 'bg-slate-950 border-emerald-500/40 text-emerald-300'}`}>
                          {playerWitchHeal ? `✓ Đã chọn cứu ${victim.name}` : `💚 Dùng bình cứu ${victim.name}`}
                        </button>
                      )}
                      {canPoison && (
                        <div className="grid grid-cols-2 gap-1.5">
                          {livingTargets.map((t) => (
                            <button key={t.id} onClick={() => setPlayerWitchPoison((prev) => (prev === t.id ? null : t.id))} className={`p-2.5 rounded-xl border text-xs font-bold text-left ${playerWitchPoison === t.id ? 'bg-purple-700 border-purple-300 text-white' : 'bg-slate-950 border-purple-500/20 text-slate-300'}`}>
                              ☠️ {t.name}
                            </button>
                          ))}
                        </div>
                      )}
                      <button onClick={() => handlePlayerSubmitNight('witch', { useHeal: playerWitchHeal, poisonTarget: playerWitchPoison })} className="w-full py-3.5 rounded-xl bg-emerald-600 text-white font-black text-xs">
                        {mySubmittedNight ? '✓ Đã gửi quyết định!' : 'HOÀN TẤT LƯỢT PHÙ THỦY'}
                      </button>
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        )}

        {/* DAY DISCUSSION ON PLAYER PHONE */}
        {game.phase === 'day_discussion' && (() => {
          const aliveCount = game.players.filter((p) => p.alive).length;
          const readyCount = Object.keys(roomData?.discussionReady || {}).length;
          const isReady = Boolean(roomData?.discussionReady?.[activeClientPlayer.id]);
          return (
            <div className="rounded-3xl bg-[#161024] border border-amber-500/40 p-5 text-center space-y-3 shadow-xl">
              <h3 className="text-base font-black text-amber-200">☀️ Thảo Luận Ngày {game.dayNumber}</h3>
              {game.lastHunterBanner && (
                <div className="p-2.5 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200 font-bold">{game.lastHunterBanner}</div>
              )}
              <p className="text-xs text-slate-300">Chạm vào avatar trên bàn tròn để ghi chú Sổ tay. Sẵn sàng bỏ phiếu: {readyCount}/{aliveCount}</p>
              {activeClientPlayer.alive && (
                <button disabled={isReady} onClick={handlePlayerDiscussionReady} className={`w-full py-3.5 rounded-xl font-black text-xs ${isReady ? 'bg-emerald-900/60 text-emerald-300 border border-emerald-500/40' : 'bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950'}`}>
                  {isReady ? '✓ Đã sẵn sàng bỏ phiếu!' : '✅ SẴN SÀNG BỎ PHIẾU NGAY'}
                </button>
              )}
            </div>
          );
        })()}

        {/* DAY VOTING ON PLAYER PHONE */}
        {game.phase === 'day_vote' && activeClientPlayer.alive && (() => {
          const myVote = roomData?.votes?.[activeClientPlayer.id];
          return (
            <div className="rounded-3xl bg-[#161024] border border-amber-500/40 p-5 space-y-3.5 shadow-xl">
              <h3 className="text-base font-black text-amber-300 text-center flex items-center justify-center gap-2">
                <Gavel className="w-5 h-5" /> Bỏ Phiếu Treo Cổ
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {livingTargets.map((t) => (
                  <button key={t.id} onClick={() => handlePlayerVote(t.id)} className={`p-3 rounded-xl border text-left text-xs font-bold flex items-center justify-between ${myVote === t.id ? 'bg-red-600 border-red-300 text-white' : 'bg-slate-950/80 border-purple-500/30 text-slate-200'}`}>
                    <span>{getAvatarMeta(t.avatar).icon} {t.name}</span>
                    {myVote === t.id && <Check className="w-4 h-4" />}
                  </button>
                ))}
              </div>
              <button onClick={() => handlePlayerVote('skip')} className={`w-full py-2.5 rounded-xl border text-xs font-bold ${myVote === 'skip' ? 'bg-slate-600 border-white text-white' : 'bg-slate-950 border-slate-800 text-slate-400'}`}>
                Bỏ phiếu trắng
              </button>
            </div>
          );
        })()}

        {/* AGROU DEFENSE ON PLAYER PHONE */}
        {game.phase === 'day_defense' && (() => {
          const acc = game.players.find((p) => p.id === game.accusedId);
          const isMe = activeClientPlayer.id === game.accusedId;
          return (
            <div className="rounded-3xl bg-gradient-to-b from-red-950/80 to-[#140a14] border-2 border-red-500/70 p-5 text-center space-y-2 shadow-xl">
              <h3 className="text-lg font-black text-red-300">
                {isMe ? '🎙️ ĐẾN LƯỢT BẠN BIỆN HỘ!' : `🎙️ ${acc?.name} ĐANG BIỆN HỘ!`}
              </h3>
              <p className="text-xs text-slate-200">
                {isMe ? 'Hãy thanh minh trước cả làng ngay bây giờ trước khi mọi người bấm Phán quyết!' : 'Hãy lắng nghe lời biện hộ cuối cùng để chuẩn bị bấm Treo cổ hoặc Tha thứ.'}
              </p>
            </div>
          );
        })()}

        {/* AGROU VERDICT ON PLAYER PHONE */}
        {game.phase === 'day_verdict' && (() => {
          const acc = game.players.find((p) => p.id === game.accusedId);
          const isMe = activeClientPlayer.id === game.accusedId;
          const myVerdict = roomData?.verdictVotes?.[activeClientPlayer.id];
          return (
            <div className="rounded-3xl bg-gradient-to-b from-[#24101a] to-[#110812] border-2 border-amber-500/60 p-5 text-center space-y-4 shadow-xl">
              <h3 className="text-lg font-black text-amber-300">⚖️ PHÁN QUYẾT: {acc?.name}</h3>
              {isMe || !activeClientPlayer.alive ? (
                <p className="text-xs text-slate-300">
                  {isMe ? 'Cả làng đang quyết định số phận của bạn...' : 'Người sống đang bỏ phiếu phán quyết...'}
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => handlePlayerVerdict('guilty')}
                    className={`py-4 rounded-2xl border-2 font-black text-sm transition ${
                      myVerdict === 'guilty' ? 'bg-red-600 border-amber-300 text-white scale-105' : 'bg-red-950/60 border-red-500/50 text-red-200'
                    }`}
                  >
                    ⚖️ TREO CỔ
                  </button>
                  <button
                    onClick={() => handlePlayerVerdict('innocent')}
                    className={`py-4 rounded-2xl border-2 font-black text-sm transition ${
                      myVerdict === 'innocent' ? 'bg-emerald-600 border-amber-300 text-white scale-105' : 'bg-emerald-950/60 border-emerald-500/50 text-emerald-200'
                    }`}
                  >
                    🕊️ THA THỨ
                  </button>
                </div>
              )}
            </div>
          );
        })()}

        {/* MORNING / GAME OVER */}
        {['morning_report', 'game_over'].includes(game.phase) && (
          <div className="rounded-3xl bg-[#140e21] border border-purple-500/30 p-5 text-center space-y-3">
            {game.phase === 'game_over' && game.victory ? (
              <>
                <Award className="w-12 h-12 text-amber-400 mx-auto" />
                <h3 className="text-xl font-black text-amber-300">{game.victory.title}</h3>
                <p className="text-xs text-slate-300">{game.victory.description}</p>
              </>
            ) : (
              <>
                <Sun className="w-10 h-10 text-amber-400 mx-auto" />
                <h3 className="text-base font-black text-amber-200">Bình Minh Ngày {game.dayNumber}</h3>
                <p className="text-xs text-slate-300">{getModeratorScript(game)}</p>
              </>
            )}
          </div>
        )}
      </div>
    );
  };

  // ==========================================================================
  // MAIN RENDER TREE
  // ==========================================================================

  return (
    <div className={`min-h-screen w-full relative overflow-x-hidden transition-colors duration-1000 font-sans ${bgClasses}`}>
      {/* Header */}
      <header className="sticky top-0 z-30 backdrop-blur-md bg-[#0b0914]/90 border-b border-amber-500/20 px-3 sm:px-6 py-3">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => { if (simulatedPlayerId) setSimulatedPlayerId(null); }}
              className="w-9 h-9 rounded-xl bg-gradient-to-br from-red-700 to-purple-900 border border-amber-400/50 flex items-center justify-center shadow-lg"
            >
              {isNightVisual ? <Moon className="w-5 h-5 text-amber-300" /> : <Flame className="w-5 h-5 text-amber-300" />}
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-extrabold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-400 to-red-400">
                  MA SÓI – AGROU MASTER
                </h1>
                {roomCode && (
                  <span className="px-2 py-0.5 rounded-md bg-purple-950 border border-amber-400/40 text-amber-300 font-mono text-xs font-black">
                    #{roomCode}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-purple-300/80 font-medium">
                {reconnecting && 'Đang kết nối lại phòng cũ...'}
                {!reconnecting && clientMode === 'landing' && 'Bàn tròn Lửa trại • Chat Phe • Biện hộ Agrou'}
                {!reconnecting && clientMode === 'player' && 'Điện thoại Người chơi'}
                {!reconnecting && clientMode === 'host' && !game && 'Sảnh chờ • Quét mã QR để vào phòng'}
                {!reconnecting && clientMode === 'host' && game && (autoMode ? '🤖 Quản trò Tự động đang chạy' : '🎛️ Chế độ Thủ công')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {canUseRoomChat && (
              <button
                onClick={() => {
                  soundEngine.playClick();
                  setChatOpen(true);
                  setLastReadChatTs(Date.now());
                }}
                className="relative px-2.5 py-2 rounded-lg bg-purple-900/70 border border-amber-400/50 text-amber-200 text-xs font-bold flex items-center gap-1 hover:bg-purple-800/80"
                title="Mở Chat Nhóm & Kênh Bí Mật"
              >
                <MessageSquare className="w-4 h-4 text-amber-300" />
                <span className="hidden sm:inline">Chat</span>
                {unreadChatCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 border border-white text-white text-[10px] font-black flex items-center justify-center animate-bounce">
                    {unreadChatCount}
                  </span>
                )}
              </button>
            )}

            {clientMode === 'host' && roomCode && (
              <button onClick={() => setShowQrModal(true)} className="px-2.5 py-2 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-200 text-xs font-bold flex items-center gap-1">
                <QrCode className="w-4 h-4 text-amber-400" />
                <span className="hidden sm:inline">Mã QR</span>
              </button>
            )}

            {/* Wake Lock Toggle */}
            <button
              onClick={toggleWakeLock}
              className={`px-2 py-2 rounded-lg border text-xs font-bold flex items-center gap-1 ${
                wakeLockActive ? 'bg-amber-500/25 border-amber-400 text-amber-200' : 'bg-slate-900/60 border-slate-700 text-slate-400'
              }`}
              title="Giữ màn hình luôn sáng (Wake Lock)"
            >
              <SunMedium className="w-4 h-4" />
              <span className="hidden lg:inline">{wakeLockActive ? 'Giữ sáng' : 'Sáng'}</span>
            </button>

            {/* Ambient Sound Toggle */}
            <button
              onClick={() => setAmbientEnabled((a) => !a)}
              className={`p-2 rounded-lg border text-xs ${
                ambientEnabled ? 'bg-orange-900/60 border-orange-400/50 text-amber-300' : 'bg-slate-900/60 border-slate-700 text-slate-500'
              }`}
              title="Nhạc nền môi trường (Lửa trại / Gió đêm)"
            >
              <Music className="w-4 h-4" />
            </button>

            {/* SFX Toggle */}
            <button
              onClick={() => {
                const next = !sfxEnabled;
                setSfxEnabled(next);
                if (next) { soundEngine.sfxEnabled = true; soundEngine.playClick(); }
              }}
              className={`p-2 rounded-lg border text-xs ${
                sfxEnabled ? 'bg-purple-900/50 border-purple-500/40 text-amber-300' : 'bg-slate-900/60 border-slate-700 text-slate-500'
              }`}
              title="Hiệu ứng âm thanh (SFX)"
            >
              {sfxEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            {/* Voice TTS Toggle (Host) */}
            {clientMode === 'host' && (
              <>
                <button
                  onClick={() => {
                    setAutoVoice((v) => !v);
                    if (autoVoice && window.speechSynthesis) window.speechSynthesis.cancel();
                  }}
                  className={`p-2 rounded-lg border text-xs ${
                    autoVoice ? 'bg-purple-900/50 border-purple-500/40 text-amber-300' : 'bg-slate-900/60 border-slate-700 text-slate-500'
                  }`}
                  title="Giọng đọc tiếng Việt"
                >
                  {autoVoice ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                </button>

                <button
                  onClick={() => setPublicScreenMode((p) => !p)}
                  className={`px-2.5 py-2 rounded-lg border text-xs font-bold flex items-center gap-1 ${
                    publicScreenMode ? 'bg-emerald-700/80 border-emerald-400 text-white shadow-[0_0_12px_rgba(16,185,129,0.4)]' : 'bg-slate-900/60 border-slate-700 text-slate-300'
                  }`}
                  title="Chế độ đặt máy giữa bàn (Ẩn 100% thông tin bí mật để cả Chủ phòng cũng chơi được)"
                >
                  <Monitor className="w-4 h-4" />
                  <span className="hidden sm:inline">{publicScreenMode ? 'Giữa bàn: BẬT' : 'Giữa bàn: TẮT'}</span>
                </button>
              </>
            )}

            {clientMode === 'host' && game && (
              <button
                onClick={() => {
                  if (publicScreenMode) {
                    setConfirmModal({
                      title: 'Chế độ Giữa bàn đang BẬT',
                      message: 'Để tránh lộ bài trên màn hình chung, bạn cần tắt chế độ Giữa bàn trước khi mở Bảng Bí Mật Quản Trò.',
                      onConfirm: () => {
                        setPublicScreenMode(false);
                        setConfirmModal(null);
                        setDashboardOpen(true);
                        setDashboardUnlocked(false);
                      },
                    });
                    return;
                  }
                  setDashboardOpen(true);
                  setDashboardUnlocked(false);
                }}
                className="px-2.5 py-2 rounded-lg bg-gradient-to-r from-red-900/80 to-purple-900/80 border border-amber-500/40 text-amber-200 text-xs font-bold flex items-center gap-1"
              >
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                <span className="hidden sm:inline">Quản Trò</span>
              </button>
            )}
          </div>
        </div>

        {/* Auto-GM Progress Bar */}
        {clientMode === 'host' && !simulatedPlayerId && game && game.phase !== 'game_over' && (
          <div className="max-w-5xl mx-auto mt-2.5 pt-2.5 border-t border-purple-500/20 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-1 min-w-[200px]">
              <button
                onClick={() => setAutoMode((a) => !a)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-black flex items-center gap-1 border ${
                  autoMode ? 'bg-amber-500 text-slate-950 border-amber-300' : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                {autoMode ? 'Auto-GM: BẬT' : 'Auto-GM: TẮT'}
              </button>

              {autoMode && (
                <div className="flex-1 flex items-center gap-2">
                  <div className="flex-1 h-2 rounded-full bg-slate-900 border border-purple-500/30 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-1000 ${
                        nightResting
                          ? 'bg-gradient-to-r from-indigo-500 to-purple-400'
                          : 'bg-gradient-to-r from-amber-500 to-red-500'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(0, (autoCountdown / Math.max(1, autoTotalSec)) * 100))}%` }}
                    />
                  </div>
                  <span className="text-xs font-mono font-black text-amber-300 min-w-[34px] text-right">
                    {autoCountdown}s
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {autoMode && (
                <button
                  onClick={() => setAutoPaused((p) => !p)}
                  className="px-2.5 py-1 rounded-lg bg-purple-950/80 border border-purple-500/40 text-xs font-bold text-purple-200 flex items-center gap-1"
                >
                  {autoPaused ? <Play className="w-3.5 h-3.5 text-emerald-400" /> : <Pause className="w-3.5 h-3.5 text-amber-300" />}
                  <span>{autoPaused ? 'Tiếp tục' : 'Tạm dừng'}</span>
                </button>
              )}
              <button
                onClick={handleSkipCurrentStepNow}
                className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/40 text-xs font-bold text-amber-200 flex items-center gap-1 hover:bg-amber-500/30"
              >
                <SkipForward className="w-3.5 h-3.5" />
                <span>Qua bước</span>
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="relative z-10 max-w-5xl mx-auto px-3 sm:px-6 py-5 pb-28">
        {/* Simulation Banner */}
        {simulatedPlayerId && (
          <div className="mb-4 p-3 rounded-2xl bg-amber-500/20 border border-amber-400/60 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-amber-200 font-bold">
              <Smartphone className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                Đang xem màn hình điện thoại của:{' '}
                <strong className="text-white">
                  {(game?.players || lobbyPlayers).find((p) => p.id === simulatedPlayerId)?.name || 'Người chơi'}
                </strong>
              </span>
            </div>
            <button
              onClick={() => setSimulatedPlayerId(null)}
              className="px-3 py-1.5 rounded-xl bg-slate-950 text-amber-300 text-xs font-black flex items-center gap-1 shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Về Quản trò
            </button>
          </div>
        )}

        {/* 1. LANDING SCREEN */}
        {clientMode === 'landing' && !simulatedPlayerId && (
          <div className="max-w-3xl mx-auto pt-4 sm:pt-8 space-y-6">
            <div className="text-center space-y-3">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-purple-950/80 border border-amber-500/40 text-amber-300 text-xs font-bold">
                <Flame className="w-3.5 h-3.5 text-orange-400" /> Bàn Tròn Lửa Trại • Agrou Style • Đa Thiết Bị QR
              </div>
              <h2 className="text-3xl sm:text-5xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-b from-amber-100 via-amber-300 to-red-500">
                MA SÓI – GAME MASTER
              </h2>
              <p className="text-sm text-slate-300 max-w-xl mx-auto leading-relaxed">
                Quản trò tự động bằng giọng nói tiếng Việt. Tạo phòng để lấy mã QR cho cả nhóm quét vào nhận bài bí mật, chat theo phe và biện hộ quanh lửa trại.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                disabled={!authReady}
                onClick={handleCreateHostRoom}
                className="group p-6 rounded-3xl bg-gradient-to-br from-red-950/90 via-[#1b0d22] to-[#110a1a] border-2 border-amber-500/50 hover:border-amber-300 text-left space-y-3 shadow-[0_0_35px_rgba(220,38,38,0.2)] transition hover:-translate-y-0.5 disabled:opacity-50"
              >
                <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center">
                  <Crown className="w-6 h-6 text-amber-300" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-amber-200 group-hover:text-amber-100">
                    Tạo Phòng (Quản Trò)
                  </h3>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    Mở sảnh chờ, tạo mã QR mời bạn bè, chọn bộ vai 3 phe, chỉnh thời gian và bật loa Quản trò tự động giữa bàn.
                  </p>
                </div>
              </button>

              <button
                onClick={() => { soundEngine.playClick(); setClientMode('player'); }}
                className="group p-6 rounded-3xl bg-gradient-to-br from-purple-950/80 via-[#150f26] to-[#0d0a18] border-2 border-purple-500/40 hover:border-purple-300 text-left space-y-3 shadow-xl transition hover:-translate-y-0.5"
              >
                <div className="w-12 h-12 rounded-2xl bg-purple-500/20 border border-purple-400/50 flex items-center justify-center">
                  <LogIn className="w-6 h-6 text-purple-300" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-purple-200 group-hover:text-white">
                    Vào Phòng (Người Chơi)
                  </h3>
                  <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                    Nhập mã phòng 6 ký tự từ màn hình Quản trò để chọn Avatar, nhận thẻ vai bí mật, chat phe và bỏ phiếu.
                  </p>
                </div>
              </button>
            </div>
          </div>
        )}

        {/* 2. PLAYER DEVICE SCREEN */}
        {clientMode === 'player' && !simulatedPlayerId && renderPlayerDeviceScreen(false)}
        {simulatedPlayerId && renderPlayerDeviceScreen(true)}

        {/* 3. HOST LOBBY */}
        {clientMode === 'host' && !simulatedPlayerId && !game && (
          <div className="space-y-5">
            {/* QR & Room Invite Banner */}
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
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 mt-1">
                      <span className="text-3xl font-black font-mono tracking-widest text-amber-300">
                        {roomCode}
                      </span>
                      <button
                        onClick={() => {
                          navigator.clipboard?.writeText(joinUrl);
                          setCopiedLink(true);
                          soundEngine.playClick();
                          setTimeout(() => setCopiedLink(false), 2000);
                        }}
                        className="px-3.5 py-2 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 text-xs font-bold flex items-center gap-1.5 hover:bg-amber-500/30"
                      >
                        {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedLink ? 'Đã sao chép!' : 'Sao chép Link mời'}
                      </button>
                      <button
                        onClick={handleLeaveRoom}
                        className="p-2 rounded-xl bg-slate-900/80 border border-slate-700 text-slate-400 hover:text-red-400"
                        title="Thoát phòng"
                      >
                        <LogOut className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">
                    Người chơi quét mã QR để tự động vào vòng tròn lửa trại bên dưới. Nếu cả Chủ phòng cũng tham gia chơi, hãy bật nút <strong>Giữa bàn</strong> trên thanh tiêu đề.
                  </p>
                </div>
              </div>
            </section>

            {/* 1-Tap Agrou Presets */}
            <section className="rounded-2xl bg-[#120e1e]/90 border border-amber-500/25 p-4 shadow-xl space-y-2.5">
              <p className="text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" /> Đội hình chuẩn Agrou 1 chạm
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {AGROU_PRESETS.map((pr) => (
                  <button
                    key={pr.id}
                    onClick={() => handleApplyPreset(pr)}
                    className="p-2.5 rounded-xl bg-purple-950/60 hover:bg-purple-900/70 border border-purple-500/35 text-xs font-bold text-amber-100 transition text-left"
                  >
                    <span className="block text-amber-300 font-black">{pr.label}</span>
                    <span className="text-[10px] text-slate-400">{pr.count} lá bài cân bằng</span>
                  </button>
                ))}
              </div>
            </section>

            {/* Lobby Players with Seat Reorder & Avatar Cycle */}
            <section className="rounded-2xl bg-[#120e1e]/90 border border-purple-500/25 p-4 sm:p-5 shadow-xl space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-base text-amber-100 flex items-center gap-2">
                  <Users className="w-5 h-5 text-amber-400" /> Ghế Ngồi Vòng Tròn ({lobbyPlayers.length})
                </h3>
                <span className="text-[11px] text-slate-400">Chạm Avatar để đổi • Mũi tên để xếp ghế</span>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={offlinePlayerName}
                  onChange={(e) => setOfflinePlayerName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddOfflinePlayer()}
                  placeholder="Thêm tên người chơi (dùng chung máy Quản trò)..."
                  className="flex-1 bg-slate-950/80 border border-purple-500/30 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                />
                <button
                  type="button"
                  onClick={handleAddOfflinePlayer}
                  className="px-4 py-2.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 font-bold text-xs hover:bg-amber-500/30 flex items-center gap-1 shrink-0"
                >
                  <Plus className="w-4 h-4" /> Thêm
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {lobbyPlayers.map((lp, idx) => {
                  const av = getAvatarMeta(lp.avatar);
                  return (
                    <div
                      key={lp.id}
                      className="p-2.5 rounded-xl bg-slate-950/75 border border-purple-500/30 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span className="text-[10px] font-black text-amber-400 w-4 text-center shrink-0">
                          {idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCycleLobbyAvatar(lp)}
                          className={`w-8 h-8 rounded-lg bg-gradient-to-br ${av.bg} border ${av.ring} flex items-center justify-center text-base shrink-0 hover:scale-105 transition`}
                          title="Đổi Avatar"
                        >
                          {av.icon}
                        </button>
                        <input
                          type="text"
                          value={lp.name}
                          onChange={(e) => handleRenameLobbyPlayer(lp.id, e.target.value)}
                          className="bg-transparent text-xs font-bold text-white w-full min-w-0 focus:outline-none focus:text-amber-200"
                        />
                        {lp.isRemote && (
                          <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" title="Đã kết nối từ điện thoại riêng" />
                        )}
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveSeat(idx, -1)}
                          className="p-1 text-slate-400 hover:text-amber-300 disabled:opacity-25"
                          title="Chuyển ghế lên"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === lobbyPlayers.length - 1}
                          onClick={() => handleMoveSeat(idx, 1)}
                          className="p-1 text-slate-400 hover:text-amber-300 disabled:opacity-25"
                          title="Chuyển ghế xuống"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setSimulatedPlayerId(lp.id)}
                          className="p-1 text-purple-300 hover:text-amber-300"
                          title="Xem thử màn hình điện thoại người này"
                        >
                          <Smartphone className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveLobbyPlayer(lp.id)}
                          className="p-1 text-slate-500 hover:text-red-400"
                          title="Xóa người chơi"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Role Distribution (3 Factions) */}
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
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setRoleCounts(suggestRolesForCount(lobbyPlayers.length));
                    setSetupError('');
                  }}
                  className="px-3 py-2 rounded-xl bg-purple-900/70 border border-purple-400/40 text-xs font-bold text-amber-200 hover:bg-purple-800/80 flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Tự đề xuất theo {lobbyPlayers.length} người
                </button>
              </div>

              {[
                { title: '🛡️ PHE DÂN LÀNG', ids: VILLAGER_ROLE_IDS, headingCls: 'text-emerald-300' },
                { title: '🐺 PHE MA SÓI', ids: WOLF_ROLE_IDS, headingCls: 'text-red-400' },
                { title: '🎭 PHE THỨ BA (ĐỘC LẬP)', ids: THIRD_PARTY_ROLE_IDS, headingCls: 'text-purple-300' },
              ].map((group) => (
                <div key={group.title} className="space-y-2">
                  <p className={`text-xs font-black tracking-wider ${group.headingCls}`}>{group.title}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {group.ids.map((roleId) => {
                      const r = ROLES[roleId];
                      const count = roleCounts[roleId] || 0;
                      return (
                        <div
                          key={roleId}
                          className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 transition ${
                            count > 0 ? r.bg : 'bg-slate-950/60 border-slate-800/80 opacity-75'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="text-2xl shrink-0">{r.icon}</span>
                            <div className="min-w-0">
                              <p className={`text-xs font-black ${r.color}`}>{r.name}</p>
                              <p className="text-[10px] text-slate-400 line-clamp-1">{r.shortDesc}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleRoleCountChange(roleId, -1)}
                              className="w-7 h-7 rounded-lg bg-slate-900/90 border border-slate-700 hover:border-amber-400 flex items-center justify-center"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-5 text-center text-xs font-black text-white">{count}</span>
                            <button
                              type="button"
                              onClick={() => handleRoleCountChange(roleId, 1)}
                              className="w-7 h-7 rounded-lg bg-slate-900/90 border border-slate-700 hover:border-amber-400 flex items-center justify-center"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </section>

            {/* Timer & Rules Panel (Before Starting) */}
            <section className="rounded-2xl bg-[#120e1e]/90 border border-purple-500/25 p-4 sm:p-5 shadow-xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold text-base text-amber-100 flex items-center gap-2">
                  <Timer className="w-5 h-5 text-amber-400" /> Cài Đặt Thời Gian & Luật Chơi
                </h3>
                <label className="flex items-center gap-2 text-xs font-bold text-amber-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoMode}
                    onChange={(e) => setAutoMode(e.target.checked)}
                    className="w-4 h-4 accent-amber-500"
                  />
                  Quản trò Tự động (Auto-GM)
                </label>
              </div>

              {/* 4 Dedicated Timer Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  {
                    key: 'nightStepSeconds',
                    label: '🌙 Mỗi bước ban đêm',
                    desc: 'Thời gian tối đa mỗi vai thao tác',
                    min: 10, max: 60, step: 5,
                    fmt: (v) => `${v} giây`,
                  },
                  {
                    key: 'nightRestSeconds',
                    label: '⏳ Nghỉ giữa các bước đêm',
                    desc: 'Khoảng nghỉ để vai trước kịp nhắm mắt',
                    min: 2, max: 15, step: 1,
                    fmt: (v) => `${v} giây`,
                  },
                  {
                    key: 'discussionSeconds',
                    label: '☀️ Thảo luận ban ngày',
                    desc: 'Thời gian tranh luận trước khi bỏ phiếu',
                    min: 60, max: 600, step: 30,
                    fmt: (v) => (v % 60 === 0 ? `${v / 60} phút` : `${Math.floor(v / 60)}p ${v % 60}s`),
                  },
                  {
                    key: 'defenseSeconds',
                    label: '🎙️ Biện hộ cuối cùng',
                    desc: 'Thời gian bị cáo thanh minh (Agrou)',
                    min: 15, max: 60, step: 5,
                    fmt: (v) => `${v} giây`,
                  },
                ].map((t) => (
                  <div key={t.key} className="p-3 rounded-xl bg-slate-950/70 border border-amber-500/25 flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-amber-200">{t.label}</p>
                      <p className="text-[10px] text-slate-400">{t.desc}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setRules((r) => ({ ...r, [t.key]: Math.max(t.min, (r[t.key] ?? t.min) - t.step) }));
                        }}
                        className="w-7 h-7 rounded-lg bg-slate-900 border border-slate-700 hover:border-amber-400 flex items-center justify-center"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="min-w-[58px] text-center text-xs font-black text-amber-300 font-mono">
                        {t.fmt(rules[t.key])}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setRules((r) => ({ ...r, [t.key]: Math.min(t.max, (r[t.key] ?? t.min) + t.step) }));
                        }}
                        className="w-7 h-7 rounded-lg bg-slate-900 border border-slate-700 hover:border-amber-400 flex items-center justify-center"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Rule Toggles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs pt-1">
                {[
                  { key: 'agrouDefenseVerdict', label: 'Bật pha Biện hộ & Tha thứ (Agrou)' },
                  { key: 'seerRevealsExactRole', label: 'Tiên tri soi lộ chính xác Vai trò' },
                  { key: 'bluffDeadRoles', label: 'Gọi giả vai đã chết vào ban đêm' },
                  { key: 'showDeathCause', label: 'Hiển thị nguyên nhân chết buổi sáng' },
                  { key: 'witchCanSelfHeal', label: 'Phù thủy được tự cứu bản thân' },
                  { key: 'elderShield', label: 'Già làng chịu được 1 lần Sói cắn' },
                  { key: 'skCounterKillsWolf', label: 'Sói cắn Sát Thủ → Bị phản đòn' },
                  { key: 'mixedLoversSoloWin', label: 'Cặp đôi khác phe thắng riêng' },
                ].map((item) => (
                  <label key={item.key} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-950/60 border border-purple-500/20 cursor-pointer">
                    <span className="text-slate-200">{item.label}</span>
                    <input type="checkbox" checked={rules[item.key]} onChange={(e) => setRules((r) => ({ ...r, [item.key]: e.target.checked }))} className="w-4 h-4 accent-amber-500" />
                  </label>
                ))}
              </div>

              <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950/60 border border-purple-500/20 text-xs">
                <span className="text-slate-200 font-semibold">Xử lý khi hòa phiếu ban ngày:</span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setRules((r) => ({ ...r, tieHandling: 'revote' }))}
                    className={`px-2.5 py-1 rounded-lg font-bold ${rules.tieHandling === 'revote' ? 'bg-amber-500 text-slate-950' : 'bg-slate-900 text-slate-400'}`}
                  >
                    Bỏ phiếu lại
                  </button>
                  <button
                    type="button"
                    onClick={() => setRules((r) => ({ ...r, tieHandling: 'no_lynch' }))}
                    className={`px-2.5 py-1 rounded-lg font-bold ${rules.tieHandling === 'no_lynch' ? 'bg-amber-500 text-slate-950' : 'bg-slate-900 text-slate-400'}`}
                  >
                    Không treo cổ
                  </button>
                </div>
              </div>
            </section>

            {setupError && (
              <div className="p-3.5 rounded-xl bg-red-950/70 border border-red-500/60 text-red-200 text-sm flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
                <span>{setupError}</span>
              </div>
            )}

            <button onClick={handleStartGame} className="w-full py-4 rounded-2xl bg-gradient-to-r from-red-700 via-red-600 to-amber-600 hover:brightness-110 text-white font-black text-lg tracking-wider shadow-[0_0_30px_rgba(220,38,38,0.45)] border border-amber-400/50 flex items-center justify-center gap-2.5">
              <Flame className="w-6 h-6 text-amber-200" /> CHIA VAI & ĐỐT LỬA TRẠI
            </button>
          </div>
        )}

        {/* 3. HOST ACTIVE GAME (CAMPFIRE CIRCLE STAGE ALWAYS VISIBLE) */}
        {clientMode === 'host' && !simulatedPlayerId && game && game.phase !== 'game_over' && (
          <div className="space-y-5">
            {game.phase !== 'role_reveal' && (
              <CampfireCircleStage
                players={game.players}
                phase={game.phase}
                nightNumber={game.nightNumber}
                dayNumber={game.dayNumber}
                morningDeaths={game.morningDeaths}
                accusedId={game.accusedId}
                voteCounts={liveVoteCounts}
              />
            )}

            {/* ROLE REVEAL */}
            {game.phase === 'role_reveal' && (() => {
              const ackMap = roomData?.roleAck || {};
              const ackCount = game.players.filter((p) => ackMap[p.id]).length;
              return (
                <div className="rounded-3xl bg-gradient-to-b from-[#1a122b] to-[#0d0917] border border-amber-500/40 p-6 space-y-4 shadow-2xl">
                  <div className="text-center">
                    <h2 className="text-2xl font-black text-amber-300">Đang Phát Bài Bí Mật ({ackCount}/{game.players.length})</h2>
                    <p className="text-xs text-slate-300 mt-1">Tự động vào Đêm 1 ngay khi tất cả bấm Sẵn sàng.</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {game.players.map((p) => {
                      const done = Boolean(ackMap[p.id]);
                      return (
                        <div key={p.id} className={`p-3 rounded-2xl border flex items-center justify-between ${done ? 'bg-emerald-950/40 border-emerald-500/50' : 'bg-slate-950/70 border-purple-500/30'}`}>
                          <div className="flex items-center gap-2.5">
                            <span className="text-xl">{getAvatarMeta(p.avatar).icon}</span>
                            <div>
                              <p className="font-bold text-sm text-white">{p.name}</p>
                              <p className={`text-[11px] font-semibold ${done ? 'text-emerald-400' : 'text-amber-300/80'}`}>{done ? '✓ Sẵn sàng' : 'Đang xem bài...'}</p>
                            </div>
                          </div>
                          <button onClick={() => setSimulatedPlayerId(p.id)} className="px-3 py-1.5 rounded-xl bg-purple-800/70 text-xs font-bold text-white flex items-center gap-1">
                            <Eye className="w-3.5 h-3.5" /> Mở thẻ
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* NIGHT */}
            {game.phase === 'night' && (() => {
              const step = currentNightStep;
              const script = nightResting ? 'Đã xong lượt. Mọi người hãy nhắm mắt lại, chuẩn bị sang vai tiếp theo...' : getModeratorScript(game);
              const stepActions = roomData?.remoteActions?.[step] || {};
              const submittedCount = Object.keys(stepActions).length;
              return (
                <div className="rounded-2xl bg-[#120e1e]/95 border border-amber-500/35 p-5 space-y-4 shadow-xl">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-amber-400 font-bold">
                        Đêm {game.nightNumber} • {nightResting ? 'Nghỉ chuyển bước' : `Bước ${game.nightStepIndex + 1}/${game.nightQueue.length}`}
                      </p>
                      <p className="mt-1 text-sm italic text-amber-100">“{script}”</p>
                    </div>
                    <button onClick={() => speakVietnamese(script, true)} className="px-3 py-2 rounded-xl bg-purple-800/60 border border-purple-400/40 text-amber-200 text-xs font-bold shrink-0">
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                  {publicScreenMode ? (
                    <div className="pt-2 border-t border-emerald-500/20 text-xs text-emerald-300/90 flex items-center gap-2">
                      <Monitor className="w-4 h-4 shrink-0" />
                      <span>Chế độ <strong>Giữa bàn</strong> đang BẬT — ẩn toàn bộ thông tin bí mật để mọi người cùng chơi.</span>
                    </div>
                  ) : (
                    !nightResting && !isCurrentNightRoleDead && (
                      <div className="flex items-center justify-between pt-2 border-t border-purple-500/20 text-xs">
                        <span className="text-emerald-300 font-bold">📱 Tín hiệu từ điện thoại: {submittedCount}</span>
                        <button onClick={() => advanceNightStep(buildNightPatchFromRemote(step, stepActions))} className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-black">
                          Chốt & Tiếp tục
                        </button>
                      </div>
                    )
                  )}
                </div>
              );
            })()}

            {/* MORNING REPORT */}
            {game.phase === 'morning_report' && (
              <div className="rounded-3xl bg-gradient-to-b from-[#25131c] to-[#120b18] border border-amber-500/40 p-5 text-center space-y-4">
                <h2 className="text-2xl font-black text-amber-200">
                  {game.morningDeaths.length === 0 ? '🌅 Một Đêm Bình Yên!' : '⚰️ Ngôi Làng Có Tang Sự!'}
                </h2>
                {game.morningDeaths.length > 0 && (
                  <div className="space-y-2 text-left">
                    {game.morningDeaths.map((d) => (
                      <div key={d.id} className="p-3 rounded-xl bg-red-950/60 border border-red-500/50 flex items-center justify-between">
                        <span className="font-black text-white flex items-center gap-2"><Skull className="w-4 h-4 text-red-400" /> {d.name}</span>
                        {game.rules.showDeathCause && <span className="text-xs text-red-300">{d.reason}</span>}
                      </div>
                    ))}
                  </div>
                )}
                <button onClick={handleProceedFromMorning} className="w-full py-3 rounded-xl bg-amber-500 text-slate-950 font-black text-sm">
                  {game.pendingHunters.length > 0 ? '🔫 Chuyển sang Thợ Săn bắn' : `Sang Thảo luận (${autoCountdown}s)`}
                </button>
              </div>
            )}

            {/* HUNTER SHOOT */}
            {game.phase === 'hunter_shoot' && (() => {
              const hunter = game.players.find((p) => p.id === game.pendingHunters[0]);
              return (
                <div className="rounded-3xl bg-orange-950/70 border-2 border-orange-500/70 p-5 text-center space-y-2">
                  <h2 className="text-xl font-black text-orange-300">🔫 THỢ SĂN {hunter?.name} ĐANG NGẮM BẮN ({autoCountdown}s)</h2>
                  <p className="text-xs text-slate-200">Thợ săn đang chọn mục tiêu trực tiếp trên điện thoại của mình!</p>
                </div>
              );
            })()}

            {/* DAY DISCUSSION */}
            {game.phase === 'day_discussion' && (() => {
              const mins = String(Math.floor(autoCountdown / 60)).padStart(2, '0');
              const secs = String(autoCountdown % 60).padStart(2, '0');
              const living = game.players.filter((p) => p.alive);
              const readyCount = Object.keys(roomData?.discussionReady || {}).length;
              return (
                <div className="rounded-3xl bg-[#181024] border border-amber-500/35 p-5 text-center space-y-3">
                  <p className="text-xs font-bold text-amber-300">Thảo luận Ngày {game.dayNumber} • Sẵn sàng bỏ phiếu: {readyCount}/{living.length}</p>
                  {game.lastHunterBanner && <div className="p-2.5 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200 font-bold">{game.lastHunterBanner}</div>}
                  <div className="text-5xl font-black font-mono text-amber-300">{mins}:{secs}</div>
                  <button onClick={handleStartVoting} className="w-full py-3.5 rounded-xl bg-gradient-to-r from-red-700 to-amber-600 text-white font-black text-sm">
                    <Gavel className="w-4 h-4 inline mr-1.5" /> CHUYỂN SANG BỎ PHIẾU NGAY
                  </button>
                </div>
              );
            })()}

            {/* DAY VOTE */}
            {game.phase === 'day_vote' && (() => {
              const livingVoters = game.players.filter((p) => p.alive);
              const totalCast = Object.keys(mergedVotesMap).length;
              return (
                <div className="rounded-2xl bg-[#181024] border border-amber-500/40 p-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-black text-amber-200">{runoffCandidates ? 'Bỏ Phiếu Lại (Hòa)' : `Bỏ Phiếu Ngày ${game.dayNumber}`}</h2>
                    <p className="text-xs text-slate-400">Đã bỏ phiếu: <strong className="text-amber-300">{totalCast}/{livingVoters.length}</strong> • Số phiếu hiện trực tiếp trên Bàn tròn</p>
                  </div>
                  <button onClick={evaluateVotesAndProceed} className="px-4 py-2.5 rounded-xl bg-red-600 text-white text-xs font-black">Chốt phiếu ngay</button>
                </div>
              );
            })()}

            {/* AGROU DEFENSE */}
            {game.phase === 'day_defense' && (() => {
              const acc = game.players.find((p) => p.id === game.accusedId);
              return (
                <div className="rounded-3xl bg-gradient-to-b from-red-950/80 to-[#140a14] border-2 border-red-500/70 p-5 text-center space-y-3">
                  <h2 className="text-2xl font-black text-red-300">🎙️ BIỆN HỘ: {acc?.name}</h2>
                  <p className="text-xs text-slate-200">Bị cáo có <strong className="text-amber-300">{autoCountdown}s</strong> để thanh minh trước khi cả làng bấm Phán quyết!</p>
                  <button onClick={handleStartVerdict} className="px-6 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-black text-xs">
                    Chuyển sang Phán quyết ngay
                  </button>
                </div>
              );
            })()}

            {/* AGROU VERDICT */}
            {game.phase === 'day_verdict' && (() => {
              const acc = game.players.find((p) => p.id === game.accusedId);
              const vMap = roomData?.verdictVotes || {};
              const guilty = Object.values(vMap).filter((v) => v === 'guilty').length;
              const innocent = Object.values(vMap).filter((v) => v === 'innocent').length;
              return (
                <div className="rounded-3xl bg-[#180d1a] border-2 border-amber-500/60 p-5 text-center space-y-4">
                  <h2 className="text-xl font-black text-amber-300">⚖️ PHÁN QUYẾT SỐ PHẬN: {acc?.name}</h2>
                  <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto">
                    <div className="p-3 rounded-2xl bg-red-950/70 border border-red-500/50">
                      <p className="text-xs text-red-300 font-bold">⚖️ TREO CỔ</p>
                      <p className="text-3xl font-black text-white">{guilty}</p>
                    </div>
                    <div className="p-3 rounded-2xl bg-emerald-950/70 border border-emerald-500/50">
                      <p className="text-xs text-emerald-300 font-bold">🕊️ THA THỨ</p>
                      <p className="text-3xl font-black text-white">{innocent}</p>
                    </div>
                  </div>
                  <button onClick={evaluateVerdictAndProceed} className="px-6 py-2.5 rounded-xl bg-red-600 text-white font-black text-xs">
                    Công bố kết quả ngay
                  </button>
                </div>
              );
            })()}
          </div>
        )}

        {/* 4. HOST GAME OVER */}
        {clientMode === 'host' && !simulatedPlayerId && game?.phase === 'game_over' && game.victory && (
          <div className="space-y-6 pt-2">
            <div className={`rounded-3xl bg-gradient-to-br ${game.victory.accent} p-7 text-center shadow-2xl border border-amber-300/40 space-y-3`}>
              <Award className="w-14 h-14 text-amber-200 mx-auto" />
              <h2 className="text-3xl sm:text-4xl font-black text-white">{game.victory.title}</h2>
              <p className="text-sm text-white/90 max-w-lg mx-auto">{game.victory.description}</p>
            </div>

            <div className="flex gap-2 bg-slate-950/70 p-1 rounded-xl border border-purple-500/25">
              <button onClick={() => setEndgameTab('roles')} className={`flex-1 py-2.5 rounded-lg text-xs font-bold ${endgameTab === 'roles' ? 'bg-amber-500 text-slate-950' : 'text-slate-400'}`}>Lộ Diện Vai Trò</button>
              <button onClick={() => setEndgameTab('history')} className={`flex-1 py-2.5 rounded-lg text-xs font-bold ${endgameTab === 'history' ? 'bg-amber-500 text-slate-950' : 'text-slate-400'}`}>Lịch Sử ({game.logs.length})</button>
            </div>

            {endgameTab === 'roles' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {game.players.map((p) => {
                  const role = ROLES[p.role];
                  return (
                    <div key={p.id} className="p-3.5 rounded-xl bg-[#161024] border border-purple-500/35 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{role.icon}</span>
                        <div>
                          <p className="font-bold text-sm text-white">{getAvatarMeta(p.avatar).icon} {p.name} {game.lovers.includes(p.id) ? '💘' : ''}</p>
                          <p className={`text-xs font-semibold ${role.color}`}>{role.name}</p>
                        </div>
                      </div>
                      <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${p.alive ? 'bg-emerald-950 text-emerald-300' : 'bg-red-950 text-red-300'}`}>
                        {p.alive ? 'Sống sót' : 'Đã chết'}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {game.logs.map((l, i) => (
                  <div key={i} className="p-3 rounded-xl bg-slate-950/70 border border-purple-500/20 text-xs text-slate-200">
                    <span className="font-bold text-amber-400 mr-2">[{l.type === 'night' ? `Đêm ${l.round}` : `Ngày ${l.round}`}]</span>
                    {l.text}
                  </div>
      {/* FLOATING GROUP & SECRET CHAT BUTTON */}
      {canUseRoomChat && availableChatChannels.length > 0 && (
        <button
          onClick={() => {
            soundEngine.playClick();
            setChatOpen(true);
            setLastReadChatTs(Date.now());
          }}
          className="fixed bottom-5 right-5 z-40 px-4 py-3.5 rounded-2xl bg-gradient-to-r from-purple-700 to-red-700 border-2 border-amber-400/70 text-white font-black text-xs shadow-2xl flex items-center gap-2 hover:scale-105 transition"
        >
          <MessageSquare className="w-4 h-4 text-amber-300" />
          <span>{availableChatChannels.length > 1 ? 'Chat Nhóm / Phe' : 'Chat Nhóm'}</span>
          {unreadChatCount > 0 && (
            <span className="w-5 h-5 rounded-full bg-red-500 border border-white text-[10px] font-black flex items-center justify-center animate-bounce">
              {unreadChatCount}
            </span>
          )}
        </button>
      )}

      {/* GROUP & SECRET CHAT DRAWER MODAL */}
      {chatOpen && availableChatChannels.length > 0 && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-2 sm:p-4">
          <div className="w-full max-w-md h-[78vh] rounded-3xl bg-[#120d1f] border border-amber-500/40 flex flex-col overflow-hidden shadow-2xl">
            <div className="px-4 py-3 bg-purple-950/70 border-b border-purple-500/30 flex items-center justify-between gap-2">
              <div className="flex gap-1.5 overflow-x-auto">
                {availableChatChannels.map((ch) => (
                  <button
                    key={ch.id}
                    onClick={() => setActiveChatChannel(ch.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black border shrink-0 ${
                      activeChatChannel === ch.id ? 'bg-amber-500 text-slate-950 border-amber-300' : 'bg-slate-950/60 text-slate-300 border-purple-500/20'
                    }`}
                  >
                    {ch.label}
                  </button>
                ))}
              </div>
              <button onClick={() => { setChatOpen(false); setLastReadChatTs(Date.now()); }} className="p-1 text-slate-400 hover:text-white shrink-0"><X className="w-5 h-5" /></button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {chats.filter((m) => m.channel === activeChatChannel).length === 0 ? (
                <p className="text-center text-xs text-slate-500 pt-10">
                  {activeChatChannel === 'village'
                    ? 'Chào mừng vào phòng! Hãy gửi lời chào cả làng tại đây...'
                    : 'Chưa có tin nhắn bí mật nào trong kênh này...'}
                </p>
              ) : (
                chats
                  .filter((m) => m.channel === activeChatChannel)
                  .map((m) => {
                    const isMe = m.senderId === chatSenderId;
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

            <div className="p-3 bg-slate-950/80 border-t border-purple-500/20">
              {chatSendRestriction ? (
                <p className="text-center text-[11px] text-amber-300/90 py-1.5 font-semibold">
                  {chatSendRestriction}
                </p>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendChat()}
                    placeholder={activeChatChannel === 'village' ? 'Nhắn tin cho cả làng...' : 'Nhắn tin bí mật trong phe...'}
                    className="flex-1 bg-slate-900 border border-purple-500/30 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
                  />
                  <button onClick={handleSendChat} className="px-4 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-black">
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* PERSONAL SUSPICION NOTEBOOK MODAL */}
      {notebookOpen && game && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3">
          <div className="w-full max-w-md max-h-[85vh] rounded-3xl bg-[#130e21] border border-amber-500/40 flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-3.5 bg-purple-950/70 border-b border-purple-500/30 flex items-center justify-between">
              <h3 className="font-black text-amber-200 text-sm flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-amber-400" /> Sổ Tay Suy Luận Cá Nhân
              </h3>
              <button onClick={() => { setNotebookOpen(false); setNotebookTargetId(null); }} className="p-1 text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-4 overflow-y-auto space-y-3">
              {game.players.map((p) => {
                const entry = notebook[p.id] || { tag: '', note: '' };
                const highlight = notebookTargetId === p.id;
                return (
                  <div key={p.id} className={`p-3 rounded-2xl border space-y-2 ${highlight ? 'bg-purple-950/70 border-amber-400' : 'bg-slate-950/70 border-purple-500/20'}`}>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-white">
                        {getAvatarMeta(p.avatar).icon} {p.name} {!p.alive && '(Đã chết)'}
                      </span>
                      {entry.tag && (
                        <button onClick={() => updateNotebookEntry(p.id, '', '')} className="text-[10px] text-slate-500 hover:text-red-400">Xóa nhãn</button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {SUSPICION_TAGS.map((t) => (
                        <button
                          key={t.id}
                          onClick={() => updateNotebookEntry(p.id, entry.tag === t.id ? '' : t.id, entry.note)}
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition ${
                            entry.tag === t.id ? t.cls : 'bg-slate-900 border-slate-800 text-slate-400'
                          }`}
                        >
                          {t.icon} {t.label}
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={entry.note}
                      onChange={(e) => updateNotebookEntry(p.id, entry.tag, e.target.value)}
                      placeholder="Ghi chú ngắn (chỉ mình bạn thấy)..."
                      className="w-full bg-slate-900/90 border border-slate-800 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-200 focus:outline-none focus:border-amber-400"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* QR MODAL */}
      {showQrModal && roomCode && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-[#161026] border border-amber-500/50 p-6 text-center space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-300 uppercase">Mã QR Vào Phòng</span>
              <button onClick={() => setShowQrModal(false)} className="p-1 text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <QrCodeSvg value={joinUrl} size={220} />
            <p className="text-2xl font-black font-mono tracking-widest text-amber-300">{roomCode}</p>
            <button onClick={() => { navigator.clipboard?.writeText(joinUrl); setCopiedLink(true); setTimeout(() => setCopiedLink(false), 2000); }} className="w-full py-3 rounded-xl bg-amber-500 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5">
              <Share2 className="w-4 h-4" /> {copiedLink ? 'Đã sao chép link!' : 'Sao chép Link mời'}
            </button>
          </div>
        </div>
      )}

      {/* SECRET MODERATOR DASHBOARD (WITH 3-CHANNEL CHAT VIEWER) */}
      {dashboardOpen && game && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
          <div className="w-full max-w-2xl max-h-[90vh] rounded-3xl bg-[#110c1c] border border-amber-500/40 shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 py-4 bg-purple-950/60 border-b border-purple-500/30 flex items-center justify-between">
              <h3 className="font-black text-amber-200 text-base flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-amber-400" /> BẢNG ĐIỀU KHIỂN QUẢN TRÒ
              </h3>
              <button onClick={() => setDashboardOpen(false)} className="p-1.5 rounded-lg bg-slate-900 text-slate-300"><X className="w-5 h-5" /></button>
            </div>

            {!dashboardUnlocked ? (
              <div className="p-8 text-center space-y-5">
                <Lock className="w-12 h-12 text-amber-400 mx-auto" />
                <h4 className="font-bold text-lg text-white">Khu vực bí mật chỉ dành cho Quản trò</h4>
                <button onClick={() => setDashboardUnlocked(true)} className="px-6 py-3 rounded-xl bg-amber-500 text-slate-950 font-black text-sm inline-flex items-center gap-2">
                  <Unlock className="w-4 h-4" /> Mở khóa Bảng Bí Mật
                </button>
              </div>
            ) : (
              <>
                <div className="flex border-b border-purple-500/20 px-4 pt-2 gap-2 overflow-x-auto">
                  {[
                    { id: 'players', label: 'Vai trò' },
                    { id: 'chats', label: `Chat 3 Kênh (${chats.length})` },
                    { id: 'logs', label: `Lịch sử (${game.logs.length})` },
                    { id: 'tools', label: 'Hoàn tác & Công cụ' },
                  ].map((t) => (
                    <button key={t.id} onClick={() => setDashboardTab(t.id)} className={`px-3 py-2 text-xs font-bold border-b-2 shrink-0 ${dashboardTab === t.id ? 'border-amber-400 text-amber-300' : 'border-transparent text-slate-400'}`}>
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="p-4 overflow-y-auto space-y-3 flex-1">
                  {dashboardTab === 'players' && game.players.map((p) => {
                    const role = ROLES[p.role];
                    return (
                      <div key={p.id} className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${p.alive ? 'bg-slate-950/70 border-purple-500/25' : 'bg-slate-950/40 border-slate-800 opacity-60'}`}>
                        <div className="flex items-center gap-2.5">
                          <span className="text-xl">{role.icon}</span>
                          <div>
                            <p className="font-bold text-sm text-white">
                              {getAvatarMeta(p.avatar).icon} {p.name} {game.lovers.includes(p.id) ? '💘' : ''} {p.doused ? '🛢️' : ''} {p.infected ? '🩸' : ''}
                            </p>
                            <p className={`text-xs ${role.color}`}>{role.name}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button onClick={() => { setDashboardOpen(false); setSimulatedPlayerId(p.id); }} className="p-1.5 rounded-lg bg-purple-900/60 text-purple-200"><Smartphone className="w-3.5 h-3.5" /></button>
                          <button onClick={() => handleManualToggleAlive(p.id)} className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border ${p.alive ? 'bg-red-950/60 border-red-500/40 text-red-300' : 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'}`}>
                            {p.alive ? 'Loại' : 'Hồi sinh'}
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {dashboardTab === 'chats' && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { id: 'village', label: '💬 Chat Làng' },
                          { id: 'wolves', label: '🐺 Bầy Sói' },
                          { id: 'lovers', label: '💘 Cặp Đôi' },
                          { id: 'graveyard', label: '🪦 Nghĩa Địa' },
                        ].map((ch) => (
                          <button key={ch.id} onClick={() => setDashboardChatChannel(ch.id)} className={`px-3 py-1.5 rounded-xl text-xs font-bold ${dashboardChatChannel === ch.id ? 'bg-amber-500 text-slate-950' : 'bg-slate-900 text-slate-400'}`}>
                            {ch.label}
                          </button>
                        ))}
                      </div>
                      <div className="space-y-2 max-h-72 overflow-y-auto">
                        {chats.filter((m) => m.channel === dashboardChatChannel).map((m) => (
                          <div key={m.id} className="p-2.5 rounded-xl bg-slate-950/80 border border-purple-500/20 text-xs">
                            <span className="font-bold text-amber-300 mr-1.5">{getAvatarMeta(m.senderAvatar).icon} {m.senderName}:</span>
                            <span className="text-slate-200">{m.text}</span>
                          </div>
                        ))}
                        {chats.filter((m) => m.channel === dashboardChatChannel).length === 0 && (
                          <p className="text-xs text-slate-500 text-center py-6">Chưa có tin nhắn nào.</p>
                        )}
                      </div>
                    </div>
                  )}

                  {dashboardTab === 'logs' && [...game.logs].reverse().map((l, i) => (
                    <div key={i} className="p-3 rounded-xl bg-slate-950/70 border border-purple-500/20 text-xs text-slate-200">
                      <span className="font-bold text-amber-400 mr-2">[{l.type === 'night' ? `Đêm ${l.round}` : `Ngày ${l.round}`}]</span>
                      {l.text}
                    </div>
                  ))}

                  {dashboardTab === 'tools' && (
                    <div className="space-y-3">
                      <button disabled={history.length === 0} onClick={handleUndo} className="w-full p-3.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 font-bold text-sm disabled:opacity-40 flex items-center justify-center gap-2">
                        <Undo2 className="w-4 h-4" /> Quay lại bước trước ({history.length})
                      </button>
                      <button onClick={() => setConfirmModal({ title: 'Hủy ván & Về Sảnh Chờ?', message: 'Toàn bộ người chơi sẽ quay lại sảnh chờ.', onConfirm: () => { setConfirmModal(null); handleBackToLobby(); } })} className="w-full p-3.5 rounded-xl bg-red-950/70 border border-red-500/50 text-red-300 font-bold text-sm flex items-center justify-center gap-2">
                        <RotateCcw className="w-4 h-4" /> Hủy ván & Về Sảnh Chờ
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* CONFIRM MODAL */}
      {confirmModal && (
        <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#161026] border border-amber-500/50 p-6 space-y-4 shadow-2xl">
            <h3 className="font-black text-lg text-amber-200">{confirmModal.title}</h3>
            <p className="text-sm text-slate-300">{confirmModal.message}</p>
            <div className="flex gap-2.5 pt-2">
              <button onClick={() => setConfirmModal(null)} className="flex-1 py-2.5 rounded-xl bg-slate-800 text-slate-300 font-bold text-sm">Hủy</button>
              <button onClick={confirmModal.onConfirm} className="flex-1 py-2.5 rounded-xl bg-red-600 text-white font-black text-sm">Xác nhận</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
