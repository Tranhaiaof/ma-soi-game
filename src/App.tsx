// @ts-nocheck
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, setDoc, onSnapshot, updateDoc, deleteField } from 'firebase/firestore';
import {
  Moon, Sun, Volume2, VolumeX, Mic, MicOff, Shield, Eye, Skull, Heart,
  Sparkles, Users, Plus, Minus, Trash2, Play, Pause, RotateCcw, ChevronRight,
  Lock, Unlock, AlertTriangle, Check, X, Settings, Award, Crosshair,
  Flame, Crown, FastForward, Undo2, RefreshCw, EyeOff, Gavel, Timer,
  ShieldAlert, Zap, QrCode, Smartphone, Copy, Share2, Wifi, WifiOff,
  LogIn, ArrowLeft, Fingerprint, SkipForward, Monitor
} from 'lucide-react';

// ============================================================================
// 1. FIREBASE INITIALIZATION (READY FOR VERCEL / GITHUB COPY-PASTE)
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

const LOCAL_SESSION_KEY = 'masoi_gm_player_session_v2';

// ============================================================================
// 2. QR CODE COMPONENT (COMPATIBLE WITH ALL VERCEL URL LENGTHS)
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
// 3. CONSTANTS, FACTIONS & ALL ROLES (3 FACTIONS)
// ============================================================================

const FACTIONS = {
  VILLAGER: 'villager',
  WEREWOLF: 'werewolf',
  THIRD_PARTY: 'third_party',
};

const ROLES = {
  // --- PHE DÂN LÀNG ---
  villager: {
    id: 'villager',
    name: 'Dân làng',
    faction: FACTIONS.VILLAGER,
    icon: '🧑‍🌾',
    color: 'text-emerald-300',
    bg: 'bg-emerald-950/40 border-emerald-600/40',
    shortDesc: 'Không có kỹ năng ban đêm. Dùng suy luận và phiếu bầu để diệt Sói.',
    fullDesc: 'Bạn là người dân lương thiện của ngôi làng. Ban đêm hãy ngủ yên, ban ngày hãy quan sát, tranh luận và bỏ phiếu treo cổ Ma Sói cùng các mối nguy hiểm.',
  },
  seer: {
    id: 'seer',
    name: 'Tiên tri',
    faction: FACTIONS.VILLAGER,
    icon: '🔮',
    color: 'text-sky-300',
    bg: 'bg-sky-950/50 border-sky-500/50',
    shortDesc: 'Mỗi đêm soi 1 người để biết phe hoặc vai trò chính xác của họ.',
    fullDesc: 'Mỗi đêm bạn được thức dậy chọn 1 người chơi trên điện thoại để soi thấu bản chất của họ.',
  },
  guard: {
    id: 'guard',
    name: 'Bảo vệ',
    faction: FACTIONS.VILLAGER,
    icon: '🛡️',
    color: 'text-cyan-300',
    bg: 'bg-cyan-950/50 border-cyan-500/50',
    shortDesc: 'Mỗi đêm bảo vệ 1 người khỏi Sói & Sát thủ. Không bảo vệ 1 người 2 đêm liên tiếp.',
    fullDesc: 'Mỗi đêm bạn chọn 1 người để che chở (có thể tự bảo vệ mình), nhưng không được chọn cùng một người trong hai đêm liên tiếp.',
  },
  witch: {
    id: 'witch',
    name: 'Phù thủy',
    faction: FACTIONS.VILLAGER,
    icon: '🧪',
    color: 'text-teal-300',
    bg: 'bg-teal-950/50 border-teal-500/50',
    shortDesc: 'Có 1 bình cứu và 1 bình độc, mỗi loại chỉ dùng 1 lần cả ván.',
    fullDesc: 'Bạn sở hữu 1 bình thuốc hồi sinh để cứu nạn nhân bị Sói cắn trong đêm và 1 bình thuốc độc để kết liễu bất kỳ ai.',
  },
  hunter: {
    id: 'hunter',
    name: 'Thợ săn',
    faction: FACTIONS.VILLAGER,
    icon: '🏹',
    color: 'text-amber-300',
    bg: 'bg-amber-950/40 border-amber-500/50',
    shortDesc: 'Khi chết (đêm hoặc bị treo cổ), được bắn kéo theo 1 người ngay trên điện thoại.',
    fullDesc: 'Nếu bạn bị giết trong đêm hoặc bị treo cổ ban ngày, điện thoại của bạn lập tức hiện bảng ngắm bắn để kéo theo 1 người chơi khác.',
  },
  cupid: {
    id: 'cupid',
    name: 'Cupid',
    faction: FACTIONS.VILLAGER,
    icon: '💘',
    color: 'text-pink-300',
    bg: 'bg-pink-950/50 border-pink-500/50',
    shortDesc: 'Đêm đầu tiên ghép đôi 2 người yêu nhau. 1 người chết, người kia chết theo.',
    fullDesc: 'Đêm đầu tiên bạn bắn mũi tên se duyên 2 người bất kỳ. Nếu một trong hai người chết, người còn lại lập tức chết theo. Nếu ghép trúng 2 người khác phe, họ thành Phe Thứ Ba!',
  },
  elder: {
    id: 'elder',
    name: 'Già làng',
    faction: FACTIONS.VILLAGER,
    icon: '🧙‍♂️',
    color: 'text-yellow-300',
    bg: 'bg-yellow-950/40 border-yellow-500/50',
    shortDesc: 'Chịu được 1 lần Ma Sói cắn đầu tiên. Cẩn thận nếu bị Dân treo cổ!',
    fullDesc: 'Bạn sống sót qua lần bị Ma Sói cắn đầu tiên. Tuy nhiên, nếu bị chính Dân làng treo cổ hoặc Phù thủy đầu độc, cả làng sẽ mất hết kỹ năng đặc biệt (nếu luật bật).',
  },
  little_girl: {
    id: 'little_girl',
    name: 'Cô bé',
    faction: FACTIONS.VILLAGER,
    icon: '👧',
    color: 'text-rose-200',
    bg: 'bg-rose-950/40 border-rose-500/40',
    shortDesc: 'Nhận cảnh báo khi Sói thức dậy để lén hé mắt quan sát ngoài đời thực.',
    fullDesc: 'Khi Ma Sói thức dậy, điện thoại bạn sẽ hiện thông báo bí mật để bạn có thể hé mắt nhìn lén ngoài đời thực, nhưng đừng để bị phát hiện!',
  },

  // --- PHE MA SÓI ---
  werewolf: {
    id: 'werewolf',
    name: 'Ma sói',
    faction: FACTIONS.WEREWOLF,
    icon: '🐺',
    color: 'text-red-400',
    bg: 'bg-red-950/50 border-red-600/60',
    shortDesc: 'Mỗi đêm cùng đồng bọn thống nhất cắn 1 nạn nhân trên điện thoại.',
    fullDesc: 'Bạn thuộc Phe Ma Sói. Mỗi đêm thức dậy cùng đồng bọn chọn 1 người để săn mồi, ban ngày hãy trà trộn và đánh lạc hướng dân làng.',
  },
  wolf_cub: {
    id: 'wolf_cub',
    name: 'Sói con',
    faction: FACTIONS.WEREWOLF,
    icon: '🐾',
    color: 'text-red-300',
    bg: 'bg-red-950/50 border-red-500/60',
    shortDesc: 'Thuộc phe Sói. Nếu Sói con chết, đêm tiếp theo bầy Sói được cắn 2 người.',
    fullDesc: 'Nếu bạn bị giết (ban ngày hoặc ban đêm), cơn thịnh nộ của cả đàn sẽ giúp bầy Sói cắn 2 nạn nhân vào đêm kế tiếp.',
  },
  cursed_wolf: {
    id: 'cursed_wolf',
    name: 'Sói Nguyền',
    faction: FACTIONS.WEREWOLF,
    icon: '🩸🐺',
    color: 'text-rose-400',
    bg: 'bg-rose-950/60 border-red-500/70',
    shortDesc: '1 lần duy nhất cả ván, biến nạn nhân bị Sói cắn thành Ma Sói thay vì giết.',
    fullDesc: 'Một lần duy nhất trong ván đấu, bạn có thể nguyền rủa nạn nhân bị Sói cắn đêm đó để kéo họ gia nhập Phe Ma Sói.',
  },

  // --- PHE THỨ BA (TRUNG LẬP / ĐỘC LẬP) ---
  jester: {
    id: 'jester',
    name: 'Thằng Ngố (Chán Đời)',
    faction: FACTIONS.THIRD_PARTY,
    icon: '🃏',
    color: 'text-purple-300',
    bg: 'bg-purple-950/60 border-purple-400/60',
    shortDesc: 'Phe Thứ Ba: Thắng ngay lập tức nếu lừa được dân làng treo cổ mình ban ngày!',
    fullDesc: 'Bạn chán ghét cuộc sống này! Mục tiêu duy nhất của bạn là diễn thật khéo để dân làng bỏ phiếu TREO CỔ bạn vào ban ngày. Nếu chết ban đêm, bạn sẽ thua.',
  },
  arsonist: {
    id: 'arsonist',
    name: 'Kẻ Đốt Đền',
    faction: FACTIONS.THIRD_PARTY,
    icon: '🔥',
    color: 'text-orange-400',
    bg: 'bg-orange-950/60 border-orange-500/60',
    shortDesc: 'Phe Thứ Ba: Đêm chọn Tẩm xăng 1 nhà hoặc Châm lửa thiêu rụi tất cả nhà đã tẩm xăng.',
    fullDesc: 'Mỗi đêm bạn chọn Tẩm xăng vào nhà 1 người chơi (bí mật) hoặc Châm lửa kích nổ toàn bộ những người đã bị tẩm xăng (xuyên qua Bảo vệ). Thắng khi sống sót cuối cùng.',
  },
  serial_killer: {
    id: 'serial_killer',
    name: 'Sát Thủ Bóng Đêm',
    faction: FACTIONS.THIRD_PARTY,
    icon: '🗡️',
    color: 'text-fuchsia-300',
    bg: 'bg-fuchsia-950/60 border-fuchsia-500/60',
    shortDesc: 'Phe Thứ Ba: Mỗi đêm thức dậy ám sát riêng 1 người. Miễn nhiễm Sói cắn & phản đòn.',
    fullDesc: 'Bạn hành động đơn độc trong bóng tối. Mỗi đêm bạn hạ sát 1 người chơi. Tiên tri soi bạn ra không phải Sói; nếu Sói cắn bạn sẽ bị phản đòn. Thắng khi sống sót cuối cùng.',
  },
  doppelganger: {
    id: 'doppelganger',
    name: 'Kẻ Nhân Bản',
    faction: FACTIONS.THIRD_PARTY,
    icon: '🎭',
    color: 'text-violet-300',
    bg: 'bg-violet-950/60 border-violet-400/60',
    shortDesc: 'Phe Thứ Ba: Đêm 1 chọn 1 Bản gốc. Khi Bản gốc chết, lập tức kế thừa vai trò & phe của họ.',
    fullDesc: 'Đêm đầu tiên bạn chọn 1 người làm Bản gốc. Ngay khoảnh khắc Bản gốc chết (ngày hoặc đêm), bạn biến thành vai trò của họ và tiếp tục chiến đấu theo phe mới.',
  },
  white_wolf: {
    id: 'white_wolf',
    name: 'Sói Trắng',
    faction: FACTIONS.THIRD_PARTY,
    icon: '🤍🐺',
    color: 'text-slate-100',
    bg: 'bg-slate-800/80 border-purple-400/60',
    shortDesc: 'Phe Thứ Ba: Đêm lẻ săn cùng Sói, đêm chẵn được giết 1 Sói khác. Thắng khi sống sót cuối cùng.',
    fullDesc: 'Bạn trà trộn trong bầy Sói nhưng mang dã tâm độc tôn. Vào các đêm chẵn (2, 4, 6...), bạn thức dậy riêng để có thể ám sát 1 con Sói khác. Thắng nếu là người sống sót cuối cùng.',
  },
};

const VILLAGER_ROLE_IDS = ['villager', 'seer', 'guard', 'witch', 'hunter', 'cupid', 'elder', 'little_girl'];
const WOLF_ROLE_IDS = ['werewolf', 'wolf_cub', 'cursed_wolf'];
const THIRD_PARTY_ROLE_IDS = ['jester', 'arsonist', 'serial_killer', 'doppelganger', 'white_wolf'];

const DEFAULT_SAMPLE_PLAYERS = ['Minh', 'Lan', 'Hùng', 'Thảo', 'Đức', 'Trang', 'Khánh', 'Linh'];

const DEFAULT_RULES = {
  mode: 'traditional',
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
  nightStepSeconds: 22,
  hunterSeconds: 25,
  voteSeconds: 45,
};

// ============================================================================
// 4. WEB AUDIO API SOUND ENGINE & VIETNAMESE TTS
// ============================================================================

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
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

  playWolfHowl() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = 'sawtooth';
      osc2.type = 'triangle';
      filter.type = 'bandpass';
      filter.Q.value = 4;

      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.7);
      osc.frequency.exponentialRampToValueAtTime(460, now + 1.4);
      osc.frequency.exponentialRampToValueAtTime(190, now + 2.3);

      osc2.frequency.setValueAtTime(223, now);
      osc2.frequency.exponentialRampToValueAtTime(525, now + 0.7);
      osc2.frequency.exponentialRampToValueAtTime(463, now + 1.4);
      osc2.frequency.exponentialRampToValueAtTime(192, now + 2.3);

      filter.frequency.setValueAtTime(400, now);
      filter.frequency.exponentialRampToValueAtTime(900, now + 0.8);
      filter.frequency.exponentialRampToValueAtTime(300, now + 2.3);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.5);
      gain.gain.linearRampToValueAtTime(0.11, now + 1.5);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 2.4);

      osc.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc2.start(now);
      osc.stop(now + 2.5);
      osc2.stop(now + 2.5);
    } catch (e) {}
  }

  playMorningBell() {
    if (!this.enabled) return;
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
        gain.gain.linearRampToValueAtTime(0.14, now + idx * 0.14 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 1.4);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + idx * 0.14);
        osc.stop(now + idx * 0.14 + 1.5);
      });
    } catch (e) {}
  }

  playDeathGong() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      [98, 146.83, 196, 233.08].forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(f, now);
        osc.frequency.exponentialRampToValueAtTime(f * 0.96, now + 2.2);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.17 / (idx + 1), now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 2.4);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 2.5);
      });
    } catch (e) {}
  }

  playGunshot() {
    if (!this.enabled) return;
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
      gain.gain.setValueAtTime(0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      noise.start(now);
      noise.stop(now + 0.45);
    } catch (e) {}
  }

  playVictoryFanfare() {
    if (!this.enabled) return;
    try {
      this.init();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      [
        { f: 392.0, t: 0, d: 0.2 },
        { f: 523.25, t: 0.18, d: 0.2 },
        { f: 659.25, t: 0.36, d: 0.2 },
        { f: 783.99, t: 0.54, d: 0.8 },
      ].forEach((n) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(n.f, now + n.t);
        gain.gain.setValueAtTime(0.001, now + n.t);
        gain.gain.linearRampToValueAtTime(0.15, now + n.t + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + n.t);
        osc.stop(now + n.t + n.d + 0.1);
      });
    } catch (e) {}
  }

  playClick() {
    if (!this.enabled) return;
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
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.07);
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
// 5. PURE GAME LOGIC & ROOM HELPERS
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

function suggestRolesForCount(count) {
  const r = {
    villager: 0, seer: 1, guard: 1, witch: 0, hunter: 0,
    cupid: 0, elder: 0, little_girl: 0,
    werewolf: 1, wolf_cub: 0, cursed_wolf: 0,
    jester: 0, arsonist: 0, serial_killer: 0, doppelganger: 0, white_wolf: 0,
  };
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
    if (shouldCallRole('cupid')) {
      steps.push('cupid');
      steps.push('lovers_meet');
    }
    if (shouldCallRole('doppelganger')) {
      steps.push('doppelganger');
    }
  }

  if (shouldCallRole('guard')) steps.push('guard');
  steps.push('wolves');
  if (shouldCallRole('cursed_wolf', alphaInfectUsed)) steps.push('cursed_wolf');
  if (nightNumber >= 2 && nightNumber % 2 === 0 && shouldCallRole('white_wolf')) steps.push('white_wolf');
  if (shouldCallRole('serial_killer')) steps.push('serial_killer');
  if (shouldCallRole('arsonist')) steps.push('arsonist');
  if (shouldCallRole('seer')) steps.push('seer');

  const witchExhausted = witchHealUsed && witchPoisonUsed;
  if (shouldCallRole('witch', witchExhausted)) steps.push('witch');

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
// 6. MAIN APPLICATION COMPONENT (AUTO-GM + 100% REMOTE PLAYER INTERACTIVITY)
// ============================================================================

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  // Entry Mode: 'landing' | 'host' | 'player'
  const [clientMode, setClientMode] = useState(() => (getInitialRoomCodeFromUrl() ? 'player' : 'landing'));
  const [roomCode, setRoomCode] = useState(() => getInitialRoomCodeFromUrl() || '');
  const [joinInputCode, setJoinInputCode] = useState(() => getInitialRoomCodeFromUrl() || '');
  const [joinInputName, setJoinInputName] = useState('');
  const [joinError, setJoinError] = useState('');

  // Firestore Room Document
  const [roomData, setRoomData] = useState(null);
  const [syncStatus, setSyncStatus] = useState('idle');

  // Player Identity (Real or Simulated)
  const [myPlayerId, setMyPlayerId] = useState(null);
  const [simulatedPlayerId, setSimulatedPlayerId] = useState(null);

  // Audio, Voice & Hands-Free Auto-GM Controls
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [autoVoice, setAutoVoice] = useState(true);
  const [autoMode, setAutoMode] = useState(true);
  const [autoPaused, setAutoPaused] = useState(false);
  const [publicScreenMode, setPublicScreenMode] = useState(false);
  const [autoCountdown, setAutoCountdown] = useState(0);
  const [autoTotalSec, setAutoTotalSec] = useState(1);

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
  const [confirmModal, setConfirmModal] = useState(null);

  // Host Manual Override Selection State
  const [selectedTargets, setSelectedTargets] = useState([]);
  const [seerResult, setSeerResult] = useState(null);
  const [witchUseHeal, setWitchUseHeal] = useState(false);
  const [witchPoisonTarget, setWitchPoisonTarget] = useState(null);
  const [arsonistMode, setArsonistMode] = useState('douse');
  const [showWolfRoster, setShowWolfRoster] = useState(false);

  // Host Voting Override State
  const [voteMode, setVoteMode] = useState('public');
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

  // Guard ref to prevent double auto-transitions in the same step
  const transitionLockRef = useRef('');

  useEffect(() => {
    soundEngine.enabled = soundEnabled;
  }, [soundEnabled]);

  // --------------------------------------------------------------------------
  // STEP A: FIREBASE ANONYMOUS AUTH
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

  // Auto-restore saved player session from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem(LOCAL_SESSION_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      const urlCode = getInitialRoomCodeFromUrl();
      if (urlCode && saved.roomCode === urlCode && saved.playerId) {
        setRoomCode(urlCode);
        setJoinInputCode(urlCode);
        setJoinInputName(saved.playerName || '');
        setMyPlayerId(saved.playerId);
        setClientMode('player');
      } else if (!urlCode && clientMode === 'landing' && saved.roomCode && saved.playerId) {
        setJoinInputCode(saved.roomCode);
        setJoinInputName(saved.playerName || '');
      }
    } catch (e) {}
  }, []);

  // --------------------------------------------------------------------------
  // STEP B: FIRESTORE REALTIME LISTENER (`werewolf_rooms/{roomCode}`)
  // --------------------------------------------------------------------------
  useEffect(() => {
    if (!user || !roomCode) return;
    setSyncStatus('syncing');

    const roomRef = doc(db, 'werewolf_rooms', roomCode);
    const unsub = onSnapshot(
      roomRef,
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
        console.error('Firestore snapshot error:', err);
        setSyncStatus('error');
      }
    );
    return () => unsub();
  }, [user, roomCode]);

  const writeRoomPatch = useCallback(
    async (patch) => {
      if (!user || !roomCode) return;
      try {
        const roomRef = doc(db, 'werewolf_rooms', roomCode);
        await updateDoc(roomRef, { ...patch, updatedAt: Date.now() });
      } catch (e) {
        console.error('Failed to update room:', e);
      }
    },
    [user, roomCode]
  );

  // Derive sorted lobby players list from concurrent map `remotePlayers`
  const lobbyPlayers = useMemo(() => {
    const map = roomData?.remotePlayers || {};
    return Object.values(map).sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
  }, [roomData?.remotePlayers]);

  const game = roomData?.game || null;

  // ==========================================================================
  // HOST ROOM CREATION & LOBBY MANAGEMENT
  // ==========================================================================

  const handleCreateHostRoom = async () => {
    if (!user) return;
    soundEngine.playClick();
    const code = generateRoomCode();
    const now = Date.now();
    const initialMap = {};
    for (let i = 1; i <= 6; i++) {
      const pid = `lp_host_${i}`;
      initialMap[pid] = { id: pid, name: `Người chơi ${i}`, isRemote: false, joinedAt: now + i };
    }
    setRoleCounts(suggestRolesForCount(6));

    const newRoom = {
      roomCode: code,
      hostUid: user.uid,
      status: 'lobby',
      remotePlayers: initialMap,
      game: null,
      roleAck: {},
      remoteActions: {},
      hunterAction: null,
      discussionReady: {},
      votes: {},
      createdAt: now,
      updatedAt: now,
    };

    try {
      await setDoc(doc(db, 'werewolf_rooms', code), newRoom);
      setRoomCode(code);
      setRoomData(newRoom);
      setClientMode('host');
      setSetupError('');
    } catch (e) {
      console.error('Error creating room:', e);
    }
  };

  const handleLoadSampleLobby = async () => {
    if (!roomData) return;
    soundEngine.playClick();
    const now = Date.now();
    const sampleMap = {};
    DEFAULT_SAMPLE_PLAYERS.forEach((name, idx) => {
      const pid = `lp_sample_${idx + 1}`;
      sampleMap[pid] = { id: pid, name, isRemote: false, joinedAt: now + idx };
    });
    setRoleCounts(suggestRolesForCount(DEFAULT_SAMPLE_PLAYERS.length));
    setSetupError('');
    await writeRoomPatch({ remotePlayers: sampleMap });
  };

  const handleAddOfflinePlayer = async () => {
    if (!roomData) return;
    const trimmed = offlinePlayerName.trim();
    if (!trimmed) return;
    if (lobbyPlayers.length >= 18) {
      setSetupError('Tối đa 18 người chơi trong một phòng.');
      return;
    }
    const pid = `lp_${Date.now()}_${Math.floor(Math.random() * 999)}`;
    setOfflinePlayerName('');
    setSetupError('');
    soundEngine.playClick();
    await writeRoomPatch({
      [`remotePlayers.${pid}`]: { id: pid, name: trimmed, isRemote: false, joinedAt: Date.now() },
    });
  };

  const handleRemoveLobbyPlayer = async (pid) => {
    if (!roomData) return;
    soundEngine.playClick();
    await writeRoomPatch({ [`remotePlayers.${pid}`]: deleteField() });
  };

  const handleRenameLobbyPlayer = async (pid, newName) => {
    if (!roomData) return;
    await writeRoomPatch({ [`remotePlayers.${pid}.name`]: newName });
  };

  // ==========================================================================
  // PLAYER JOIN ROOM (DOT-NOTATION SAFE)
  // ==========================================================================

  const handlePlayerJoinRoom = async () => {
    if (!user) return;
    const cleanCode = joinInputCode.trim().toUpperCase();
    const cleanName = joinInputName.trim();
    if (!cleanCode) return setJoinError('Vui lòng nhập mã phòng 6 ký tự.');
    if (!cleanName) return setJoinError('Vui lòng nhập tên của bạn.');
    setJoinError('');
    soundEngine.playClick();

    if (cleanCode !== roomCode) setRoomCode(cleanCode);

    const roomRef = doc(db, 'werewolf_rooms', cleanCode);
    const unsub = onSnapshot(
      roomRef,
      async (snap) => {
        unsub();
        if (!snap.exists()) {
          setJoinError(`Không tìm thấy phòng "${cleanCode}". Hãy kiểm tra lại mã QR.`);
          return;
        }
        const data = snap.data();
        const existingMap = data.remotePlayers || {};
        const existingList = Object.values(existingMap);

        const existingByName = existingList.find(
          (p) => p.name.trim().toLowerCase() === cleanName.toLowerCase()
        );

        let assignedId = existingByName?.id;
        if (!assignedId) {
          if (data.status === 'playing') {
            setJoinError('Ván chơi đã bắt đầu! Hãy nhập đúng tên bạn đã dùng trong phòng để kết nối lại.');
            return;
          }
          if (existingList.length >= 18) {
            setJoinError('Phòng đã đầy (tối đa 18 người).');
            return;
          }
          assignedId = `lp_r_${user.uid.slice(0, 6)}_${Date.now()}`;
        }

        const playerPayload = {
          id: assignedId,
          name: existingByName ? existingByName.name : cleanName,
          isRemote: true,
          uid: user.uid,
          joinedAt: existingByName?.joinedAt || Date.now(),
        };

        try {
          localStorage.setItem(
            LOCAL_SESSION_KEY,
            JSON.stringify({ roomCode: cleanCode, playerId: assignedId, playerName: playerPayload.name })
          );
        } catch (e) {}

        setMyPlayerId(assignedId);
        setClientMode('player');
        await updateDoc(roomRef, {
          [`remotePlayers.${assignedId}`]: playerPayload,
          updatedAt: Date.now(),
        });
      },
      () => setJoinError('Lỗi kết nối máy chủ. Vui lòng thử lại.')
    );
  };

  // ==========================================================================
  // CORE GAME ENGINE UPDATES (HOST)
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
      const max = isUnique ? 1 : 12;
      return { ...prev, [roleId]: Math.max(0, Math.min(max, current + delta)) };
    });
    setSetupError('');
    soundEngine.playClick();
  };

  const resetStepLocalUI = useCallback(() => {
    setSelectedTargets([]);
    setSeerResult(null);
    setWitchUseHeal(false);
    setWitchPoisonTarget(null);
    setArsonistMode('douse');
    setShowWolfRoster(false);
  }, []);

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
    resetStepLocalUI();
    setDashboardOpen(false);
    transitionLockRef.current = '';
    await writeRoomPatch({
      game: prevSnapshot,
      remoteActions: {},
      hunterAction: null,
      votes: {},
    });
  };

  const handleStartGame = async () => {
    if (lobbyPlayers.length < 5) return setSetupError('Cần ít nhất 5 người chơi để bắt đầu.');
    if (totalRolesSelected !== lobbyPlayers.length) {
      return setSetupError(`Tổng số vai (${totalRolesSelected}) phải bằng số người chơi (${lobbyPlayers.length}).`);
    }
    const threatCount =
      WOLF_ROLE_IDS.reduce((s, id) => s + (roleCounts[id] || 0), 0) +
      (roleCounts.arsonist || 0) +
      (roleCounts.serial_killer || 0) +
      (roleCounts.white_wolf || 0);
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
      logs: [],
      victory: null,
    };

    soundEngine.playWolfHowl();
    setHistory([]);
    resetStepLocalUI();
    transitionLockRef.current = '';
    await writeRoomPatch({
      status: 'playing',
      game: newGame,
      roleAck: {},
      remoteActions: {},
      hunterAction: null,
      discussionReady: {},
      votes: {},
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
      wolvesDoubleBiteTonight: currentGame.wolvesDoubleBiteNextNight,
      wolvesDoubleBiteNextNight: false,
      lastHunterBanner: null,
      nightActions: {
        protectedId: null,
        wolfTargets: [],
        alphaInfectedId: null,
        whiteWolfTarget: null,
        skTarget: null,
        arsonistAction: null,
        seerTarget: null,
        witchHealedId: null,
        witchPoisonedId: null,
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
    if (roleSteps.includes(currentNightStep)) {
      return !isRoleAlive(game.players, currentNightStep);
    }
    return false;
  }, [game, currentNightStep]);

  const getModeratorScript = useCallback((g) => {
    if (!g) return '';
    if (g.phase === 'role_reveal') {
      return 'Mọi người hãy nhấn giữ trên điện thoại để xem vai trò bí mật rồi bấm Xác nhận sẵn sàng.';
    }
    if (g.phase === 'night') {
      const step = g.nightQueue[g.nightStepIndex];
      switch (step) {
        case 'night_intro':
          return `Đêm thứ ${g.nightNumber} buông xuống. Cả làng hãy nhắm mắt lại, trời đã tối...`;
        case 'cupid':
          return 'Thần Tình Yêu Cupid ơi, hãy thức dậy và chọn hai người để se duyên trên điện thoại.';
        case 'lovers_meet':
          return 'Hai người yêu nhau hãy xem tên đối phương trên điện thoại và bấm xác nhận.';
        case 'doppelganger':
          return 'Kẻ Nhân Bản ơi, hãy thức dậy và chọn một người làm Bản gốc trên điện thoại.';
        case 'guard':
          return 'Bảo vệ ơi, hãy thức dậy và chọn một người để che chở đêm nay.';
        case 'wolves':
          return g.wolvesDoubleBiteTonight
            ? 'Bầy Ma Sói ơi, hãy thức dậy! Sói con đã ngã xuống, đêm nay các ngươi được cắn HAI người.'
            : 'Bầy Ma Sói ơi, hãy thức dậy và thống nhất chọn một nạn nhân trên điện thoại.';
        case 'cursed_wolf':
          return 'Sói Nguyền ơi, bạn có muốn dùng quyền năng nguyền rủa nạn nhân đêm nay thành Ma Sói không?';
        case 'white_wolf':
          return 'Sói Trắng ơi, đêm chẵn đã đến. Bạn có muốn bí mật ám sát một con Sói khác không?';
        case 'serial_killer':
          return 'Sát Thủ Bóng Đêm ơi, hãy thức dậy và chọn mục tiêu ám sát đêm nay.';
        case 'arsonist':
          return 'Kẻ Đốt Đền ơi, hãy thức dậy. Hãy chọn tẩm xăng một nhà hoặc châm lửa thiêu rụi tất cả.';
        case 'seer':
          return 'Tiên tri ơi, hãy thức dậy và chọn một người để soi thấu tâm can họ.';
        case 'witch':
          return 'Phù thủy ơi, hãy thức dậy. Hãy xem ai vừa bị Sói cắn và quyết định dùng bình thuốc.';
        case 'night_outro':
          return 'Mọi chức năng hãy nhắm mắt lại. Màn đêm đã kết thúc, chuẩn bị đón bình minh...';
        default:
          return '';
      }
    }
    if (g.phase === 'morning_report') {
      if (g.morningDeaths.length === 0) {
        return `Trời đã sáng! Đêm thứ ${g.nightNumber} là một đêm bình yên, không có ai thiệt mạng.`;
      }
      const names = g.morningDeaths.map((d) => d.name).join(', ');
      return `Trời đã sáng! Đêm qua ngôi làng đã mất đi: ${names}.`;
    }
    if (g.phase === 'hunter_shoot') {
      const hunter = g.players.find((p) => p.id === g.pendingHunters[0]);
      return `Thợ săn ${hunter?.name || ''} đã ngã xuống! Hãy chọn ngay một người còn sống trên điện thoại để bắn kéo theo!`;
    }
    if (g.phase === 'day_discussion') {
      return `Ngày thứ ${g.dayNumber} bắt đầu. Cả làng hãy thảo luận và bấm Sẵn sàng bỏ phiếu khi muốn chốt!`;
    }
    if (g.phase === 'day_vote') {
      return 'Bắt đầu bỏ phiếu! Mọi người hãy chọn người nghi ngờ trực tiếp trên điện thoại của mình.';
    }
    if (g.phase === 'game_over' && g.victory) {
      return `Trò chơi kết thúc! ${g.victory.title}. ${g.victory.description}`;
    }
    return '';
  }, []);

  // Speak Vietnamese narration automatically when phase/step changes on Host
  useEffect(() => {
    if (clientMode !== 'host' || !game) return;
    const script = getModeratorScript(game);
    if (script && autoVoice) {
      speakVietnamese(script, true);
    }
  }, [clientMode, game?.phase, game?.nightStepIndex, game?.nightNumber, game?.dayNumber, autoVoice, getModeratorScript]);

  const resolveNightPhase = useCallback((g) => {
    const { players, nightActions, rules, lovers, nightNumber, doppelgangerTargetId } = g;
    const workingPlayers = players.map((p) => ({ ...p }));
    const initialDeaths = [];
    const nightLogEntries = [];
    let villagerPowersLost = g.villagerPowersLost || false;
    const getName = (id) => workingPlayers.find((p) => p.id === id)?.name || 'Không rõ';

    if (nightActions.protectedId) {
      nightLogEntries.push(`🛡️ Bảo vệ che chở cho ${getName(nightActions.protectedId)}`);
    }

    const wolfTargets = nightActions.wolfTargets || [];
    wolfTargets.forEach((targetId) => {
      const target = workingPlayers.find((p) => p.id === targetId);
      if (!target || !target.alive) return;

      if (nightActions.alphaInfectedId === targetId) {
        target.infected = true;
        target.faction = FACTIONS.WEREWOLF;
        nightLogEntries.push(`🩸 Sói Nguyền đã nguyền rủa ${target.name} gia nhập Phe Ma Sói!`);
        return;
      }

      if (target.role === 'serial_killer') {
        nightLogEntries.push(`🗡️ Sói cắn nhầm Sát Thủ Bóng Đêm ${target.name} nhưng bất thành!`);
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
        nightLogEntries.push(`🧪 Phù thủy đã cứu sống ${target.name}.`);
        return;
      }

      if (target.role === 'elder' && target.elderShieldIntact && rules.elderShield) {
        target.elderShieldIntact = false;
        nightLogEntries.push(`🧙‍♂️ Già làng ${target.name} chịu được 1 lần Sói cắn đầu tiên!`);
        return;
      }

      initialDeaths.push({ id: targetId, reason: 'Bị Ma Sói cắn' });
      nightLogEntries.push(`🐺 Ma Sói đã cắn chết ${target.name}.`);
    });

    if (nightActions.whiteWolfTarget) {
      initialDeaths.push({ id: nightActions.whiteWolfTarget, reason: 'Bị Sói Trắng ám sát' });
      nightLogEntries.push(`🤍🐺 Sói Trắng đã ám sát ${getName(nightActions.whiteWolfTarget)}.`);
    }

    if (nightActions.skTarget) {
      if (nightActions.protectedId === nightActions.skTarget) {
        nightLogEntries.push(`🗡️ Sát Thủ tấn công ${getName(nightActions.skTarget)} nhưng được Bảo vệ cứu thoát.`);
      } else {
        initialDeaths.push({ id: nightActions.skTarget, reason: 'Bị Sát Thủ Bóng Đêm ám sát' });
        nightLogEntries.push(`🗡️ Sát Thủ Bóng Đêm đã hạ sát ${getName(nightActions.skTarget)}.`);
      }
    }

    if (nightActions.arsonistAction) {
      const { mode, targetId } = nightActions.arsonistAction;
      if (mode === 'douse' && targetId) {
        const target = workingPlayers.find((p) => p.id === targetId);
        if (target && target.alive) {
          target.doused = true;
          nightLogEntries.push(`🛢️ Kẻ Đốt Đền đã tẩm xăng nhà ${target.name}.`);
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
      nightLogEntries.push(`☠️ Phù thủy đã đầu độc ${getName(nightActions.witchPoisonedId)}.`);
      if (pTarget?.role === 'elder' && rules.elderCurseOnVillagerKill) {
        villagerPowersLost = true;
        nightLogEntries.push(`⚠️ Già làng bị Phù thủy đầu độc! Phe Dân mất kỹ năng đặc biệt!`);
      }
    }

    if (nightActions.seerTarget) {
      nightLogEntries.push(`🔮 Tiên tri đã soi ${getName(nightActions.seerTarget)}.`);
    }

    const { updatedPlayers, finalDeaths, triggeredWolfCub, triggeredHunters, inheritanceEvents } =
      resolveDeathsWithChains(workingPlayers, initialDeaths, lovers, rules, doppelgangerTargetId);

    inheritanceEvents.forEach((msg) => nightLogEntries.push(msg));
    if (finalDeaths.length > 0) soundEngine.playDeathGong();
    else soundEngine.playMorningBell();

    const newLogs = [
      ...g.logs,
      {
        type: 'night',
        round: nightNumber,
        text: nightLogEntries.length > 0 ? nightLogEntries.join(' | ') : 'Đêm yên ắng, không có biến cố.',
      },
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
      resetStepLocalUI();
      await commitGameUpdate(
        (prev) => {
          const merged = {
            ...prev,
            ...customPatch,
            nightActions: { ...prev.nightActions, ...(customPatch.nightActions || {}) },
          };
          const nextIdx = merged.nightStepIndex + 1;
          if (nextIdx < merged.nightQueue.length) {
            return { ...merged, nightStepIndex: nextIdx };
          }
          return resolveNightPhase(merged);
        },
        { remoteActions: {} }
      );
    },
    [commitGameUpdate, resetStepLocalUI, resolveNightPhase]
  );

  // Extract patch from remoteActions for current night step
  const buildNightPatchFromRemote = useCallback(
    (step, actionsMap) => {
      if (!actionsMap || !game) return {};
      const entries = Object.values(actionsMap);
      if (entries.length === 0) return {};

      if (step === 'wolves') {
        const maxTargets = game.wolvesDoubleBiteTonight ? 2 : 1;
        const counts = {};
        entries.forEach((e) => {
          (e.targets || []).forEach((tid) => {
            counts[tid] = (counts[tid] || 0) + 1;
          });
        });
        const sorted = Object.entries(counts)
          .sort((a, b) => b[1] - a[1])
          .slice(0, maxTargets)
          .map(([id]) => id);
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
        return {
          nightActions: {
            arsonistAction: { mode: first.arsonMode || 'douse', targetId: first.targets?.[0] || null },
          },
        };
      }
      if (step === 'seer' && first.targets?.[0]) return { nightActions: { seerTarget: first.targets[0] } };
      if (step === 'witch') {
        const victimId = game.nightActions?.wolfTargets?.[0] || null;
        return {
          witchHealUsed: game.witchHealUsed || Boolean(first.useHeal),
          witchPoisonUsed: game.witchPoisonUsed || Boolean(first.poisonTarget),
          nightActions: {
            witchHealedId: first.useHeal ? victimId : null,
            witchPoisonedId: first.poisonTarget || null,
          },
        };
      }
      return {};
    },
    [game]
  );

  // ==========================================================================
  // DAY, HUNTER & VOTING HANDLERS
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
            logText = `🔫 Thợ săn ${hunter?.name} đã bắn kéo theo: ${shotNames}. ${res.inheritanceEvents.join(' ')}`;
            bannerText = `🔫 ĐOÀNG! Thợ săn ${hunter?.name} đã bắn kéo theo: ${shotNames}!`;
            speakVietnamese(bannerText, autoVoice);
          }

          const nextPending = [...remainingHunters, ...newHunters];
          const newLogs = [...prev.logs, { type: 'day', round: prev.dayNumber, text: logText }];
          const victory =
            nextPending.length === 0 ? checkVictoryCondition(updatedPlayers, prev.lovers, prev.rules) : null;
          if (victory) soundEngine.playVictoryFanfare();

          if (victory) {
            return {
              ...prev,
              players: updatedPlayers,
              wolvesDoubleBiteNextNight: prev.wolvesDoubleBiteNextNight || triggeredWolfCub,
              pendingHunters: [],
              lastHunterBanner: bannerText,
              logs: newLogs,
              victory,
              phase: 'game_over',
            };
          }

          if (nextPending.length > 0) {
            return {
              ...prev,
              players: updatedPlayers,
              wolvesDoubleBiteNextNight: prev.wolvesDoubleBiteNextNight || triggeredWolfCub,
              pendingHunters: nextPending,
              lastHunterBanner: bannerText,
              logs: newLogs,
              phase: 'hunter_shoot',
            };
          }

          if (prev.hunterReturnPhase === 'next_night') {
            return startNightPhase(
              {
                ...prev,
                players: updatedPlayers,
                wolvesDoubleBiteNextNight: prev.wolvesDoubleBiteNextNight || triggeredWolfCub,
                pendingHunters: [],
                lastHunterBanner: bannerText,
                logs: newLogs,
                dayNumber: prev.dayNumber + 1,
              },
              prev.nightNumber + 1
            );
          }

          return {
            ...prev,
            players: updatedPlayers,
            wolvesDoubleBiteNextNight: prev.wolvesDoubleBiteNextNight || triggeredWolfCub,
            pendingHunters: [],
            lastHunterBanner: bannerText,
            logs: newLogs,
            phase: 'day_discussion',
          };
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
    await commitGameUpdate((prev) => ({ ...prev, phase: 'day_vote' }), { votes: {}, discussionReady: {} });
  }, [commitGameUpdate]);

  const mergedVotesMap = useMemo(() => {
    return { ...(roomData?.votes || {}), ...hostManualVotes };
  }, [roomData?.votes, hostManualVotes]);

  const handleFinalizeVote = useCallback(
    async (lynchedId) => {
      if (lynchedId) soundEngine.playDeathGong();
      else soundEngine.playClick();

      await commitGameUpdate(
        (prev) => {
          if (!lynchedId) {
            const newLogs = [
              ...prev.logs,
              { type: 'vote', round: prev.dayNumber, text: `⚖️ Ngày ${prev.dayNumber}: Không có ai bị treo cổ.` },
            ];
            return startNightPhase({ ...prev, logs: newLogs, dayNumber: prev.dayNumber + 1 }, prev.nightNumber + 1);
          }

          const lynchedTarget = prev.players.find((p) => p.id === lynchedId);
          if (lynchedTarget && lynchedTarget.role === 'jester') {
            const jesterWin = checkVictoryCondition(prev.players, prev.lovers, prev.rules, lynchedTarget);
            soundEngine.playVictoryFanfare();
            return {
              ...prev,
              players: prev.players.map((p) =>
                p.id === lynchedId ? { ...p, alive: false, deathReason: 'Bị treo cổ (Thắng với tư cách Thằng Ngố)' } : p
              ),
              logs: [
                ...prev.logs,
                { type: 'vote', round: prev.dayNumber, text: `🃏 Ngày ${prev.dayNumber}: Treo cổ nhầm Thằng Ngố ${lynchedTarget.name}!` },
              ],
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
          const newLogs = [
            ...prev.logs,
            {
              type: 'vote',
              round: prev.dayNumber,
              text: `⚖️ Ngày ${prev.dayNumber}: Treo cổ thành công → ${deadSummary}. ${res.inheritanceEvents.join(' ')}`,
            },
          ];

          const victory =
            res.triggeredHunters.length === 0 ? checkVictoryCondition(res.updatedPlayers, prev.lovers, prev.rules) : null;

          if (victory) {
            soundEngine.playVictoryFanfare();
            return {
              ...prev,
              players: res.updatedPlayers,
              villagerPowersLost,
              wolvesDoubleBiteNextNight: prev.wolvesDoubleBiteNextNight || res.triggeredWolfCub,
              logs: newLogs,
              victory,
              phase: 'game_over',
            };
          }

          if (res.triggeredHunters.length > 0) {
            return {
              ...prev,
              players: res.updatedPlayers,
              villagerPowersLost,
              wolvesDoubleBiteNextNight: prev.wolvesDoubleBiteNextNight || res.triggeredWolfCub,
              pendingHunters: res.triggeredHunters,
              hunterReturnPhase: 'next_night',
              logs: newLogs,
              phase: 'hunter_shoot',
            };
          }

          return startNightPhase(
            {
              ...prev,
              players: res.updatedPlayers,
              villagerPowersLost,
              wolvesDoubleBiteNextNight: prev.wolvesDoubleBiteNextNight || res.triggeredWolfCub,
              logs: newLogs,
              dayNumber: prev.dayNumber + 1,
            },
            prev.nightNumber + 1
          );
        },
        { votes: {}, hunterAction: null }
      );
    },
    [commitGameUpdate, startNightPhase]
  );

  // Compute vote outcome helper (shared by Auto-GM and manual finalize)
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
      await handleFinalizeVote(topIds[0]);
    } else if (topIds.length > 1 && maxVotes > 0 && game.rules.tieHandling === 'revote' && !runoffCandidates) {
      setRunoffCandidates(topIds);
      setHostManualVotes({});
      speakVietnamese('Hòa phiếu! Cả làng hãy bỏ phiếu lại giữa những người bằng phiếu.', autoVoice);
      await writeRoomPatch({ votes: {} });
    } else {
      await handleFinalizeVote(null);
    }
  }, [game, mergedVotesMap, runoffCandidates, handleFinalizeVote, writeRoomPatch, autoVoice]);

  // ==========================================================================
  // HANDS-FREE AUTO-GM STATE MACHINE (HOST SIDE)
  // ==========================================================================

  const currentStepKey = game
    ? `${game.phase}_${game.nightNumber}_${game.dayNumber}_${game.nightStepIndex}_${game.pendingHunters?.[0] || ''}_${runoffCandidates ? 'runoff' : 'main'}`
    : 'none';

  // 1. Initialize countdown whenever step changes
  useEffect(() => {
    if (clientMode !== 'host' || !game) return;
    transitionLockRef.current = '';

    let duration = 0;
    if (game.phase === 'role_reveal') {
      duration = 60;
    } else if (game.phase === 'night') {
      const step = currentNightStep;
      if (step === 'night_intro') duration = 6;
      else if (step === 'night_outro') duration = 5;
      else if (isCurrentNightRoleDead) duration = 7 + Math.floor(Math.random() * 3); // 7-9s bluff
      else duration = game.rules.nightStepSeconds || 22;
    } else if (game.phase === 'morning_report') {
      duration = 7;
    } else if (game.phase === 'hunter_shoot') {
      duration = game.rules.hunterSeconds || 25;
    } else if (game.phase === 'day_discussion') {
      duration = game.rules.discussionSeconds || 180;
    } else if (game.phase === 'day_vote') {
      duration = game.rules.voteSeconds || 45;
    }

    setAutoTotalSec(Math.max(1, duration));
    setAutoCountdown(duration);
  }, [clientMode, currentStepKey]);

  // 2. Tick countdown every second when Auto-GM is active & not paused
  useEffect(() => {
    if (clientMode !== 'host' || !game || !autoMode || autoPaused) return;
    if (game.phase === 'game_over' || autoCountdown <= 0) return;

    const timer = setInterval(() => {
      setAutoCountdown((c) => Math.max(0, c - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [clientMode, game?.phase, autoMode, autoPaused, autoCountdown]);

  // 3. Auto-advance IMMEDIATELY (1.5s grace) when all required remote players have submitted
  useEffect(() => {
    if (clientMode !== 'host' || !game || !autoMode || autoPaused) return;
    if (transitionLockRef.current === currentStepKey) return;

    let readyToAdvance = false;
    let triggerAction = null;

    if (game.phase === 'role_reveal') {
      const ackMap = roomData?.roleAck || {};
      const allAcked = game.players.length > 0 && game.players.every((p) => ackMap[p.id]);
      if (allAcked) {
        readyToAdvance = true;
        triggerAction = () => commitGameUpdate((prev) => startNightPhase(prev, 1), { roleAck: {} });
      }
    } else if (game.phase === 'night' && !isCurrentNightRoleDead) {
      const step = currentNightStep;
      const stepActions = roomData?.remoteActions?.[step] || {};
      if (step === 'wolves') {
        const aliveWolves = game.players.filter((p) => p.alive && huntsWithWolves(p));
        if (aliveWolves.length > 0 && aliveWolves.every((w) => stepActions[w.id])) {
          readyToAdvance = true;
          triggerAction = () => advanceNightStep(buildNightPatchFromRemote(step, stepActions));
        }
      } else if (step === 'lovers_meet') {
        if (game.lovers.length === 2 && game.lovers.every((id) => stepActions[id])) {
          readyToAdvance = true;
          triggerAction = () => advanceNightStep();
        }
      } else if (
        ['cupid', 'doppelganger', 'guard', 'cursed_wolf', 'white_wolf', 'serial_killer', 'arsonist', 'seer', 'witch'].includes(step)
      ) {
        const actor = game.players.find((p) => p.alive && p.role === step);
        if (actor && stepActions[actor.id]) {
          readyToAdvance = true;
          triggerAction = () => advanceNightStep(buildNightPatchFromRemote(step, stepActions));
        }
      }
    } else if (game.phase === 'hunter_shoot') {
      const activeHunterId = game.pendingHunters[0];
      const hAct = roomData?.hunterAction;
      if (hAct && hAct.hunterId === activeHunterId) {
        readyToAdvance = true;
        triggerAction = () => handleHunterShoot(hAct.skipped ? null : hAct.targetId);
      }
    } else if (game.phase === 'day_discussion') {
      const alive = game.players.filter((p) => p.alive);
      const readyMap = roomData?.discussionReady || {};
      if (alive.length > 0 && alive.every((p) => readyMap[p.id])) {
        readyToAdvance = true;
        triggerAction = () => handleStartVoting();
      }
    } else if (game.phase === 'day_vote') {
      const alive = game.players.filter((p) => p.alive);
      if (alive.length > 0 && alive.every((p) => mergedVotesMap[p.id])) {
        readyToAdvance = true;
        triggerAction = () => evaluateVotesAndProceed();
      }
    }

    if (readyToAdvance && triggerAction) {
      transitionLockRef.current = currentStepKey;
      const t = setTimeout(() => {
        triggerAction();
      }, 1400);
      return () => clearTimeout(t);
    }
  }, [
    clientMode, game, autoMode, autoPaused, currentStepKey, currentNightStep, isCurrentNightRoleDead,
    roomData?.roleAck, roomData?.remoteActions, roomData?.hunterAction, roomData?.discussionReady, mergedVotesMap,
    commitGameUpdate, startNightPhase, advanceNightStep, buildNightPatchFromRemote,
    handleHunterShoot, handleStartVoting, evaluateVotesAndProceed
  ]);

  // 4. Auto-advance on TIMEOUT (when autoCountdown hits 0)
  useEffect(() => {
    if (clientMode !== 'host' || !game || !autoMode || autoPaused) return;
    if (game.phase === 'game_over' || autoCountdown > 0) return;
    if (transitionLockRef.current === currentStepKey) return;

    transitionLockRef.current = currentStepKey;

    if (game.phase === 'role_reveal') {
      commitGameUpdate((prev) => startNightPhase(prev, 1), { roleAck: {} });
    } else if (game.phase === 'night') {
      const stepActions = roomData?.remoteActions?.[currentNightStep] || {};
      const patch = isCurrentNightRoleDead ? {} : buildNightPatchFromRemote(currentNightStep, stepActions);
      advanceNightStep(patch);
    } else if (game.phase === 'morning_report') {
      handleProceedFromMorning();
    } else if (game.phase === 'hunter_shoot') {
      handleHunterShoot(null);
    } else if (game.phase === 'day_discussion') {
      handleStartVoting();
    } else if (game.phase === 'day_vote') {
      evaluateVotesAndProceed();
    }
  }, [
    clientMode, game, autoMode, autoPaused, autoCountdown, currentStepKey, currentNightStep, isCurrentNightRoleDead,
    roomData?.remoteActions, commitGameUpdate, startNightPhase, advanceNightStep, buildNightPatchFromRemote,
    handleProceedFromMorning, handleHunterShoot, handleStartVoting, evaluateVotesAndProceed
  ]);

  // Manual "Skip Step Now (⏭)" button for Host
  const handleSkipCurrentStepNow = () => {
    if (!game) return;
    transitionLockRef.current = currentStepKey;
    if (game.phase === 'role_reveal') {
      commitGameUpdate((prev) => startNightPhase(prev, 1), { roleAck: {} });
    } else if (game.phase === 'night') {
      const stepActions = roomData?.remoteActions?.[currentNightStep] || {};
      advanceNightStep(isCurrentNightRoleDead ? {} : buildNightPatchFromRemote(currentNightStep, stepActions));
    } else if (game.phase === 'morning_report') {
      handleProceedFromMorning();
    } else if (game.phase === 'hunter_shoot') {
      handleHunterShoot(null);
    } else if (game.phase === 'day_discussion') {
      handleStartVoting();
    } else if (game.phase === 'day_vote') {
      evaluateVotesAndProceed();
    }
  };

  const handleManualToggleAlive = async (playerId) => {
    soundEngine.playClick();
    await commitGameUpdate((prev) => {
      const target = prev.players.find((p) => p.id === playerId);
      if (!target) return prev;
      if (target.alive) {
        const res = resolveDeathsWithChains(
          prev.players,
          [{ id: playerId, reason: 'Bị loại bởi Quản trò' }],
          prev.lovers,
          prev.rules,
          prev.doppelgangerTargetId
        );
        const victory = checkVictoryCondition(res.updatedPlayers, prev.lovers, prev.rules);
        return {
          ...prev,
          players: res.updatedPlayers,
          wolvesDoubleBiteNextNight: prev.wolvesDoubleBiteNextNight || res.triggeredWolfCub,
          logs: [...prev.logs, { type: 'special', round: prev.dayNumber, text: `⚡ Quản trò đã loại ${target.name}.` }],
          victory,
          phase: victory ? 'game_over' : prev.phase,
        };
      }
      return {
        ...prev,
        players: prev.players.map((p) => (p.id === playerId ? { ...p, alive: true, deathReason: null } : p)),
        logs: [...prev.logs, { type: 'special', round: prev.dayNumber, text: `✨ Quản trò đã hồi sinh ${target.name}.` }],
      };
    });
  };

  const handleBackToLobby = async () => {
    soundEngine.playClick();
    setHistory([]);
    setDashboardOpen(false);
    transitionLockRef.current = '';
    await writeRoomPatch({
      status: 'lobby',
      game: null,
      roleAck: {},
      remoteActions: {},
      hunterAction: null,
      discussionReady: {},
      votes: {},
    });
  };

  // ==========================================================================
  // PLAYER REMOTE CLIENT ACTIONS (DOT-NOTATION CONCURRENT WRITES)
  // ==========================================================================

  const activeClientPlayerId = simulatedPlayerId || myPlayerId;
  const activeClientPlayer = game?.players?.find((p) => p.id === activeClientPlayerId) || null;
  const activeLobbyPlayer = lobbyPlayers.find((p) => p.id === activeClientPlayerId) || null;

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
      hunterAction: {
        hunterId: activeClientPlayerId,
        targetId: skipped ? null : targetId,
        skipped,
        updatedAt: Date.now(),
      },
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

  // ==========================================================================
  // VISUAL THEME
  // ==========================================================================

  const isNightVisual = !game || game.phase === 'role_reveal' || game.phase === 'night';
  const bgClasses = isNightVisual
    ? 'bg-[#07060d] text-slate-100'
    : 'bg-gradient-to-b from-[#1f1019] via-[#140c1c] to-[#090711] text-amber-50';

  const joinUrl = roomCode ? getJoinUrlForRoom(roomCode) : '';

  // ==========================================================================
  // RENDER: PLAYER PHONE INTERFACE (REAL OR SIMULATED)
  // ==========================================================================

  const renderPlayerDeviceScreen = (isSimulation = false) => {
    // 1. Join Form
    if (!roomCode || (!activeLobbyPlayer && !activeClientPlayer)) {
      return (
        <div className="max-w-md mx-auto pt-4 space-y-5">
          <div className="rounded-3xl bg-gradient-to-b from-[#181128] to-[#0d0917] border border-amber-500/40 p-6 sm:p-8 shadow-2xl space-y-5">
            <div className="text-center space-y-2">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-purple-950/90 border border-amber-400/50 flex items-center justify-center shadow-lg">
                <Smartphone className="w-8 h-8 text-amber-400" />
              </div>
              <h2 className="text-2xl font-black text-amber-200">Tham Gia Ngôi Làng</h2>
              <p className="text-xs text-slate-400">
                Nhập mã phòng 6 ký tự trên màn hình Chủ phòng và tên của bạn để nhận vai trò bí mật.
              </p>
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
                <label className="text-xs font-bold text-purple-300 block mb-1">Tên hiển thị của bạn</label>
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

            <button
              onClick={() => setClientMode('landing')}
              className="w-full py-2 text-xs text-slate-400 hover:text-white flex items-center justify-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Quay lại màn hình chính
            </button>
          </div>
        </div>
      );
    }

    // 2. Lobby Waiting
    if (!game || roomData?.status === 'lobby') {
      return (
        <div className="max-w-md mx-auto pt-4 space-y-5">
          <div className="rounded-3xl bg-gradient-to-b from-[#181128] to-[#0d0917] border border-purple-500/40 p-6 text-center space-y-4 shadow-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 text-xs font-bold">
              <Wifi className="w-3.5 h-3.5" /> Đã kết nối phòng #{roomCode}
            </div>
            <h2 className="text-2xl font-black text-white">
              Xin chào, <span className="text-amber-300">{activeLobbyPlayer?.name}</span>!
            </h2>
            <p className="text-xs text-slate-400">
              Giữ màn hình mở. Khi Chủ phòng bấm <strong>Bắt đầu</strong>, lá bài bí mật sẽ tự động gửi tới đây.
            </p>
            <div className="bg-slate-950/70 rounded-2xl p-4 border border-purple-500/20 text-left space-y-2">
              <p className="text-xs font-bold text-purple-300">Người chơi trong phòng ({lobbyPlayers.length}):</p>
              <div className="flex flex-wrap gap-1.5">
                {lobbyPlayers.map((lp) => (
                  <span
                    key={lp.id}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                      lp.id === activeClientPlayerId
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-purple-950/60 text-slate-200 border border-purple-500/25'
                    }`}
                  >
                    {lp.name} {lp.isRemote ? '📱' : ''}
                  </span>
                ))}
              </div>
            </div>
            {!isSimulation && (
              <button
                onClick={() => {
                  try { localStorage.removeItem(LOCAL_SESSION_KEY); } catch (e) {}
                  setMyPlayerId(null);
                  setRoomCode('');
                  setClientMode('landing');
                }}
                className="text-xs text-slate-500 hover:text-red-400 underline"
              >
                Rời khỏi phòng này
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
          <button onClick={() => { setMyPlayerId(null); setClientMode('landing'); }} className="px-4 py-2 rounded-xl bg-slate-800 text-xs text-white">
            Quay lại
          </button>
        </div>
      );
    }

    const myRole = ROLES[activeClientPlayer.role];
    const effectiveFaction = activeClientPlayer.infected ? FACTIONS.WEREWOLF : myRole.faction;
    const isLover = game.lovers?.includes(activeClientPlayer.id);
    const partnerName = isLover
      ? game.players.find((p) => game.lovers.includes(p.id) && p.id !== activeClientPlayer.id)?.name
      : null;
    const wolfTeammates = huntsWithWolves(activeClientPlayer)
      ? game.players.filter((p) => huntsWithWolves(p) && p.id !== activeClientPlayer.id)
      : [];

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
      ((step === 'wolves' && huntsWithWolves(activeClientPlayer)) ||
        (step === 'lovers_meet' && isLover) ||
        step === activeClientPlayer.role);

    const livingTargets = game.players.filter((p) => p.alive);
    const mySubmittedNight = step ? roomData?.remoteActions?.[step]?.[activeClientPlayer.id] : null;
    const myRoleAcked = Boolean(roomData?.roleAck?.[activeClientPlayer.id]);

    return (
      <div className="max-w-md mx-auto space-y-4">
        {/* Player Header */}
        <div className="rounded-2xl bg-[#130e20]/95 border border-purple-500/30 p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] text-purple-300 font-bold">Phòng #{roomCode}</p>
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              {activeClientPlayer.name}
              {!activeClientPlayer.alive && (
                <span className="text-[11px] px-2 py-0.5 rounded-full bg-red-950 text-red-300 border border-red-500/40">
                  Đã chết
                </span>
              )}
            </h2>
          </div>
          <button
            onMouseDown={() => setHoldingCard(true)}
            onMouseUp={() => setHoldingCard(false)}
            onMouseLeave={() => setHoldingCard(false)}
            onTouchStart={() => setHoldingCard(true)}
            onTouchEnd={() => setHoldingCard(false)}
            className="px-3.5 py-2.5 rounded-xl bg-amber-500/20 border border-amber-400/60 text-amber-200 text-xs font-black flex items-center gap-1.5 select-none active:scale-95 transition"
          >
            <Fingerprint className="w-4 h-4 text-amber-400" />
            {holdingCard ? 'Đang hiện bài...' : 'Giữ để soi bài'}
          </button>
        </div>

        {/* Hold-to-Reveal Card (Always visible in role_reveal) */}
        {(holdingCard || game.phase === 'role_reveal') && (
          <div className="rounded-3xl bg-gradient-to-b from-[#1a112b] to-[#0d0917] border-2 border-amber-400/70 p-6 text-center space-y-4 shadow-2xl">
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
            <p className="text-xs sm:text-sm text-slate-300 bg-slate-950/70 p-3.5 rounded-xl border border-white/10 leading-relaxed">
              {myRole.fullDesc}
            </p>
            {wolfTeammates.length > 0 && (
              <div className="p-3 rounded-xl bg-red-950/50 border border-red-500/40 text-xs text-red-200">
                🐺 Đồng đội bầy Sói: <strong>{wolfTeammates.map((w) => w.name).join(', ')}</strong>
              </div>
            )}
            {isLover && partnerName && (
              <div className="p-3 rounded-xl bg-pink-950/50 border border-pink-500/40 text-xs text-pink-200">
                💘 Người yêu của bạn là: <strong>{partnerName}</strong>
              </div>
            )}
            {game.phase === 'role_reveal' && (
              <button
                onClick={handlePlayerAckRole}
                disabled={myRoleAcked}
                className={`w-full py-3.5 rounded-xl font-black text-sm flex items-center justify-center gap-2 transition ${
                  myRoleAcked
                    ? 'bg-emerald-900/60 text-emerald-300 border border-emerald-500/40'
                    : 'bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 hover:brightness-110'
                }`}
              >
                <Check className="w-4 h-4" />
                {myRoleAcked ? '✓ Đã sẵn sàng! Đang chờ người khác...' : 'TÔI ĐÃ XEM XONG & SẴN SÀNG'}
              </button>
            )}
          </div>
        )}

        {/* ============================================================== */}
        {/* HUNTER EMERGENCY SHOOT ON HUNTER'S PHONE                       */}
        {/* ============================================================== */}
        {game.phase === 'hunter_shoot' && (() => {
          const activeHunterId = game.pendingHunters[0];
          const activeHunter = game.players.find((p) => p.id === activeHunterId);
          const isMeTheHunter = activeClientPlayer.id === activeHunterId;
          const alreadyShot = roomData?.hunterAction?.hunterId === activeHunterId;

          if (isMeTheHunter) {
            return (
              <div className="rounded-3xl bg-gradient-to-b from-red-950/90 to-[#14070d] border-2 border-red-500 p-5 space-y-4 shadow-[0_0_40px_rgba(239,68,68,0.45)]">
                <div className="text-center space-y-1.5">
                  <div className="text-5xl animate-bounce">🔫</div>
                  <h3 className="text-lg font-black text-red-300 uppercase">
                    BẠN ĐÃ NGÃ XUỐNG!
                  </h3>
                  <p className="text-xs text-red-100">
                    Với tư cách <strong>Thợ Săn</strong>, hãy chọn ngay 1 người còn sống để kéo theo cùng chết!
                  </p>
                </div>

                {alreadyShot ? (
                  <div className="p-4 rounded-2xl bg-emerald-950/70 border border-emerald-400/50 text-center text-xs text-emerald-200 font-bold">
                    ✓ Đã gửi phát súng! Hệ thống đang xử lý kết quả...
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      {livingTargets.map((t) => (
                        <button
                          key={t.id}
                          onClick={() => {
                            soundEngine.playClick();
                            setPlayerHunterPick(t.id);
                          }}
                          className={`p-3 rounded-xl border text-left text-xs font-bold flex items-center justify-between ${
                            playerHunterPick === t.id
                              ? 'bg-red-600 border-amber-300 text-white'
                              : 'bg-slate-950/80 border-red-500/30 text-slate-200'
                          }`}
                        >
                          <span>{t.name}</span>
                          {playerHunterPick === t.id && <Crosshair className="w-4 h-4 text-amber-200" />}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <button
                        disabled={!playerHunterPick}
                        onClick={() => handlePlayerHunterSubmit(playerHunterPick, false)}
                        className="flex-1 py-3.5 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-40 text-white font-black text-xs"
                      >
                        🔫 XÁC NHẬN BẮN
                      </button>
                      <button
                        onClick={() => handlePlayerHunterSubmit(null, true)}
                        className="px-4 py-3.5 rounded-xl bg-slate-800 text-slate-200 font-bold text-xs"
                      >
                        Không bắn
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          }

          return (
            <div className="rounded-3xl bg-orange-950/50 border border-orange-500/50 p-6 text-center space-y-3">
              <div className="text-5xl">🔫</div>
              <h3 className="text-lg font-black text-orange-300">
                Thợ săn {activeHunter?.name} đang ngắm bắn!
              </h3>
              <p className="text-xs text-slate-300">
                Mọi người hãy nín thở chờ Thợ săn chọn mục tiêu trước khi tắt thở...
              </p>
            </div>
          );
        })()}

        {/* ============================================================== */}
        {/* NIGHT PHASE ON PLAYER DEVICE (ALL ROLES)                       */}
        {/* ============================================================== */}
        {game.phase === 'night' && (
          <div className="rounded-3xl bg-[#110c1d] border border-purple-500/35 p-5 space-y-4 shadow-xl">
            {/* Special Little Girl alert during Wolves turn */}
            {step === 'wolves' && activeClientPlayer.role === 'little_girl' && activeClientPlayer.alive && game.rules.littleGirlPeek && (
              <div className="p-3.5 rounded-xl bg-rose-950/70 border border-rose-400/50 text-xs text-rose-200 text-center">
                👧 <strong>Bầy Sói đang thức dậy!</strong> Bạn có thể khẽ hé mắt quan sát ngoài đời thực, nhớ đừng để bị phát hiện!
              </div>
            )}

            {!isMyNightTurn ? (
              <div className="text-center py-8 space-y-3">
                <Moon className="w-12 h-12 text-purple-400 mx-auto animate-pulse" />
                <h3 className="text-lg font-black text-purple-200">Đêm thứ {game.nightNumber} đang diễn ra...</h3>
                <p className="text-xs text-slate-400 max-w-xs mx-auto">
                  {activeClientPlayer.alive
                    ? 'Hãy nhắm mắt giữ im lặng. Khi đến lượt vai của bạn, bảng thao tác sẽ tự động hiện lên tại đây.'
                    : 'Bạn đã rời khỏi cuộc chơi. Hãy giữ im lặng theo dõi diễn biến.'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/50 text-center">
                  <p className="text-xs font-black text-amber-300 uppercase tracking-wider">
                    ⚡ ĐẾN LƯỢT CỦA BẠN ({step === 'lovers_meet' ? 'Cặp Đôi' : myRole.name})
                  </p>
                  <p className="text-[11px] text-amber-100/80 mt-0.5">
                    Chọn mục tiêu và bấm xác nhận — Quản trò sẽ tự động chuyển bước ngay!
                  </p>
                </div>

                {/* LOVERS MEET */}
                {step === 'lovers_meet' && (
                  <div className="text-center space-y-3">
                    <div className="p-4 rounded-2xl bg-pink-950/60 border border-pink-400/50">
                      <p className="text-xs text-pink-200">Bạn và người này đã bị Cupid gắn kết sinh tử:</p>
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

                {/* CUPID / DOPPELGANGER / GUARD / WOLVES / SERIAL KILLER */}
                {['cupid', 'doppelganger', 'guard', 'wolves', 'serial_killer'].includes(step) && (() => {
                  const maxPick = step === 'cupid' ? 2 : step === 'wolves' && game.wolvesDoubleBiteTonight ? 2 : 1;
                  const liveWolfPicks = step === 'wolves' ? Object.values(roomData?.remoteActions?.wolves || {}) : [];

                  const togglePick = (id) => {
                    soundEngine.playClick();
                    setPlayerNightPick((prev) => {
                      if (prev.includes(id)) return prev.filter((x) => x !== id);
                      if (maxPick === 1) return [id];
                      if (prev.length >= maxPick) return [...prev.slice(1), id];
                      return [...prev, id];
                    });
                  };

                  return (
                    <div className="space-y-3">
                      {step === 'wolves' && liveWolfPicks.length > 0 && (
                        <div className="p-2.5 rounded-xl bg-red-950/50 border border-red-500/30 text-[11px] text-red-200 space-y-1">
                          <p className="font-bold text-red-300">🐺 Đồng đội Sói đang chọn:</p>
                          {liveWolfPicks.map((w) => (
                            <p key={w.playerId}>
                              • {w.playerName} →{' '}
                              <strong>{(w.targets || []).map((tid) => game.players.find((p) => p.id === tid)?.name).join(', ')}</strong>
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
                                locked
                                  ? 'bg-slate-900/40 border-slate-800 text-slate-600'
                                  : picked
                                  ? 'bg-amber-500 text-slate-950 border-amber-300'
                                  : 'bg-slate-950/80 border-purple-500/30 text-white'
                              }`}
                            >
                              <span>{t.name}</span>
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

                {/* WHITE WOLF */}
                {step === 'white_wolf' && (() => {
                  const otherWolves = livingTargets.filter((p) => huntsWithWolves(p) && p.id !== activeClientPlayer.id);
                  return (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-2">
                        {otherWolves.map((t) => (
                          <button
                            key={t.id}
                            onClick={() => setPlayerNightPick([t.id])}
                            className={`p-3 rounded-xl border text-left text-xs font-bold ${
                              playerNightPick[0] === t.id ? 'bg-red-600 border-white text-white' : 'bg-slate-950/80 border-purple-500/30 text-white'
                            }`}
                          >
                            {t.name}
                          </button>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <button
                          disabled={playerNightPick.length !== 1}
                          onClick={() => handlePlayerSubmitNight('white_wolf', { targets: playerNightPick })}
                          className="flex-1 py-3 rounded-xl bg-red-600 disabled:opacity-40 text-white font-bold text-xs"
                        >
                          Ám sát Sói này
                        </button>
                        <button
                          onClick={() => handlePlayerSubmitNight('white_wolf', { targets: [] })}
                          className="px-4 py-3 rounded-xl bg-slate-800 text-slate-200 font-bold text-xs"
                        >
                          Bỏ qua
                        </button>
                      </div>
                    </div>
                  );
                })()}

                {/* CURSED WOLF */}
                {step === 'cursed_wolf' && (() => {
                  const victimId = game.nightActions?.wolfTargets?.[0];
                  const victim = game.players.find((p) => p.id === victimId);
                  return (
                    <div className="space-y-3 text-center">
                      <p className="text-xs text-rose-200">
                        Nạn nhân bị bầy Sói cắn đêm nay: <strong>{victim ? victim.name : 'Không có'}</strong>
                      </p>
                      <div className="flex gap-2">
                        <button
                          disabled={!victim}
                          onClick={() => handlePlayerSubmitNight('cursed_wolf', { infect: true })}
                          className="flex-1 py-3 rounded-xl bg-rose-700 disabled:opacity-40 text-white font-bold text-xs"
                        >
                          🩸 Nguyền hóa Sói (1 lần)
                        </button>
                        <button
                          onClick={() => handlePlayerSubmitNight('cursed_wolf', { infect: false })}
                          className="flex-1 py-3 rounded-xl bg-slate-800 text-slate-200 font-bold text-xs"
                        >
                          Không dùng
                        </button>
                      </div>
                    </div>
                  );
                })()}

                {/* ARSONIST */}
                {step === 'arsonist' && (() => {
                  const dousedCount = livingTargets.filter((p) => p.doused).length;
                  return (
                    <div className="space-y-3">
                      <div className="flex rounded-xl bg-slate-950 p-1 border border-orange-500/30">
                        <button
                          onClick={() => setPlayerArsonMode('douse')}
                          className={`flex-1 py-2 rounded-lg text-xs font-bold ${
                            playerArsonMode === 'douse' ? 'bg-orange-600 text-white' : 'text-slate-400'
                          }`}
                        >
                          🛢️ Tẩm xăng 1 nhà
                        </button>
                        <button
                          onClick={() => setPlayerArsonMode('ignite')}
                          className={`flex-1 py-2 rounded-lg text-xs font-bold ${
                            playerArsonMode === 'ignite' ? 'bg-red-600 text-white' : 'text-slate-400'
                          }`}
                        >
                          🔥 Châm lửa ({dousedCount} nhà)
                        </button>
                      </div>

                      {playerArsonMode === 'douse' ? (
                        <>
                          <div className="grid grid-cols-2 gap-2">
                            {livingTargets.map((t) => (
                              <button
                                key={t.id}
                                onClick={() => setPlayerNightPick([t.id])}
                                className={`p-3 rounded-xl border text-left text-xs font-bold flex items-center justify-between ${
                                  playerNightPick[0] === t.id
                                    ? 'bg-orange-600 border-amber-300 text-white'
                                    : 'bg-slate-950/80 border-orange-500/25 text-white'
                                }`}
                              >
                                <span>{t.name}</span>
                                {t.doused && <span className="text-[10px] text-orange-300">🛢️</span>}
                              </button>
                            ))}
                          </div>
                          <button
                            disabled={playerNightPick.length !== 1}
                            onClick={() => handlePlayerSubmitNight('arsonist', { arsonMode: 'douse', targets: playerNightPick })}
                            className="w-full py-3 rounded-xl bg-orange-600 disabled:opacity-40 text-white font-bold text-xs"
                          >
                            Xác nhận tẩm xăng
                          </button>
                        </>
                      ) : (
                        <button
                          onClick={() => handlePlayerSubmitNight('arsonist', { arsonMode: 'ignite', targets: [] })}
                          className="w-full py-3.5 rounded-xl bg-red-600 text-white font-black text-xs"
                        >
                          🔥 KÍCH NỔ CHÂM LỬA NGAY!
                        </button>
                      )}
                    </div>
                  );
                })()}

                {/* SEER (PRIVATE RESULT -> ACK TO ADVANCE) */}
                {step === 'seer' && (
                  <div className="space-y-3">
                    {!playerSeerPeeked ? (
                      <>
                        <div className="grid grid-cols-2 gap-2">
                          {livingTargets.map((t) => (
                            <button
                              key={t.id}
                              onClick={() => setPlayerNightPick([t.id])}
                              className={`p-3 rounded-xl border text-left text-xs font-bold ${
                                playerNightPick[0] === t.id
                                  ? 'bg-purple-700 border-purple-300 text-white'
                                  : 'bg-slate-950/80 border-purple-500/30 text-white'
                              }`}
                            >
                              {t.name}
                            </button>
                          ))}
                        </div>
                        <button
                          disabled={playerNightPick.length !== 1}
                          onClick={() => {
                            soundEngine.playClick();
                            setPlayerSeerPeeked(true);
                          }}
                          className="w-full py-3 rounded-xl bg-purple-600 disabled:opacity-40 text-white font-bold text-xs"
                        >
                          🔮 Soi người chơi này
                        </button>
                      </>
                    ) : (() => {
                      const target = game.players.find((p) => p.id === playerNightPick[0]);
                      const tRole = target ? ROLES[target.role] : null;
                      const isWolfSide = target ? huntsWithWolves(target) : false;
                      return (
                        <div className={`p-5 rounded-2xl border-2 text-center space-y-3 ${
                          isWolfSide ? 'bg-red-950/80 border-red-500' : 'bg-emerald-950/80 border-emerald-500'
                        }`}>
                          <p className="text-xs text-slate-300">Kết quả soi <strong>{target?.name}</strong>:</p>
                          <p className={`text-2xl font-black ${isWolfSide ? 'text-red-400' : 'text-emerald-300'}`}>
                            {game.rules.seerRevealsExactRole
                              ? `${tRole?.icon} ${tRole?.name}`
                              : isWolfSide
                              ? '🐺 PHE MA SÓI'
                              : '🛡️ KHÔNG PHẢI SÓI'}
                          </p>
                          <button
                            disabled={Boolean(mySubmittedNight)}
                            onClick={() => handlePlayerSubmitNight('seer', { targets: playerNightPick })}
                            className="w-full py-3 rounded-xl bg-slate-950 border border-white/25 text-white font-black text-xs"
                          >
                            {mySubmittedNight ? '✓ Đã xong! Đang chuyển lượt...' : 'ĐÃ XEM XONG & NHẮM MẮT'}
                          </button>
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* WITCH */}
                {step === 'witch' && (() => {
                  const wolfTargets = game.nightActions?.wolfTargets || [];
                  const victim = wolfTargets.length > 0 ? game.players.find((p) => p.id === wolfTargets[0]) : null;
                  const canHeal = !game.witchHealUsed && victim && (game.rules.witchCanSelfHeal || victim.id !== activeClientPlayer.id);
                  const canPoison = !game.witchPoisonUsed && (!game.rules.witchOnePotionPerNight || !playerWitchHeal);

                  return (
                    <div className="space-y-3">
                      {canHeal && (
                        <button
                          onClick={() => {
                            setPlayerWitchHeal((v) => !v);
                            if (game.rules.witchOnePotionPerNight) setPlayerWitchPoison(null);
                          }}
                          className={`w-full p-3 rounded-xl border text-xs font-bold ${
                            playerWitchHeal
                              ? 'bg-emerald-600 border-emerald-300 text-white'
                              : 'bg-slate-950 border-emerald-500/40 text-emerald-300'
                          }`}
                        >
                          {playerWitchHeal ? `✓ Đã chọn cứu ${victim.name}` : `💚 Dùng bình cứu ${victim.name}`}
                        </button>
                      )}
                      {canPoison && (
                        <div className="space-y-1.5">
                          <p className="text-[11px] text-purple-300">Chọn người để đầu độc (tùy chọn):</p>
                          <div className="grid grid-cols-2 gap-1.5">
                            {livingTargets.map((t) => (
                              <button
                                key={t.id}
                                onClick={() => setPlayerWitchPoison((prev) => (prev === t.id ? null : t.id))}
                                className={`p-2.5 rounded-xl border text-xs font-bold text-left ${
                                  playerWitchPoison === t.id
                                    ? 'bg-purple-700 border-purple-300 text-white'
                                    : 'bg-slate-950 border-purple-500/20 text-slate-300'
                                }`}
                              >
                                ☠️ {t.name}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                      <button
                        onClick={() =>
                          handlePlayerSubmitNight('witch', {
                            useHeal: playerWitchHeal,
                            poisonTarget: playerWitchPoison,
                          })
                        }
                        className="w-full py-3.5 rounded-xl bg-emerald-600 text-white font-black text-xs"
                      >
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
            <div className="rounded-3xl bg-[#161024] border border-amber-500/40 p-5 text-center space-y-4 shadow-xl">
              <Sun className="w-10 h-10 text-amber-400 mx-auto" />
              <h3 className="text-lg font-black text-amber-200">Thảo Luận Ngày Thứ {game.dayNumber}</h3>
              {game.lastHunterBanner && (
                <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200 font-bold">
                  {game.lastHunterBanner}
                </div>
              )}
              <p className="text-xs text-slate-300">
                Thảo luận ngoài đời thực và bấm nút bên dưới khi bạn đã sẵn sàng bỏ phiếu ({readyCount}/{aliveCount}).
              </p>
              {activeClientPlayer.alive && (
                <button
                  disabled={isReady}
                  onClick={handlePlayerDiscussionReady}
                  className={`w-full py-3.5 rounded-xl font-black text-xs transition ${
                    isReady
                      ? 'bg-emerald-900/60 text-emerald-300 border border-emerald-500/40'
                      : 'bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950'
                  }`}
                >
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
            <div className="rounded-3xl bg-[#161024] border border-amber-500/40 p-5 space-y-4 shadow-xl">
              <div className="text-center">
                <h3 className="text-lg font-black text-amber-300 flex items-center justify-center gap-2">
                  <Gavel className="w-5 h-5" /> Bỏ Phiếu Treo Cổ
                </h3>
                <p className="text-xs text-slate-400">Chạm chọn người bạn nghi ngờ:</p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {livingTargets.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => handlePlayerVote(t.id)}
                    className={`p-3 rounded-xl border text-left text-xs font-bold flex items-center justify-between transition ${
                      myVote === t.id
                        ? 'bg-red-600 border-red-300 text-white'
                        : 'bg-slate-950/80 border-purple-500/30 text-slate-200'
                    }`}
                  >
                    <span>{t.name}</span>
                    {myVote === t.id && <Check className="w-4 h-4" />}
                  </button>
                ))}
              </div>
              <button
                onClick={() => handlePlayerVote('skip')}
                className={`w-full py-2.5 rounded-xl border text-xs font-bold ${
                  myVote === 'skip'
                    ? 'bg-slate-600 border-white text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                Bỏ phiếu trắng (Không chọn ai)
              </button>
            </div>
          );
        })()}

        {/* MORNING / GAME OVER ON PLAYER PHONE */}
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
      {/* Mystical Background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        {isNightVisual ? (
          <>
            <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-purple-700/20 blur-3xl animate-pulse" />
            <div className="absolute top-12 right-8 sm:right-16 w-20 h-20 rounded-full bg-gradient-to-br from-amber-100/80 via-amber-200/50 to-transparent shadow-[0_0_60px_rgba(251,191,36,0.35)] opacity-60" />
            <div className="absolute bottom-0 left-0 w-96 h-96 rounded-full bg-red-900/15 blur-3xl" />
          </>
        ) : (
          <>
            <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[500px] h-72 rounded-full bg-amber-600/20 blur-3xl" />
            <div className="absolute bottom-0 right-0 w-80 h-80 rounded-full bg-rose-900/20 blur-3xl" />
          </>
        )}
      </div>

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 backdrop-blur-md bg-[#0b0914]/90 border-b border-amber-500/20 px-3 sm:px-6 py-3">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => { if (simulatedPlayerId) setSimulatedPlayerId(null); }}
              className="w-9 h-9 rounded-xl bg-gradient-to-br from-red-700 to-purple-900 border border-amber-400/50 flex items-center justify-center shadow-lg"
            >
              {isNightVisual ? <Moon className="w-5 h-5 text-amber-300" /> : <Sun className="w-5 h-5 text-amber-300" />}
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-extrabold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-400 to-red-400">
                  MA SÓI – GAME MASTER
                </h1>
                {roomCode && (
                  <span className="px-2 py-0.5 rounded-md bg-purple-950 border border-amber-400/40 text-amber-300 font-mono text-xs font-black">
                    #{roomCode}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-purple-300/80 font-medium">
                {clientMode === 'landing' && 'Quản trò Tự động 100% & Chia bài QR đa thiết bị'}
                {clientMode === 'player' && 'Điện thoại Người chơi'}
                {clientMode === 'host' && !game && 'Sảnh chờ • Quét mã QR để vào phòng'}
                {clientMode === 'host' && game && (autoMode ? '🤖 Quản trò Tự động đang chạy' : '🎛️ Chế độ Thủ công')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {clientMode === 'host' && roomCode && (
              <button
                onClick={() => setShowQrModal(true)}
                className="px-2.5 py-2 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-200 text-xs font-bold flex items-center gap-1.5"
              >
                <QrCode className="w-4 h-4 text-amber-400" />
                <span className="hidden sm:inline">Mã QR</span>
              </button>
            )}

            {/* Unlock / Test Audio (iOS Safari helper) */}
            <button
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) {
                  soundEngine.enabled = true;
                  soundEngine.playClick();
                  speakVietnamese('Âm thanh Quản trò đã sẵn sàng!', true);
                }
              }}
              className={`p-2 rounded-lg border text-xs flex items-center gap-1 transition ${
                soundEnabled ? 'bg-purple-900/50 border-purple-500/40 text-amber-300' : 'bg-slate-900/60 border-slate-700 text-slate-500'
              }`}
              title="Bật / Test Âm thanh"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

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
                    publicScreenMode ? 'bg-emerald-700/60 border-emerald-400 text-white' : 'bg-slate-900/60 border-slate-700 text-slate-300'
                  }`}
                  title="Chế độ đặt máy giữa bàn (Ẩn thông tin bí mật)"
                >
                  <Monitor className="w-4 h-4" />
                  <span className="hidden md:inline">{publicScreenMode ? 'Giữa bàn: BẬT' : 'Giữa bàn'}</span>
                </button>
              </>
            )}

            {clientMode === 'host' && game && (
              <button
                onClick={() => {
                  setDashboardOpen(true);
                  setDashboardUnlocked(false);
                }}
                className="px-3 py-2 rounded-lg bg-gradient-to-r from-red-900/80 to-purple-900/80 border border-amber-500/40 text-amber-200 text-xs font-bold flex items-center gap-1.5"
              >
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                <span>Quản Trò</span>
              </button>
            )}
          </div>
        </div>

        {/* HANDS-FREE AUTO-GM LIVE PROGRESS BAR (HOST DURING GAME) */}
        {clientMode === 'host' && !simulatedPlayerId && game && game.phase !== 'game_over' && (
          <div className="max-w-5xl mx-auto mt-2.5 pt-2.5 border-t border-purple-500/20 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-1 min-w-[200px]">
              <button
                onClick={() => setAutoMode((a) => !a)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-black flex items-center gap-1 border ${
                  autoMode ? 'bg-amber-500 text-slate-950 border-amber-300' : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}
              >
                <Zap className="w-3.5 h-3.5" /> {autoMode ? 'TỰ ĐỘNG: BẬT' : 'TỰ ĐỘNG: TẮT'}
              </button>

              {autoMode && (
                <div className="flex-1 flex items-center gap-2">
                  <div className="flex-1 h-2 rounded-full bg-slate-900 overflow-hidden border border-purple-500/30">
                    <div
                      className="h-full bg-gradient-to-r from-amber-400 to-red-500 transition-all duration-1000"
                      style={{ width: `${Math.min(100, Math.round((autoCountdown / autoTotalSec) * 100))}%` }}
                    />
                  </div>
                  <span className="text-xs font-mono font-black text-amber-300 w-10 text-right">
                    {autoCountdown}s
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {autoMode && (
                <button
                  onClick={() => setAutoPaused((p) => !p)}
                  className="px-2.5 py-1 rounded-lg bg-purple-900/70 border border-purple-400/40 text-amber-200 text-xs font-bold flex items-center gap-1"
                >
                  {autoPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  {autoPaused ? 'Tiếp tục' : 'Tạm dừng'}
                </button>
              )}
              <button
                onClick={handleSkipCurrentStepNow}
                className="px-2.5 py-1 rounded-lg bg-red-900/70 border border-red-400/40 text-white text-xs font-bold flex items-center gap-1 hover:bg-red-800"
              >
                <SkipForward className="w-3.5 h-3.5" /> Chuyển bước ngay
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Simulation Banner */}
      {simulatedPlayerId && (
        <div className="bg-amber-500 text-slate-950 px-4 py-2 text-xs font-black flex items-center justify-between">
          <span>📱 Đang giả lập điện thoại của: {activeClientPlayer?.name || activeLobbyPlayer?.name}</span>
          <button
            onClick={() => setSimulatedPlayerId(null)}
            className="px-3 py-1 rounded-lg bg-slate-950 text-amber-300 text-xs font-bold"
          >
            Quay về màn hình Chủ phòng
          </button>
        </div>
      )}

      {/* MAIN CONTAINER */}
      <main className="relative z-10 max-w-4xl mx-auto px-3 sm:px-6 py-6 pb-20">
        {/* 0. LANDING */}
        {clientMode === 'landing' && !simulatedPlayerId && (
          <div className="max-w-2xl mx-auto pt-4 space-y-6">
            <div className="text-center space-y-2.5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-purple-950/80 border border-amber-400/30 text-amber-300 text-xs font-bold">
                <Zap className="w-3.5 h-3.5" /> Quản trò Tự động 100% • Thao tác toàn bộ trên điện thoại
              </div>
              <h2 className="text-3xl sm:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-100 via-amber-300 to-red-400">
                Ngôi Làng Dưới Ánh Trăng
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 max-w-lg mx-auto">
                Đặt 1 máy làm Chủ phòng ở giữa bàn để tự động đọc giọng tiếng Việt và chuyển bước, cả nhóm quét mã QR bằng điện thoại để chơi mọi vai trò (kể cả Thợ săn bắn khi chết).
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                disabled={!authReady}
                onClick={handleCreateHostRoom}
                className="group p-6 rounded-3xl bg-gradient-to-b from-[#1f132e] to-[#110b1c] border-2 border-amber-500/40 hover:border-amber-400 text-left space-y-4 shadow-2xl transition"
              >
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-red-600 to-amber-600 flex items-center justify-center shadow-lg">
                  <Crown className="w-7 h-7 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-amber-200">Tạo Phòng (Chủ Phòng)</h3>
                  <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                    Tạo mã QR, chia vai 3 phe và bật Quản trò Tự động đọc giọng tiếng Việt hoàn toàn rảnh tay.
                  </p>
                </div>
                <div className="pt-1 text-xs font-black text-amber-400 flex items-center gap-1">
                  {authReady ? 'Tạo phòng ngay' : 'Đang kết nối...'} <ChevronRight className="w-4 h-4" />
                </div>
              </button>

              <button
                disabled={!authReady}
                onClick={() => {
                  soundEngine.playClick();
                  setClientMode('player');
                }}
                className="group p-6 rounded-3xl bg-gradient-to-b from-[#16152c] to-[#0d0c1a] border-2 border-purple-500/40 hover:border-purple-400 text-left space-y-4 shadow-2xl transition"
              >
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-700 flex items-center justify-center shadow-lg">
                  <Smartphone className="w-7 h-7 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-purple-200">Vào Phòng (Người Chơi)</h3>
                  <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                    Nhập mã phòng 6 ký tự hoặc quét mã QR để nhận vai bí mật, hành động ban đêm, bắn Thợ săn và bỏ phiếu.
                  </p>
                </div>
                <div className="pt-1 text-xs font-black text-purple-300 flex items-center gap-1">
                  Nhập mã phòng <ChevronRight className="w-4 h-4" />
                </div>
              </button>
            </div>
          </div>
        )}

        {/* 1. PLAYER CLIENT VIEW */}
        {(clientMode === 'player' || simulatedPlayerId) && renderPlayerDeviceScreen(Boolean(simulatedPlayerId))}

        {/* 2. HOST LOBBY */}
        {clientMode === 'host' && !simulatedPlayerId && (!game || roomData?.status === 'lobby') && (
          <div className="space-y-6">
            <section className="rounded-3xl bg-gradient-to-br from-[#1b122e] via-[#140d22] to-[#1a0d16] border border-amber-500/40 p-5 sm:p-6 shadow-2xl">
              <div className="flex flex-col md:flex-row items-center gap-6">
                <div className="shrink-0 flex flex-col items-center gap-2">
                  <QrCodeSvg value={joinUrl} size={172} />
                  <span className="text-[11px] text-amber-300/90 font-bold">Quét bằng Camera điện thoại</span>
                </div>

                <div className="flex-1 text-center md:text-left space-y-3">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 text-xs font-bold">
                    {syncStatus === 'connected' ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
                    {syncStatus === 'connected' ? 'Phòng trực tuyến đã sẵn sàng' : 'Đang đồng bộ phòng...'}
                  </div>

                  <div>
                    <p className="text-xs text-slate-400">Mã phòng mời người chơi:</p>
                    <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mt-1">
                      <span className="text-3xl sm:text-4xl font-black font-mono tracking-widest text-amber-300">
                        {roomCode}
                      </span>
                      <button
                        onClick={() => {
                          navigator.clipboard?.writeText(joinUrl);
                          setCopiedLink(true);
                          setTimeout(() => setCopiedLink(false), 2000);
                        }}
                        className="px-3 py-2 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 text-xs font-bold flex items-center gap-1.5"
                      >
                        {copiedLink ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                        {copiedLink ? 'Đã chép link!' : 'Sao chép Link mời'}
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Bật nút <strong>Giữa bàn</strong> ở góc trên nếu bạn muốn đặt máy này làm Quản trò tự động ở giữa bàn rồi dùng điện thoại của bạn quét QR vào chơi cùng!
                  </p>
                </div>
              </div>
            </section>

            {/* Lobby Players */}
            <section className="rounded-2xl bg-[#120e1e]/90 border border-purple-500/25 p-4 sm:p-6 shadow-xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold text-base sm:text-lg text-amber-100 flex items-center gap-2">
                  <Users className="w-5 h-5 text-amber-400" /> Người Chơi Trong Phòng ({lobbyPlayers.length})
                </h3>
                <button
                  onClick={handleLoadSampleLobby}
                  className="px-3 py-1.5 rounded-xl bg-purple-900/50 border border-purple-400/40 text-purple-200 text-xs font-bold"
                >
                  Nạp 8 người chơi mẫu
                </button>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={offlinePlayerName}
                  onChange={(e) => setOfflinePlayerName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddOfflinePlayer()}
                  placeholder="Thêm tên người chơi (không dùng điện thoại)..."
                  className="flex-1 bg-slate-950/80 border border-purple-500/30 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
                <button
                  onClick={handleAddOfflinePlayer}
                  className="px-4 py-2.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 font-bold text-sm flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" /> Thêm
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                {lobbyPlayers.map((lp) => (
                  <div
                    key={lp.id}
                    className="flex items-center justify-between gap-2 bg-purple-950/40 border border-purple-500/25 rounded-xl px-3 py-2.5"
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span className={`text-xs px-1.5 py-0.5 rounded shrink-0 ${lp.isRemote ? 'bg-emerald-950 text-emerald-300' : 'bg-slate-800 text-slate-400'}`}>
                        {lp.isRemote ? '📱' : '🎲'}
                      </span>
                      <input
                        type="text"
                        value={lp.name}
                        onChange={(e) => handleRenameLobbyPlayer(lp.id, e.target.value)}
                        className="w-full bg-transparent text-sm text-slate-100 font-bold focus:outline-none focus:text-amber-300 truncate"
                      />
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => setSimulatedPlayerId(lp.id)}
                        title="Giả lập điện thoại người này"
                        className="p-1.5 rounded-lg bg-slate-900/80 text-purple-300 hover:text-amber-300"
                      >
                        <Smartphone className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => handleRemoveLobbyPlayer(lp.id)} className="p-1.5 text-slate-500 hover:text-red-400">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Roles Selection */}
            <section className="rounded-2xl bg-[#120e1e]/90 border border-purple-500/25 p-4 sm:p-6 shadow-xl space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-base sm:text-lg text-amber-100 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-amber-400" /> Phân Bổ Vai Trò (3 Phe)
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Tổng vai đã chọn:{' '}
                    <span className={`font-bold ${totalRolesSelected === lobbyPlayers.length ? 'text-emerald-400' : 'text-red-400'}`}>
                      {totalRolesSelected} / {lobbyPlayers.length}
                    </span>
                  </p>
                </div>
                <button
                  onClick={() => {
                    soundEngine.playClick();
                    setRoleCounts(suggestRolesForCount(lobbyPlayers.length));
                    setSetupError('');
                  }}
                  className="px-3.5 py-2 rounded-xl bg-purple-800/60 border border-purple-400/40 text-purple-100 text-xs font-bold flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Đề xuất tự động
                </button>
              </div>

              {[
                { title: 'Phe Dân Làng', color: 'text-emerald-400', ids: VILLAGER_ROLE_IDS },
                { title: 'Phe Ma Sói', color: 'text-red-400', ids: WOLF_ROLE_IDS },
                { title: 'Phe Thứ Ba (Độc Lập / Trung Lập)', color: 'text-purple-300', ids: THIRD_PARTY_ROLE_IDS },
              ].map((group) => (
                <div key={group.title}>
                  <h4 className={`text-xs font-bold uppercase tracking-wider mb-2.5 ${group.color}`}>{group.title}</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {group.ids.map((id) => {
                      const role = ROLES[id];
                      const count = roleCounts[id] || 0;
                      return (
                        <div
                          key={id}
                          className={`flex items-center justify-between p-3 rounded-xl border transition ${
                            count > 0 ? role.bg : 'bg-slate-950/50 border-slate-800/80 opacity-75'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 pr-2">
                            <span className="text-2xl">{role.icon}</span>
                            <div>
                              <p className={`font-bold text-sm ${role.color}`}>{role.name}</p>
                              <p className="text-[11px] text-slate-400 leading-snug">{role.shortDesc}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button onClick={() => handleRoleCountChange(id, -1)} className="w-7 h-7 rounded-lg bg-slate-900 border border-slate-700 flex items-center justify-center text-slate-200">
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-6 text-center font-bold text-sm text-white">{count}</span>
                            <button onClick={() => handleRoleCountChange(id, 1)} className="w-7 h-7 rounded-lg bg-slate-900 border border-slate-700 flex items-center justify-center text-slate-200">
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

            {/* Rules */}
            <section className="rounded-2xl bg-[#120e1e]/90 border border-purple-500/25 p-4 sm:p-6 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h3 className="font-bold text-base sm:text-lg text-amber-100 flex items-center gap-2">
                  <Settings className="w-5 h-5 text-amber-400" /> Luật Chơi & Thời Gian Tự Động
                </h3>
                <div className="flex rounded-xl bg-slate-950/80 p-1 border border-purple-500/25">
                  <button
                    onClick={() => setRules({ ...DEFAULT_RULES, mode: 'traditional' })}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold ${rules.mode === 'traditional' ? 'bg-amber-500 text-slate-950' : 'text-slate-400'}`}
                  >
                    Truyền thống
                  </button>
                  <button
                    onClick={() => setRules((r) => ({ ...r, mode: 'custom' }))}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold ${rules.mode === 'custom' ? 'bg-purple-600 text-white' : 'text-slate-400'}`}
                  >
                    Tùy chỉnh
                  </button>
                </div>
              </div>

              {rules.mode === 'custom' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {[
                    { key: 'seerRevealsExactRole', label: 'Tiên tri soi lộ chính xác Vai trò' },
                    { key: 'bluffDeadRoles', label: 'Gọi giả vai đã chết vào ban đêm' },
                    { key: 'showDeathCause', label: 'Hiển thị nguyên nhân chết buổi sáng' },
                    { key: 'elderShield', label: 'Già làng chịu được 1 lần Sói cắn' },
                    { key: 'elderCurseOnVillagerKill', label: 'Dân treo cổ Già làng → Mất kỹ năng' },
                    { key: 'skCounterKillsWolf', label: 'Sói cắn Sát Thủ → Bị phản đòn' },
                    { key: 'wolfCubDoubleBite', label: 'Sói con chết → Đêm sau cắn 2' },
                    { key: 'mixedLoversSoloWin', label: 'Cặp đôi khác phe thắng riêng' },
                    { key: 'witchCanSelfHeal', label: 'Phù thủy được tự cứu mình' },
                    { key: 'witchOnePotionPerNight', label: 'Phù thủy tối đa 1 bình/đêm' },
                  ].map((item) => (
                    <label key={item.key} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-950/60 border border-purple-500/20 cursor-pointer">
                      <span className="text-slate-200">{item.label}</span>
                      <input
                        type="checkbox"
                        checked={rules[item.key]}
                        onChange={(e) => setRules((r) => ({ ...r, [item.key]: e.target.checked }))}
                        className="w-4 h-4 accent-amber-500"
                      />
                    </label>
                  ))}

                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950/60 border border-purple-500/20">
                    <span>Thời gian mỗi vai đêm (giây)</span>
                    <input
                      type="number"
                      min={10}
                      max={60}
                      value={rules.nightStepSeconds}
                      onChange={(e) => setRules((r) => ({ ...r, nightStepSeconds: Math.max(10, Number(e.target.value) || 22) }))}
                      className="w-16 bg-slate-900 border border-purple-500/40 rounded px-2 py-1 text-center text-amber-200"
                    />
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950/60 border border-purple-500/20">
                    <span>Thời gian thảo luận (giây)</span>
                    <input
                      type="number"
                      min={30}
                      max={600}
                      step={30}
                      value={rules.discussionSeconds}
                      onChange={(e) => setRules((r) => ({ ...r, discussionSeconds: Math.max(30, Number(e.target.value) || 180) }))}
                      className="w-16 bg-slate-900 border border-purple-500/40 rounded px-2 py-1 text-center text-amber-200"
                    />
                  </div>
                </div>
              )}
            </section>

            {setupError && (
              <div className="p-3.5 rounded-xl bg-red-950/70 border border-red-500/60 text-red-200 text-sm flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
                <span>{setupError}</span>
              </div>
            )}

            <button
              onClick={handleStartGame}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-red-700 via-red-600 to-amber-600 hover:brightness-110 transition text-white font-black text-lg tracking-wider shadow-[0_0_30px_rgba(220,38,38,0.45)] border border-amber-400/50 flex items-center justify-center gap-2.5"
            >
              <Moon className="w-6 h-6 text-amber-200" />
              CHIA VAI & BẮT ĐẦU VÁN CHƠI
            </button>
          </div>
        )}

        {/* 3. HOST ROLE REVEAL */}
        {clientMode === 'host' && !simulatedPlayerId && game?.phase === 'role_reveal' && (() => {
          const ackMap = roomData?.roleAck || {};
          const ackCount = game.players.filter((p) => ackMap[p.id]).length;
          return (
            <div className="max-w-2xl mx-auto space-y-5 pt-2">
              <div className="rounded-3xl bg-gradient-to-b from-[#1a122b] to-[#0d0917] border border-amber-500/40 p-6 space-y-4 shadow-2xl">
                <div className="text-center space-y-1">
                  <h2 className="text-2xl font-black text-amber-300">
                    Đang Phát Bài Bí Mật ({ackCount}/{game.players.length} sẵn sàng)
                  </h2>
                  <p className="text-xs text-slate-300">
                    Khi tất cả bấm Sẵn sàng trên điện thoại (hoặc hết giờ), Quản trò sẽ tự động vào Đêm thứ 1!
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {game.players.map((p) => {
                    const done = Boolean(ackMap[p.id]);
                    return (
                      <div
                        key={p.id}
                        className={`p-3.5 rounded-2xl border flex items-center justify-between gap-2 ${
                          done ? 'bg-emerald-950/40 border-emerald-500/50' : 'bg-slate-950/70 border-purple-500/30'
                        }`}
                      >
                        <div>
                          <p className="font-bold text-sm text-white flex items-center gap-1.5">
                            <span>{p.isRemote ? '📱' : '🎲'}</span> {p.name}
                          </p>
                          <p className={`text-[11px] font-semibold ${done ? 'text-emerald-400' : 'text-amber-300/80'}`}>
                            {done ? '✓ Đã xem & Sẵn sàng' : 'Đang chờ xem bài...'}
                          </p>
                        </div>
                        <button
                          onClick={() => setSimulatedPlayerId(p.id)}
                          className="px-3 py-2 rounded-xl bg-purple-800/70 border border-purple-400/40 text-xs font-bold text-white flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" /> Mở thẻ
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })()}

        {/* 4. HOST NIGHT PHASE */}
        {clientMode === 'host' && !simulatedPlayerId && game?.phase === 'night' && (() => {
          const step = currentNightStep;
          const script = getModeratorScript(game);
          const livingPlayers = game.players.filter((p) => p.alive);
          const stepActions = roomData?.remoteActions?.[step] || {};
          const submittedCount = Object.keys(stepActions).length;

          const stepMeta = {
            night_intro: { title: `Màn Đêm Buông Xuống (Đêm ${game.nightNumber})`, icon: '🌙' },
            cupid: { title: 'Cupid – Se Duyên Cặp Đôi', icon: '💘' },
            lovers_meet: { title: 'Cặp Đôi Nhận Mặt Nhau', icon: '💞' },
            doppelganger: { title: 'Kẻ Nhân Bản – Chọn Bản Gốc', icon: '🎭' },
            guard: { title: 'Bảo Vệ – Chọn Người Che Chở', icon: '🛡️' },
            wolves: { title: game.wolvesDoubleBiteTonight ? 'Phe Ma Sói – Cắn 2 Nạn Nhân!' : 'Phe Ma Sói – Chọn Nạn Nhân', icon: '🐺' },
            cursed_wolf: { title: 'Sói Nguyền – Nguyền Rủa Nạn Nhân', icon: '🩸🐺' },
            white_wolf: { title: 'Sói Trắng – Ám Sát Đồng Bọn', icon: '🤍🐺' },
            serial_killer: { title: 'Sát Thủ Bóng Đêm – Ám Sát Riêng', icon: '🗡️' },
            arsonist: { title: 'Kẻ Đốt Đền – Tẩm Xăng / Châm Lửa', icon: '🔥' },
            seer: { title: 'Tiên Tri – Soi Thấu Tâm Can', icon: '🔮' },
            witch: { title: 'Phù Thủy – Bình Cứu & Bình Độc', icon: '🧪' },
            night_outro: { title: 'Kết Thúc Màn Đêm', icon: '🌅' },
          }[step] || { title: 'Điều hành ban đêm', icon: '🌙' };

          // Public Table Mode: Hide all sensitive info!
          if (publicScreenMode) {
            return (
              <div className="max-w-xl mx-auto pt-4">
                <div className="rounded-3xl bg-gradient-to-b from-[#1b1230] to-[#0d0918] border-2 border-amber-500/40 p-8 text-center space-y-5 shadow-2xl">
                  <div className="text-7xl animate-pulse">{stepMeta.icon}</div>
                  <div>
                    <p className="text-xs uppercase tracking-widest text-amber-400 font-bold">
                      Đêm Thứ {game.nightNumber} • Chế độ Giữa Bàn
                    </p>
                    <h2 className="text-2xl sm:text-3xl font-black text-white mt-1">{stepMeta.title}</h2>
                  </div>
                  <p className="text-sm sm:text-base italic text-amber-100/90 bg-slate-950/70 p-4 rounded-2xl border border-purple-500/20">
                    “{script}”
                  </p>
                  <p className="text-xs text-purple-300">
                    Người giữ vai này hãy thao tác trực tiếp trên điện thoại của mình. Hệ thống sẽ tự động chuyển lượt!
                  </p>
                </div>
              </div>
            );
          }

          return (
            <div className="space-y-5">
              <div className="rounded-2xl bg-gradient-to-br from-[#1b1230] to-[#110b1f] border border-amber-500/35 p-4 sm:p-5 shadow-xl">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{stepMeta.icon}</span>
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-amber-400 font-bold">
                        Bước {game.nightStepIndex + 1}/{game.nightQueue.length} • Tự động chuyển khi xong
                      </p>
                      <h2 className="text-lg sm:text-xl font-black text-white">{stepMeta.title}</h2>
                    </div>
                  </div>
                  <button
                    onClick={() => speakVietnamese(script, true)}
                    className="px-3 py-2 rounded-xl bg-purple-800/60 border border-purple-400/40 text-amber-200 text-xs font-bold flex items-center gap-1.5"
                  >
                    <Volume2 className="w-4 h-4" /> Đọc lại
                  </button>
                </div>
                <p className="mt-3 text-sm italic text-amber-100/90 bg-slate-950/60 p-3.5 rounded-xl border border-purple-500/20">
                  “{script}”
                </p>
              </div>

              {isCurrentNightRoleDead ? (
                <div className="rounded-2xl bg-red-950/75 border-2 border-red-500/70 p-5 text-center space-y-2">
                  <h3 className="font-black text-red-200 text-sm">⚠️ VAI NÀY ĐÃ CHẾT — TỰ ĐỘNG GỌI GIẢ ({autoCountdown}s)</h3>
                  <p className="text-xs text-red-200/80">Quản trò đang giả vờ chờ để không lộ thông tin, sẽ tự động qua bước kế tiếp.</p>
                </div>
              ) : (
                <div className="rounded-2xl bg-[#120e1e]/90 border border-purple-500/25 p-5 space-y-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-emerald-300 font-bold">
                      📱 Đang chờ điện thoại người chơi thao tác ({submittedCount} tín hiệu đã nhận)
                    </span>
                    <button
                      onClick={() => advanceNightStep(buildNightPatchFromRemote(step, stepActions))}
                      className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-black"
                    >
                      Chốt & Tiếp tục ngay
                    </button>
                  </div>

                  {/* Quick manual override for offline players */}
                  {['cupid', 'doppelganger', 'guard', 'wolves', 'serial_killer', 'seer'].includes(step) && (
                    <div className="pt-2 border-t border-purple-500/20 space-y-2">
                      <p className="text-[11px] text-slate-400">Hoặc chọn thay (nếu người giữ vai không dùng điện thoại):</p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {livingPlayers.map((p) => {
                          const maxPick = step === 'cupid' ? 2 : step === 'wolves' && game.wolvesDoubleBiteTonight ? 2 : 1;
                          const selected = selectedTargets.includes(p.id);
                          return (
                            <button
                              key={p.id}
                              onClick={() => {
                                soundEngine.playClick();
                                setSelectedTargets((prev) =>
                                  prev.includes(p.id)
                                    ? prev.filter((x) => x !== p.id)
                                    : maxPick === 1
                                    ? [p.id]
                                    : prev.length >= maxPick
                                    ? [...prev.slice(1), p.id]
                                    : [...prev, p.id]
                                );
                              }}
                              className={`p-2.5 rounded-xl border text-left text-xs font-bold ${
                                selected ? 'bg-amber-500 text-slate-950 border-amber-300' : 'bg-slate-950/60 border-purple-500/25 text-slate-200'
                              }`}
                            >
                              {p.name}
                            </button>
                          );
                        })}
                      </div>
                      {selectedTargets.length > 0 && (
                        <button
                          onClick={() => {
                            if (step === 'cupid' && selectedTargets.length === 2) advanceNightStep({ lovers: selectedTargets });
                            else if (step === 'doppelganger') advanceNightStep({ doppelgangerTargetId: selectedTargets[0] });
                            else if (step === 'guard') advanceNightStep({ nightActions: { protectedId: selectedTargets[0] } });
                            else if (step === 'wolves') advanceNightStep({ nightActions: { wolfTargets: selectedTargets } });
                            else if (step === 'serial_killer') advanceNightStep({ nightActions: { skTarget: selectedTargets[0] } });
                            else if (step === 'seer') advanceNightStep({ nightActions: { seerTarget: selectedTargets[0] } });
                          }}
                          className="w-full py-2.5 rounded-xl bg-purple-700 text-white font-bold text-xs"
                        >
                          Áp dụng lựa chọn thay thế
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })()}

        {/* 5. HOST MORNING REPORT */}
        {clientMode === 'host' && !simulatedPlayerId && game?.phase === 'morning_report' && (
          <div className="max-w-xl mx-auto pt-4">
            <div className="rounded-3xl bg-gradient-to-b from-[#25131c] to-[#120b18] border-2 border-amber-500/40 p-6 sm:p-8 text-center shadow-2xl space-y-5">
              <div className="text-6xl">{game.morningDeaths.length === 0 ? '🌅' : '⚰️'}</div>
              <div>
                <p className="text-xs uppercase tracking-widest text-amber-400 font-bold">
                  Bình Minh Ngày Thứ {game.dayNumber}
                </p>
                <h2 className="text-2xl sm:text-3xl font-black text-white mt-1">
                  {game.morningDeaths.length === 0 ? 'Một Đêm Bình Yên!' : 'Ngôi Làng Có Tang Sự!'}
                </h2>
              </div>
              {game.morningDeaths.length > 0 && (
                <div className="space-y-2.5 text-left">
                  {game.morningDeaths.map((d) => (
                    <div key={d.id} className="p-4 rounded-2xl bg-red-950/60 border border-red-500/50 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Skull className="w-6 h-6 text-red-400" />
                        <div>
                          <p className="font-black text-lg text-white">{d.name}</p>
                          {game.rules.showDeathCause && <p className="text-xs text-red-300">{d.reason}</p>}
                        </div>
                      </div>
                      <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-red-900/80 text-red-200">Đã chết</span>
                    </div>
                  ))}
                </div>
              )}
              <button
                onClick={handleProceedFromMorning}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 font-black text-sm"
              >
                {game.pendingHunters.length > 0 ? '🔫 Chuyển sang Thợ Săn bắn ngay' : `Tự động sang Thảo luận (${autoCountdown}s)`}
              </button>
            </div>
          </div>
        )}

        {/* 6. HOST HUNTER SHOOT */}
        {clientMode === 'host' && !simulatedPlayerId && game?.phase === 'hunter_shoot' && (() => {
          const hunter = game.players.find((p) => p.id === game.pendingHunters[0]);
          const livingTargets = game.players.filter((p) => p.alive);
          return (
            <div className="max-w-xl mx-auto pt-4">
              <div className="rounded-3xl bg-gradient-to-b from-orange-950/80 to-[#140a14] border-2 border-orange-500/60 p-6 text-center space-y-4 shadow-2xl">
                <div className="text-6xl animate-pulse">🔫</div>
                <h2 className="text-2xl font-black text-orange-300">QUYỀN BẮN CỦA THỢ SĂN</h2>
                <p className="text-sm text-slate-200">
                  Thợ săn <strong className="text-white">{hunter?.name}</strong> đang chọn mục tiêu trên điện thoại của mình ({autoCountdown}s)...
                </p>

                {!publicScreenMode && (
                  <div className="pt-3 border-t border-orange-500/30 space-y-3">
                    <p className="text-[11px] text-orange-200/80">Chọn thay (nếu Thợ săn không dùng điện thoại riêng):</p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {livingTargets.map((p) => (
                        <button
                          key={p.id}
                          onClick={() => setSelectedTargets([p.id])}
                          className={`p-2.5 rounded-xl border text-left font-bold text-xs ${
                            selectedTargets[0] === p.id ? 'bg-red-600 border-amber-300 text-white' : 'bg-slate-950/60 border-orange-500/30 text-slate-200'
                          }`}
                        >
                          {p.name}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <button
                        disabled={selectedTargets.length !== 1}
                        onClick={() => {
                          const t = selectedTargets[0];
                          setSelectedTargets([]);
                          handleHunterShoot(t);
                        }}
                        className="flex-1 py-3 rounded-xl bg-red-600 disabled:opacity-40 text-white font-black text-xs"
                      >
                        🔫 XÁC NHẬN BẮN THAY
                      </button>
                      <button
                        onClick={() => { setSelectedTargets([]); handleHunterShoot(null); }}
                        className="px-4 py-3 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
                      >
                        Không bắn
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* 7. HOST DAY DISCUSSION */}
        {clientMode === 'host' && !simulatedPlayerId && game?.phase === 'day_discussion' && (() => {
          const mins = String(Math.floor(autoCountdown / 60)).padStart(2, '0');
          const secs = String(autoCountdown % 60).padStart(2, '0');
          const living = game.players.filter((p) => p.alive);
          const readyCount = Object.keys(roomData?.discussionReady || {}).length;

          return (
            <div className="space-y-6">
              <div className="rounded-3xl bg-gradient-to-b from-[#241522] to-[#120b18] border border-amber-500/35 p-6 text-center space-y-4 shadow-xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-bold">
                  <Timer className="w-3.5 h-3.5" /> Thảo Luận Ngày Thứ {game.dayNumber} • Sẵn sàng bỏ phiếu: {readyCount}/{living.length}
                </div>
                {game.lastHunterBanner && (
                  <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200 font-bold">
                    {game.lastHunterBanner}
                  </div>
                )}
                <div className={`text-6xl sm:text-7xl font-black font-mono tracking-wider ${autoCountdown <= 15 ? 'text-red-400 animate-pulse' : 'text-amber-300'}`}>
                  {mins}:{secs}
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button onClick={() => setAutoCountdown((s) => s + 30)} className="px-3.5 py-2 rounded-xl bg-slate-800 text-amber-200 text-xs font-bold">+30s</button>
                  <button onClick={() => setAutoCountdown((s) => Math.max(5, s - 30))} className="px-3.5 py-2 rounded-xl bg-slate-800 text-amber-200 text-xs font-bold">-30s</button>
                </div>
              </div>

              <button
                onClick={handleStartVoting}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-red-700 to-amber-600 text-white font-black text-base shadow-lg flex items-center justify-center gap-2"
              >
                <Gavel className="w-5 h-5" /> CHUYỂN SANG BỎ PHIẾU NGAY
              </button>
            </div>
          );
        })()}

        {/* 8. HOST DAY VOTING */}
        {clientMode === 'host' && !simulatedPlayerId && game?.phase === 'day_vote' && (() => {
          const livingVoters = game.players.filter((p) => p.alive);
          const candidates = runoffCandidates ? livingVoters.filter((p) => runoffCandidates.includes(p.id)) : livingVoters;
          const tally = {};
          Object.values(mergedVotesMap).forEach((tid) => {
            if (tid && tid !== 'skip') tally[tid] = (tally[tid] || 0) + 1;
          });
          const totalCast = Object.keys(mergedVotesMap).length;
          const sortedTally = Object.entries(tally).sort((a, b) => b[1] - a[1]);

          return (
            <div className="space-y-5">
              <div className="rounded-2xl bg-[#140e1f]/90 border border-amber-500/30 p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-black text-amber-200 flex items-center gap-2">
                    <Gavel className="w-5 h-5 text-amber-400" />
                    {runoffCandidates ? 'Bỏ Phiếu Lại (Hòa Phiếu)' : `Bỏ Phiếu Ngày ${game.dayNumber}`}
                  </h2>
                  <p className="text-xs text-slate-400">
                    Đã bỏ phiếu: <strong className="text-amber-300">{totalCast} / {livingVoters.length}</strong> (Tự động kiểm phiếu khi đủ hoặc hết {autoCountdown}s)
                  </p>
                </div>
                <button
                  onClick={evaluateVotesAndProceed}
                  className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-black"
                >
                  Chốt phiếu ngay
                </button>
              </div>

              {/* Live Tally */}
              <div className="rounded-2xl bg-[#181024] border border-amber-500/40 p-5 space-y-3">
                <h3 className="font-bold text-sm text-amber-300">Bảng kiểm phiếu trực tiếp</h3>
                {sortedTally.length === 0 ? (
                  <p className="text-xs text-slate-400">Đang chờ mọi người chọn trên điện thoại...</p>
                ) : (
                  sortedTally.map(([id, count]) => {
                    const p = game.players.find((x) => x.id === id);
                    const pct = Math.round((count / livingVoters.length) * 100);
                    return (
                      <div key={id} className="space-y-1">
                        <div className="flex justify-between text-xs font-bold">
                          <span className="text-white">{p?.name}</span>
                          <span className="text-amber-300">{count} phiếu</span>
                        </div>
                        <div className="h-2.5 rounded-full bg-slate-900 overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-red-600 to-amber-500 rounded-full" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Manual override for offline voters */}
              {!publicScreenMode && (
                <div className="space-y-2">
                  {livingVoters.map((voter) => {
                    const choice = mergedVotesMap[voter.id];
                    return (
                      <div key={voter.id} className="p-3 rounded-xl bg-[#120e1e]/90 border border-purple-500/20 flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-xs text-amber-100">
                          {voter.name} {roomData?.votes?.[voter.id] ? '📱' : ''}
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {candidates.map((c) => (
                            <button
                              key={c.id}
                              onClick={() => setHostManualVotes((m) => ({ ...m, [voter.id]: c.id }))}
                              className={`px-2 py-1 rounded text-[11px] font-bold border ${
                                choice === c.id ? 'bg-red-600 border-red-300 text-white' : 'bg-slate-950 border-slate-700 text-slate-300'
                              }`}
                            >
                              {c.name}
                            </button>
                          ))}
                          <button
                            onClick={() => setHostManualVotes((m) => ({ ...m, [voter.id]: 'skip' }))}
                            className={`px-2 py-1 rounded text-[11px] font-bold border ${
                              choice === 'skip' ? 'bg-slate-600 text-white' : 'bg-slate-950 border-slate-800 text-slate-400'
                            }`}
                          >
                            Trắng
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}

        {/* 9. HOST GAME OVER */}
        {clientMode === 'host' && !simulatedPlayerId && game?.phase === 'game_over' && game.victory && (
          <div className="space-y-6 pt-2">
            <div className={`rounded-3xl bg-gradient-to-br ${game.victory.accent} p-7 text-center shadow-2xl border border-amber-300/40 space-y-3`}>
              <Award className="w-14 h-14 text-amber-200 mx-auto" />
              <h2 className="text-3xl sm:text-4xl font-black text-white">{game.victory.title}</h2>
              <p className="text-sm sm:text-base text-white/90 max-w-lg mx-auto">{game.victory.description}</p>
            </div>

            <div className="flex gap-2 bg-slate-950/70 p-1 rounded-xl border border-purple-500/25">
              <button onClick={() => setEndgameTab('roles')} className={`flex-1 py-2.5 rounded-lg text-xs font-bold ${endgameTab === 'roles' ? 'bg-amber-500 text-slate-950' : 'text-slate-400'}`}>
                Lộ Diện Vai Trò
              </button>
              <button onClick={() => setEndgameTab('history')} className={`flex-1 py-2.5 rounded-lg text-xs font-bold ${endgameTab === 'history' ? 'bg-amber-500 text-slate-950' : 'text-slate-400'}`}>
                Lịch Sử ({game.logs.length})
              </button>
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
                          <p className="font-bold text-sm text-white">{p.name} {game.lovers.includes(p.id) ? '💘' : ''}</p>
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
                ))}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3">
              <button onClick={handleStartGame} className="flex-1 py-4 rounded-2xl bg-gradient-to-r from-red-700 to-amber-600 text-white font-black text-base">
                CHƠI VÁN MỚI (GIỮ PHÒNG)
              </button>
              <button onClick={handleBackToLobby} className="px-6 py-4 rounded-2xl bg-slate-800 text-slate-200 font-bold text-sm">
                Về Sảnh Chờ
              </button>
            </div>
          </div>
        )}
      </main>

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
            <button
              onClick={() => {
                navigator.clipboard?.writeText(joinUrl);
                setCopiedLink(true);
                setTimeout(() => setCopiedLink(false), 2000);
              }}
              className="w-full py-3 rounded-xl bg-amber-500 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5"
            >
              <Share2 className="w-4 h-4" /> {copiedLink ? 'Đã sao chép link!' : 'Sao chép Link mời'}
            </button>
          </div>
        </div>
      )}

      {/* SECRET MODERATOR DASHBOARD */}
      {dashboardOpen && game && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
          <div className="w-full max-w-2xl max-h-[90vh] rounded-3xl bg-[#110c1c] border border-amber-500/40 shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 py-4 bg-purple-950/60 border-b border-purple-500/30 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-amber-400" />
                <h3 className="font-black text-amber-200 text-base">BẢNG ĐIỀU KHIỂN QUẢN TRÒ</h3>
              </div>
              <button onClick={() => setDashboardOpen(false)} className="p-1.5 rounded-lg bg-slate-900 text-slate-300"><X className="w-5 h-5" /></button>
            </div>

            {!dashboardUnlocked ? (
              <div className="p-8 text-center space-y-5">
                <Lock className="w-12 h-12 text-amber-400 mx-auto" />
                <h4 className="font-bold text-lg text-white">Khu vực bí mật chỉ dành cho Quản trò</h4>
                <button
                  onClick={() => setDashboardUnlocked(true)}
                  className="px-6 py-3 rounded-xl bg-amber-500 text-slate-950 font-black text-sm inline-flex items-center gap-2"
                >
                  <Unlock className="w-4 h-4" /> Mở khóa Bảng Bí Mật
                </button>
              </div>
            ) : (
              <>
                <div className="flex border-b border-purple-500/20 px-4 pt-2 gap-2">
                  {[
                    { id: 'players', label: 'Người chơi & Vai' },
                    { id: 'logs', label: `Lịch sử (${game.logs.length})` },
                    { id: 'tools', label: 'Công cụ & Hoàn tác' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setDashboardTab(t.id)}
                      className={`px-3.5 py-2 text-xs font-bold border-b-2 ${dashboardTab === t.id ? 'border-amber-400 text-amber-300' : 'border-transparent text-slate-400'}`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="p-4 sm:p-5 overflow-y-auto space-y-3 flex-1">
                  {dashboardTab === 'players' && game.players.map((p) => {
                    const role = ROLES[p.role];
                    return (
                      <div key={p.id} className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${p.alive ? 'bg-slate-950/70 border-purple-500/25' : 'bg-slate-950/40 border-slate-800 opacity-60'}`}>
                        <div className="flex items-center gap-2.5">
                          <span className="text-xl">{role.icon}</span>
                          <div>
                            <p className="font-bold text-sm text-white">
                              {p.name} {game.lovers.includes(p.id) ? '💘' : ''} {p.doused ? '🛢️' : ''} {p.infected ? '🩸' : ''}
                            </p>
                            <p className={`text-xs ${role.color}`}>{role.name}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => { setDashboardOpen(false); setSimulatedPlayerId(p.id); }}
                            title="Giả lập điện thoại người này"
                            className="p-1.5 rounded-lg bg-purple-900/60 text-purple-200 hover:text-amber-300"
                          >
                            <Smartphone className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleManualToggleAlive(p.id)}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border ${p.alive ? 'bg-red-950/60 border-red-500/40 text-red-300' : 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'}`}
                          >
                            {p.alive ? 'Loại' : 'Hồi sinh'}
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {dashboardTab === 'logs' && [...game.logs].reverse().map((l, i) => (
                    <div key={i} className="p-3 rounded-xl bg-slate-950/70 border border-purple-500/20 text-xs text-slate-200">
                      <span className="font-bold text-amber-400 mr-2">[{l.type === 'night' ? `Đêm ${l.round}` : `Ngày ${l.round}`}]</span>
                      {l.text}
                    </div>
                  ))}

                  {dashboardTab === 'tools' && (
                    <div className="space-y-3">
                      <button
                        disabled={history.length === 0}
                        onClick={handleUndo}
                        className="w-full p-3.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 font-bold text-sm disabled:opacity-40 flex items-center justify-center gap-2"
                      >
                        <Undo2 className="w-4 h-4" /> Quay lại bước trước ({history.length})
                      </button>
                      <button
                        onClick={() => setConfirmModal({
                          title: 'Hủy ván & Về Sảnh Chờ?',
                          message: 'Toàn bộ người chơi sẽ quay lại sảnh chờ để chia vai ván mới.',
                          onConfirm: () => { setConfirmModal(null); handleBackToLobby(); },
                        })}
                        className="w-full p-3.5 rounded-xl bg-red-950/70 border border-red-500/50 text-red-300 font-bold text-sm flex items-center justify-center gap-2"
                      >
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

      {/* CONFIRMATION MODAL */}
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
