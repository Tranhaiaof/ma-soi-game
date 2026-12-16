import React, {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
} from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  onSnapshot,
  updateDoc,
} from 'firebase/firestore';
import {
  Moon,
  Sun,
  Volume2,
  VolumeX,
  Mic,
  MicOff,
  Shield,
  Eye,
  Skull,
  Heart,
  Sparkles,
  Users,
  Plus,
  Minus,
  Trash2,
  Play,
  Pause,
  RotateCcw,
  ChevronRight,
  Lock,
  Unlock,
  AlertTriangle,
  Check,
  X,
  Settings,
  History,
  Award,
  Crosshair,
  Flame,
  Crown,
  FastForward,
  Undo2,
  RefreshCw,
  EyeOff,
  Gavel,
  Timer,
  ShieldAlert,
  Zap,
  QrCode,
  Smartphone,
  Copy,
  Share2,
  Wifi,
  WifiOff,
  LogIn,
  ArrowLeft,
  Fingerprint,
} from 'lucide-react';

// ============================================================================
// 1. FIREBASE INITIALIZATION (MANDATORY PATTERN)
// ============================================================================

const firebaseConfig = {
  apiKey: 'AIzaSyAo8MoF6mfVSDOypxXmES-Pf1KpqJoEXAU',
  authDomain: 'werewolf-6868.firebaseapp.com',
  projectId: 'werewolf-6868',
  storageBucket: 'werewolf-6868.firebasestorage.app',
  messagingSenderId: '414187916989',
  appId: '1:414187916989:web:35d17b4ecc6bad0ad031d4',
};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';

const LOCAL_SESSION_PREFIX = 'masoi_session_';

// ============================================================================
// 2. PURE INTERNAL QR CODE SVG GENERATOR (ZERO EXTERNAL API DEPENDENCY)
// ============================================================================
// Implements standard Byte-mode QR Code encoding (Versions 1-6, ECC Level L)
// with Reed-Solomon GF(256) error correction & optimal penalty masking.

const QR_GF_EXP = new Uint8Array(512);
const QR_GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    QR_GF_EXP[i] = x;
    QR_GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    QR_GF_EXP[i] = QR_GF_EXP[i - 255];
  }
})();

function qrGfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return QR_GF_EXP[QR_GF_LOG[a] + QR_GF_LOG[b]];
}

function qrRsGenPoly(degree) {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= qrGfMul(poly[j], QR_GF_EXP[i]);
    }
    poly = next;
  }
  return poly;
}

function qrRsEncode(data, ecCount) {
  const gen = qrRsGenPoly(ecCount);
  const res = new Uint8Array(ecCount);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ res[0];
    res.copyWithin(0, 1);
    res[ecCount - 1] = 0;
    for (let j = 0; j < ecCount; j++) {
      res[j] ^= qrGfMul(gen[j + 1], factor);
    }
  }
  return res;
}

// Versions 1..8, ECC Level L: [totalCodewords, ecCodewordsPerBlock, numBlocks, alignCenter]
const QR_V_SPECS = [
  null,
  { total: 26, ec: 7, blocks: 1, align: [] },
  { total: 44, ec: 10, blocks: 1, align: [6, 18] },
  { total: 70, ec: 15, blocks: 1, align: [6, 22] },
  { total: 100, ec: 20, blocks: 1, align: [6, 26] },
  { total: 134, ec: 26, blocks: 1, align: [6, 30] },
  { total: 172, ec: 18, blocks: 2, align: [6, 34] },
  { total: 196, ec: 20, blocks: 2, align: [6, 22, 38] },
  { total: 242, ec: 24, blocks: 2, align: [6, 24, 42] },
];

// Precomputed 15-bit format info for ECC L (01) and masks 0..7
const QR_FORMAT_L = [
  0x77c4, 0x72f3, 0x7daa, 0x789d, 0x662f, 0x6318, 0x6c41, 0x6976,
];

function encodeQrMatrix(text) {
  const bytes = new TextEncoder().encode(text);
  let version = 1;
  for (let v = 1; v < QR_V_SPECS.length; v++) {
    const dataCap =
      QR_V_SPECS[v].total - QR_V_SPECS[v].ec * QR_V_SPECS[v].blocks;
    const headerBytes = v <= 9 ? 2 : 3;
    if (bytes.length + headerBytes <= dataCap) {
      version = v;
      break;
    }
    if (v === QR_V_SPECS.length - 1) version = v;
  }

  const spec = QR_V_SPECS[version];
  const dataCap = spec.total - spec.ec * spec.blocks;
  const maxBytes = dataCap - 2;
  const payload = bytes.slice(0, maxBytes);

  // Build bit buffer
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(payload.length, 8);
  for (let i = 0; i < payload.length; i++) pushBits(payload[i], 8);
  pushBits(0, Math.min(4, dataCap * 8 - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);

  const dataWords = new Uint8Array(dataCap);
  for (let i = 0; i < bits.length / 8; i++) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i * 8 + j];
    dataWords[i] = b;
  }
  const pads = [0xec, 0x11];
  for (let i = bits.length / 8, p = 0; i < dataCap; i++, p++) {
    dataWords[i] = pads[p % 2];
  }

  // Split blocks & compute RS ECC
  const blockSize = Math.floor(dataCap / spec.blocks);
  const extraBlocks = dataCap % spec.blocks;
  const dataBlocks = [];
  const ecBlocks = [];
  let offset = 0;
  for (let b = 0; b < spec.blocks; b++) {
    const len = blockSize + (b >= spec.blocks - extraBlocks ? 1 : 0);
    const slice = dataWords.slice(offset, offset + len);
    offset += len;
    dataBlocks.push(slice);
    ecBlocks.push(qrRsEncode(slice, spec.ec));
  }

  const finalCodewords = [];
  const maxDataLen = blockSize + (extraBlocks > 0 ? 1 : 0);
  for (let i = 0; i < maxDataLen; i++) {
    for (let b = 0; b < spec.blocks; b++) {
      if (i < dataBlocks[b].length) finalCodewords.push(dataBlocks[b][i]);
    }
  }
  for (let i = 0; i < spec.ec; i++) {
    for (let b = 0; b < spec.blocks; b++) {
      finalCodewords.push(ecBlocks[b][i]);
    }
  }

  const size = version * 4 + 17;
  const grid = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
  const reserved = Array.from({ length: size }, () => new Uint8Array(size));

  const setModule = (r, c, dark, isRes = true) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      grid[r][c] = dark ? 1 : 0;
      if (isRes) reserved[r][c] = 1;
    }
  };

  // Finder patterns + separators
  const placeFinder = (r0, c0) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const inInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        const onBorder = r === 0 || r === 6 || c === 0 || c === 6;
        setModule(r0 + r, c0 + c, inOuter && (onBorder || inInner), true);
      }
    }
  };
  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Alignment patterns
  if (spec.align.length > 0) {
    for (const r of spec.align) {
      for (const c of spec.align) {
        if (reserved[r][c]) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
            setModule(r + dr, c + dc, dark, true);
          }
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    if (!reserved[6][i]) setModule(6, i, i % 2 === 0, true);
    if (!reserved[i][6]) setModule(i, 6, i % 2 === 0, true);
  }

  // Dark module & reserve format info
  setModule(size - 8, 8, true, true);
  for (let i = 0; i < 9; i++) {
    if (!reserved[8][i]) reserved[8][i] = 1;
    if (!reserved[i][8]) reserved[i][8] = 1;
  }
  for (let i = 0; i < 8; i++) {
    reserved[8][size - 1 - i] = 1;
    reserved[size - 1 - i][8] = 1;
  }
  if (version >= 7) {
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 3; j++) {
        reserved[i][size - 11 + j] = 1;
        reserved[size - 11 + j][i] = 1;
      }
    }
  }

  // Zigzag data placement
  const allBits = [];
  for (const cw of finalCodewords) {
    for (let b = 7; b >= 0; b--) allBits.push((cw >>> b) & 1);
  }

  let bitIdx = 0;
  let upward = true;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let dx = 0; dx < 2; dx++) {
        const c = right - dx;
        if (!reserved[r][c]) {
          grid[r][c] = bitIdx < allBits.length ? allBits[bitIdx++] : 0;
        }
      }
    }
    upward = !upward;
  }

  // Evaluate 8 masks & pick lowest penalty
  let bestMask = 0;
  let bestPenalty = Infinity;
  let bestGrid = null;

  const maskFns = [
    (r, c) => (r + c) % 2 === 0,
    (r) => r % 2 === 0,
    (_, c) => c % 3 === 0,
    (r, c) => (r + c) % 3 === 0,
    (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
    (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
    (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
    (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
  ];

  for (let m = 0; m < 8; m++) {
    const candidate = grid.map((row, r) =>
      row.map((val, c) =>
        reserved[r][c] ? val : val ^ (maskFns[m](r, c) ? 1 : 0)
      )
    );

    // Apply format bits
    const fmt = QR_FORMAT_L[m];
    for (let i = 0; i < 6; i++) candidate[8][i] = (fmt >>> (14 - i)) & 1;
    candidate[8][7] = (fmt >>> 8) & 1;
    candidate[8][8] = (fmt >>> 7) & 1;
    candidate[7][8] = (fmt >>> 6) & 1;
    for (let i = 0; i < 6; i++) candidate[5 - i][8] = (fmt >>> (5 - i)) & 1;

    for (let i = 0; i < 8; i++)
      candidate[size - 1 - i][8] = (fmt >>> (14 - i)) & 1;
    for (let i = 0; i < 8; i++)
      candidate[8][size - 8 + i] = (fmt >>> (7 - i)) & 1;

    // Simple penalty score (runs + balance)
    let penalty = 0;
    let darkCount = 0;
    for (let r = 0; r < size; r++) {
      let run = 1;
      for (let c = 0; c < size; c++) {
        darkCount += candidate[r][c];
        if (c > 0 && candidate[r][c] === candidate[r][c - 1]) {
          run++;
          if (run === 5) penalty += 3;
          else if (run > 5) penalty += 1;
        } else {
          run = 1;
        }
      }
    }
    const pct = Math.abs((darkCount * 100) / (size * size) - 50);
    penalty += Math.floor(pct / 5) * 10;

    if (penalty < bestPenalty) {
      bestPenalty = penalty;
      bestMask = m;
      bestGrid = candidate;
    }
  }

  return bestGrid;
}

function QrCodeSvg({ value, size = 192 }) {
  const matrix = useMemo(() => encodeQrMatrix(value), [value]);
  const dim = matrix.length;
  const quiet = 2;
  const total = dim + quiet * 2;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${total} ${total}`}
      shapeRendering="crispEdges"
      className="rounded-xl bg-white p-2 shadow-inner"
      aria-label="Mã QR tham gia phòng"
    >
      <rect x="0" y="0" width={total} height={total} fill="#ffffff" />
      {matrix.map((row, r) =>
        row.map((cell, c) =>
          cell === 1 ? (
            <rect
              key={`${r}-${c}`}
              x={c + quiet}
              y={r + quiet}
              width="1"
              height="1"
              fill="#090710"
            />
          ) : null
        )
      )}
    </svg>
  );
}

// ============================================================================
// 3. CONSTANTS, FACTIONS & ALL ROLES (INCLUDING THIRD PARTY)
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
    shortDesc:
      'Không có kỹ năng ban đêm. Dùng suy luận và phiếu bầu để diệt Sói.',
    fullDesc:
      'Bạn là người dân lương thiện của ngôi làng. Ban đêm hãy ngủ yên, ban ngày hãy quan sát, tranh luận và bỏ phiếu treo cổ Ma Sói cùng các mối nguy hiểm.',
  },
  seer: {
    id: 'seer',
    name: 'Tiên tri',
    faction: FACTIONS.VILLAGER,
    icon: '🔮',
    color: 'text-sky-300',
    bg: 'bg-sky-950/50 border-sky-500/50',
    shortDesc: 'Mỗi đêm soi 1 người để biết phe hoặc vai trò chính xác của họ.',
    fullDesc:
      'Mỗi đêm bạn được thức dậy chọn 1 người chơi để soi thấu bản chất của họ.',
  },
  guard: {
    id: 'guard',
    name: 'Bảo vệ',
    faction: FACTIONS.VILLAGER,
    icon: '🛡️',
    color: 'text-cyan-300',
    bg: 'bg-cyan-950/50 border-cyan-500/50',
    shortDesc:
      'Mỗi đêm bảo vệ 1 người khỏi Sói & Sát thủ. Không bảo vệ 1 người 2 đêm liên tiếp.',
    fullDesc:
      'Mỗi đêm bạn chọn 1 người để che chở (có thể tự bảo vệ mình), nhưng không được chọn cùng một người trong hai đêm liên tiếp.',
  },
  witch: {
    id: 'witch',
    name: 'Phù thủy',
    faction: FACTIONS.VILLAGER,
    icon: '🧪',
    color: 'text-teal-300',
    bg: 'bg-teal-950/50 border-teal-500/50',
    shortDesc: 'Có 1 bình cứu và 1 bình độc, mỗi loại chỉ dùng 1 lần cả ván.',
    fullDesc:
      'Bạn sở hữu 1 bình thuốc hồi sinh để cứu nạn nhân bị Sói cắn trong đêm và 1 bình thuốc độc để kết liễu bất kỳ ai.',
  },
  hunter: {
    id: 'hunter',
    name: 'Thợ săn',
    faction: FACTIONS.VILLAGER,
    icon: '🏹',
    color: 'text-amber-300',
    bg: 'bg-amber-950/40 border-amber-500/50',
    shortDesc:
      'Khi chết ban sáng hoặc bị treo cổ, được bắn kéo theo 1 người còn sống.',
    fullDesc:
      'Nếu bạn bị giết trong đêm (báo vào buổi sáng) hoặc bị treo cổ ban ngày, bạn lập tức có quyền giương súng bắn chết 1 người chơi khác.',
  },
  cupid: {
    id: 'cupid',
    name: 'Cupid',
    faction: FACTIONS.VILLAGER,
    icon: '💘',
    color: 'text-pink-300',
    bg: 'bg-pink-950/50 border-pink-500/50',
    shortDesc:
      'Đêm đầu tiên ghép đôi 2 người yêu nhau. 1 người chết, người kia chết theo.',
    fullDesc:
      'Đêm đầu tiên bạn bắn mũi tên se duyên 2 người bất kỳ. Nếu một trong hai người chết, người còn lại lập tức chết theo. Nếu ghép trúng 2 người khác phe, họ thành Phe Thứ Ba!',
  },
  elder: {
    id: 'elder',
    name: 'Già làng',
    faction: FACTIONS.VILLAGER,
    icon: '🧙‍♂️',
    color: 'text-yellow-300',
    bg: 'bg-yellow-950/40 border-yellow-500/50',
    shortDesc:
      'Chịu được 1 lần Ma Sói cắn đầu tiên. Cẩn thận nếu bị Dân treo cổ!',
    fullDesc:
      'Bạn sống sót qua lần bị Ma Sói cắn đầu tiên. Tuy nhiên, nếu bị chính Dân làng treo cổ hoặc Phù thủy đầu độc, cả làng sẽ mất hết kỹ năng đặc biệt (nếu luật bật).',
  },
  little_girl: {
    id: 'little_girl',
    name: 'Cô bé',
    faction: FACTIONS.VILLAGER,
    icon: '👧',
    color: 'text-rose-200',
    bg: 'bg-rose-950/40 border-rose-500/40',
    shortDesc: 'Có thể lén hé mắt quan sát Ma Sói ban đêm ngoài đời thực.',
    fullDesc:
      'Khi Ma Sói thức dậy, bạn được phép hé mắt nhìn lén ngoài đời thực để nhận diện Sói, nhưng đừng để bị phát hiện!',
  },

  // --- PHE MA SÓI ---
  werewolf: {
    id: 'werewolf',
    name: 'Ma sói',
    faction: FACTIONS.WEREWOLF,
    icon: '🐺',
    color: 'text-red-400',
    bg: 'bg-red-950/50 border-red-600/60',
    shortDesc: 'Mỗi đêm cùng đồng bọn thống nhất cắn 1 nạn nhân.',
    fullDesc:
      'Bạn thuộc Phe Ma Sói. Mỗi đêm thức dậy cùng đồng bọn chọn 1 người để săn mồi, ban ngày hãy trà trộn và đánh lạc hướng dân làng.',
  },
  wolf_cub: {
    id: 'wolf_cub',
    name: 'Sói con',
    faction: FACTIONS.WEREWOLF,
    icon: '🐾',
    color: 'text-red-300',
    bg: 'bg-red-950/50 border-red-500/60',
    shortDesc:
      'Thuộc phe Sói. Nếu Sói con chết, đêm tiếp theo bầy Sói được cắn 2 người.',
    fullDesc:
      'Nếu bạn bị giết (ban ngày hoặc ban đêm), cơn thịnh nộ của cả đàn sẽ giúp bầy Sói cắn 2 nạn nhân vào đêm kế tiếp.',
  },
  cursed_wolf: {
    id: 'cursed_wolf',
    name: 'Sói Nguyền',
    faction: FACTIONS.WEREWOLF,
    icon: '🩸🐺',
    color: 'text-rose-400',
    bg: 'bg-rose-950/60 border-red-500/70',
    shortDesc:
      '1 lần duy nhất cả ván, biến nạn nhân bị Sói cắn thành Ma Sói thay vì giết.',
    fullDesc:
      'Một lần duy nhất trong ván đấu, bạn có thể nguyền rủa nạn nhân bị Sói cắn đêm đó để kéo họ gia nhập Phe Ma Sói.',
  },

  // --- PHE THỨ BA (TRUNG LẬP / ĐỘC LẬP) ---
  jester: {
    id: 'jester',
    name: 'Thằng Ngố (Chán Đời)',
    faction: FACTIONS.THIRD_PARTY,
    icon: '🃏',
    color: 'text-purple-300',
    bg: 'bg-purple-950/60 border-purple-400/60',
    shortDesc:
      'Phe Thứ Ba: Thắng ngay lập tức nếu lừa được dân làng treo cổ mình ban ngày!',
    fullDesc:
      'Bạn chán ghét cuộc sống này! Mục tiêu duy nhất của bạn là diễn thật khéo để dân làng bỏ phiếu TREO CỔ bạn vào ban ngày. Nếu chết ban đêm, bạn sẽ thua.',
  },
  arsonist: {
    id: 'arsonist',
    name: 'Kẻ Đốt Đền',
    faction: FACTIONS.THIRD_PARTY,
    icon: '🔥',
    color: 'text-orange-400',
    bg: 'bg-orange-950/60 border-orange-500/60',
    shortDesc:
      'Phe Thứ Ba: Đêm chọn Tẩm xăng 1 nhà hoặc Châm lửa thiêu rụi tất cả nhà đã tẩm xăng.',
    fullDesc:
      'Mỗi đêm bạn chọn Tẩm xăng vào nhà 1 người chơi (bí mật) hoặc Châm lửa kích nổ toàn bộ những người đã bị tẩm xăng (xuyên qua Bảo vệ). Thắng khi sống sót cuối cùng.',
  },
  serial_killer: {
    id: 'serial_killer',
    name: 'Sát Thủ Bóng Đêm',
    faction: FACTIONS.THIRD_PARTY,
    icon: '🗡️',
    color: 'text-fuchsia-300',
    bg: 'bg-fuchsia-950/60 border-fuchsia-500/60',
    shortDesc:
      'Phe Thứ Ba: Mỗi đêm thức dậy ám sát riêng 1 người. Miễn nhiễm Sói cắn & phản đòn.',
    fullDesc:
      'Bạn hành động đơn độc trong bóng tối. Mỗi đêm bạn hạ sát 1 người chơi. Tiên tri soi bạn ra không phải Sói; nếu Sói cắn bạn sẽ bị phản đòn. Thắng khi sống sót cuối cùng.',
  },
  doppelganger: {
    id: 'doppelganger',
    name: 'Kẻ Nhân Bản',
    faction: FACTIONS.THIRD_PARTY,
    icon: '🎭',
    color: 'text-violet-300',
    bg: 'bg-violet-950/60 border-violet-400/60',
    shortDesc:
      'Phe Thứ Ba: Đêm 1 chọn 1 Bản gốc. Khi Bản gốc chết, lập tức kế thừa vai trò & phe của họ.',
    fullDesc:
      'Đêm đầu tiên bạn chọn 1 người làm Bản gốc. Ngay khoảnh khắc Bản gốc chết (ngày hoặc đêm), bạn biến thành vai trò của họ và tiếp tục chiến đấu theo phe mới.',
  },
  white_wolf: {
    id: 'white_wolf',
    name: 'Sói Trắng',
    faction: FACTIONS.THIRD_PARTY,
    icon: '🤍🐺',
    color: 'text-slate-100',
    bg: 'bg-slate-800/80 border-purple-400/60',
    shortDesc:
      'Phe Thứ Ba: Đêm lẻ săn cùng Sói, đêm chẵn được giết 1 Sói khác. Thắng khi sống sót cuối cùng.',
    fullDesc:
      'Bạn trà trộn trong bầy Sói nhưng mang dã tâm độc tôn. Vào các đêm chẵn (2, 4, 6...), bạn thức dậy riêng để có thể ám sát 1 con Sói khác. Thắng nếu là người sống sót cuối cùng.',
  },
};

const VILLAGER_ROLE_IDS = [
  'villager',
  'seer',
  'guard',
  'witch',
  'hunter',
  'cupid',
  'elder',
  'little_girl',
];
const WOLF_ROLE_IDS = ['werewolf', 'wolf_cub', 'cursed_wolf'];
const THIRD_PARTY_ROLE_IDS = [
  'jester',
  'arsonist',
  'serial_killer',
  'doppelganger',
  'white_wolf',
];

const DEFAULT_SAMPLE_PLAYERS = [
  'Minh',
  'Lan',
  'Hùng',
  'Thảo',
  'Đức',
  'Trang',
  'Khánh',
  'Linh',
];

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
      gain.gain.linearRampToValueAtTime(0.15, now + 0.5);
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
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.exponentialRampToValueAtTime(300, now + 0.06);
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
  if (
    !enabled ||
    typeof window === 'undefined' ||
    !('speechSynthesis' in window)
  )
    return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const viVoice = voices.find(
      (v) => v.lang && v.lang.toLowerCase().includes('vi')
    );
    if (viVoice) utter.voice = viVoice;
    utter.lang = 'vi-VN';
    utter.rate = 0.96;
    utter.pitch = 0.94;
    window.speechSynthesis.speak(utter);
  } catch (e) {}
}

// ============================================================================
// 5. PURE GAME LOGIC & ROOM HELPERS
// ============================================================================

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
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
    return `${window.location.origin}${window.location.pathname}?room=${roomCode}#room=${roomCode}`;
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
    villager: 0,
    seer: 1,
    guard: 1,
    witch: 0,
    hunter: 0,
    cupid: 0,
    elder: 0,
    little_girl: 0,
    werewolf: 1,
    wolf_cub: 0,
    cursed_wolf: 0,
    jester: 0,
    arsonist: 0,
    serial_killer: 0,
    doppelganger: 0,
    white_wolf: 0,
  };
  if (count <= 5) {
    r.werewolf = 1;
    r.seer = 1;
    r.guard = 1;
    r.villager = Math.max(0, count - 3);
  } else if (count === 6) {
    r.werewolf = 1;
    r.seer = 1;
    r.guard = 1;
    r.jester = 1;
    r.villager = 2;
  } else if (count === 7) {
    r.werewolf = 2;
    r.seer = 1;
    r.guard = 1;
    r.hunter = 1;
    r.jester = 1;
    r.villager = 1;
  } else if (count === 8) {
    r.werewolf = 2;
    r.seer = 1;
    r.guard = 1;
    r.witch = 1;
    r.hunter = 1;
    r.jester = 1;
    r.villager = 1;
  } else if (count === 9) {
    r.werewolf = 2;
    r.seer = 1;
    r.guard = 1;
    r.witch = 1;
    r.hunter = 1;
    r.cupid = 1;
    r.arsonist = 1;
    r.villager = 1;
  } else if (count === 10) {
    r.werewolf = 2;
    r.wolf_cub = 1;
    r.seer = 1;
    r.guard = 1;
    r.witch = 1;
    r.hunter = 1;
    r.cupid = 1;
    r.serial_killer = 1;
    r.villager = 1;
  } else {
    r.werewolf = 2;
    r.cursed_wolf = 1;
    r.white_wolf = 1;
    r.seer = 1;
    r.guard = 1;
    r.witch = 1;
    r.hunter = 1;
    r.cupid = 1;
    r.doppelganger = 1;
    r.elder = 1;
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

// White Wolf hunts with the Wolf pack at night, even though its win condition is Third Party!
function huntsWithWolves(player) {
  return (
    player.faction === FACTIONS.WEREWOLF ||
    player.role === 'white_wolf' ||
    player.infected
  );
}

function hasRoleInGame(players, roleId) {
  return players.some((p) => p.role === roleId);
}

function isRoleAlive(players, roleId) {
  return players.some((p) => p.role === roleId && p.alive);
}

function buildNightQueue(gameState) {
  const {
    nightNumber,
    players,
    rules,
    witchHealUsed,
    witchPoisonUsed,
    alphaInfectUsed,
    villagerPowersLost,
  } = gameState;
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

  if (shouldCallRole('guard')) {
    steps.push('guard');
  }

  // Wolves always wake up
  steps.push('wolves');

  // Cursed Wolf (Sói Nguyền)
  if (shouldCallRole('cursed_wolf', alphaInfectUsed)) {
    steps.push('cursed_wolf');
  }

  // White Wolf (Sói Trắng) on even nights
  if (
    nightNumber >= 2 &&
    nightNumber % 2 === 0 &&
    shouldCallRole('white_wolf')
  ) {
    steps.push('white_wolf');
  }

  // Serial Killer (Sát Thủ Bóng Đêm)
  if (shouldCallRole('serial_killer')) {
    steps.push('serial_killer');
  }

  // Arsonist (Kẻ Đốt Đền)
  if (shouldCallRole('arsonist')) {
    steps.push('arsonist');
  }

  // Seer (Tiên Tri)
  if (shouldCallRole('seer')) {
    steps.push('seer');
  }

  // Witch (Phù Thủy)
  const witchExhausted = witchHealUsed && witchPoisonUsed;
  if (shouldCallRole('witch', witchExhausted)) {
    steps.push('witch');
  }

  steps.push('night_outro');
  return steps;
}

/**
 * Resolves deaths + Lover chains + Wolf Cub rage + Hunter shots + Doppelganger inheritance!
 */
function resolveDeathsWithChains(
  players,
  initialDeaths,
  lovers,
  rules,
  doppelgangerTargetId
) {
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

    if (target.role === 'wolf_cub' && rules.wolfCubDoubleBite) {
      triggeredWolfCub = true;
    }
    if (target.role === 'hunter') {
      triggeredHunters.push(target.id);
    }

    // Doppelganger inheritance check!
    if (doppelgangerTargetId && target.id === doppelgangerTargetId) {
      const doppel = updatedPlayers.find(
        (p) => p.role === 'doppelganger' && p.alive
      );
      if (doppel) {
        const inheritedMeta = ROLES[target.role];
        doppel.role = target.role;
        doppel.faction = target.infected
          ? FACTIONS.WEREWOLF
          : inheritedMeta.faction;
        doppel.infected = target.infected;
        if (target.role === 'elder' && rules.elderShield) {
          doppel.elderShieldIntact = true;
        }
        inheritanceEvents.push(
          `🎭 Kẻ Nhân Bản ${doppel.name} đã kế thừa vai trò ${inheritedMeta.name} từ ${target.name}!`
        );
      }
    }

    // Lover chain check
    if (lovers && lovers.length === 2 && lovers.includes(target.id)) {
      const partnerId = lovers.find((id) => id !== target.id);
      const partner = updatedPlayers.find((p) => p.id === partnerId);
      if (partner && partner.alive && !deadSet.has(partner.id)) {
        queue.push({
          id: partner.id,
          reason: `Chết theo người yêu (${target.name})`,
        });
      }
    }
  }

  return {
    updatedPlayers,
    finalDeaths,
    triggeredWolfCub,
    triggeredHunters,
    inheritanceEvents,
  };
}

/**
 * Checks Victory Conditions for Villagers, Werewolves, and all Third-Party factions.
 */
function checkVictoryCondition(players, lovers, rules, lynchedJester = null) {
  // 1. Jester instant win on daytime lynch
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
      description:
        'Không còn ai sống sót sau biến cố kinh hoàng. Ngôi làng chìm vào cõi vĩnh hằng.',
      accent: 'from-slate-600 to-slate-800',
    };
  }

  // 2. Mixed Lovers Solo Win (Last 2 alive and from opposing factions)
  if (
    rules.mixedLoversSoloWin &&
    lovers &&
    lovers.length === 2 &&
    alivePlayers.length === 2
  ) {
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
  const aliveSerialKillers = alivePlayers.filter(
    (p) => p.role === 'serial_killer'
  );
  const aliveWhiteWolves = alivePlayers.filter((p) => p.role === 'white_wolf');
  const aliveVillagers = alivePlayers.filter(
    (p) => p.faction === FACTIONS.VILLAGER && !p.infected
  );

  // 3. Solo Killers / Arsonist / White Wolf Last Standing (or 1v1 against non-killer)
  if (alivePlayers.length <= 2) {
    if (
      aliveArsonists.length === 1 &&
      aliveSerialKillers.length === 0 &&
      alivePackWolves.length === 0
    ) {
      return {
        winner: 'arsonist',
        title: 'KẺ ĐỐT ĐỀN CHIẾN THẮNG!',
        description: `${aliveArsonists[0].name} đã biến toàn bộ ngôi làng thành tro tàn và sống sót cuối cùng!`,
        accent: 'from-orange-600 to-red-900',
      };
    }
    if (
      aliveSerialKillers.length === 1 &&
      aliveArsonists.length === 0 &&
      alivePackWolves.length === 0
    ) {
      return {
        winner: 'serial_killer',
        title: 'SÁT THỦ BÓNG ĐÊM CHIẾN THẮNG!',
        description: `${aliveSerialKillers[0].name} đã hạ gục mọi đối thủ trong bóng tối và thống trị ngôi làng!`,
        accent: 'from-fuchsia-700 to-purple-950',
      };
    }
    if (
      aliveWhiteWolves.length === 1 &&
      alivePackWolves.length === 1 &&
      aliveArsonists.length === 0 &&
      aliveSerialKillers.length === 0
    ) {
      return {
        winner: 'white_wolf',
        title: 'SÓI TRẮNG CHIẾN THẮNG!',
        description: `${aliveWhiteWolves[0].name} (Sói Trắng) đã phản bội cả bầy Sói lẫn dân làng để độc chiếm ngôi làng!`,
        accent: 'from-slate-300 to-slate-600',
      };
    }
  }

  // 4. Villagers Win: All Werewolves, Arsonists & Serial Killers are eliminated
  if (
    alivePackWolves.length === 0 &&
    aliveArsonists.length === 0 &&
    aliveSerialKillers.length === 0
  ) {
    return {
      winner: 'villager',
      title: 'PHE DÂN LÀNG CHIẾN THẮNG!',
      description:
        'Toàn bộ Ma Sói và các mối hiểm họa Phe Thứ Ba đã bị tiêu diệt. Ánh bình minh trở lại!',
      accent: 'from-emerald-600 to-teal-800',
    };
  }

  // 5. Werewolves Win: Pack wolves >= all non-pack alive, AND no active Serial Killer / Arsonist / White Wolf betrayal threat
  if (
    alivePackWolves.length > 0 &&
    aliveWhiteWolves.length === 0 &&
    aliveArsonists.length === 0 &&
    aliveSerialKillers.length === 0 &&
    alivePackWolves.length >=
      aliveVillagers.length +
        alivePlayers.filter((p) => p.faction === FACTIONS.THIRD_PARTY).length
  ) {
    return {
      winner: 'werewolf',
      title: 'PHE MA SÓI CHIẾN THẮNG!',
      description:
        'Số lượng Ma Sói đã áp đảo hoàn toàn dân làng. Bóng tối bao trùm ngôi làng!',
      accent: 'from-red-700 to-rose-950',
    };
  }

  return null;
}

// ============================================================================
// 6. MAIN APPLICATION COMPONENT (MULTI-DEVICE ROOM + HOST + PLAYER CLIENT)
// ============================================================================

export default function App() {
  // Firebase Auth User
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  // Entry Mode: 'landing' | 'host' | 'player'
  const [clientMode, setClientMode] = useState(() =>
    getInitialRoomCodeFromUrl() ? 'player' : 'landing'
  );
  const [roomCode, setRoomCode] = useState(
    () => getInitialRoomCodeFromUrl() || ''
  );
  const [joinInputCode, setJoinInputCode] = useState(
    () => getInitialRoomCodeFromUrl() || ''
  );
  const [joinInputName, setJoinInputName] = useState('');
  const [joinError, setJoinError] = useState('');

  // Room Firestore Synced Document
  const [roomData, setRoomData] = useState(null);
  const [syncStatus, setSyncStatus] = useState('idle'); // 'idle' | 'syncing' | 'connected' | 'error'

  // Current Player Identity when in 'player' mode (or Host simulating a player)
  const [myPlayerId, setMyPlayerId] = useState(null);
  const [simulatedPlayerId, setSimulatedPlayerId] = useState(null);

  // Audio & Moderator Settings
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [autoVoice, setAutoVoice] = useState(true);
  const [autoModerator, setAutoModerator] = useState(false);

  // Host Setup Local State (synced to roomData.lobby)
  const [offlinePlayerName, setOfflinePlayerName] = useState('');
  const [roleCounts, setRoleCounts] = useState(() => suggestRolesForCount(6));
  const [rules, setRules] = useState(DEFAULT_RULES);
  const [setupError, setSetupError] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);

  // Host Undo History Stack
  const [history, setHistory] = useState([]);

  // Host Dashboard & Modals
  const [dashboardOpen, setDashboardOpen] = useState(false);
  const [dashboardUnlocked, setDashboardUnlocked] = useState(false);
  const [dashboardTab, setDashboardTab] = useState('players');
  const [confirmModal, setConfirmModal] = useState(null);

  // Night Step Local Selection State (Host)
  const [selectedTargets, setSelectedTargets] = useState([]);
  const [seerResult, setSeerResult] = useState(null);
  const [witchUseHeal, setWitchUseHeal] = useState(false);
  const [witchPoisonTarget, setWitchPoisonTarget] = useState(null);
  const [arsonistMode, setArsonistMode] = useState('douse'); // 'douse' | 'ignite'
  const [showWolfRoster, setShowWolfRoster] = useState(false);
  const [bluffCountdown, setBluffCountdown] = useState(0);

  // Day Discussion Timer
  const [timerSeconds, setTimerSeconds] = useState(180);
  const [timerRunning, setTimerRunning] = useState(false);

  // Voting State (Host)
  const [voteMode, setVoteMode] = useState('public');
  const [votesMap, setVotesMap] = useState({});
  const [secretVoterIdx, setSecretVoterIdx] = useState(0);
  const [secretVoterUnlocked, setSecretVoterUnlocked] = useState(false);
  const [runoffCandidates, setRunoffCandidates] = useState(null);

  // Endgame Tab
  const [endgameTab, setEndgameTab] = useState('roles');

  // Player Client Local UI State
  const [holdingCard, setHoldingCard] = useState(false);
  const [playerNightPick, setPlayerNightPick] = useState([]);
  const [playerArsonMode, setPlayerArsonMode] = useState('douse');
  const [playerWitchHeal, setPlayerWitchHeal] = useState(false);
  const [playerWitchPoison, setPlayerWitchPoison] = useState(null);
  const [playerSeerPeeked, setPlayerSeerPeeked] = useState(false);

  // Sync SoundEngine flag
  useEffect(() => {
    soundEngine.enabled = soundEnabled;
  }, [soundEnabled]);

  // --------------------------------------------------------------------------
  // STEP A: FIREBASE AUTHENTICATION FIRST (RULE 3)
  // --------------------------------------------------------------------------
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (
          typeof __initial_auth_token !== 'undefined' &&
          __initial_auth_token
        ) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (e) {
        console.error('Auth error:', e);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // --------------------------------------------------------------------------
  // STEP B: FIRESTORE REALTIME LISTENER FOR ACTIVE ROOM (RULE 1 & RULE 3)
  // --------------------------------------------------------------------------
  useEffect(() => {
    if (!user || !roomCode) return;
    setSyncStatus('syncing');

    const roomRef = doc(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      'rooms',
      roomCode
    );
    const unsubscribe = onSnapshot(
      roomRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setRoomData(data);
          setSyncStatus('connected');

          // Auto-restore player session if stored locally
          if (clientMode === 'player' && !myPlayerId) {
            try {
              const savedPid = localStorage.getItem(
                `${LOCAL_SESSION_PREFIX}${roomCode}`
              );
              if (
                savedPid &&
                data.lobbyPlayers?.some((lp) => lp.id === savedPid)
              ) {
                setMyPlayerId(savedPid);
              }
            } catch (e) {}
          }
        } else {
          setRoomData(null);
          setSyncStatus('error');
        }
      },
      (err) => {
        console.error('Firestore room snapshot error:', err);
        setSyncStatus('error');
      }
    );

    return () => unsubscribe();
  }, [user, roomCode, clientMode, myPlayerId]);

  // Helper to update room document in Firestore
  const writeRoomPatch = useCallback(
    async (patch) => {
      if (!user || !roomCode) return;
      try {
        const roomRef = doc(
          db,
          'artifacts',
          appId,
          'public',
          'data',
          'rooms',
          roomCode
        );
        await updateDoc(roomRef, {
          ...patch,
          updatedAt: Date.now(),
        });
      } catch (e) {
        console.error('Failed to update room:', e);
      }
    },
    [user, roomCode]
  );

  // ==========================================================================
  // HOST ROOM CREATION & LOBBY MANAGEMENT
  // ==========================================================================

  const handleCreateHostRoom = async () => {
    if (!user) return;
    soundEngine.playClick();
    const code = generateRoomCode();
    const initialLobby = [
      {
        id: 'lp_host_1',
        name: 'Người chơi 1',
        isRemote: false,
        joinedAt: Date.now(),
      },
      {
        id: 'lp_host_2',
        name: 'Người chơi 2',
        isRemote: false,
        joinedAt: Date.now() + 1,
      },
      {
        id: 'lp_host_3',
        name: 'Người chơi 3',
        isRemote: false,
        joinedAt: Date.now() + 2,
      },
      {
        id: 'lp_host_4',
        name: 'Người chơi 4',
        isRemote: false,
        joinedAt: Date.now() + 3,
      },
      {
        id: 'lp_host_5',
        name: 'Người chơi 5',
        isRemote: false,
        joinedAt: Date.now() + 4,
      },
      {
        id: 'lp_host_6',
        name: 'Người chơi 6',
        isRemote: false,
        joinedAt: Date.now() + 5,
      },
    ];
    const suggested = suggestRolesForCount(initialLobby.length);
    setRoleCounts(suggested);

    const newRoom = {
      roomCode: code,
      hostUid: user.uid,
      status: 'lobby', // 'lobby' | 'playing'
      lobbyPlayers: initialLobby,
      game: null,
      remoteNightInputs: {}, // { stepKey: { playerId, targets, extra, updatedAt } }
      remoteVotes: {}, // { voterId: targetId }
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    try {
      const roomRef = doc(
        db,
        'artifacts',
        appId,
        'public',
        'data',
        'rooms',
        code
      );
      await setDoc(roomRef, newRoom);
      setRoomCode(code);
      setRoomData(newRoom);
      setClientMode('host');
      setSetupError('');
    } catch (e) {
      console.error('Error creating room:', e);
    }
  };

  const handleRegenerateRoomCode = async () => {
    if (!user || !roomData) return;
    soundEngine.playClick();
    const newCode = generateRoomCode();
    const clonedRoom = {
      ...roomData,
      roomCode: newCode,
      updatedAt: Date.now(),
    };
    const roomRef = doc(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      'rooms',
      newCode
    );
    await setDoc(roomRef, clonedRoom);
    setRoomCode(newCode);
    setRoomData(clonedRoom);
  };

  const handleLoadSampleLobby = async () => {
    if (!roomData) return;
    soundEngine.playClick();
    const sample = DEFAULT_SAMPLE_PLAYERS.map((name, idx) => ({
      id: `lp_sample_${idx + 1}`,
      name,
      isRemote: false,
      joinedAt: Date.now() + idx,
    }));
    setRoleCounts(suggestRolesForCount(sample.length));
    setSetupError('');
    await writeRoomPatch({ lobbyPlayers: sample });
  };

  const handleAddOfflinePlayer = async () => {
    if (!roomData) return;
    const trimmed = offlinePlayerName.trim();
    if (!trimmed) return;
    const list = roomData.lobbyPlayers || [];
    if (list.length >= 18) {
      setSetupError('Tối đa 18 người chơi trong một phòng.');
      return;
    }
    const nextList = [
      ...list,
      {
        id: `lp_${Date.now()}_${Math.floor(Math.random() * 999)}`,
        name: trimmed,
        isRemote: false,
        joinedAt: Date.now(),
      },
    ];
    setOfflinePlayerName('');
    setSetupError('');
    soundEngine.playClick();
    await writeRoomPatch({ lobbyPlayers: nextList });
  };

  const handleRemoveLobbyPlayer = async (id) => {
    if (!roomData) return;
    const nextList = (roomData.lobbyPlayers || []).filter((p) => p.id !== id);
    soundEngine.playClick();
    await writeRoomPatch({ lobbyPlayers: nextList });
  };

  const handleRenameLobbyPlayer = async (id, newName) => {
    if (!roomData) return;
    const nextList = (roomData.lobbyPlayers || []).map((p) =>
      p.id === id ? { ...p, name: newName } : p
    );
    await writeRoomPatch({ lobbyPlayers: nextList });
  };

  // ==========================================================================
  // PLAYER JOIN ROOM HANDLER
  // ==========================================================================

  const handlePlayerJoinRoom = async () => {
    if (!user) return;
    const cleanCode = joinInputCode.trim().toUpperCase();
    const cleanName = joinInputName.trim();
    if (!cleanCode) {
      setJoinError('Vui lòng nhập mã phòng 6 ký tự.');
      return;
    }
    if (!cleanName) {
      setJoinError('Vui lòng nhập tên của bạn.');
      return;
    }
    setJoinError('');
    soundEngine.playClick();

    // Activate room listener first if code changed
    if (cleanCode !== roomCode) {
      setRoomCode(cleanCode);
    }

    // Fetch current room snapshot directly via one-time listener or existing roomData
    const roomRef = doc(
      db,
      'artifacts',
      appId,
      'public',
      'data',
      'rooms',
      cleanCode
    );
    const unsub = onSnapshot(
      roomRef,
      async (snap) => {
        unsub();
        if (!snap.exists()) {
          setJoinError(
            `Không tìm thấy phòng có mã "${cleanCode}". Hãy kiểm tra lại mã QR.`
          );
          return;
        }
        const data = snap.data();
        const existingList = data.lobbyPlayers || [];

        // Check if same name already exists in lobby to reconnect seamlessly
        const existingByName = existingList.find(
          (p) => p.name.trim().toLowerCase() === cleanName.toLowerCase()
        );

        let assignedId = existingByName?.id;
        let updatedList = existingList;

        if (!assignedId) {
          if (data.status === 'playing') {
            setJoinError(
              'Ván chơi trong phòng này đã bắt đầu! Hãy nhập đúng tên bạn đã đăng ký trong phòng để kết nối lại.'
            );
            return;
          }
          if (existingList.length >= 18) {
            setJoinError('Phòng đã đạt tối đa 18 người chơi.');
            return;
          }
          assignedId = `lp_remote_${user.uid.slice(0, 6)}_${Date.now()}`;
          updatedList = [
            ...existingList,
            {
              id: assignedId,
              name: cleanName,
              isRemote: true,
              uid: user.uid,
              joinedAt: Date.now(),
            },
          ];
        } else {
          updatedList = existingList.map((p) =>
            p.id === assignedId ? { ...p, isRemote: true, uid: user.uid } : p
          );
        }

        try {
          localStorage.setItem(
            `${LOCAL_SESSION_PREFIX}${cleanCode}`,
            assignedId
          );
        } catch (e) {}

        setMyPlayerId(assignedId);
        setClientMode('player');
        await updateDoc(roomRef, {
          lobbyPlayers: updatedList,
          updatedAt: Date.now(),
        });
      },
      () => {
        setJoinError('Lỗi kết nối máy chủ. Vui lòng thử lại.');
      }
    );
  };

  // ==========================================================================
  // GAME ENGINE UPDATES (SYNCED TO FIRESTORE)
  // ==========================================================================

  const game = roomData?.game || null;
  const lobbyPlayers = roomData?.lobbyPlayers || [];

  const totalRolesSelected = useMemo(
    () => Object.values(roleCounts).reduce((sum, n) => sum + n, 0),
    [roleCounts]
  );

  const handleRoleCountChange = (roleId, delta) => {
    const isUnique = [
      'seer',
      'guard',
      'witch',
      'hunter',
      'cupid',
      'elder',
      'little_girl',
      'wolf_cub',
      'cursed_wolf',
      'jester',
      'arsonist',
      'serial_killer',
      'doppelganger',
      'white_wolf',
    ].includes(roleId);
    setRoleCounts((prev) => {
      const current = prev[roleId] || 0;
      const max = isUnique ? 1 : 12;
      return { ...prev, [roleId]: Math.max(0, Math.min(max, current + delta)) };
    });
    setSetupError('');
    soundEngine.playClick();
  };

  const commitGameUpdate = useCallback(
    async (updater, extraRoomPatch = {}) => {
      if (!roomData?.game) return;
      const current = roomData.game;
      setHistory((h) => [...h.slice(-20), current]);
      const nextGame =
        typeof updater === 'function' ? updater(current) : updater;
      await writeRoomPatch({
        game: nextGame,
        ...extraRoomPatch,
      });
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
    await writeRoomPatch({
      game: prevSnapshot,
      remoteNightInputs: {},
      remoteVotes: {},
    });
  };

  const resetStepLocalUI = () => {
    setSelectedTargets([]);
    setSeerResult(null);
    setWitchUseHeal(false);
    setWitchPoisonTarget(null);
    setArsonistMode('douse');
    setShowWolfRoster(false);
    setBluffCountdown(0);
  };

  const handleStartGame = async () => {
    if (lobbyPlayers.length < 5) {
      setSetupError('Cần ít nhất 5 người chơi trong phòng để bắt đầu.');
      return;
    }
    if (totalRolesSelected !== lobbyPlayers.length) {
      setSetupError(
        `Tổng số vai trò (${totalRolesSelected}) phải bằng số người chơi (${lobbyPlayers.length}).`
      );
      return;
    }
    const threatCount =
      WOLF_ROLE_IDS.reduce((s, id) => s + (roleCounts[id] || 0), 0) +
      (roleCounts.arsonist || 0) +
      (roleCounts.serial_killer || 0) +
      (roleCounts.white_wolf || 0);
    if (threatCount < 1) {
      setSetupError('Cần ít nhất 1 Ma Sói hoặc sát thủ Phe Thứ Ba.');
      return;
    }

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
        roleConfirmed: false, // Track who has checked their role card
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
      logs: [],
      victory: null,
    };

    soundEngine.playWolfHowl();
    setHistory([]);
    resetStepLocalUI();
    await writeRoomPatch({
      status: 'playing',
      game: newGame,
      remoteNightInputs: {},
      remoteVotes: {},
    });
  };

  // ==========================================================================
  // NIGHT ORCHESTRATION & RESOLUTION
  // ==========================================================================

  const startNightPhase = (currentGame, nextNightNum) => {
    const updated = {
      ...currentGame,
      phase: 'night',
      nightNumber: nextNightNum,
      wolvesDoubleBiteTonight: currentGame.wolvesDoubleBiteNextNight,
      wolvesDoubleBiteNextNight: false,
      nightActions: {
        protectedId: null,
        wolfTargets: [],
        alphaInfectedId: null,
        whiteWolfTarget: null,
        skTarget: null,
        arsonistAction: null, // { mode: 'douse' | 'ignite', targetId }
        seerTarget: null,
        witchHealedId: null,
        witchPoisonedId: null,
      },
      nightStepIndex: 0,
    };
    updated.nightQueue = buildNightQueue(updated);
    soundEngine.playWolfHowl();
    return updated;
  };

  const currentNightStep =
    game?.phase === 'night' ? game.nightQueue[game.nightStepIndex] : null;

  const getModeratorScript = useCallback((g) => {
    if (!g) return '';
    if (g.phase === 'night') {
      const step = g.nightQueue[g.nightStepIndex];
      switch (step) {
        case 'night_intro':
          return `Đêm thứ ${g.nightNumber} buông xuống. Cả làng hãy nhắm mắt lại, trời đã tối...`;
        case 'cupid':
          return 'Thần Tình Yêu Cupid ơi, hãy thức dậy và chọn hai người để se duyên.';
        case 'lovers_meet':
          return 'Hai người yêu nhau hãy khẽ mở mắt hoặc xem thông báo trên điện thoại để nhận biết nhau.';
        case 'doppelganger':
          return 'Kẻ Nhân Bản ơi, hãy thức dậy và bí mật chọn một người làm Bản gốc của bạn.';
        case 'guard':
          return 'Bảo vệ ơi, hãy thức dậy và chọn một người để che chở đêm nay.';
        case 'wolves':
          return g.wolvesDoubleBiteTonight
            ? 'Bầy Ma Sói ơi, hãy thức dậy! Sói con đã ngã xuống, đêm nay các ngươi được cắn HAI người.'
            : 'Bầy Ma Sói ơi, hãy thức dậy và thống nhất chọn một nạn nhân cho đêm nay.';
        case 'cursed_wolf':
          return 'Sói Nguyền ơi, bạn có muốn dùng quyền năng nguyền rủa nạn nhân đêm nay thành Ma Sói không?';
        case 'white_wolf':
          return 'Sói Trắng ơi, đêm chẵn đã đến. Bạn có muốn bí mật tiêu diệt một con Sói khác không?';
        case 'serial_killer':
          return 'Sát Thủ Bóng Đêm ơi, hãy thức dậy và chọn mục tiêu ám sát đêm nay.';
        case 'arsonist':
          return 'Kẻ Đốt Đền ơi, hãy thức dậy. Bạn muốn tẩm xăng nhà ai hay châm lửa thiêu rụi tất cả?';
        case 'seer':
          return 'Tiên tri ơi, hãy thức dậy và chọn một người để soi thấu tâm can họ.';
        case 'witch':
          return 'Phù thủy ơi, hãy thức dậy. Hãy xem ai vừa bị Sói cắn và quyết định dùng bình thuốc của mình.';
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
    if (g.phase === 'hunter_shot') {
      const hunter = g.players.find((p) => p.id === g.pendingHunters[0]);
      return `Thợ săn ${
        hunter?.name || ''
      } đã ngã xuống! Hãy chọn một người chơi còn sống để bắn kéo theo!`;
    }
    if (g.phase === 'day_discussion') {
      return `Ngày thứ ${g.dayNumber} bắt đầu. Cả làng hãy cùng thảo luận và tìm ra Ma Sói cùng Phe Thứ Ba!`;
    }
    if (g.phase === 'day_voting') {
      return 'Thời gian thảo luận đã hết. Cả làng hãy bỏ phiếu trên điện thoại hoặc giơ tay chọn người bị treo cổ!';
    }
    if (g.phase === 'game_over' && g.victory) {
      return `Trò chơi kết thúc! ${g.victory.title}. ${g.victory.description}`;
    }
    return '';
  }, []);

  // Auto voice narration on host device
  useEffect(() => {
    if (clientMode !== 'host' || !game) return;
    if (game.phase === 'role_reveal') return;
    const script = getModeratorScript(game);
    if (script && (autoVoice || autoModerator)) {
      speakVietnamese(script, true);
    }
  }, [
    clientMode,
    game?.phase,
    game?.nightStepIndex,
    game?.nightNumber,
    autoVoice,
    autoModerator,
    getModeratorScript,
  ]);

  // Check if current night role is dead
  const isCurrentNightRoleDead = useMemo(() => {
    if (!game || game.phase !== 'night') return false;
    const step = currentNightStep;
    const roleSteps = [
      'cupid',
      'doppelganger',
      'guard',
      'cursed_wolf',
      'white_wolf',
      'serial_killer',
      'arsonist',
      'seer',
      'witch',
    ];
    if (roleSteps.includes(step)) {
      return !isRoleAlive(game.players, step);
    }
    return false;
  }, [game, currentNightStep]);

  useEffect(() => {
    if (isCurrentNightRoleDead && autoModerator) {
      setBluffCountdown(6);
    } else {
      setBluffCountdown(0);
    }
  }, [isCurrentNightRoleDead, currentNightStep, autoModerator]);

  useEffect(() => {
    if (bluffCountdown <= 0) return;
    const t = setTimeout(() => setBluffCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [bluffCountdown]);

  // Day discussion timer
  useEffect(() => {
    if (!timerRunning || timerSeconds <= 0) return;
    const t = setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          soundEngine.playMorningBell();
          speakVietnamese(
            'Đã hết thời gian thảo luận!',
            autoVoice || autoModerator
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [timerRunning, timerSeconds, autoVoice, autoModerator]);

  const advanceNightStep = async (customPatch = {}) => {
    soundEngine.playClick();
    resetStepLocalUI();

    await commitGameUpdate(
      (prev) => {
        const merged = {
          ...prev,
          ...customPatch,
          nightActions: {
            ...prev.nightActions,
            ...(customPatch.nightActions || {}),
          },
        };
        const nextIdx = merged.nightStepIndex + 1;
        if (nextIdx < merged.nightQueue.length) {
          return { ...merged, nightStepIndex: nextIdx };
        }
        return resolveNightPhase(merged);
      },
      { remoteNightInputs: {} }
    );
  };

  /**
   * Simultaneous Night Resolution Engine
   */
  const resolveNightPhase = (g) => {
    const {
      players,
      nightActions,
      rules,
      lovers,
      nightNumber,
      doppelgangerTargetId,
    } = g;
    const workingPlayers = players.map((p) => ({ ...p }));
    const initialDeaths = [];
    const nightLogEntries = [];
    let villagerPowersLost = g.villagerPowersLost || false;

    const getName = (id) =>
      workingPlayers.find((p) => p.id === id)?.name || 'Không rõ';

    if (nightActions.protectedId) {
      nightLogEntries.push(
        `🛡️ Bảo vệ che chở cho ${getName(nightActions.protectedId)}`
      );
    }

    // 1. Process Wolf Bites
    const wolfTargets = nightActions.wolfTargets || [];
    wolfTargets.forEach((targetId) => {
      const target = workingPlayers.find((p) => p.id === targetId);
      if (!target || !target.alive) return;

      // Cursed Wolf infection
      if (nightActions.alphaInfectedId === targetId) {
        target.infected = true;
        target.faction = FACTIONS.WEREWOLF;
        nightLogEntries.push(
          `🩸 Sói Nguyền đã nguyền rủa ${target.name} gia nhập Phe Ma Sói!`
        );
        return;
      }

      // Serial Killer immunity & counter-kill!
      if (target.role === 'serial_killer') {
        nightLogEntries.push(
          `🗡️ Sói cắn nhầm Sát Thủ Bóng Đêm ${target.name} nhưng bất thành!`
        );
        if (rules.skCounterKillsWolf) {
          const aliveWolf = workingPlayers.find(
            (p) => huntsWithWolves(p) && p.alive
          );
          if (aliveWolf) {
            initialDeaths.push({
              id: aliveWolf.id,
              reason: `Bị Sát Thủ ${target.name} phản đòn khi đi săn`,
            });
            nightLogEntries.push(
              `🗡️ Sát Thủ ${target.name} phản đòn hạ sát ${aliveWolf.name}!`
            );
          }
        }
        return;
      }

      // Guard protection
      if (nightActions.protectedId === targetId) {
        nightLogEntries.push(
          `🐺 Sói cắn ${target.name} nhưng được Bảo vệ chặn đứng.`
        );
        return;
      }

      // Witch heal
      if (nightActions.witchHealedId === targetId) {
        nightLogEntries.push(`🧪 Phù thủy đã cứu sống ${target.name}.`);
        return;
      }

      // Elder 1st bite shield
      if (
        target.role === 'elder' &&
        target.elderShieldIntact &&
        rules.elderShield
      ) {
        target.elderShieldIntact = false;
        nightLogEntries.push(
          `🧙‍♂️ Già làng ${target.name} chịu được 1 lần Sói cắn đầu tiên!`
        );
        return;
      }

      initialDeaths.push({ id: targetId, reason: 'Bị Ma Sói cắn' });
      nightLogEntries.push(`🐺 Ma Sói đã cắn chết ${target.name}.`);
    });

    // 2. White Wolf kill
    if (nightActions.whiteWolfTarget) {
      initialDeaths.push({
        id: nightActions.whiteWolfTarget,
        reason: 'Bị Sói Trắng ám sát',
      });
      nightLogEntries.push(
        `🤍🐺 Sói Trắng đã ám sát ${getName(nightActions.whiteWolfTarget)}.`
      );
    }

    // 3. Serial Killer attack (blocked by Guard)
    if (nightActions.skTarget) {
      if (nightActions.protectedId === nightActions.skTarget) {
        nightLogEntries.push(
          `🗡️ Sát Thủ tấn công ${getName(
            nightActions.skTarget
          )} nhưng được Bảo vệ cứu thoát.`
        );
      } else {
        initialDeaths.push({
          id: nightActions.skTarget,
          reason: 'Bị Sát Thủ Bóng Đêm ám sát',
        });
        nightLogEntries.push(
          `🗡️ Sát Thủ Bóng Đêm đã hạ sát ${getName(nightActions.skTarget)}.`
        );
      }
    }

    // 4. Arsonist Douse or Ignite (Ignite pierces Guard!)
    if (nightActions.arsonistAction) {
      const { mode, targetId } = nightActions.arsonistAction;
      if (mode === 'douse' && targetId) {
        const target = workingPlayers.find((p) => p.id === targetId);
        if (target && target.alive) {
          target.doused = true;
          nightLogEntries.push(
            `🛢️ Kẻ Đốt Đền đã bí mật tẩm xăng nhà ${target.name}.`
          );
        }
      } else if (mode === 'ignite') {
        const dousedVictims = workingPlayers.filter((p) => p.alive && p.doused);
        if (dousedVictims.length > 0) {
          dousedVictims.forEach((v) => {
            v.doused = false;
            initialDeaths.push({
              id: v.id,
              reason: 'Bị thiêu rụi bởi Kẻ Đốt Đền',
            });
          });
          nightLogEntries.push(
            `🔥 Kẻ Đốt Đền CHÂM LỬA! Thiêu rụi: ${dousedVictims
              .map((v) => v.name)
              .join(', ')}.`
          );
        } else {
          nightLogEntries.push(
            `🔥 Kẻ Đốt Đền châm lửa nhưng chưa có nhà nào bị tẩm xăng.`
          );
        }
      }
    }

    // 5. Witch Poison (pierces Guard; if kills Elder with curse rule, villagers lose powers)
    if (nightActions.witchPoisonedId) {
      const pTarget = workingPlayers.find(
        (p) => p.id === nightActions.witchPoisonedId
      );
      initialDeaths.push({
        id: nightActions.witchPoisonedId,
        reason: 'Bị Phù thủy đầu độc',
      });
      nightLogEntries.push(
        `☠️ Phù thủy đã ném bình độc vào ${getName(
          nightActions.witchPoisonedId
        )}.`
      );
      if (pTarget?.role === 'elder' && rules.elderCurseOnVillagerKill) {
        villagerPowersLost = true;
        nightLogEntries.push(
          `⚠️ Già làng bị Phù thủy đầu độc! Toàn bộ Phe Dân mất kỹ năng đặc biệt!`
        );
      }
    }

    if (nightActions.seerTarget) {
      nightLogEntries.push(
        `🔮 Tiên tri đã soi ${getName(nightActions.seerTarget)}.`
      );
    }

    const {
      updatedPlayers,
      finalDeaths,
      triggeredWolfCub,
      triggeredHunters,
      inheritanceEvents,
    } = resolveDeathsWithChains(
      workingPlayers,
      initialDeaths,
      lovers,
      rules,
      doppelgangerTargetId
    );

    inheritanceEvents.forEach((msg) => nightLogEntries.push(msg));

    if (finalDeaths.length > 0) soundEngine.playDeathGong();
    else soundEngine.playMorningBell();

    const newLogs = [
      ...g.logs,
      {
        type: 'night',
        round: nightNumber,
        text:
          nightLogEntries.length > 0
            ? nightLogEntries.join(' | ')
            : 'Đêm yên ắng, không có biến cố.',
      },
    ];

    const victory =
      triggeredHunters.length === 0
        ? checkVictoryCondition(updatedPlayers, lovers, rules)
        : null;
    if (victory) soundEngine.playVictoryFanfare();

    return {
      ...g,
      players: updatedPlayers,
      villagerPowersLost,
      lastProtectedId: nightActions.protectedId || null,
      wolvesDoubleBiteNextNight:
        g.wolvesDoubleBiteNextNight || triggeredWolfCub,
      morningDeaths: finalDeaths,
      pendingHunters: triggeredHunters,
      hunterReturnPhase: 'day_discussion',
      logs: newLogs,
      victory,
      phase: victory ? 'game_over' : 'morning_report',
    };
  };

  // ==========================================================================
  // DAY, HUNTER & VOTING HANDLERS
  // ==========================================================================

  const handleProceedFromMorning = async () => {
    soundEngine.playClick();
    if (game.pendingHunters.length > 0) {
      await commitGameUpdate((prev) => ({ ...prev, phase: 'hunter_shot' }));
      return;
    }
    const victory = checkVictoryCondition(
      game.players,
      game.lovers,
      game.rules
    );
    if (victory) {
      soundEngine.playVictoryFanfare();
      await commitGameUpdate((prev) => ({
        ...prev,
        victory,
        phase: 'game_over',
      }));
      return;
    }
    setTimerSeconds(game.rules.discussionSeconds);
    setTimerRunning(false);
    await commitGameUpdate((prev) => ({ ...prev, phase: 'day_discussion' }));
  };

  const handleHunterShoot = async (targetId) => {
    soundEngine.playDeathGong();
    await commitGameUpdate((prev) => {
      const hunterId = prev.pendingHunters[0];
      const hunter = prev.players.find((p) => p.id === hunterId);
      const remainingHunters = prev.pendingHunters.slice(1);

      let updatedPlayers = prev.players;
      let triggeredWolfCub = false;
      let newHunters = [];
      let logText = `🏹 Thợ săn ${hunter?.name} đã quyết định không bắn ai.`;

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
        logText = `🏹 Thợ săn ${
          hunter?.name
        } đã bắn kéo theo: ${shotNames}. ${res.inheritanceEvents.join(' ')}`;
      }

      const nextPending = [...remainingHunters, ...newHunters];
      const newLogs = [
        ...prev.logs,
        { type: 'day', round: prev.dayNumber, text: logText },
      ];
      const victory =
        nextPending.length === 0
          ? checkVictoryCondition(updatedPlayers, prev.lovers, prev.rules)
          : null;
      if (victory) soundEngine.playVictoryFanfare();

      if (victory) {
        return {
          ...prev,
          players: updatedPlayers,
          wolvesDoubleBiteNextNight:
            prev.wolvesDoubleBiteNextNight || triggeredWolfCub,
          pendingHunters: [],
          logs: newLogs,
          victory,
          phase: 'game_over',
        };
      }

      if (nextPending.length > 0) {
        return {
          ...prev,
          players: updatedPlayers,
          wolvesDoubleBiteNextNight:
            prev.wolvesDoubleBiteNextNight || triggeredWolfCub,
          pendingHunters: nextPending,
          logs: newLogs,
          phase: 'hunter_shot',
        };
      }

      if (prev.hunterReturnPhase === 'next_night') {
        return startNightPhase(
          {
            ...prev,
            players: updatedPlayers,
            wolvesDoubleBiteNextNight:
              prev.wolvesDoubleBiteNextNight || triggeredWolfCub,
            pendingHunters: [],
            logs: newLogs,
            dayNumber: prev.dayNumber + 1,
          },
          prev.nightNumber + 1
        );
      }

      setTimerSeconds(prev.rules.discussionSeconds);
      setTimerRunning(false);
      return {
        ...prev,
        players: updatedPlayers,
        wolvesDoubleBiteNextNight:
          prev.wolvesDoubleBiteNextNight || triggeredWolfCub,
        pendingHunters: [],
        logs: newLogs,
        phase: 'day_discussion',
      };
    });
  };

  const handleStartVoting = async () => {
    soundEngine.playClick();
    setTimerRunning(false);
    setVotesMap({});
    setRunoffCandidates(null);
    setSecretVoterIdx(0);
    setSecretVoterUnlocked(false);
    await commitGameUpdate((prev) => ({ ...prev, phase: 'day_voting' }), {
      remoteVotes: {},
    });
  };

  // Merge remoteVotes from players' phones with host manual overrides
  const mergedVotesMap = useMemo(() => {
    return { ...(roomData?.remoteVotes || {}), ...votesMap };
  }, [roomData?.remoteVotes, votesMap]);

  const handleFinalizeVote = async (lynchedId) => {
    if (lynchedId) soundEngine.playDeathGong();
    else soundEngine.playClick();

    await commitGameUpdate(
      (prev) => {
        if (!lynchedId) {
          const newLogs = [
            ...prev.logs,
            {
              type: 'vote',
              round: prev.dayNumber,
              text: `⚖️ Ngày ${prev.dayNumber}: Không có ai bị treo cổ.`,
            },
          ];
          return startNightPhase(
            { ...prev, logs: newLogs, dayNumber: prev.dayNumber + 1 },
            prev.nightNumber + 1
          );
        }

        const lynchedTarget = prev.players.find((p) => p.id === lynchedId);
        // Check Jester Instant Win!
        if (lynchedTarget && lynchedTarget.role === 'jester') {
          const jesterWin = checkVictoryCondition(
            prev.players,
            prev.lovers,
            prev.rules,
            lynchedTarget
          );
          soundEngine.playVictoryFanfare();
          return {
            ...prev,
            players: prev.players.map((p) =>
              p.id === lynchedId
                ? {
                    ...p,
                    alive: false,
                    deathReason: 'Bị treo cổ (Thắng với tư cách Thằng Ngố)',
                  }
                : p
            ),
            logs: [
              ...prev.logs,
              {
                type: 'vote',
                round: prev.dayNumber,
                text: `🃏 Ngày ${prev.dayNumber}: Dân làng treo cổ nhầm Thằng Ngố ${lynchedTarget.name}!`,
              },
            ],
            victory: jesterWin,
            phase: 'game_over',
          };
        }

        let villagerPowersLost = prev.villagerPowersLost || false;
        if (
          lynchedTarget?.role === 'elder' &&
          prev.rules.elderCurseOnVillagerKill
        ) {
          villagerPowersLost = true;
        }

        const res = resolveDeathsWithChains(
          prev.players,
          [{ id: lynchedId, reason: 'Bị dân làng treo cổ' }],
          prev.lovers,
          prev.rules,
          prev.doppelgangerTargetId
        );

        const deadSummary = res.finalDeaths
          .map((d) => `${d.name} (${d.reason})`)
          .join(', ');
        const newLogs = [
          ...prev.logs,
          {
            type: 'vote',
            round: prev.dayNumber,
            text: `⚖️ Ngày ${
              prev.dayNumber
            }: Treo cổ thành công → ${deadSummary}. ${res.inheritanceEvents.join(
              ' '
            )}`,
          },
        ];

        const victory =
          res.triggeredHunters.length === 0
            ? checkVictoryCondition(res.updatedPlayers, prev.lovers, prev.rules)
            : null;

        if (victory) {
          soundEngine.playVictoryFanfare();
          return {
            ...prev,
            players: res.updatedPlayers,
            villagerPowersLost,
            wolvesDoubleBiteNextNight:
              prev.wolvesDoubleBiteNextNight || res.triggeredWolfCub,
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
            wolvesDoubleBiteNextNight:
              prev.wolvesDoubleBiteNextNight || res.triggeredWolfCub,
            pendingHunters: res.triggeredHunters,
            hunterReturnPhase: 'next_night',
            logs: newLogs,
            phase: 'hunter_shot',
          };
        }

        return startNightPhase(
          {
            ...prev,
            players: res.updatedPlayers,
            villagerPowersLost,
            wolvesDoubleBiteNextNight:
              prev.wolvesDoubleBiteNextNight || res.triggeredWolfCub,
            logs: newLogs,
            dayNumber: prev.dayNumber + 1,
          },
          prev.nightNumber + 1
        );
      },
      { remoteVotes: {} }
    );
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
        const victory = checkVictoryCondition(
          res.updatedPlayers,
          prev.lovers,
          prev.rules
        );
        return {
          ...prev,
          players: res.updatedPlayers,
          wolvesDoubleBiteNextNight:
            prev.wolvesDoubleBiteNextNight || res.triggeredWolfCub,
          logs: [
            ...prev.logs,
            {
              type: 'special',
              round: prev.dayNumber,
              text: `⚡ Quản trò đã loại ${target.name}.`,
            },
          ],
          victory,
          phase: victory ? 'game_over' : prev.phase,
        };
      } else {
        return {
          ...prev,
          players: prev.players.map((p) =>
            p.id === playerId ? { ...p, alive: true, deathReason: null } : p
          ),
          logs: [
            ...prev.logs,
            {
              type: 'special',
              round: prev.dayNumber,
              text: `✨ Quản trò đã hồi sinh ${target.name}.`,
            },
          ],
        };
      }
    });
  };

  const handleBackToLobby = async () => {
    soundEngine.playClick();
    setHistory([]);
    setDashboardOpen(false);
    await writeRoomPatch({
      status: 'lobby',
      game: null,
      remoteNightInputs: {},
      remoteVotes: {},
    });
  };

  // ==========================================================================
  // PLAYER REMOTE CLIENT ACTIONS (SUBMITTED TO FIRESTORE)
  // ==========================================================================

  const activeClientPlayerId = simulatedPlayerId || myPlayerId;
  const activeClientPlayer =
    game?.players?.find((p) => p.id === activeClientPlayerId) || null;
  const activeLobbyPlayer =
    lobbyPlayers.find((p) => p.id === activeClientPlayerId) || null;

  // Reset player-local night picks whenever night step changes
  useEffect(() => {
    setPlayerNightPick([]);
    setPlayerArsonMode('douse');
    setPlayerWitchHeal(false);
    setPlayerWitchPoison(null);
    setPlayerSeerPeeked(false);
  }, [game?.nightStepIndex, game?.nightNumber, activeClientPlayerId]);

  const handlePlayerConfirmRoleCard = async () => {
    if (!game || !activeClientPlayerId) return;
    soundEngine.playClick();
    const nextPlayers = game.players.map((p) =>
      p.id === activeClientPlayerId ? { ...p, roleConfirmed: true } : p
    );
    await writeRoomPatch({
      game: { ...game, players: nextPlayers },
    });
  };

  const handlePlayerSubmitNightInput = async (stepKey, payload) => {
    if (!roomData || !activeClientPlayerId) return;
    soundEngine.playClick();
    const currentInputs = roomData.remoteNightInputs || {};
    await writeRoomPatch({
      remoteNightInputs: {
        ...currentInputs,
        [stepKey]: {
          playerId: activeClientPlayerId,
          playerName: activeClientPlayer?.name || '',
          ...payload,
          updatedAt: Date.now(),
        },
      },
    });
  };

  const handlePlayerSubmitVote = async (targetId) => {
    if (!roomData || !activeClientPlayerId) return;
    soundEngine.playClick();
    const currentVotes = roomData.remoteVotes || {};
    await writeRoomPatch({
      remoteVotes: {
        ...currentVotes,
        [activeClientPlayerId]: targetId,
      },
    });
  };

  // ==========================================================================
  // VISUAL THEME
  // ==========================================================================

  const isNightVisual =
    !game || game.phase === 'role_reveal' || game.phase === 'night';
  const bgClasses = isNightVisual
    ? 'bg-[#07060d] text-slate-100'
    : 'bg-gradient-to-b from-[#1f1019] via-[#140c1c] to-[#090711] text-amber-50';

  const joinUrl = roomCode ? getJoinUrlForRoom(roomCode) : '';

  // ==========================================================================
  // RENDER: SIMULATED OR REAL PLAYER DEVICE VIEW
  // ==========================================================================

  const renderPlayerDeviceScreen = (isSimulation = false) => {
    // 1. Not yet joined a room -> Show Join Form
    if (!roomCode || (!activeLobbyPlayer && !activeClientPlayer)) {
      return (
        <div className="max-w-md mx-auto pt-4 space-y-5">
          <div className="rounded-3xl bg-gradient-to-b from-[#181128] to-[#0d0917] border border-amber-500/40 p-6 sm:p-8 shadow-2xl space-y-5">
            <div className="text-center space-y-2">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-purple-950/90 border border-amber-400/50 flex items-center justify-center shadow-lg">
                <Smartphone className="w-8 h-8 text-amber-400" />
              </div>
              <h2 className="text-2xl font-black text-amber-200">
                Tham Gia Ngôi Làng
              </h2>
              <p className="text-xs text-slate-400">
                Nhập mã phòng 6 ký tự trên màn hình Quản trò và tên của bạn để
                nhận vai trò bí mật.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-purple-300 block mb-1">
                  Mã Phòng (6 ký tự)
                </label>
                <input
                  type="text"
                  maxLength={8}
                  value={joinInputCode}
                  onChange={(e) =>
                    setJoinInputCode(e.target.value.toUpperCase())
                  }
                  placeholder="VD: SOI868"
                  className="w-full bg-slate-950/90 border border-purple-500/40 rounded-xl px-4 py-3 text-center text-xl font-black tracking-widest text-amber-300 uppercase focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-purple-300 block mb-1">
                  Tên hiển thị của bạn
                </label>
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

    // 2. Joined Room -> Lobby Waiting Screen
    if (!game || roomData?.status === 'lobby') {
      return (
        <div className="max-w-md mx-auto pt-4 space-y-5">
          <div className="rounded-3xl bg-gradient-to-b from-[#181128] to-[#0d0917] border border-purple-500/40 p-6 text-center space-y-4 shadow-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 text-xs font-bold">
              <Wifi className="w-3.5 h-3.5" /> Đã kết nối phòng #{roomCode}
            </div>
            <h2 className="text-2xl font-black text-white">
              Xin chào,{' '}
              <span className="text-amber-300">{activeLobbyPlayer?.name}</span>!
            </h2>
            <p className="text-xs text-slate-400">
              Vui lòng giữ màn hình này mở. Khi Quản trò bấm{' '}
              <strong>Bắt đầu</strong>, lá bài vai trò bí mật sẽ tự động gửi tới
              điện thoại của bạn.
            </p>

            <div className="bg-slate-950/70 rounded-2xl p-4 border border-purple-500/20 text-left space-y-2">
              <p className="text-xs font-bold text-purple-300">
                Người chơi trong phòng ({lobbyPlayers.length}):
              </p>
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
                  try {
                    localStorage.removeItem(
                      `${LOCAL_SESSION_PREFIX}${roomCode}`
                    );
                  } catch (e) {}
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

    // 3. Active Game -> Player View
    if (!activeClientPlayer) {
      return (
        <div className="max-w-md mx-auto p-6 rounded-2xl bg-red-950/60 border border-red-500/50 text-center space-y-3">
          <p className="text-sm text-red-200">
            Bạn không có tên trong danh sách ván đấu hiện tại.
          </p>
          <button
            onClick={() => {
              setMyPlayerId(null);
              setClientMode('landing');
            }}
            className="px-4 py-2 rounded-xl bg-slate-800 text-xs text-white"
          >
            Quay lại
          </button>
        </div>
      );
    }

    const myRole = ROLES[activeClientPlayer.role];
    const effectiveFaction = activeClientPlayer.infected
      ? FACTIONS.WEREWOLF
      : myRole.faction;
    const isLover = game.lovers?.includes(activeClientPlayer.id);
    const partnerName = isLover
      ? game.players.find(
          (p) => game.lovers.includes(p.id) && p.id !== activeClientPlayer.id
        )?.name
      : null;
    const wolfTeammates = huntsWithWolves(activeClientPlayer)
      ? game.players.filter(
          (p) => huntsWithWolves(p) && p.id !== activeClientPlayer.id
        )
      : [];

    const factionBadge =
      effectiveFaction === FACTIONS.WEREWOLF
        ? {
            label: 'PHE MA SÓI',
            cls: 'bg-red-950 text-red-300 border-red-500/50',
          }
        : effectiveFaction === FACTIONS.THIRD_PARTY
        ? {
            label: 'PHE THỨ BA (ĐỘC LẬP)',
            cls: 'bg-purple-950 text-purple-200 border-purple-400/60',
          }
        : {
            label: 'PHE DÂN LÀNG',
            cls: 'bg-emerald-950 text-emerald-300 border-emerald-500/50',
          };

    // Determine if this player's role is currently being called at night
    const step =
      game.phase === 'night' ? game.nightQueue[game.nightStepIndex] : null;
    const isMyTurnTonight =
      game.phase === 'night' &&
      activeClientPlayer.alive &&
      ((step === 'wolves' && huntsWithWolves(activeClientPlayer)) ||
        step === activeClientPlayer.role);

    const livingTargets = game.players.filter((p) => p.alive);
    const submittedNightData = step
      ? roomData?.remoteNightInputs?.[step]
      : null;

    return (
      <div className="max-w-md mx-auto space-y-4">
        {/* Player Status Header */}
        <div className="rounded-2xl bg-[#130e20]/95 border border-purple-500/30 p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] text-purple-300 font-bold">
              Phòng #{roomCode}
            </p>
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

        {/* Secret Hold-to-Reveal Card */}
        {(holdingCard || game.phase === 'role_reveal') && (
          <div className="rounded-3xl bg-gradient-to-b from-[#1a112b] to-[#0d0917] border-2 border-amber-400/70 p-6 text-center space-y-4 shadow-2xl">
            <p className="text-[11px] uppercase tracking-widest text-slate-400 font-bold">
              {game.phase === 'role_reveal'
                ? 'Lá bài vai trò của bạn'
                : 'Thả tay ra để úp bài lại'}
            </p>
            <div className="text-6xl">{myRole.icon}</div>
            <div>
              <span
                className={`inline-block px-3 py-1 rounded-full text-xs font-bold border mb-2 ${factionBadge.cls}`}
              >
                {factionBadge.label}
              </span>
              <h3 className={`text-2xl font-black ${myRole.color}`}>
                {activeClientPlayer.infected
                  ? `${myRole.name} (Bị Sói Nguyền)`
                  : myRole.name}
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 bg-slate-950/70 p-3.5 rounded-xl border border-white/10 leading-relaxed">
              {myRole.fullDesc}
            </p>

            {wolfTeammates.length > 0 && (
              <div className="p-3 rounded-xl bg-red-950/50 border border-red-500/40 text-xs text-red-200">
                🐺 Đồng đội bầy Sói:{' '}
                <strong>{wolfTeammates.map((w) => w.name).join(', ')}</strong>
              </div>
            )}

            {isLover && partnerName && (
              <div className="p-3 rounded-xl bg-pink-950/50 border border-pink-500/40 text-xs text-pink-200">
                💘 Người yêu của bạn là: <strong>{partnerName}</strong>
              </div>
            )}

            {game.phase === 'role_reveal' && (
              <button
                onClick={handlePlayerConfirmRoleCard}
                disabled={activeClientPlayer.roleConfirmed}
                className={`w-full py-3.5 rounded-xl font-black text-sm flex items-center justify-center gap-2 transition ${
                  activeClientPlayer.roleConfirmed
                    ? 'bg-emerald-900/60 text-emerald-300 border border-emerald-500/40'
                    : 'bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 hover:brightness-110'
                }`}
              >
                <Check className="w-4 h-4" />
                {activeClientPlayer.roleConfirmed
                  ? 'Đã xác nhận! Đang chờ Quản trò vào Đêm 1...'
                  : 'XÁC NHẬN ĐÃ NHỚ VAI TRÒ'}
              </button>
            )}
          </div>
        )}

        {/* NIGHT PHASE ON PLAYER DEVICE */}
        {game.phase === 'night' && (
          <div className="rounded-3xl bg-[#110c1d] border border-purple-500/35 p-5 space-y-4 shadow-xl">
            {!isMyTurnTonight ? (
              <div className="text-center py-8 space-y-3">
                <Moon className="w-12 h-12 text-purple-400 mx-auto animate-pulse" />
                <h3 className="text-lg font-black text-purple-200">
                  Đêm thứ {game.nightNumber} đang diễn ra...
                </h3>
                <p className="text-xs text-slate-400 max-w-xs mx-auto">
                  {activeClientPlayer.alive
                    ? 'Hãy nhắm mắt lại và giữ im lặng. Khi đến lượt của bạn, bảng điều khiển sẽ tự động hiện lên tại đây.'
                    : 'Bạn đã rời khỏi cuộc chơi. Hãy giữ im lặng để theo dõi diễn biến.'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/50 text-center">
                  <p className="text-xs font-black text-amber-300 uppercase tracking-wider">
                    ⚡ ĐẾN LƯỢT CỦA BẠN ({myRole.name})
                  </p>
                  <p className="text-[11px] text-amber-100/80 mt-0.5">
                    Chọn mục tiêu bên dưới để gửi tín hiệu bí mật về Quản trò
                  </p>
                </div>

                {/* CUPID / DOPPELGANGER / GUARD / WOLVES / SK */}
                {[
                  'cupid',
                  'doppelganger',
                  'guard',
                  'wolves',
                  'serial_killer',
                ].includes(step) &&
                  (() => {
                    const maxPick =
                      step === 'cupid'
                        ? 2
                        : step === 'wolves' && game.wolvesDoubleBiteTonight
                        ? 2
                        : 1;

                    const togglePick = (id) => {
                      soundEngine.playClick();
                      setPlayerNightPick((prev) => {
                        if (prev.includes(id))
                          return prev.filter((x) => x !== id);
                        if (maxPick === 1) return [id];
                        if (prev.length >= maxPick)
                          return [...prev.slice(1), id];
                        return [...prev, id];
                      });
                    };

                    return (
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-2">
                          {livingTargets.map((t) => {
                            const locked =
                              step === 'guard' && t.id === game.lastProtectedId;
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
                          onClick={() =>
                            handlePlayerSubmitNightInput(step, {
                              targets: playerNightPick,
                            })
                          }
                          className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 disabled:opacity-40 text-slate-950 font-black text-xs"
                        >
                          {submittedNightData
                            ? '✓ Đã gửi (Bấm để cập nhật)'
                            : `Gửi lựa chọn (${playerNightPick.length}/${maxPick})`}
                        </button>
                      </div>
                    );
                  })()}

                {/* WHITE WOLF */}
                {step === 'white_wolf' &&
                  (() => {
                    const otherWolves = livingTargets.filter(
                      (p) =>
                        huntsWithWolves(p) && p.id !== activeClientPlayer.id
                    );
                    return (
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-2">
                          {otherWolves.map((t) => {
                            const picked = playerNightPick[0] === t.id;
                            return (
                              <button
                                key={t.id}
                                onClick={() => setPlayerNightPick([t.id])}
                                className={`p-3 rounded-xl border text-left text-xs font-bold ${
                                  picked
                                    ? 'bg-red-600 border-white text-white'
                                    : 'bg-slate-950/80 border-purple-500/30 text-white'
                                }`}
                              >
                                {t.name}
                              </button>
                            );
                          })}
                        </div>
                        <div className="flex gap-2">
                          <button
                            disabled={playerNightPick.length !== 1}
                            onClick={() =>
                              handlePlayerSubmitNightInput('white_wolf', {
                                targets: playerNightPick,
                              })
                            }
                            className="flex-1 py-3 rounded-xl bg-red-600 disabled:opacity-40 text-white font-bold text-xs"
                          >
                            Ám sát Sói này
                          </button>
                          <button
                            onClick={() =>
                              handlePlayerSubmitNightInput('white_wolf', {
                                targets: [],
                              })
                            }
                            className="px-4 py-3 rounded-xl bg-slate-800 text-slate-200 font-bold text-xs"
                          >
                            Bỏ qua
                          </button>
                        </div>
                      </div>
                    );
                  })()}

                {/* CURSED WOLF */}
                {step === 'cursed_wolf' && (
                  <div className="flex gap-2">
                    <button
                      onClick={() =>
                        handlePlayerSubmitNightInput('cursed_wolf', {
                          infect: true,
                        })
                      }
                      className="flex-1 py-3 rounded-xl bg-rose-700 text-white font-bold text-xs"
                    >
                      🩸 Nguyền rủa nạn nhân thành Sói
                    </button>
                    <button
                      onClick={() =>
                        handlePlayerSubmitNightInput('cursed_wolf', {
                          infect: false,
                        })
                      }
                      className="flex-1 py-3 rounded-xl bg-slate-800 text-slate-200 font-bold text-xs"
                    >
                      Không dùng
                    </button>
                  </div>
                )}

                {/* ARSONIST */}
                {step === 'arsonist' &&
                  (() => {
                    const dousedCount = livingTargets.filter(
                      (p) => p.doused
                    ).length;
                    return (
                      <div className="space-y-3">
                        <div className="flex rounded-xl bg-slate-950 p-1 border border-orange-500/30">
                          <button
                            onClick={() => setPlayerArsonMode('douse')}
                            className={`flex-1 py-2 rounded-lg text-xs font-bold ${
                              playerArsonMode === 'douse'
                                ? 'bg-orange-600 text-white'
                                : 'text-slate-400'
                            }`}
                          >
                            🛢️ Tẩm xăng 1 nhà
                          </button>
                          <button
                            onClick={() => setPlayerArsonMode('ignite')}
                            className={`flex-1 py-2 rounded-lg text-xs font-bold ${
                              playerArsonMode === 'ignite'
                                ? 'bg-red-600 text-white'
                                : 'text-slate-400'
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
                                  {t.doused && (
                                    <span className="text-[10px] text-orange-300">
                                      🛢️ Đã tẩm
                                    </span>
                                  )}
                                </button>
                              ))}
                            </div>
                            <button
                              disabled={playerNightPick.length !== 1}
                              onClick={() =>
                                handlePlayerSubmitNightInput('arsonist', {
                                  arsonMode: 'douse',
                                  targets: playerNightPick,
                                })
                              }
                              className="w-full py-3 rounded-xl bg-orange-600 disabled:opacity-40 text-white font-bold text-xs"
                            >
                              Xác nhận tẩm xăng
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() =>
                              handlePlayerSubmitNightInput('arsonist', {
                                arsonMode: 'ignite',
                                targets: [],
                              })
                            }
                            className="w-full py-3.5 rounded-xl bg-red-600 text-white font-black text-xs"
                          >
                            🔥 KÍCH NỔ CHÂM LỬA NGAY!
                          </button>
                        )}
                      </div>
                    );
                  })()}

                {/* SEER */}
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
                            setPlayerSeerPeeked(true);
                            handlePlayerSubmitNightInput('seer', {
                              targets: playerNightPick,
                            });
                          }}
                          className="w-full py-3 rounded-xl bg-purple-600 disabled:opacity-40 text-white font-bold text-xs"
                        >
                          🔮 Soi người chơi này
                        </button>
                      </>
                    ) : (
                      (() => {
                        const target = game.players.find(
                          (p) => p.id === playerNightPick[0]
                        );
                        const tRole = target ? ROLES[target.role] : null;
                        const isWolfSide = target
                          ? huntsWithWolves(target)
                          : false;
                        return (
                          <div
                            className={`p-5 rounded-2xl border-2 text-center space-y-2 ${
                              isWolfSide
                                ? 'bg-red-950/80 border-red-500'
                                : 'bg-emerald-950/80 border-emerald-500'
                            }`}
                          >
                            <p className="text-xs text-slate-300">
                              Kết quả soi {target?.name}:
                            </p>
                            <p
                              className={`text-xl font-black ${
                                isWolfSide ? 'text-red-400' : 'text-emerald-300'
                              }`}
                            >
                              {game.rules.seerRevealsExactRole
                                ? `${tRole?.icon} ${tRole?.name}`
                                : isWolfSide
                                ? '🐺 PHE MA SÓI'
                                : '🛡️ KHÔNG PHẢI SÓI'}
                            </p>
                          </div>
                        );
                      })()
                    )}
                  </div>
                )}

                {/* WITCH */}
                {step === 'witch' &&
                  (() => {
                    const wolfTargets = game.nightActions?.wolfTargets || [];
                    const victim =
                      wolfTargets.length > 0
                        ? game.players.find((p) => p.id === wolfTargets[0])
                        : null;
                    return (
                      <div className="space-y-3">
                        {!game.witchHealUsed && victim && (
                          <button
                            onClick={() => setPlayerWitchHeal((v) => !v)}
                            className={`w-full p-3 rounded-xl border text-xs font-bold ${
                              playerWitchHeal
                                ? 'bg-emerald-600 border-emerald-300 text-white'
                                : 'bg-slate-950 border-emerald-500/40 text-emerald-300'
                            }`}
                          >
                            {playerWitchHeal
                              ? `✓ Đã chọn cứu ${victim.name}`
                              : `💚 Dùng bình cứu ${victim.name}`}
                          </button>
                        )}
                        {!game.witchPoisonUsed && (
                          <div className="space-y-1.5">
                            <p className="text-[11px] text-purple-300">
                              Chọn người để đầu độc (tùy chọn):
                            </p>
                            <div className="grid grid-cols-2 gap-1.5">
                              {livingTargets.map((t) => (
                                <button
                                  key={t.id}
                                  onClick={() =>
                                    setPlayerWitchPoison((prev) =>
                                      prev === t.id ? null : t.id
                                    )
                                  }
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
                            handlePlayerSubmitNightInput('witch', {
                              useHeal: playerWitchHeal,
                              poisonTarget: playerWitchPoison,
                            })
                          }
                          className="w-full py-3 rounded-xl bg-emerald-600 text-white font-bold text-xs"
                        >
                          Gửi quyết định Phù thủy
                        </button>
                      </div>
                    );
                  })()}
              </div>
            )}
          </div>
        )}

        {/* DAY VOTING ON PLAYER DEVICE */}
        {game.phase === 'day_voting' &&
          activeClientPlayer.alive &&
          (() => {
            const myCurrentVote =
              roomData?.remoteVotes?.[activeClientPlayer.id];
            return (
              <div className="rounded-3xl bg-[#161024] border border-amber-500/40 p-5 space-y-4 shadow-xl">
                <div className="text-center">
                  <h3 className="text-lg font-black text-amber-300 flex items-center justify-center gap-2">
                    <Gavel className="w-5 h-5" /> Bỏ Phiếu Treo Cổ
                  </h3>
                  <p className="text-xs text-slate-400">
                    Chạm chọn người bạn nghi ngờ là Ma Sói hoặc Phe Thứ Ba:
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {livingTargets.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => handlePlayerSubmitVote(t.id)}
                      className={`p-3 rounded-xl border text-left text-xs font-bold flex items-center justify-between transition ${
                        myCurrentVote === t.id
                          ? 'bg-red-600 border-red-300 text-white'
                          : 'bg-slate-950/80 border-purple-500/30 text-slate-200'
                      }`}
                    >
                      <span>{t.name}</span>
                      {myCurrentVote === t.id && <Check className="w-4 h-4" />}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => handlePlayerSubmitVote('skip')}
                  className={`w-full py-2.5 rounded-xl border text-xs font-bold ${
                    myCurrentVote === 'skip'
                      ? 'bg-slate-600 border-white text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  Bỏ phiếu trắng (Không chọn ai)
                </button>
              </div>
            );
          })()}

        {/* MORNING / DISCUSSION / GAME OVER SUMMARY ON PLAYER DEVICE */}
        {[
          'morning_report',
          'hunter_shot',
          'day_discussion',
          'game_over',
        ].includes(game.phase) && (
          <div className="rounded-3xl bg-[#140e21] border border-purple-500/30 p-5 text-center space-y-3">
            {game.phase === 'game_over' && game.victory ? (
              <>
                <Award className="w-12 h-12 text-amber-400 mx-auto" />
                <h3 className="text-xl font-black text-amber-300">
                  {game.victory.title}
                </h3>
                <p className="text-xs text-slate-300">
                  {game.victory.description}
                </p>
              </>
            ) : (
              <>
                <Sun className="w-10 h-10 text-amber-400 mx-auto" />
                <h3 className="text-base font-black text-amber-200">
                  {game.phase === 'morning_report' &&
                    `Bình Minh Ngày ${game.dayNumber}`}
                  {game.phase === 'hunter_shot' &&
                    'Thợ Săn Đang Chọn Mục Tiêu!'}
                  {game.phase === 'day_discussion' &&
                    `Thảo Luận Ngày ${game.dayNumber}`}
                </h3>
                <p className="text-xs text-slate-300">
                  {getModeratorScript(game)}
                </p>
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
    <div
      className={`min-h-screen w-full relative overflow-x-hidden transition-colors duration-1000 font-sans ${bgClasses}`}
    >
      {/* Mystical Moonlight Background */}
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
              onClick={() => {
                if (simulatedPlayerId) setSimulatedPlayerId(null);
              }}
              className="w-9 h-9 rounded-xl bg-gradient-to-br from-red-700 to-purple-900 border border-amber-400/50 flex items-center justify-center shadow-lg"
            >
              {isNightVisual ? (
                <Moon className="w-5 h-5 text-amber-300" />
              ) : (
                <Sun className="w-5 h-5 text-amber-300" />
              )}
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
                {clientMode === 'landing' &&
                  'Hệ thống Quản trò & Chia bài QR đa thiết bị'}
                {clientMode === 'player' && 'Chế độ Điện thoại Người chơi'}
                {clientMode === 'host' &&
                  !game &&
                  'Sảnh chờ • Quét mã QR để vào phòng'}
                {clientMode === 'host' &&
                  game?.phase === 'role_reveal' &&
                  'Chia vai bí mật (Điện thoại & Chung máy)'}
                {clientMode === 'host' &&
                  game?.phase === 'night' &&
                  `Đêm thứ ${game.nightNumber} • Quản trò điều hành`}
                {clientMode === 'host' &&
                  game?.phase === 'morning_report' &&
                  `Bình minh Ngày ${game.dayNumber}`}
                {clientMode === 'host' &&
                  game?.phase === 'hunter_shot' &&
                  'Quyền bắn của Thợ săn'}
                {clientMode === 'host' &&
                  game?.phase === 'day_discussion' &&
                  `Ngày thứ ${game.dayNumber} • Thảo luận`}
                {clientMode === 'host' &&
                  game?.phase === 'day_voting' &&
                  `Ngày thứ ${game.dayNumber} • Bỏ phiếu`}
                {clientMode === 'host' &&
                  game?.phase === 'game_over' &&
                  'Trò chơi kết thúc'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* QR Modal shortcut for Host */}
            {clientMode === 'host' && roomCode && (
              <button
                onClick={() => setShowQrModal(true)}
                className="px-2.5 py-2 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-200 text-xs font-bold flex items-center gap-1.5 hover:bg-amber-500/30"
              >
                <QrCode className="w-4 h-4 text-amber-400" />
                <span className="hidden sm:inline">Mã QR</span>
              </button>
            )}

            {/* Sound Toggle */}
            <button
              onClick={() => setSoundEnabled((s) => !s)}
              className={`p-2 rounded-lg border text-xs flex items-center gap-1 transition ${
                soundEnabled
                  ? 'bg-purple-900/50 border-purple-500/40 text-amber-300'
                  : 'bg-slate-900/60 border-slate-700 text-slate-500'
              }`}
              title="Âm thanh"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>

            {/* Voice Toggle (Host) */}
            {clientMode === 'host' && (
              <button
                onClick={() => {
                  setAutoVoice((v) => !v);
                  if (autoVoice && window.speechSynthesis)
                    window.speechSynthesis.cancel();
                }}
                className={`p-2 rounded-lg border text-xs flex items-center gap-1 transition ${
                  autoVoice
                    ? 'bg-purple-900/50 border-purple-500/40 text-amber-300'
                    : 'bg-slate-900/60 border-slate-700 text-slate-500'
                }`}
                title="Giọng đọc tiếng Việt"
              >
                {autoVoice ? (
                  <Mic className="w-4 h-4" />
                ) : (
                  <MicOff className="w-4 h-4" />
                )}
              </button>
            )}

            {/* Auto Moderator Toggle */}
            {clientMode === 'host' && (
              <button
                onClick={() => setAutoModerator((a) => !a)}
                className={`p-2 rounded-lg border text-xs flex items-center gap-1 transition ${
                  autoModerator
                    ? 'bg-amber-600/25 border-amber-400/60 text-amber-200'
                    : 'bg-slate-900/60 border-slate-700 text-slate-400'
                }`}
                title="Chế độ Tự động"
              >
                <Zap className="w-4 h-4" />
                <span className="hidden md:inline">Tự động</span>
              </button>
            )}

            {/* Host Secret Dashboard Button */}
            {clientMode === 'host' && game && (
              <button
                onClick={() => {
                  setDashboardOpen(true);
                  setDashboardUnlocked(false);
                }}
                className="px-3 py-2 rounded-lg bg-gradient-to-r from-red-900/80 to-purple-900/80 border border-amber-500/40 text-amber-200 text-xs font-bold flex items-center gap-1.5 hover:brightness-110 transition shadow-md"
              >
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                <span>Quản Trò</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Simulation Banner when Host previews a player's phone */}
      {simulatedPlayerId && (
        <div className="bg-amber-500 text-slate-950 px-4 py-2 text-xs font-black flex items-center justify-between">
          <span>
            📱 Đang xem giả lập màn hình điện thoại của:{' '}
            {activeClientPlayer?.name || activeLobbyPlayer?.name}
          </span>
          <button
            onClick={() => setSimulatedPlayerId(null)}
            className="px-3 py-1 rounded-lg bg-slate-950 text-amber-300 text-xs font-bold"
          >
            Quay về màn hình Quản Trò
          </button>
        </div>
      )}

      {/* MAIN CONTAINER */}
      <main className="relative z-10 max-w-4xl mx-auto px-3 sm:px-6 py-6 pb-20">
        {/* ================================================================ */}
        {/* 0. LANDING CHOICE: HOST ROOM vs JOIN VIA QR                      */}
        {/* ================================================================ */}
        {clientMode === 'landing' && !simulatedPlayerId && (
          <div className="max-w-2xl mx-auto pt-4 space-y-6">
            <div className="text-center space-y-2.5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-purple-950/80 border border-amber-400/30 text-amber-300 text-xs font-bold">
                <QrCode className="w-3.5 h-3.5" /> Hỗ trợ quét mã QR chia bài
                riêng tư & Phe Thứ Ba
              </div>
              <h2 className="text-3xl sm:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-100 via-amber-300 to-red-400">
                Ngôi Làng Dưới Ánh Trăng
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 max-w-lg mx-auto">
                Quản trò tạo phòng và chiếu mã QR cho cả nhóm quét bằng điện
                thoại để nhận bài bí mật, soi vai ban đêm và bỏ phiếu trực tiếp.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Create Host Room */}
              <button
                disabled={!authReady}
                onClick={handleCreateHostRoom}
                className="group p-6 rounded-3xl bg-gradient-to-b from-[#1f132e] to-[#110b1c] border-2 border-amber-500/40 hover:border-amber-400 text-left space-y-4 shadow-2xl transition active:scale-[0.99]"
              >
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-red-600 to-amber-600 flex items-center justify-center shadow-lg group-hover:scale-105 transition">
                  <Crown className="w-7 h-7 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-amber-200">
                    Tạo Phòng (Quản Trò)
                  </h3>
                  <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                    Tạo mã phòng & mã QR để mọi người quét vào phòng. Điều hành
                    ban đêm, giọng đọc tiếng Việt và bảng kiểm soát bí mật.
                  </p>
                </div>
                <div className="pt-1 text-xs font-black text-amber-400 flex items-center gap-1">
                  {authReady ? 'Tạo phòng ngay' : 'Đang kết nối máy chủ...'}{' '}
                  <ChevronRight className="w-4 h-4" />
                </div>
              </button>

              {/* Join Player Room */}
              <button
                disabled={!authReady}
                onClick={() => {
                  soundEngine.playClick();
                  setClientMode('player');
                }}
                className="group p-6 rounded-3xl bg-gradient-to-b from-[#16152c] to-[#0d0c1a] border-2 border-purple-500/40 hover:border-purple-400 text-left space-y-4 shadow-2xl transition active:scale-[0.99]"
              >
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-700 flex items-center justify-center shadow-lg group-hover:scale-105 transition">
                  <Smartphone className="w-7 h-7 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-purple-200">
                    Vào Phòng (Người Chơi)
                  </h3>
                  <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                    Nhập mã phòng 6 ký tự (hoặc quét mã QR bằng camera điện
                    thoại) để nhận lá bài vai trò riêng trên máy của bạn.
                  </p>
                </div>
                <div className="pt-1 text-xs font-black text-purple-300 flex items-center gap-1">
                  Nhập mã phòng <ChevronRight className="w-4 h-4" />
                </div>
              </button>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* 1. PLAYER CLIENT VIEW (REAL OR SIMULATED)                        */}
        {/* ================================================================ */}
        {(clientMode === 'player' || simulatedPlayerId) &&
          renderPlayerDeviceScreen(Boolean(simulatedPlayerId))}

        {/* ================================================================ */}
        {/* 2. HOST LOBBY & GAME SETUP (WITH QR CODE)                        */}
        {/* ================================================================ */}
        {clientMode === 'host' &&
          !simulatedPlayerId &&
          (!game || roomData?.status === 'lobby') && (
            <div className="space-y-6">
              {/* QR Code & Room Sharing Card */}
              <section className="rounded-3xl bg-gradient-to-br from-[#1b122e] via-[#140d22] to-[#1a0d16] border border-amber-500/40 p-5 sm:p-6 shadow-2xl">
                <div className="flex flex-col md:flex-row items-center gap-6">
                  <div className="shrink-0 flex flex-col items-center gap-2">
                    <QrCodeSvg value={joinUrl} size={176} />
                    <span className="text-[11px] text-amber-300/90 font-bold">
                      Quét bằng Camera điện thoại
                    </span>
                  </div>

                  <div className="flex-1 text-center md:text-left space-y-3">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 text-xs font-bold">
                      {syncStatus === 'connected' ? (
                        <Wifi className="w-3.5 h-3.5" />
                      ) : (
                        <WifiOff className="w-3.5 h-3.5" />
                      )}
                      {syncStatus === 'connected'
                        ? 'Phòng trực tuyến đã sẵn sàng'
                        : 'Đang đồng bộ phòng...'}
                    </div>

                    <div>
                      <p className="text-xs text-slate-400">
                        Mã phòng mời người chơi:
                      </p>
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
                          className="px-3 py-2 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 text-xs font-bold flex items-center gap-1.5 hover:bg-amber-500/30"
                        >
                          {copiedLink ? (
                            <Check className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                          {copiedLink ? 'Đã chép link!' : 'Sao chép Link mời'}
                        </button>
                        <button
                          onClick={handleRegenerateRoomCode}
                          className="p-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 hover:text-white"
                          title="Đổi mã phòng mới"
                        >
                          <RefreshCw className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">
                      Người chơi có điện thoại chỉ cần quét mã QR để tự động vào
                      danh sách bên dưới. Ai không dùng điện thoại có thể thêm
                      thủ công để xem bài chung trên máy Quản trò.
                    </p>
                  </div>
                </div>
              </section>

              {/* Lobby Players Roster */}
              <section className="rounded-2xl bg-[#120e1e]/90 border border-purple-500/25 p-4 sm:p-6 shadow-xl space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-amber-400" />
                    <h3 className="font-bold text-base sm:text-lg text-amber-100">
                      Người Chơi Trong Phòng ({lobbyPlayers.length})
                    </h3>
                  </div>
                  <button
                    onClick={handleLoadSampleLobby}
                    className="px-3 py-1.5 rounded-xl bg-purple-900/50 border border-purple-400/40 text-purple-200 text-xs font-bold hover:bg-purple-800"
                  >
                    Nạp 8 người chơi mẫu
                  </button>
                </div>

                {/* Manual Add Player (For people sharing Host device) */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={offlinePlayerName}
                    onChange={(e) => setOfflinePlayerName(e.target.value)}
                    onKeyDown={(e) =>
                      e.key === 'Enter' && handleAddOfflinePlayer()
                    }
                    placeholder="Thêm tên người chơi (dùng chung máy Quản trò)..."
                    className="flex-1 bg-slate-950/80 border border-purple-500/30 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                  />
                  <button
                    onClick={handleAddOfflinePlayer}
                    className="px-4 py-2.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 font-bold text-sm hover:bg-amber-500/30 flex items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" /> Thêm
                  </button>
                </div>

                {/* Player Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                  {lobbyPlayers.map((lp) => (
                    <div
                      key={lp.id}
                      className="flex items-center justify-between gap-2 bg-purple-950/40 border border-purple-500/25 rounded-xl px-3 py-2.5"
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span
                          title={
                            lp.isRemote
                              ? 'Đã kết nối bằng điện thoại riêng'
                              : 'Dùng chung máy Quản trò'
                          }
                          className={`text-xs px-1.5 py-0.5 rounded shrink-0 ${
                            lp.isRemote
                              ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {lp.isRemote ? '📱' : '🎲'}
                        </span>
                        <input
                          type="text"
                          value={lp.name}
                          onChange={(e) =>
                            handleRenameLobbyPlayer(lp.id, e.target.value)
                          }
                          className="w-full bg-transparent text-sm text-slate-100 font-bold focus:outline-none focus:text-amber-300 truncate"
                        />
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => setSimulatedPlayerId(lp.id)}
                          title="Xem thử màn hình điện thoại của người này"
                          className="p-1.5 rounded-lg bg-slate-900/80 text-purple-300 hover:text-amber-300"
                        >
                          <Smartphone className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleRemoveLobbyPlayer(lp.id)}
                          title="Xóa khỏi phòng"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Role Allocation (Villagers + Werewolves + Third Party) */}
              <section className="rounded-2xl bg-[#120e1e]/90 border border-purple-500/25 p-4 sm:p-6 shadow-xl space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-base sm:text-lg text-amber-100 flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-amber-400" />
                      Phân Bổ Vai Trò (3 Phe)
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Tổng vai đã chọn:{' '}
                      <span
                        className={`font-bold ${
                          totalRolesSelected === lobbyPlayers.length
                            ? 'text-emerald-400'
                            : 'text-red-400'
                        }`}
                      >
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
                    className="px-3.5 py-2 rounded-xl bg-purple-800/60 border border-purple-400/40 text-purple-100 text-xs font-bold hover:bg-purple-700/70 flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Đề xuất bộ vai tự động
                  </button>
                </div>

                {/* 1. Phe Dân Làng */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2.5 flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5" /> Phe Dân Làng
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {VILLAGER_ROLE_IDS.map((id) => {
                      const role = ROLES[id];
                      const count = roleCounts[id] || 0;
                      return (
                        <div
                          key={id}
                          className={`flex items-center justify-between p-3 rounded-xl border transition ${
                            count > 0
                              ? role.bg
                              : 'bg-slate-950/50 border-slate-800/80 opacity-75'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 pr-2">
                            <span className="text-2xl">{role.icon}</span>
                            <div>
                              <p className={`font-bold text-sm ${role.color}`}>
                                {role.name}
                              </p>
                              <p className="text-[11px] text-slate-400 leading-snug">
                                {role.shortDesc}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={() => handleRoleCountChange(id, -1)}
                              className="w-7 h-7 rounded-lg bg-slate-900 border border-slate-700 hover:border-amber-400 flex items-center justify-center text-slate-200"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-6 text-center font-bold text-sm text-white">
                              {count}
                            </span>
                            <button
                              onClick={() => handleRoleCountChange(id, 1)}
                              className="w-7 h-7 rounded-lg bg-slate-900 border border-slate-700 hover:border-amber-400 flex items-center justify-center text-slate-200"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Phe Ma Sói */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-red-400 mb-2.5 flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5" /> Phe Ma Sói
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {WOLF_ROLE_IDS.map((id) => {
                      const role = ROLES[id];
                      const count = roleCounts[id] || 0;
                      return (
                        <div
                          key={id}
                          className={`flex items-center justify-between p-3 rounded-xl border transition ${
                            count > 0
                              ? role.bg
                              : 'bg-slate-950/50 border-slate-800/80 opacity-75'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 pr-2">
                            <span className="text-2xl">{role.icon}</span>
                            <div>
                              <p className={`font-bold text-sm ${role.color}`}>
                                {role.name}
                              </p>
                              <p className="text-[11px] text-slate-400 leading-snug">
                                {role.shortDesc}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={() => handleRoleCountChange(id, -1)}
                              className="w-7 h-7 rounded-lg bg-slate-900 border border-slate-700 hover:border-red-400 flex items-center justify-center text-slate-200"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-6 text-center font-bold text-sm text-white">
                              {count}
                            </span>
                            <button
                              onClick={() => handleRoleCountChange(id, 1)}
                              className="w-7 h-7 rounded-lg bg-slate-900 border border-slate-700 hover:border-red-400 flex items-center justify-center text-slate-200"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Phe Thứ Ba (Độc Lập / Trung Lập) */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-purple-300 mb-2.5 flex items-center gap-1.5">
                    <Crown className="w-3.5 h-3.5 text-purple-400" /> Phe Thứ Ba
                    (Độc Lập / Trung Lập)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {THIRD_PARTY_ROLE_IDS.map((id) => {
                      const role = ROLES[id];
                      const count = roleCounts[id] || 0;
                      return (
                        <div
                          key={id}
                          className={`flex items-center justify-between p-3 rounded-xl border transition ${
                            count > 0
                              ? role.bg
                              : 'bg-slate-950/50 border-slate-800/80 opacity-75'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 pr-2">
                            <span className="text-2xl">{role.icon}</span>
                            <div>
                              <p className={`font-bold text-sm ${role.color}`}>
                                {role.name}
                              </p>
                              <p className="text-[11px] text-slate-400 leading-snug">
                                {role.shortDesc}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={() => handleRoleCountChange(id, -1)}
                              className="w-7 h-7 rounded-lg bg-slate-900 border border-slate-700 hover:border-purple-400 flex items-center justify-center text-slate-200"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-6 text-center font-bold text-sm text-white">
                              {count}
                            </span>
                            <button
                              onClick={() => handleRoleCountChange(id, 1)}
                              className="w-7 h-7 rounded-lg bg-slate-900 border border-slate-700 hover:border-purple-400 flex items-center justify-center text-slate-200"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* Rules Configuration */}
              <section className="rounded-2xl bg-[#120e1e]/90 border border-purple-500/25 p-4 sm:p-6 shadow-xl">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <h3 className="font-bold text-base sm:text-lg text-amber-100 flex items-center gap-2">
                    <Settings className="w-5 h-5 text-amber-400" />
                    Luật Chơi
                  </h3>
                  <div className="flex rounded-xl bg-slate-950/80 p-1 border border-purple-500/25">
                    <button
                      onClick={() =>
                        setRules({ ...DEFAULT_RULES, mode: 'traditional' })
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                        rules.mode === 'traditional'
                          ? 'bg-amber-500 text-slate-950'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Truyền thống
                    </button>
                    <button
                      onClick={() =>
                        setRules((r) => ({ ...r, mode: 'custom' }))
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                        rules.mode === 'custom'
                          ? 'bg-purple-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Tùy chỉnh
                    </button>
                  </div>
                </div>

                {rules.mode === 'traditional' ? (
                  <p className="text-xs sm:text-sm text-slate-300 bg-purple-950/40 border border-purple-500/20 rounded-xl p-3.5 leading-relaxed">
                    Luật Ma Sói chuẩn: Tiên tri soi chỉ báo <strong>Phe</strong>
                    , gọi giả vai đã chết ban đêm, ẩn nguyên nhân chết buổi
                    sáng, Già làng chịu 1 lần Sói cắn, Sói con chết → cắn 2
                    người đêm sau, Thằng Ngố thắng khi bị treo cổ ban ngày, Kẻ
                    Đốt Đền châm lửa xuyên Bảo vệ.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                    {[
                      {
                        key: 'seerRevealsExactRole',
                        label:
                          'Tiên tri soi lộ chính xác Vai trò (thay vì chỉ Phe)',
                      },
                      {
                        key: 'bluffDeadRoles',
                        label: 'Gọi giả vai đã chết vào ban đêm',
                      },
                      {
                        key: 'showDeathCause',
                        label: 'Hiển thị nguyên nhân chết buổi sáng',
                      },
                      {
                        key: 'elderShield',
                        label: 'Già làng chịu được 1 lần Sói cắn đầu tiên',
                      },
                      {
                        key: 'elderCurseOnVillagerKill',
                        label:
                          'Dân treo cổ/đầu độc Già làng → Mất hết kỹ năng làng',
                      },
                      {
                        key: 'skCounterKillsWolf',
                        label:
                          'Sói cắn Sát Thủ Bóng Đêm → Bị phản đòn chết 1 Sói',
                      },
                      {
                        key: 'wolfCubDoubleBite',
                        label: 'Sói con chết → Đêm sau Sói cắn 2 người',
                      },
                      {
                        key: 'mixedLoversSoloWin',
                        label: 'Cặp đôi khác phe có điều kiện thắng riêng',
                      },
                      {
                        key: 'witchCanSelfHeal',
                        label: 'Phù thủy được tự cứu mình',
                      },
                      {
                        key: 'witchOnePotionPerNight',
                        label: 'Phù thủy chỉ dùng tối đa 1 bình/đêm',
                      },
                    ].map((item) => (
                      <label
                        key={item.key}
                        className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-950/60 border border-purple-500/20 cursor-pointer hover:border-amber-500/40"
                      >
                        <span className="text-slate-200">{item.label}</span>
                        <input
                          type="checkbox"
                          checked={rules[item.key]}
                          onChange={(e) =>
                            setRules((r) => ({
                              ...r,
                              [item.key]: e.target.checked,
                            }))
                          }
                          className="w-4 h-4 accent-amber-500 shrink-0"
                        />
                      </label>
                    ))}

                    <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-950/60 border border-purple-500/20">
                      <span className="text-slate-200">Xử lý hòa phiếu</span>
                      <select
                        value={rules.tieHandling}
                        onChange={(e) =>
                          setRules((r) => ({
                            ...r,
                            tieHandling: e.target.value,
                          }))
                        }
                        className="bg-slate-900 border border-purple-500/40 rounded-lg px-2 py-1 text-xs text-amber-200"
                      >
                        <option value="revote">Bỏ phiếu lại</option>
                        <option value="no_lynch">Không treo cổ ai</option>
                      </select>
                    </div>

                    <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-950/60 border border-purple-500/20">
                      <span className="text-slate-200">
                        Thời gian thảo luận (giây)
                      </span>
                      <input
                        type="number"
                        min={30}
                        max={600}
                        step={30}
                        value={rules.discussionSeconds}
                        onChange={(e) =>
                          setRules((r) => ({
                            ...r,
                            discussionSeconds: Math.max(
                              30,
                              Number(e.target.value) || 180
                            ),
                          }))
                        }
                        className="w-20 bg-slate-900 border border-purple-500/40 rounded-lg px-2 py-1 text-xs text-amber-200 text-center"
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
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-red-700 via-red-600 to-amber-600 hover:brightness-110 active:scale-[0.99] transition text-white font-black text-lg tracking-wider shadow-[0_0_30px_rgba(220,38,38,0.45)] border border-amber-400/50 flex items-center justify-center gap-2.5"
              >
                <Moon className="w-6 h-6 text-amber-200" />
                CHIA VAI & BẮT ĐẦU VÁN CHƠI
              </button>
            </div>
          )}

        {/* ================================================================ */}
        {/* 3. HOST ROLE DISTRIBUTION MONITOR (REMOTE + SHARED DEVICE)       */}
        {/* ================================================================ */}
        {clientMode === 'host' &&
          !simulatedPlayerId &&
          game?.phase === 'role_reveal' && (
            <div className="max-w-2xl mx-auto space-y-5 pt-2">
              <div className="rounded-3xl bg-gradient-to-b from-[#1a122b] to-[#0d0917] border border-amber-500/40 p-6 space-y-4 shadow-2xl">
                <div className="text-center space-y-1">
                  <h2 className="text-2xl font-black text-amber-300">
                    Phát Bài Bí Mật Cho Người Chơi
                  </h2>
                  <p className="text-xs text-slate-300">
                    Các máy đã quét QR tự động nhận bài trên điện thoại riêng.
                    Với người chơi dùng chung máy Quản trò, bấm vào tên họ để
                    cho xem riêng.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {game.players.map((p) => (
                    <div
                      key={p.id}
                      className={`p-3.5 rounded-2xl border flex items-center justify-between gap-2 ${
                        p.roleConfirmed
                          ? 'bg-emerald-950/40 border-emerald-500/50'
                          : 'bg-slate-950/70 border-purple-500/30'
                      }`}
                    >
                      <div>
                        <p className="font-bold text-sm text-white flex items-center gap-1.5">
                          <span>{p.isRemote ? '📱' : '🎲'}</span> {p.name}
                        </p>
                        <p
                          className={`text-[11px] font-semibold ${
                            p.roleConfirmed
                              ? 'text-emerald-400'
                              : 'text-amber-300/80'
                          }`}
                        >
                          {p.roleConfirmed
                            ? '✓ Đã xác nhận xem vai'
                            : 'Đang chờ xem vai...'}
                        </p>
                      </div>
                      <button
                        onClick={() => setSimulatedPlayerId(p.id)}
                        className="px-3 py-2 rounded-xl bg-purple-800/70 hover:bg-purple-700 border border-purple-400/40 text-xs font-bold text-white flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" /> Mở thẻ bài
                      </button>
                    </div>
                  ))}
                </div>

                <button
                  onClick={() =>
                    commitGameUpdate((prev) => startNightPhase(prev, 1))
                  }
                  className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-500 to-red-600 text-white font-black text-base shadow-lg hover:brightness-110 transition flex items-center justify-center gap-2"
                >
                  <Moon className="w-5 h-5" /> TẤT CẢ ĐÃ SẴN SÀNG → VÀO ĐÊM THỨ
                  1
                </button>
              </div>
            </div>
          )}

        {/* ================================================================ */}
        {/* 4. HOST NIGHT PHASE ENGINE                                       */}
        {/* ================================================================ */}
        {clientMode === 'host' &&
          !simulatedPlayerId &&
          game?.phase === 'night' &&
          (() => {
            const step = currentNightStep;
            const script = getModeratorScript(game);
            const livingPlayers = game.players.filter((p) => p.alive);
            const livingWolves = livingPlayers.filter((p) =>
              huntsWithWolves(p)
            );
            const maxWolfTargets = game.wolvesDoubleBiteTonight
              ? Math.min(2, livingPlayers.length)
              : 1;

            // Check if a remote player submitted an action for this step
            const remoteSignal = roomData?.remoteNightInputs?.[step];

            const stepMeta = {
              night_intro: {
                title: `Màn Đêm Buông Xuống (Đêm ${game.nightNumber})`,
                icon: '🌙',
              },
              cupid: { title: 'Cupid – Se Duyên Cặp Đôi', icon: '💘' },
              lovers_meet: { title: 'Cặp Đôi Nhận Mặt Nhau', icon: '💞' },
              doppelganger: { title: 'Kẻ Nhân Bản – Chọn Bản Gốc', icon: '🎭' },
              guard: { title: 'Bảo Vệ – Chọn Người Che Chở', icon: '🛡️' },
              wolves: {
                title: game.wolvesDoubleBiteTonight
                  ? 'Phe Ma Sói – Cắn 2 Nạn Nhân!'
                  : 'Phe Ma Sói – Chọn Nạn Nhân',
                icon: '🐺',
              },
              cursed_wolf: {
                title: 'Sói Nguyền – Nguyền Rủa Nạn Nhân',
                icon: '🩸🐺',
              },
              white_wolf: {
                title: 'Sói Trắng – Ám Sát Đồng Bọn',
                icon: '🤍🐺',
              },
              serial_killer: {
                title: 'Sát Thủ Bóng Đêm – Ám Sát Riêng',
                icon: '🗡️',
              },
              arsonist: {
                title: 'Kẻ Đốt Đền – Tẩm Xăng / Châm Lửa',
                icon: '🔥',
              },
              seer: { title: 'Tiên Tri – Soi Thấu Tâm Can', icon: '🔮' },
              witch: { title: 'Phù Thủy – Bình Cứu & Bình Độc', icon: '🧪' },
              night_outro: { title: 'Kết Thúc Màn Đêm', icon: '🌅' },
            }[step] || { title: 'Điều hành ban đêm', icon: '🌙' };

            const toggleTargetSelection = (id, maxSelect = 1) => {
              soundEngine.playClick();
              setSelectedTargets((prev) => {
                if (prev.includes(id)) return prev.filter((x) => x !== id);
                if (maxSelect === 1) return [id];
                if (prev.length >= maxSelect) return [...prev.slice(1), id];
                return [...prev, id];
              });
            };

            return (
              <div className="space-y-5">
                {/* Progress */}
                <div className="flex items-center justify-between text-xs text-purple-300/80">
                  <span>
                    Bước {game.nightStepIndex + 1} / {game.nightQueue.length}
                  </span>
                  <div className="flex gap-1">
                    {game.nightQueue.map((s, idx) => (
                      <div
                        key={s + idx}
                        className={`h-1.5 rounded-full transition-all ${
                          idx < game.nightStepIndex
                            ? 'w-4 bg-emerald-500'
                            : idx === game.nightStepIndex
                            ? 'w-7 bg-amber-400'
                            : 'w-3 bg-purple-900'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Moderator Script */}
                <div className="rounded-2xl bg-gradient-to-br from-[#1b1230] to-[#110b1f] border border-amber-500/35 p-4 sm:p-5 shadow-xl">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl">{stepMeta.icon}</span>
                      <div>
                        <p className="text-[11px] uppercase tracking-wider text-amber-400 font-bold">
                          Lời dẫn Quản trò
                        </p>
                        <h2 className="text-lg sm:text-xl font-black text-white">
                          {stepMeta.title}
                        </h2>
                      </div>
                    </div>
                    <button
                      onClick={() => speakVietnamese(script, true)}
                      className="px-3 py-2 rounded-xl bg-purple-800/60 hover:bg-purple-700 border border-purple-400/40 text-amber-200 text-xs font-bold flex items-center gap-1.5 shrink-0"
                    >
                      <Volume2 className="w-4 h-4" /> Đọc lời dẫn
                    </button>
                  </div>
                  <p className="mt-3 text-sm sm:text-base italic text-amber-100/90 bg-slate-950/60 p-3.5 rounded-xl border border-purple-500/20">
                    “{script}”
                  </p>
                </div>

                {/* LIVE REMOTE PLAYER SIGNAL BANNER */}
                {remoteSignal && !isCurrentNightRoleDead && (
                  <div className="rounded-2xl bg-emerald-950/70 border border-emerald-400/60 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="text-xs text-emerald-200">
                      <span className="font-black block text-sm text-emerald-300">
                        📱 Tín hiệu từ điện thoại của {remoteSignal.playerName}:
                      </span>
                      {remoteSignal.targets?.length > 0 && (
                        <span>
                          Đã chọn:{' '}
                          <strong>
                            {remoteSignal.targets
                              .map(
                                (id) =>
                                  game.players.find((p) => p.id === id)?.name
                              )
                              .join(', ')}
                          </strong>
                        </span>
                      )}
                      {remoteSignal.arsonMode && (
                        <span>
                          Hành động:{' '}
                          <strong>
                            {remoteSignal.arsonMode === 'ignite'
                              ? '🔥 CHÂM LỬA'
                              : '🛢️ Tẩm xăng'}
                          </strong>
                        </span>
                      )}
                      {typeof remoteSignal.infect === 'boolean' && (
                        <span>
                          Quyết định nguyền rủa:{' '}
                          <strong>
                            {remoteSignal.infect ? 'CÓ' : 'KHÔNG'}
                          </strong>
                        </span>
                      )}
                      {(remoteSignal.useHeal || remoteSignal.poisonTarget) && (
                        <span>
                          Phù thủy:{' '}
                          {remoteSignal.useHeal ? 'Cứu nạn nhân ' : ''}
                          {remoteSignal.poisonTarget
                            ? `Độc ${
                                game.players.find(
                                  (p) => p.id === remoteSignal.poisonTarget
                                )?.name
                              }`
                            : ''}
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => {
                        if (
                          step === 'cupid' &&
                          remoteSignal.targets?.length === 2
                        ) {
                          advanceNightStep({ lovers: remoteSignal.targets });
                        } else if (
                          step === 'doppelganger' &&
                          remoteSignal.targets?.[0]
                        ) {
                          advanceNightStep({
                            doppelgangerTargetId: remoteSignal.targets[0],
                          });
                        } else if (
                          step === 'guard' &&
                          remoteSignal.targets?.[0]
                        ) {
                          advanceNightStep({
                            nightActions: {
                              protectedId: remoteSignal.targets[0],
                            },
                          });
                        } else if (step === 'wolves') {
                          advanceNightStep({
                            nightActions: {
                              wolfTargets: remoteSignal.targets || [],
                            },
                          });
                        } else if (step === 'cursed_wolf') {
                          const firstWolfTarget =
                            game.nightActions?.wolfTargets?.[0];
                          advanceNightStep({
                            alphaInfectUsed:
                              game.alphaInfectUsed ||
                              Boolean(remoteSignal.infect && firstWolfTarget),
                            nightActions: {
                              alphaInfectedId:
                                remoteSignal.infect && firstWolfTarget
                                  ? firstWolfTarget
                                  : null,
                            },
                          });
                        } else if (step === 'white_wolf') {
                          advanceNightStep({
                            nightActions: {
                              whiteWolfTarget:
                                remoteSignal.targets?.[0] || null,
                            },
                          });
                        } else if (
                          step === 'serial_killer' &&
                          remoteSignal.targets?.[0]
                        ) {
                          advanceNightStep({
                            nightActions: { skTarget: remoteSignal.targets[0] },
                          });
                        } else if (step === 'arsonist') {
                          advanceNightStep({
                            nightActions: {
                              arsonistAction: {
                                mode: remoteSignal.arsonMode || 'douse',
                                targetId: remoteSignal.targets?.[0] || null,
                              },
                            },
                          });
                        } else if (
                          step === 'seer' &&
                          remoteSignal.targets?.[0]
                        ) {
                          advanceNightStep({
                            nightActions: {
                              seerTarget: remoteSignal.targets[0],
                            },
                          });
                        } else if (step === 'witch') {
                          const victimId =
                            game.nightActions?.wolfTargets?.[0] || null;
                          advanceNightStep({
                            witchHealUsed:
                              game.witchHealUsed ||
                              Boolean(remoteSignal.useHeal),
                            witchPoisonUsed:
                              game.witchPoisonUsed ||
                              Boolean(remoteSignal.poisonTarget),
                            nightActions: {
                              witchHealedId: remoteSignal.useHeal
                                ? victimId
                                : null,
                              witchPoisonedId:
                                remoteSignal.poisonTarget || null,
                            },
                          });
                        }
                      }}
                      className="px-4 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs shrink-0 hover:bg-emerald-400"
                    >
                      Áp dụng & Tiếp tục
                    </button>
                  </div>
                )}

                {/* DEAD ROLE BLUFFING */}
                {isCurrentNightRoleDead && (
                  <div className="rounded-2xl bg-red-950/75 border-2 border-red-500/70 p-4 space-y-3">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="w-6 h-6 text-red-400 shrink-0 mt-0.5" />
                      <div>
                        <h3 className="font-black text-red-200 text-sm">
                          ⚠️ VAI NÀY ĐÃ CHẾT — CHẾ ĐỘ GỌI GIẢ
                        </h3>
                        <p className="text-xs text-red-200/80 mt-1">
                          Chờ vài giây rồi nhấn tiếp tục để dân làng không biết
                          vai này đã bị loại.
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => advanceNightStep()}
                      className="w-full py-3.5 rounded-xl bg-red-700 hover:bg-red-600 text-white font-bold text-sm flex items-center justify-center gap-2"
                    >
                      {bluffCountdown > 0
                        ? `Đang giả vờ chờ (${bluffCountdown}s)...`
                        : 'Hoàn tất gọi giả & Tiếp tục'}
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* STEP INTERACTIVE CONTROLS (HOST OVERRIDE / SHARED DEVICE) */}
                {!isCurrentNightRoleDead && (
                  <div className="rounded-2xl bg-[#120e1e]/90 border border-purple-500/25 p-4 sm:p-6 space-y-4">
                    {step === 'night_intro' && (
                      <div className="text-center space-y-4 py-3">
                        <p className="text-sm text-slate-300">
                          Đảm bảo cả làng đã nhắm mắt trước khi gọi vai đầu
                          tiên.
                        </p>
                        <button
                          onClick={() => advanceNightStep()}
                          className="px-8 py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 font-black text-sm inline-flex items-center gap-2"
                        >
                          Bắt đầu gọi các vai{' '}
                          <ChevronRight className="w-5 h-5" />
                        </button>
                      </div>
                    )}

                    {step === 'cupid' && (
                      <div className="space-y-4">
                        <p className="text-xs text-pink-200">
                          Chọn 2 người yêu nhau:
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                          {livingPlayers.map((p) => {
                            const selected = selectedTargets.includes(p.id);
                            return (
                              <button
                                key={p.id}
                                onClick={() => toggleTargetSelection(p.id, 2)}
                                className={`p-3 rounded-xl border text-left flex items-center justify-between ${
                                  selected
                                    ? 'bg-pink-900/60 border-pink-400 text-white'
                                    : 'bg-slate-950/60 border-purple-500/25 text-slate-200'
                                }`}
                              >
                                <span className="font-bold text-sm">
                                  {p.name}
                                </span>
                                {selected && (
                                  <Heart className="w-4 h-4 text-pink-400 fill-pink-400" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                        <button
                          disabled={selectedTargets.length !== 2}
                          onClick={() =>
                            advanceNightStep({ lovers: [...selectedTargets] })
                          }
                          className="w-full py-3.5 rounded-xl bg-pink-600 disabled:opacity-40 text-white font-bold text-sm"
                        >
                          Xác nhận ghép đôi ({selectedTargets.length}/2)
                        </button>
                      </div>
                    )}

                    {step === 'lovers_meet' && (
                      <div className="text-center space-y-4 py-3">
                        <div className="p-4 rounded-xl bg-pink-950/40 border border-pink-500/40 inline-block">
                          <p className="text-xs text-pink-300 mb-1">
                            Cặp đôi đêm nay:
                          </p>
                          <p className="text-lg font-black text-pink-200">
                            {game.lovers
                              .map(
                                (id) =>
                                  game.players.find((p) => p.id === id)?.name
                              )
                              .join(' 💘 ')}
                          </p>
                        </div>
                        <div>
                          <button
                            onClick={() => advanceNightStep()}
                            className="px-8 py-3.5 rounded-xl bg-amber-500 text-slate-950 font-black text-sm"
                          >
                            Hai người đã nhận mặt & Nhắm mắt
                          </button>
                        </div>
                      </div>
                    )}

                    {step === 'doppelganger' && (
                      <div className="space-y-4">
                        <p className="text-xs text-violet-200">
                          Kẻ Nhân Bản chọn 1 người làm Bản gốc:
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                          {livingPlayers.map((p) => (
                            <button
                              key={p.id}
                              onClick={() => toggleTargetSelection(p.id, 1)}
                              className={`p-3 rounded-xl border text-left font-bold text-sm ${
                                selectedTargets[0] === p.id
                                  ? 'bg-violet-800 border-violet-300 text-white'
                                  : 'bg-slate-950/60 border-purple-500/25 text-slate-200'
                              }`}
                            >
                              {p.name}
                            </button>
                          ))}
                        </div>
                        <button
                          disabled={selectedTargets.length !== 1}
                          onClick={() =>
                            advanceNightStep({
                              doppelgangerTargetId: selectedTargets[0],
                            })
                          }
                          className="w-full py-3.5 rounded-xl bg-violet-600 disabled:opacity-40 text-white font-bold text-sm"
                        >
                          Xác nhận Bản gốc
                        </button>
                      </div>
                    )}

                    {step === 'guard' && (
                      <div className="space-y-4">
                        <p className="text-xs text-cyan-200">
                          Chọn 1 người để Bảo vệ che chở đêm nay:
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                          {livingPlayers.map((p) => {
                            const locked = p.id === game.lastProtectedId;
                            const selected = selectedTargets.includes(p.id);
                            return (
                              <button
                                key={p.id}
                                disabled={locked}
                                onClick={() => toggleTargetSelection(p.id, 1)}
                                className={`p-3 rounded-xl border text-left flex items-center justify-between ${
                                  locked
                                    ? 'bg-slate-900/40 border-slate-800 text-slate-500'
                                    : selected
                                    ? 'bg-cyan-900/60 border-cyan-400 text-white'
                                    : 'bg-slate-950/60 border-purple-500/25 text-slate-200'
                                }`}
                              >
                                <span className="font-bold text-sm">
                                  {p.name}
                                </span>
                                {locked && <Lock className="w-3.5 h-3.5" />}
                              </button>
                            );
                          })}
                        </div>
                        <button
                          disabled={selectedTargets.length !== 1}
                          onClick={() =>
                            advanceNightStep({
                              nightActions: { protectedId: selectedTargets[0] },
                            })
                          }
                          className="w-full py-3.5 rounded-xl bg-cyan-600 disabled:opacity-40 text-white font-bold text-sm"
                        >
                          Xác nhận Bảo vệ
                        </button>
                      </div>
                    )}

                    {step === 'wolves' && (
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-red-950/40 border border-red-500/30">
                          <button
                            onClick={() => setShowWolfRoster((s) => !s)}
                            className="text-xs font-bold text-red-300 flex items-center gap-1.5"
                          >
                            {showWolfRoster ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                            {showWolfRoster
                              ? `Bầy Sói sống: ${livingWolves
                                  .map((w) => w.name)
                                  .join(', ')}`
                              : 'Xem danh sách Sói (chỉ Quản trò)'}
                          </button>
                          {game.rules.littleGirlPeek &&
                            isRoleAlive(game.players, 'little_girl') && (
                              <span className="text-[11px] bg-rose-900/60 text-rose-200 px-2 py-1 rounded-lg">
                                👧 Cô bé còn sống
                              </span>
                            )}
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                          {livingPlayers.map((p) => {
                            const selected = selectedTargets.includes(p.id);
                            return (
                              <button
                                key={p.id}
                                onClick={() =>
                                  toggleTargetSelection(p.id, maxWolfTargets)
                                }
                                className={`p-3 rounded-xl border text-left flex items-center justify-between ${
                                  selected
                                    ? 'bg-red-900/70 border-red-400 text-white'
                                    : 'bg-slate-950/60 border-purple-500/25 text-slate-200'
                                }`}
                              >
                                <span className="font-bold text-sm">
                                  {p.name}
                                </span>
                                {selected && (
                                  <Skull className="w-4 h-4 text-red-300" />
                                )}
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex gap-2">
                          <button
                            disabled={selectedTargets.length !== maxWolfTargets}
                            onClick={() =>
                              advanceNightStep({
                                nightActions: {
                                  wolfTargets: [...selectedTargets],
                                },
                              })
                            }
                            className="flex-1 py-3.5 rounded-xl bg-red-700 hover:bg-red-600 disabled:opacity-40 text-white font-bold text-sm"
                          >
                            Xác nhận Sói cắn ({selectedTargets.length}/
                            {maxWolfTargets})
                          </button>
                          <button
                            onClick={() =>
                              advanceNightStep({
                                nightActions: { wolfTargets: [] },
                              })
                            }
                            className="px-4 py-3.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
                          >
                            Không cắn
                          </button>
                        </div>
                      </div>
                    )}

                    {step === 'cursed_wolf' &&
                      (() => {
                        const firstTarget = game.players.find(
                          (p) => p.id === game.nightActions?.wolfTargets?.[0]
                        );
                        return (
                          <div className="space-y-4 text-center">
                            {firstTarget ? (
                              <>
                                <p className="text-sm text-slate-200">
                                  Nạn nhân bị cắn đêm nay:{' '}
                                  <strong className="text-red-400">
                                    {firstTarget.name}
                                  </strong>
                                </p>
                                <div className="flex gap-2.5">
                                  <button
                                    onClick={() =>
                                      advanceNightStep({
                                        alphaInfectUsed: true,
                                        nightActions: {
                                          alphaInfectedId: firstTarget.id,
                                        },
                                      })
                                    }
                                    className="flex-1 py-3.5 rounded-xl bg-rose-700 text-white font-bold text-sm"
                                  >
                                    🩸 Nguyền rủa thành Sói
                                  </button>
                                  <button
                                    onClick={() => advanceNightStep()}
                                    className="flex-1 py-3.5 rounded-xl bg-slate-800 text-slate-200 font-bold text-sm"
                                  >
                                    Không dùng
                                  </button>
                                </div>
                              </>
                            ) : (
                              <button
                                onClick={() => advanceNightStep()}
                                className="px-6 py-3 rounded-xl bg-slate-800 text-white font-bold text-sm"
                              >
                                Không có nạn nhân → Tiếp tục
                              </button>
                            )}
                          </div>
                        );
                      })()}

                    {step === 'white_wolf' &&
                      (() => {
                        const otherWolves = livingWolves.filter(
                          (w) => w.role !== 'white_wolf'
                        );
                        return (
                          <div className="space-y-4">
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                              {otherWolves.map((p) => (
                                <button
                                  key={p.id}
                                  onClick={() => toggleTargetSelection(p.id, 1)}
                                  className={`p-3 rounded-xl border text-left font-bold text-sm ${
                                    selectedTargets[0] === p.id
                                      ? 'bg-slate-200 text-slate-950 border-white'
                                      : 'bg-slate-950/60 border-purple-500/25 text-slate-200'
                                  }`}
                                >
                                  {p.name}
                                </button>
                              ))}
                            </div>
                            <div className="flex gap-2">
                              {selectedTargets.length === 1 && (
                                <button
                                  onClick={() =>
                                    advanceNightStep({
                                      nightActions: {
                                        whiteWolfTarget: selectedTargets[0],
                                      },
                                    })
                                  }
                                  className="flex-1 py-3.5 rounded-xl bg-red-700 text-white font-bold text-sm"
                                >
                                  Ám sát Sói này
                                </button>
                              )}
                              <button
                                onClick={() => advanceNightStep()}
                                className="flex-1 py-3.5 rounded-xl bg-slate-800 text-slate-200 font-bold text-sm"
                              >
                                Bỏ qua
                              </button>
                            </div>
                          </div>
                        );
                      })()}

                    {step === 'serial_killer' && (
                      <div className="space-y-4">
                        <p className="text-xs text-fuchsia-200">
                          Chọn nạn nhân của Sát Thủ Bóng Đêm:
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                          {livingPlayers.map((p) => (
                            <button
                              key={p.id}
                              onClick={() => toggleTargetSelection(p.id, 1)}
                              className={`p-3 rounded-xl border text-left font-bold text-sm ${
                                selectedTargets[0] === p.id
                                  ? 'bg-fuchsia-800 border-fuchsia-300 text-white'
                                  : 'bg-slate-950/60 border-purple-500/25 text-slate-200'
                              }`}
                            >
                              {p.name}
                            </button>
                          ))}
                        </div>
                        <div className="flex gap-2">
                          <button
                            disabled={selectedTargets.length !== 1}
                            onClick={() =>
                              advanceNightStep({
                                nightActions: { skTarget: selectedTargets[0] },
                              })
                            }
                            className="flex-1 py-3.5 rounded-xl bg-fuchsia-700 disabled:opacity-40 text-white font-bold text-sm"
                          >
                            Xác nhận Ám sát
                          </button>
                          <button
                            onClick={() => advanceNightStep()}
                            className="px-4 py-3.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
                          >
                            Bỏ qua
                          </button>
                        </div>
                      </div>
                    )}

                    {step === 'arsonist' &&
                      (() => {
                        const dousedList = livingPlayers.filter(
                          (p) => p.doused
                        );
                        return (
                          <div className="space-y-4">
                            <div className="flex rounded-xl bg-slate-950 p-1 border border-orange-500/30">
                              <button
                                onClick={() => setArsonistMode('douse')}
                                className={`flex-1 py-2 rounded-lg text-xs font-bold ${
                                  arsonistMode === 'douse'
                                    ? 'bg-orange-600 text-white'
                                    : 'text-slate-400'
                                }`}
                              >
                                🛢️ Tẩm xăng 1 nhà
                              </button>
                              <button
                                onClick={() => setArsonistMode('ignite')}
                                className={`flex-1 py-2 rounded-lg text-xs font-bold ${
                                  arsonistMode === 'ignite'
                                    ? 'bg-red-600 text-white'
                                    : 'text-slate-400'
                                }`}
                              >
                                🔥 Châm lửa thiêu rụi ({dousedList.length} nhà
                                đã tẩm)
                              </button>
                            </div>

                            {arsonistMode === 'douse' ? (
                              <>
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                                  {livingPlayers.map((p) => (
                                    <button
                                      key={p.id}
                                      onClick={() =>
                                        toggleTargetSelection(p.id, 1)
                                      }
                                      className={`p-3 rounded-xl border text-left flex items-center justify-between ${
                                        selectedTargets[0] === p.id
                                          ? 'bg-orange-700 border-amber-300 text-white'
                                          : 'bg-slate-950/60 border-orange-500/25 text-slate-200'
                                      }`}
                                    >
                                      <span className="font-bold text-sm">
                                        {p.name}
                                      </span>
                                      {p.doused && (
                                        <span className="text-[10px] text-orange-300">
                                          🛢️
                                        </span>
                                      )}
                                    </button>
                                  ))}
                                </div>
                                <button
                                  disabled={selectedTargets.length !== 1}
                                  onClick={() =>
                                    advanceNightStep({
                                      nightActions: {
                                        arsonistAction: {
                                          mode: 'douse',
                                          targetId: selectedTargets[0],
                                        },
                                      },
                                    })
                                  }
                                  className="w-full py-3.5 rounded-xl bg-orange-600 disabled:opacity-40 text-white font-bold text-sm"
                                >
                                  Xác nhận Tẩm xăng
                                </button>
                              </>
                            ) : (
                              <button
                                onClick={() =>
                                  advanceNightStep({
                                    nightActions: {
                                      arsonistAction: {
                                        mode: 'ignite',
                                        targetId: null,
                                      },
                                    },
                                  })
                                }
                                className="w-full py-4 rounded-xl bg-red-600 hover:bg-red-500 text-white font-black text-sm"
                              >
                                🔥 KÍCH NỔ CHÂM LỬA TOÀN BỘ NHÀ ĐÃ TẨM XĂNG
                              </button>
                            )}
                          </div>
                        );
                      })()}

                    {step === 'seer' && (
                      <div className="space-y-4">
                        {!seerResult ? (
                          <>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                              {livingPlayers.map((p) => (
                                <button
                                  key={p.id}
                                  onClick={() => toggleTargetSelection(p.id, 1)}
                                  className={`p-3 rounded-xl border text-left font-bold text-sm ${
                                    selectedTargets[0] === p.id
                                      ? 'bg-purple-800/70 border-purple-300 text-white'
                                      : 'bg-slate-950/60 border-purple-500/25 text-slate-200'
                                  }`}
                                >
                                  {p.name}
                                </button>
                              ))}
                            </div>
                            <button
                              disabled={selectedTargets.length !== 1}
                              onClick={() => {
                                const target = game.players.find(
                                  (p) => p.id === selectedTargets[0]
                                );
                                const roleMeta = ROLES[target.role];
                                const isWolfSide = huntsWithWolves(target);
                                soundEngine.playClick();
                                setSeerResult({
                                  targetId: target.id,
                                  targetName: target.name,
                                  isWolf: isWolfSide,
                                  roleName: target.infected
                                    ? 'Ma Sói (Bị Nguyền)'
                                    : roleMeta.name,
                                  roleIcon: target.infected
                                    ? '🩸🐺'
                                    : roleMeta.icon,
                                });
                              }}
                              className="w-full py-3.5 rounded-xl bg-purple-600 disabled:opacity-40 text-white font-bold text-sm"
                            >
                              Hiển thị kết quả soi
                            </button>
                          </>
                        ) : (
                          <div
                            className={`p-6 rounded-2xl border-2 text-center space-y-3 ${
                              seerResult.isWolf
                                ? 'bg-red-950/80 border-red-500'
                                : 'bg-emerald-950/70 border-emerald-500'
                            }`}
                          >
                            <h3 className="text-xl font-bold text-white">
                              {seerResult.targetName}
                            </h3>
                            <div className="text-5xl">
                              {game.rules.seerRevealsExactRole
                                ? seerResult.roleIcon
                                : seerResult.isWolf
                                ? '🐺'
                                : '🛡️'}
                            </div>
                            <p
                              className={`text-2xl font-black ${
                                seerResult.isWolf
                                  ? 'text-red-400'
                                  : 'text-emerald-300'
                              }`}
                            >
                              {game.rules.seerRevealsExactRole
                                ? seerResult.roleName
                                : seerResult.isWolf
                                ? 'PHE MA SÓI'
                                : 'KHÔNG PHẢI MA SÓI'}
                            </p>
                            <button
                              onClick={() =>
                                advanceNightStep({
                                  nightActions: {
                                    seerTarget: seerResult.targetId,
                                  },
                                })
                              }
                              className="w-full py-3 rounded-xl bg-slate-950 border border-white/20 text-white font-bold text-sm"
                            >
                              ẨN KẾT QUẢ & TIẾP TỤC
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {step === 'witch' &&
                      (() => {
                        const witchPlayer = game.players.find(
                          (p) => p.role === 'witch'
                        );
                        const wolfTargets = (
                          game.nightActions.wolfTargets || []
                        ).filter(
                          (id) => id !== game.nightActions.alphaInfectedId
                        );
                        const victim =
                          wolfTargets.length > 0
                            ? game.players.find((p) => p.id === wolfTargets[0])
                            : null;
                        const canHealVictim =
                          !game.witchHealUsed &&
                          victim &&
                          (game.rules.witchCanSelfHeal ||
                            victim.id !== witchPlayer?.id);
                        const canUsePoison =
                          !game.witchPoisonUsed &&
                          (!game.rules.witchOnePotionPerNight || !witchUseHeal);

                        return (
                          <div className="space-y-4">
                            <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/30 space-y-2">
                              <div className="flex justify-between text-xs font-bold text-emerald-300">
                                <span>💚 Bình Cứu</span>
                                <span>
                                  {game.witchHealUsed
                                    ? 'Đã dùng'
                                    : 'Còn 1 bình'}
                                </span>
                              </div>
                              <p className="text-xs text-slate-300">
                                {victim
                                  ? `Nạn nhân bị Sói cắn: ${victim.name}`
                                  : 'Không có nạn nhân bị Sói cắn.'}
                              </p>
                              {canHealVictim && (
                                <button
                                  onClick={() => {
                                    setWitchUseHeal((v) => !v);
                                    if (game.rules.witchOnePotionPerNight)
                                      setWitchPoisonTarget(null);
                                  }}
                                  className={`w-full py-2.5 rounded-xl font-bold text-xs border ${
                                    witchUseHeal
                                      ? 'bg-emerald-600 border-emerald-300 text-white'
                                      : 'bg-slate-900 border-emerald-500/40 text-emerald-300'
                                  }`}
                                >
                                  {witchUseHeal
                                    ? `✓ Đã chọn cứu ${victim.name}`
                                    : `Dùng bình cứu ${victim.name}`}
                                </button>
                              )}
                            </div>

                            <div className="p-4 rounded-xl bg-purple-950/40 border border-purple-500/30 space-y-2.5">
                              <div className="flex justify-between text-xs font-bold text-purple-300">
                                <span>☠️ Bình Độc</span>
                                <span>
                                  {game.witchPoisonUsed
                                    ? 'Đã dùng'
                                    : 'Còn 1 bình'}
                                </span>
                              </div>
                              {canUsePoison && (
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                                  {livingPlayers.map((p) => (
                                    <button
                                      key={p.id}
                                      onClick={() =>
                                        setWitchPoisonTarget((prev) =>
                                          prev === p.id ? null : p.id
                                        )
                                      }
                                      className={`p-2.5 rounded-xl border text-xs font-bold text-left ${
                                        witchPoisonTarget === p.id
                                          ? 'bg-purple-700 border-purple-300 text-white'
                                          : 'bg-slate-950/60 border-purple-500/20 text-slate-300'
                                      }`}
                                    >
                                      {p.name}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>

                            <button
                              onClick={() =>
                                advanceNightStep({
                                  witchHealUsed:
                                    game.witchHealUsed || witchUseHeal,
                                  witchPoisonUsed:
                                    game.witchPoisonUsed ||
                                    Boolean(witchPoisonTarget),
                                  nightActions: {
                                    witchHealedId:
                                      witchUseHeal && victim ? victim.id : null,
                                    witchPoisonedId: witchPoisonTarget || null,
                                  },
                                })
                              }
                              className="w-full py-3.5 rounded-xl bg-emerald-600 text-white font-bold text-sm"
                            >
                              Xác nhận lượt Phù thủy
                            </button>
                          </div>
                        );
                      })()}

                    {step === 'night_outro' && (
                      <div className="text-center space-y-4 py-3">
                        <button
                          onClick={() => advanceNightStep()}
                          className="px-8 py-4 rounded-xl bg-gradient-to-r from-amber-500 to-red-600 text-white font-black text-base shadow-lg inline-flex items-center gap-2"
                        >
                          <Sun className="w-5 h-5" /> ĐÓN BÌNH MINH NGÀY{' '}
                          {game.dayNumber}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

        {/* ================================================================ */}
        {/* 5. HOST MORNING REPORT                                           */}
        {/* ================================================================ */}
        {clientMode === 'host' &&
          !simulatedPlayerId &&
          game?.phase === 'morning_report' && (
            <div className="max-w-xl mx-auto space-y-6 pt-4">
              <div className="rounded-3xl bg-gradient-to-b from-[#25131c] to-[#120b18] border-2 border-amber-500/40 p-6 sm:p-8 text-center shadow-2xl space-y-5">
                <div className="text-6xl">
                  {game.morningDeaths.length === 0 ? '🌅' : '⚰️'}
                </div>
                <div>
                  <p className="text-xs uppercase tracking-widest text-amber-400 font-bold">
                    Bình Minh Ngày Thứ {game.dayNumber}
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-black text-white mt-1">
                    {game.morningDeaths.length === 0
                      ? 'Một Đêm Bình Yên!'
                      : 'Ngôi Làng Có Tang Sự!'}
                  </h2>
                </div>

                {game.morningDeaths.length === 0 ? (
                  <p className="text-sm text-emerald-300 bg-emerald-950/40 border border-emerald-500/30 p-4 rounded-2xl">
                    Không có ai thiệt mạng trong đêm qua.
                  </p>
                ) : (
                  <div className="space-y-2.5 text-left">
                    {game.morningDeaths.map((d) => (
                      <div
                        key={d.id}
                        className="p-4 rounded-2xl bg-red-950/60 border border-red-500/50 flex items-center justify-between"
                      >
                        <div className="flex items-center gap-3">
                          <Skull className="w-6 h-6 text-red-400" />
                          <div>
                            <p className="font-black text-lg text-white">
                              {d.name}
                            </p>
                            {game.rules.showDeathCause && (
                              <p className="text-xs text-red-300">{d.reason}</p>
                            )}
                          </div>
                        </div>
                        <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-red-900/80 text-red-200">
                          Đã chết
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <button
                  onClick={handleProceedFromMorning}
                  className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 font-black text-base hover:brightness-110 transition flex items-center justify-center gap-2"
                >
                  {game.pendingHunters.length > 0 ? (
                    <>
                      <Crosshair className="w-5 h-5" /> Kích hoạt Quyền bắn của
                      Thợ săn
                    </>
                  ) : (
                    <>
                      Bắt đầu Thảo luận Ban ngày{' '}
                      <ChevronRight className="w-5 h-5" />
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

        {/* ================================================================ */}
        {/* 6. HOST HUNTER SHOT                                              */}
        {/* ================================================================ */}
        {clientMode === 'host' &&
          !simulatedPlayerId &&
          game?.phase === 'hunter_shot' &&
          (() => {
            const hunter = game.players.find(
              (p) => p.id === game.pendingHunters[0]
            );
            const livingTargets = game.players.filter((p) => p.alive);
            return (
              <div className="max-w-xl mx-auto pt-4">
                <div className="rounded-3xl bg-gradient-to-b from-orange-950/80 to-[#140a14] border-2 border-orange-500/60 p-6 text-center space-y-4 shadow-2xl">
                  <div className="text-6xl">🏹</div>
                  <h2 className="text-2xl font-black text-orange-300">
                    QUYỀN BẮN CỦA THỢ SĂN
                  </h2>
                  <p className="text-sm text-slate-200">
                    Thợ săn{' '}
                    <strong className="text-white">{hunter?.name}</strong> đã
                    ngã xuống! Chọn 1 người để bắn kéo theo:
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {livingTargets.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => setSelectedTargets([p.id])}
                        className={`p-3 rounded-xl border text-left font-bold text-sm ${
                          selectedTargets[0] === p.id
                            ? 'bg-orange-600 border-amber-300 text-white'
                            : 'bg-slate-950/60 border-orange-500/30 text-slate-200'
                        }`}
                      >
                        {p.name}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-2.5">
                    <button
                      disabled={selectedTargets.length !== 1}
                      onClick={() => {
                        const t = selectedTargets[0];
                        setSelectedTargets([]);
                        handleHunterShoot(t);
                      }}
                      className="flex-1 py-3.5 rounded-xl bg-red-600 disabled:opacity-40 text-white font-black text-sm"
                    >
                      XÁC NHẬN BẮN
                    </button>
                    <button
                      onClick={() => {
                        setSelectedTargets([]);
                        handleHunterShoot(null);
                      }}
                      className="px-5 py-3.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
                    >
                      Không bắn
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

        {/* ================================================================ */}
        {/* 7. HOST DAY DISCUSSION                                           */}
        {/* ================================================================ */}
        {clientMode === 'host' &&
          !simulatedPlayerId &&
          game?.phase === 'day_discussion' &&
          (() => {
            const mins = String(Math.floor(timerSeconds / 60)).padStart(2, '0');
            const secs = String(timerSeconds % 60).padStart(2, '0');
            const living = game.players.filter((p) => p.alive);

            return (
              <div className="space-y-6">
                <div className="rounded-3xl bg-gradient-to-b from-[#241522] to-[#120b18] border border-amber-500/35 p-6 text-center space-y-5 shadow-xl">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-bold">
                    <Timer className="w-3.5 h-3.5" /> Thảo Luận Ngày Thứ{' '}
                    {game.dayNumber}
                  </div>
                  <div
                    className={`text-6xl sm:text-7xl font-black font-mono tracking-wider ${
                      timerSeconds <= 15
                        ? 'text-red-400 animate-pulse'
                        : 'text-amber-300'
                    }`}
                  >
                    {mins}:{secs}
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      onClick={() => setTimerRunning((r) => !r)}
                      className="px-6 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-black text-sm flex items-center gap-1.5"
                    >
                      {timerRunning ? (
                        <Pause className="w-4 h-4" />
                      ) : (
                        <Play className="w-4 h-4" />
                      )}
                      {timerRunning ? 'Tạm dừng' : 'Bắt đầu đếm'}
                    </button>
                    <button
                      onClick={() => setTimerSeconds((s) => s + 30)}
                      className="px-3.5 py-2.5 rounded-xl bg-slate-800 text-amber-200 text-xs font-bold"
                    >
                      +30s
                    </button>
                    <button
                      onClick={() =>
                        setTimerSeconds((s) => Math.max(0, s - 30))
                      }
                      className="px-3.5 py-2.5 rounded-xl bg-slate-800 text-amber-200 text-xs font-bold"
                    >
                      -30s
                    </button>
                    <button
                      onClick={() => {
                        setTimerRunning(false);
                        setTimerSeconds(game.rules.discussionSeconds);
                      }}
                      className="px-3.5 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#140e1f]/90 border border-purple-500/25 p-5">
                  <h3 className="text-sm font-bold text-amber-200 mb-3 flex items-center gap-2">
                    <Users className="w-4 h-4 text-amber-400" />
                    Người chơi còn sống ({living.length} / {game.players.length}
                    )
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {game.players.map((p) => (
                      <div
                        key={p.id}
                        className={`px-3 py-2.5 rounded-xl border text-sm font-bold flex items-center justify-between ${
                          p.alive
                            ? 'bg-purple-950/40 border-purple-500/30 text-white'
                            : 'bg-slate-950/60 border-slate-800 text-slate-500 line-through'
                        }`}
                      >
                        <span>{p.name}</span>
                        {!p.alive && (
                          <Skull className="w-3.5 h-3.5 text-red-500/70" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  onClick={handleStartVoting}
                  className="w-full py-4 rounded-2xl bg-gradient-to-r from-red-700 to-amber-600 text-white font-black text-base shadow-lg hover:brightness-110 transition flex items-center justify-center gap-2"
                >
                  <Gavel className="w-5 h-5" /> CHUYỂN SANG BỎ PHIẾU TREO CỔ
                </button>
              </div>
            );
          })()}

        {/* ================================================================ */}
        {/* 8. HOST DAY VOTING (SYNCED WITH PLAYERS' PHONES)                 */}
        {/* ================================================================ */}
        {clientMode === 'host' &&
          !simulatedPlayerId &&
          game?.phase === 'day_voting' &&
          (() => {
            const livingVoters = game.players.filter((p) => p.alive);
            const candidates = runoffCandidates
              ? livingVoters.filter((p) => runoffCandidates.includes(p.id))
              : livingVoters;

            const tally = {};
            Object.values(mergedVotesMap).forEach((targetId) => {
              if (targetId && targetId !== 'skip') {
                tally[targetId] = (tally[targetId] || 0) + 1;
              }
            });

            const totalCast = Object.keys(mergedVotesMap).length;
            const allVoted = totalCast === livingVoters.length;
            const sortedTally = Object.entries(tally).sort(
              (a, b) => b[1] - a[1]
            );
            const maxVotes = sortedTally.length > 0 ? sortedTally[0][1] : 0;
            const topIds = sortedTally
              .filter(([, count]) => count === maxVotes)
              .map(([id]) => id);
            const isTie = topIds.length > 1 && maxVotes > 0;

            return (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#140e1f]/90 border border-amber-500/30 p-4">
                  <div>
                    <h2 className="text-lg font-black text-amber-200 flex items-center gap-2">
                      <Gavel className="w-5 h-5 text-amber-400" />
                      {runoffCandidates
                        ? 'Bỏ Phiếu Lại (Hòa Phiếu)'
                        : `Bỏ Phiếu Ngày ${game.dayNumber}`}
                    </h2>
                    <p className="text-xs text-slate-400">
                      Đã bỏ phiếu (Điện thoại + Quản trò):{' '}
                      <strong className="text-amber-300">
                        {totalCast} / {livingVoters.length}
                      </strong>
                    </p>
                  </div>
                  <div className="flex rounded-xl bg-slate-950 p-1 border border-purple-500/30">
                    <button
                      onClick={() => setVoteMode('public')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                        voteMode === 'public'
                          ? 'bg-amber-500 text-slate-950'
                          : 'text-slate-400'
                      }`}
                    >
                      Công khai
                    </button>
                    <button
                      onClick={() => {
                        setVoteMode('secret');
                        setSecretVoterIdx(0);
                        setSecretVoterUnlocked(false);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                        voteMode === 'secret'
                          ? 'bg-purple-600 text-white'
                          : 'text-slate-400'
                      }`}
                    >
                      Bỏ phiếu kín
                    </button>
                  </div>
                </div>

                {voteMode === 'public' && (
                  <div className="space-y-3">
                    {livingVoters.map((voter) => {
                      const currentChoice = mergedVotesMap[voter.id];
                      const votedFromPhone = Boolean(
                        roomData?.remoteVotes?.[voter.id]
                      );
                      return (
                        <div
                          key={voter.id}
                          className="p-3.5 rounded-2xl bg-[#120e1e]/90 border border-purple-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                        >
                          <span className="font-bold text-sm text-amber-100 shrink-0 flex items-center gap-1.5">
                            {voter.name}
                            {votedFromPhone && (
                              <span className="text-[10px] bg-emerald-950 text-emerald-300 px-1.5 py-0.5 rounded border border-emerald-500/30">
                                📱 Đã bầu
                              </span>
                            )}
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {candidates.map((cand) => (
                              <button
                                key={cand.id}
                                onClick={() => {
                                  soundEngine.playClick();
                                  setVotesMap((m) => ({
                                    ...m,
                                    [voter.id]: cand.id,
                                  }));
                                }}
                                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition ${
                                  currentChoice === cand.id
                                    ? 'bg-red-600 border-red-300 text-white'
                                    : 'bg-slate-950/70 border-slate-700 text-slate-300'
                                }`}
                              >
                                {cand.name}
                              </button>
                            ))}
                            <button
                              onClick={() =>
                                setVotesMap((m) => ({
                                  ...m,
                                  [voter.id]: 'skip',
                                }))
                              }
                              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border ${
                                currentChoice === 'skip'
                                  ? 'bg-slate-600 border-slate-300 text-white'
                                  : 'bg-slate-950/70 border-slate-800 text-slate-400'
                              }`}
                            >
                              Bỏ trống
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {voteMode === 'secret' &&
                  !allVoted &&
                  (() => {
                    const currentVoter = livingVoters[secretVoterIdx];
                    return (
                      <div className="max-w-md mx-auto rounded-3xl bg-[#161026] border-2 border-purple-500/50 p-6 text-center space-y-5">
                        {!secretVoterUnlocked ? (
                          <>
                            <Lock className="w-10 h-10 text-amber-400 mx-auto" />
                            <p className="text-xs text-slate-400">
                              Đưa thiết bị cho người bỏ phiếu kín:
                            </p>
                            <h3 className="text-2xl font-black text-amber-300">
                              {currentVoter?.name}
                            </h3>
                            <button
                              onClick={() => setSecretVoterUnlocked(true)}
                              className="w-full py-3.5 rounded-xl bg-purple-600 text-white font-bold text-sm"
                            >
                              Mở màn hình bỏ phiếu
                            </button>
                          </>
                        ) : (
                          <>
                            <h3 className="text-lg font-bold text-white">
                              {currentVoter?.name}, hãy chọn người bị treo cổ:
                            </h3>
                            <div className="grid grid-cols-2 gap-2">
                              {candidates.map((cand) => (
                                <button
                                  key={cand.id}
                                  onClick={() => {
                                    setVotesMap((m) => ({
                                      ...m,
                                      [currentVoter.id]: cand.id,
                                    }));
                                    setSecretVoterUnlocked(false);
                                    setSecretVoterIdx((i) => i + 1);
                                  }}
                                  className="p-3 rounded-xl bg-slate-950/80 border border-purple-500/40 text-sm font-bold text-white"
                                >
                                  {cand.name}
                                </button>
                              ))}
                            </div>
                            <button
                              onClick={() => {
                                setVotesMap((m) => ({
                                  ...m,
                                  [currentVoter.id]: 'skip',
                                }));
                                setSecretVoterUnlocked(false);
                                setSecretVoterIdx((i) => i + 1);
                              }}
                              className="w-full py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
                            >
                              Bỏ phiếu trắng
                            </button>
                          </>
                        )}
                      </div>
                    );
                  })()}

                {(voteMode === 'public' || allVoted) && (
                  <div className="rounded-2xl bg-[#181024] border border-amber-500/40 p-5 space-y-4">
                    <h3 className="font-bold text-sm text-amber-300">
                      Kết quả kiểm phiếu
                    </h3>
                    {sortedTally.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        Chưa có phiếu bầu nào.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {sortedTally.map(([id, count]) => {
                          const p = game.players.find((x) => x.id === id);
                          const pct = Math.round(
                            (count / livingVoters.length) * 100
                          );
                          return (
                            <div key={id} className="space-y-1">
                              <div className="flex justify-between text-xs font-bold">
                                <span className="text-white">{p?.name}</span>
                                <span className="text-amber-300">
                                  {count} phiếu
                                </span>
                              </div>
                              <div className="h-2.5 rounded-full bg-slate-900 overflow-hidden">
                                <div
                                  className="h-full bg-gradient-to-r from-red-600 to-amber-500 rounded-full"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
                      {isTie ? (
                        <>
                          {game.rules.tieHandling === 'revote' &&
                            !runoffCandidates && (
                              <button
                                onClick={async () => {
                                  setRunoffCandidates(topIds);
                                  setVotesMap({});
                                  setSecretVoterIdx(0);
                                  setSecretVoterUnlocked(false);
                                  await writeRoomPatch({ remoteVotes: {} });
                                }}
                                className="flex-1 py-3.5 rounded-xl bg-amber-500 text-slate-950 font-black text-sm"
                              >
                                Hòa phiếu! Bỏ phiếu lại giữa {topIds.length}{' '}
                                người
                              </button>
                            )}
                          <button
                            onClick={() => handleFinalizeVote(null)}
                            className="flex-1 py-3.5 rounded-xl bg-slate-800 text-slate-200 font-bold text-sm"
                          >
                            Hòa phiếu – Không treo cổ ai
                          </button>
                        </>
                      ) : topIds.length === 1 && maxVotes > 0 ? (
                        <>
                          <button
                            onClick={() => {
                              const victim = game.players.find(
                                (p) => p.id === topIds[0]
                              );
                              setConfirmModal({
                                title: `Xác nhận treo cổ ${victim?.name}?`,
                                message: `${victim?.name} nhận nhiều phiếu nhất (${maxVotes} phiếu) và sẽ bị loại khỏi ngôi làng.`,
                                onConfirm: () => {
                                  setConfirmModal(null);
                                  handleFinalizeVote(topIds[0]);
                                },
                              });
                            }}
                            className="flex-1 py-3.5 rounded-xl bg-red-700 hover:bg-red-600 text-white font-black text-sm"
                          >
                            ⚖️ Treo cổ{' '}
                            {game.players.find((p) => p.id === topIds[0])?.name}{' '}
                            ({maxVotes} phiếu)
                          </button>
                          <button
                            onClick={() => handleFinalizeVote(null)}
                            className="px-4 py-3.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
                          >
                            Không treo cổ
                          </button>
                        </>
                      ) : (
                        <button
                          onClick={() => handleFinalizeVote(null)}
                          className="w-full py-3.5 rounded-xl bg-slate-800 text-slate-200 font-bold text-sm"
                        >
                          Không treo cổ ai & Chuyển sang Đêm tiếp theo
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

        {/* ================================================================ */}
        {/* 9. HOST GAME OVER / VICTORY                                      */}
        {/* ================================================================ */}
        {clientMode === 'host' &&
          !simulatedPlayerId &&
          game?.phase === 'game_over' &&
          game.victory && (
            <div className="space-y-6 pt-2">
              <div
                className={`rounded-3xl bg-gradient-to-br ${game.victory.accent} p-7 text-center shadow-2xl border border-amber-300/40 space-y-3`}
              >
                <Award className="w-14 h-14 text-amber-200 mx-auto drop-shadow" />
                <h2 className="text-3xl sm:text-4xl font-black text-white tracking-wide">
                  {game.victory.title}
                </h2>
                <p className="text-sm sm:text-base text-white/90 max-w-lg mx-auto">
                  {game.victory.description}
                </p>
              </div>

              <div className="flex gap-2 bg-slate-950/70 p-1 rounded-xl border border-purple-500/25">
                <button
                  onClick={() => setEndgameTab('roles')}
                  className={`flex-1 py-2.5 rounded-lg text-xs sm:text-sm font-bold ${
                    endgameTab === 'roles'
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-400'
                  }`}
                >
                  Lộ Diện Toàn Bộ Vai Trò
                </button>
                <button
                  onClick={() => setEndgameTab('history')}
                  className={`flex-1 py-2.5 rounded-lg text-xs sm:text-sm font-bold ${
                    endgameTab === 'history'
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-400'
                  }`}
                >
                  Lịch Sử Đêm & Bỏ Phiếu ({game.logs.length})
                </button>
              </div>

              {endgameTab === 'roles' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {game.players.map((p) => {
                    const role = ROLES[p.role];
                    const isLover = game.lovers.includes(p.id);
                    const effFaction = p.infected
                      ? FACTIONS.WEREWOLF
                      : role.faction;
                    return (
                      <div
                        key={p.id}
                        className={`p-3.5 rounded-xl border flex items-center justify-between ${
                          p.alive
                            ? 'bg-[#161024] border-purple-500/35'
                            : 'bg-slate-950/70 border-slate-800 opacity-75'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">{role.icon}</span>
                          <div>
                            <p className="font-bold text-sm text-white flex items-center gap-1.5">
                              {p.name}
                              {isLover && <span>💘</span>}
                              {p.infected && (
                                <span className="text-[10px] bg-red-900 text-red-200 px-1.5 py-0.5 rounded">
                                  Bị Nguyền
                                </span>
                              )}
                            </p>
                            <p
                              className={`text-xs font-semibold ${role.color}`}
                            >
                              {role.name} •{' '}
                              {effFaction === FACTIONS.WEREWOLF
                                ? 'Phe Sói'
                                : effFaction === FACTIONS.THIRD_PARTY
                                ? 'Phe Thứ Ba'
                                : 'Phe Dân'}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                            p.alive
                              ? 'bg-emerald-950 text-emerald-300'
                              : 'bg-red-950 text-red-300'
                          }`}
                        >
                          {p.alive ? 'Sống sót' : 'Đã chết'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {game.logs.map((log, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-xl bg-slate-950/70 border border-purple-500/20 text-xs text-slate-200"
                    >
                      <span className="font-bold text-amber-400 mr-2">
                        [
                        {log.type === 'night'
                          ? `Đêm ${log.round}`
                          : `Ngày ${log.round}`}
                        ]
                      </span>
                      {log.text}
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={handleStartGame}
                  className="flex-1 py-4 rounded-2xl bg-gradient-to-r from-red-700 to-amber-600 text-white font-black text-base shadow-lg hover:brightness-110 transition"
                >
                  CHƠI VÁN MỚI (GIỮ PHÒNG & NGƯỜI CHƠI)
                </button>
                <button
                  onClick={handleBackToLobby}
                  className="px-6 py-4 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-sm"
                >
                  Về Sảnh Chờ & Đổi Vai
                </button>
              </div>
            </div>
          )}
      </main>

      {/* ================================================================== */}
      {/* QR MODAL (HOST CAN SHOW ANYTIME)                                   */}
      {/* ================================================================== */}
      {showQrModal && roomCode && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-[#161026] border border-amber-500/50 p-6 text-center space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-300 uppercase">
                Mã QR Vào Phòng
              </span>
              <button
                onClick={() => setShowQrModal(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex justify-center">
              <QrCodeSvg value={joinUrl} size={220} />
            </div>
            <p className="text-2xl font-black font-mono tracking-widest text-amber-300">
              {roomCode}
            </p>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(joinUrl);
                setCopiedLink(true);
                setTimeout(() => setCopiedLink(false), 2000);
              }}
              className="w-full py-3 rounded-xl bg-amber-500 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5"
            >
              <Share2 className="w-4 h-4" />{' '}
              {copiedLink ? 'Đã sao chép đường dẫn!' : 'Sao chép Link mời'}
            </button>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* SECRET MODERATOR DASHBOARD MODAL                                   */}
      {/* ================================================================== */}
      {dashboardOpen && game && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
          <div className="w-full max-w-2xl max-h-[90vh] rounded-3xl bg-[#110c1c] border border-amber-500/40 shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 py-4 bg-purple-950/60 border-b border-purple-500/30 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-amber-400" />
                <h3 className="font-black text-amber-200 text-base">
                  BẢNG ĐIỀU KHIỂN QUẢN TRÒ
                </h3>
              </div>
              <button
                onClick={() => setDashboardOpen(false)}
                className="p-1.5 rounded-lg bg-slate-900 text-slate-300"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {!dashboardUnlocked ? (
              <div className="p-8 text-center space-y-5">
                <Lock className="w-12 h-12 text-amber-400 mx-auto" />
                <div className="space-y-1">
                  <h4 className="font-bold text-lg text-white">
                    Khu vực bí mật chỉ dành cho Quản trò
                  </h4>
                  <p className="text-xs text-slate-400">
                    Chứa toàn bộ vai trò 3 phe, nhà tẩm xăng, cặp đôi và lịch sử
                    đêm.
                  </p>
                </div>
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
                      className={`px-3.5 py-2 text-xs font-bold border-b-2 transition ${
                        dashboardTab === t.id
                          ? 'border-amber-400 text-amber-300'
                          : 'border-transparent text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
                  {dashboardTab === 'players' && (
                    <>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                        <div className="p-2.5 rounded-xl bg-slate-950/70 border border-purple-500/20">
                          <span className="text-slate-400 block">
                            Bình cứu / Độc
                          </span>
                          <strong className="text-emerald-300">
                            {game.witchHealUsed ? 'Hết cứu' : 'Còn cứu'} •{' '}
                            {game.witchPoisonUsed ? 'Hết độc' : 'Còn độc'}
                          </strong>
                        </div>
                        <div className="p-2.5 rounded-xl bg-slate-950/70 border border-purple-500/20">
                          <span className="text-slate-400 block">
                            Bảo vệ đêm trước
                          </span>
                          <strong className="text-cyan-300">
                            {game.players.find(
                              (p) => p.id === game.lastProtectedId
                            )?.name || 'Không có'}
                          </strong>
                        </div>
                        <div className="p-2.5 rounded-xl bg-slate-950/70 border border-purple-500/20">
                          <span className="text-slate-400 block">
                            Cặp đôi Cupid
                          </span>
                          <strong className="text-pink-300">
                            {game.lovers.length === 2
                              ? game.lovers
                                  .map(
                                    (id) =>
                                      game.players.find((p) => p.id === id)
                                        ?.name
                                  )
                                  .join(' & ')
                              : 'Chưa có'}
                          </strong>
                        </div>
                        <div className="p-2.5 rounded-xl bg-slate-950/70 border border-purple-500/20">
                          <span className="text-slate-400 block">
                            Bản gốc Nhân Bản
                          </span>
                          <strong className="text-violet-300">
                            {game.players.find(
                              (p) => p.id === game.doppelgangerTargetId
                            )?.name || 'Chưa có'}
                          </strong>
                        </div>
                      </div>

                      <div className="space-y-2">
                        {game.players.map((p) => {
                          const role = ROLES[p.role];
                          const effFaction = p.infected
                            ? FACTIONS.WEREWOLF
                            : role.faction;
                          return (
                            <div
                              key={p.id}
                              className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                                p.alive
                                  ? 'bg-slate-950/70 border-purple-500/25'
                                  : 'bg-slate-950/40 border-slate-800 opacity-60'
                              }`}
                            >
                              <div className="flex items-center gap-2.5">
                                <span className="text-xl">{role.icon}</span>
                                <div>
                                  <p className="font-bold text-sm text-white flex flex-wrap items-center gap-1.5">
                                    {p.name}
                                    {game.lovers.includes(p.id) && (
                                      <span>💘</span>
                                    )}
                                    {p.doused && (
                                      <span className="text-[10px] bg-orange-900/80 text-orange-200 px-1.5 py-0.5 rounded">
                                        🛢️ Tẩm xăng
                                      </span>
                                    )}
                                    {p.elderShieldIntact && (
                                      <span className="text-[10px] bg-yellow-900/70 text-yellow-200 px-1.5 py-0.5 rounded">
                                        Giáp Già Làng
                                      </span>
                                    )}
                                    {p.infected && (
                                      <span className="text-[10px] bg-red-900 text-red-200 px-1.5 py-0.5 rounded">
                                        Bị Nguyền
                                      </span>
                                    )}
                                  </p>
                                  <p className={`text-xs ${role.color}`}>
                                    {role.name} •{' '}
                                    {effFaction === FACTIONS.WEREWOLF
                                      ? 'Phe Sói'
                                      : effFaction === FACTIONS.THIRD_PARTY
                                      ? 'Phe Thứ Ba'
                                      : 'Phe Dân'}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <button
                                  onClick={() => {
                                    setDashboardOpen(false);
                                    setSimulatedPlayerId(p.id);
                                  }}
                                  title="Giả lập màn hình điện thoại của người này"
                                  className="p-1.5 rounded-lg bg-purple-900/60 text-purple-200 hover:text-amber-300"
                                >
                                  <Smartphone className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleManualToggleAlive(p.id)}
                                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border ${
                                    p.alive
                                      ? 'bg-red-950/60 border-red-500/40 text-red-300'
                                      : 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                                  }`}
                                >
                                  {p.alive ? 'Loại' : 'Hồi sinh'}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </>
                  )}

                  {dashboardTab === 'logs' && (
                    <div className="space-y-2">
                      {game.logs.length === 0 ? (
                        <p className="text-xs text-slate-400 text-center py-6">
                          Chưa có nhật ký hành động nào.
                        </p>
                      ) : (
                        [...game.logs].reverse().map((l, idx) => (
                          <div
                            key={idx}
                            className="p-3 rounded-xl bg-slate-950/70 border border-purple-500/20 text-xs text-slate-200"
                          >
                            <span className="font-bold text-amber-400 mr-2">
                              [
                              {l.type === 'night'
                                ? `Đêm ${l.round}`
                                : `Ngày ${l.round}`}
                              ]
                            </span>
                            {l.text}
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {dashboardTab === 'tools' && (
                    <div className="space-y-3">
                      <button
                        disabled={history.length === 0}
                        onClick={handleUndo}
                        className="w-full p-3.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 font-bold text-sm disabled:opacity-40 flex items-center justify-center gap-2"
                      >
                        <Undo2 className="w-4 h-4" /> Quay lại bước trước (
                        {history.length} bước có thể hoàn tác)
                      </button>

                      {game.phase === 'night' && (
                        <button
                          onClick={() => {
                            setDashboardOpen(false);
                            advanceNightStep();
                          }}
                          className="w-full p-3.5 rounded-xl bg-purple-900/60 border border-purple-400/40 text-purple-100 font-bold text-sm flex items-center justify-center gap-2"
                        >
                          <FastForward className="w-4 h-4" /> Bỏ qua bước hiện
                          tại
                        </button>
                      )}

                      <button
                        onClick={() => {
                          setConfirmModal({
                            title: 'Kết thúc ván & Về sảnh chờ?',
                            message:
                              'Toàn bộ người chơi trong phòng sẽ quay lại sảnh chờ để chia vai ván mới.',
                            onConfirm: () => {
                              setConfirmModal(null);
                              handleBackToLobby();
                            },
                          });
                        }}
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

      {/* ================================================================== */}
      {/* CUSTOM CONFIRMATION MODAL                                          */}
      {/* ================================================================== */}
      {confirmModal && (
        <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#161026] border border-amber-500/50 p-6 space-y-4 shadow-2xl">
            <h3 className="font-black text-lg text-amber-200">
              {confirmModal.title}
            </h3>
            <p className="text-sm text-slate-300">{confirmModal.message}</p>
            <div className="flex gap-2.5 pt-2">
              <button
                onClick={() => setConfirmModal(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 text-slate-300 font-bold text-sm"
              >
                Hủy
              </button>
              <button
                onClick={confirmModal.onConfirm}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-black text-sm"
              >
                Xác nhận
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
