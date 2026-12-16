// ... existing code ...
const DEFAULT_RULES = {
  autoMode: true,
  tabletopMode: false,
  physicalCardMode: false,
  agrouDefenseVerdict: true,
  bluffDeadRoles: true,
// ... existing code ...
const huntsWithWolves = (p) => p.faction === FACTIONS.WEREWOLF || p.role === 'white_wolf' || p.infected;
const hasRole = (players, id) => players.some((p) => p.role === id);
const isAliveRole = (players, id) => players.some((p) => p.role === id && p.alive);

function validateRoleClaims(expectedRoleCounts, roleClaims, players) {
  const list = players || [];
  const claims = roleClaims || {};
  const totalPlayers = list.length;
  const claimedCount = list.filter((p) => Boolean(claims[p.id] && ROLES[claims[p.id]])).length;
  const allClaimed = totalPlayers > 0 && claimedCount === totalPlayers;
  let isMatch = false;
  if (allClaimed) {
    const actual = {};
    list.forEach((p) => {
      const rid = claims[p.id];
      if (rid) actual[rid] = (actual[rid] || 0) + 1;
    });
    const expected = expectedRoleCounts || {};
    const allKeys = new Set([...Object.keys(expected), ...Object.keys(actual)]);
    isMatch = Array.from(allKeys).every((k) => (expected[k] || 0) === (actual[k] || 0));
  }
  return { claimedCount, totalPlayers, allClaimed, isMatch };
}

function checkWolvesConsensus(aliveWolves, wolfActionsMap, requiredCount = 1) {
// ... existing code ...
function CampfireCircle({
  players, phase, nightNumber, dayNumber, morningDeaths = [],
  accusedId = null, voteCounts = {}, lovers = [], showLovers = false,
  notebook = {}, onPlayerClick = null, compact = false,
}) {
  const isNight = phase === 'night' || phase === 'role_reveal' || phase === 'role_claim';
  const isDanger = phase === 'hunter_shoot' || phase === 'day_defense' || phase === 'day_verdict';
// ... existing code ...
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
            checked={rules.physicalCardMode}
            onChange={(e) => setRules((r) => ({ ...r, physicalCardMode: e.target.checked }))}
            className="w-5 h-5 mt-0.5 accent-amber-500 shrink-0"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
// ... existing code ...
  // Player Local UI
  const [holdingCard, setHoldingCard] = useState(false);
  const [claimPick, setClaimPick] = useState(null);
  const [editingClaim, setEditingClaim] = useState(false);
  const [peekingClaim, setPeekingClaim] = useState(false);
  const [nightPick, setNightPick] = useState([]);
// ... existing code ...
  const lockRef = useRef('');
  const mismatchSpokenRef = useRef(false);

  // Firestore Paths (Strict RULE 1)
// ... existing code ...
  // Audio Sync
  const game = roomData?.game || null;
  const nightResting = Boolean(game?.nightResting);
  const isNightVisual = !game || game.phase === 'role_reveal' || game.phase === 'role_claim' || game.phase === 'night';
  useEffect(() => { soundEngine.sfxEnabled = sfxEnabled; }, [sfxEnabled]);
// ... existing code ...
    try {
      await setDoc(roomRef(code), {
        roomCode: code, hostUid: user.uid, status: 'lobby',
        remotePlayers: initial, game: null, roleAck: {}, roleClaims: {}, remoteActions: {},
        hunterAction: null, discussionReady: {}, votes: {}, verdictVotes: {}, runoffIds: null, reclaimRequests: {},
        createdAt: Date.now(), updatedAt: Date.now(),
      });
    } catch (e) {
// ... existing code ...
  const availableChannels = useMemo(() => {
    if (!canUseChat) return [];
    const list = [{ id: 'village', label: '💬 Chat Làng' }];
    if (isHostView && !rules.tabletopMode && game && game.phase !== 'role_claim') {
      list.push({ id: 'wolves', label: '🐺 Bầy Sói' }, { id: 'lovers', label: '💘 Cặp Đôi' }, { id: 'graveyard', label: '🪦 Nghĩa Địa' });
    } else if (!isHostView && game && game.phase !== 'role_claim' && activePlayer && activePlayer.role) {
      if (activePlayer.alive && huntsWithWolves(activePlayer)) list.push({ id: 'wolves', label: '🐺 Bầy Sói' });
      if (game.lovers?.includes(activePlayer.id)) list.push({ id: 'lovers', label: '💘 Cặp Đôi' });
      if (!activePlayer.alive) list.push({ id: 'graveyard', label: '🪦 Nghĩa Địa' });
    }
    return list;
  }, [canUseChat, isHostView, rules.tabletopMode, game, activePlayer]);
// ... existing code ...
  const handleStartGame = async () => {
    if (lobbyPlayers.length < 4) return setSetupError('Cần ít nhất 4 người chơi để bắt đầu.');
    if (totalRolesSelected !== lobbyPlayers.length) return setSetupError(`Tổng số vai (${totalRolesSelected}) phải bằng số người chơi (${lobbyPlayers.length}).`);
    const threats = WOLF_IDS.reduce((s, id) => s + (roleCounts[id] || 0), 0) + (roleCounts.white_wolf || 0) + (roleCounts.arsonist || 0) + (roleCounts.serial_killer || 0);
    if (threats < 1) return setSetupError('Cần ít nhất 1 Ma Sói hoặc sát thủ Phe Thứ Ba.');

    const isPhysical = Boolean(rules.physicalCardMode);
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
      roleAck: {}, roleClaims: {}, remoteActions: {}, hunterAction: null, discussionReady: {}, votes: {}, verdictVotes: {}, reclaimRequests: {},
    });
  };
// ... existing code ...
  const getScript = useCallback((g) => {
    if (!g) return '';
    if (g.phase === 'role_claim') return 'Mọi người hãy xem lá bài giấy trên tay, sau đó chọn đúng vai trò của mình trên điện thoại.';
    if (g.phase === 'role_reveal') return 'Mọi người hãy nhấn giữ trên điện thoại để xem vai trò bí mật rồi bấm Đã hiểu vai.';
    if (g.phase === 'night') {
// ... existing code ...
  const startVerdict = useCallback(async () => {
    soundEngine.playGavel();
    await commitGame((prev) => ({ ...prev, phase: 'day_verdict' }), { verdictVotes: {} });
  }, [commitGame]);

  const claimValidation = useMemo(
    () => validateRoleClaims(game?.expectedRoleCounts, roomData?.roleClaims, game?.players),
    [game?.expectedRoleCounts, roomData?.roleClaims, game?.players]
  );

  const finalizePhysicalRoles = useCallback(async () => {
    if (!game || game.phase !== 'role_claim') return;
    const claims = roomData?.roleClaims || {};
    const check = validateRoleClaims(game.expectedRoleCounts, claims, game.players);
    if (!check.allClaimed || !check.isMatch) return;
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
    if (!isHostView || !game || game.phase !== 'role_claim') {
      mismatchSpokenRef.current = false;
      return;
    }
    if (claimValidation.allClaimed && !claimValidation.isMatch) {
      if (!mismatchSpokenRef.current) {
        mismatchSpokenRef.current = true;
        speakVietnamese('Số lượng vai khai báo chưa khớp với bộ bài. Mọi người hãy kiểm tra lại lá bài giấy trên tay và chọn lại.', voiceEnabled);
      }
    } else {
      mismatchSpokenRef.current = false;
    }
  }, [isHostView, game?.phase, claimValidation.allClaimed, claimValidation.isMatch, voiceEnabled]);

  const evaluateVerdict = useCallback(async () => {
// ... existing code ...
  useEffect(() => {
    if (!isHostView || !game) return;
    lockRef.current = '';
    let d = 0;
    if (nightResting) d = game.rules.nightRestSeconds ?? 5;
    else if (game.phase === 'role_claim') d = 0;
    else if (game.phase === 'role_reveal') d = 60;
    else if (game.phase === 'night') {
// ... existing code ...
  const skipStepNow = useCallback(() => {
    if (!game) return;
    if (game.phase === 'role_claim') {
      if (claimValidation.allClaimed && claimValidation.isMatch) {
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
  }, [game, stepKey, nightResting, claimValidation.allClaimed, claimValidation.isMatch, finalizePhysicalRoles, commitGame, resolveNight, startNight, roomData?.remoteActions, currentNightStep, isDeadRoleStep, advanceNight, buildPatchFromRemote, proceedMorning, executeHunterShoot, startVoting, evaluateVotes, startVerdict, evaluateVerdict]);

  // Timeout auto-advance
  useEffect(() => {
    if (!isHostView || !game || !game.rules.autoMode || autoPaused || game.phase === 'game_over' || game.phase === 'role_claim' || autoCountdown > 0 || autoKey !== stepKey) return;
    if (lockRef.current === stepKey) return;
    skipStepNow();
  }, [isHostView, game, autoPaused, autoCountdown, autoKey, stepKey, skipStepNow]);

  // Early auto-advance when all required players submitted
  useEffect(() => {
    if (!isHostView || !game || !game.rules.autoMode || autoPaused || nightResting || lockRef.current === stepKey) return;
    let fn = null;
    let delayMs = 1300;
    if (game.phase === 'role_claim') {
      if (claimValidation.allClaimed && claimValidation.isMatch) {
        fn = finalizePhysicalRoles;
        delayMs = 1500;
      }
    } else if (game.phase === 'role_reveal') {
      const ack = roomData?.roleAck || {};
      if (game.players.length && game.players.every((p) => ack[p.id])) fn = () => commitGame((prev) => startNight(prev, 1), { roleAck: {} });
    } else if (game.phase === 'night' && !isDeadRoleStep) {
// ... existing code ...
    if (fn) {
      const t = setTimeout(() => {
        if (lockRef.current === stepKey) return;
        lockRef.current = stepKey;
        fn();
      }, delayMs);
      return () => clearTimeout(t);
    }
  }, [isHostView, game, autoPaused, nightResting, stepKey, currentNightStep, isDeadRoleStep, claimValidation.allClaimed, claimValidation.isMatch, finalizePhysicalRoles, roomData?.roleAck, roomData?.remoteActions, roomData?.hunterAction, roomData?.discussionReady, roomData?.verdictVotes, mergedVotes, commitGame, startNight, advanceNight, buildPatchFromRemote, executeHunterShoot, startVoting, evaluateVotes, evaluateVerdict]);

  // Reset player local picks on step change
  useEffect(() => {
    setNightPick([]); setArsonMode('douse'); setWitchHeal(false); setWitchPoison(null); setSeerPeeked(false); setHunterPick(null);
    setClaimPick(null); setEditingClaim(false); setPeekingClaim(false);
  }, [game?.phase, game?.nightStepIndex, game?.nightNumber, activePlayerId]);
// ... existing code ...
    if (!activePlayer) return <div className="text-center p-6 text-red-300 text-sm">Bạn không có trong ván đấu này.</div>;

    const myRole = activePlayer?.role ? ROLES[activePlayer.role] : null;
    const isLover = game.lovers?.includes(activePlayer.id);
// ... existing code ...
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
          const showPicker = !myClaim || editingClaim;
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

              {claimValidation.allClaimed && !claimValidation.isMatch && (
                <div className="p-3 rounded-2xl bg-red-950/85 border-2 border-amber-400/75 text-amber-200 text-xs font-bold text-center animate-pulse">
                  ⚠️ Số lượng vai mọi người khai báo CHƯA KHỚP với bộ bài ở Sảnh chờ! Hãy kiểm tra lại lá bài giấy trên tay và bấm &quot;Đổi lại vai&quot; nếu chọn nhầm.
                </div>
              )}

              {claimValidation.allClaimed && claimValidation.isMatch && (
                <div className="p-3 rounded-2xl bg-emerald-950/80 border border-emerald-400/70 text-emerald-200 text-xs font-black text-center">
                  ✅ Đã khớp 100% với bộ bài! Đang khóa vai và bắt đầu Đêm 1...
                </div>
              )}

              {showPicker ? (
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
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={!claimPick}
                      onClick={() => {
                        soundEngine.playClick();
                        patchRoom({ [`roleClaims.${activePlayer.id}`]: claimPick });
                        setClaimPick(null);
                        setEditingClaim(false);
                      }}
                      className="flex-1 py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 disabled:opacity-40 text-slate-950 font-black text-xs"
                    >
                      🔒 Xác nhận lá bài của tôi
                    </button>
                    {editingClaim && (
                      <button
                        type="button"
                        onClick={() => { setEditingClaim(false); setClaimPick(null); }}
                        className="px-4 py-3.5 rounded-xl bg-slate-800 text-slate-200 font-bold text-xs"
                      >
                        Hủy
                      </button>
                    )}
                  </div>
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
                      onClick={() => { setClaimPick(myClaim); setEditingClaim(true); }}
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
// ... existing code ...
        {/* Campfire Circle */}
        {game.phase !== 'role_reveal' && game.phase !== 'role_claim' && (
          <CampfireCircle
            players={game.players} phase={game.phase} nightNumber={game.nightNumber} dayNumber={game.dayNumber}
// ... existing code ...
              <button
                disabled={game.phase === 'role_claim' && !(claimValidation.allClaimed && claimValidation.isMatch)}
                onClick={skipStepNow}
                className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/40 text-xs font-bold text-amber-200 flex items-center gap-1 disabled:opacity-35 disabled:cursor-not-allowed"
              >
                <SkipForward className="w-3.5 h-3.5" /> Qua bước
              </button>
            </div>
          </div>
        )}
      </header>
// ... existing code ...
        {/* HOST ACTIVE GAME */}
        {isHostView && game && game.phase !== 'game_over' && (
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

                  {claimValidation.allClaimed && !claimValidation.isMatch && (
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

                  {claimValidation.allClaimed && claimValidation.isMatch && (
                    <div className="p-4 rounded-2xl bg-emerald-950/80 border border-emerald-400/70 text-center space-y-3">
                      <p className="text-sm font-black text-emerald-200">
                        ✅ Bộ bài đã khớp 100%! Đang khóa vai và bắt đầu Đêm 1...
                      </p>
                      <button
                        type="button"
                        onClick={finalizePhysicalRoles}
                        className="px-6 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs"
                      >
                        🌙 Vào Đêm 1 ngay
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
                              {hasClaimed ? '✓ Đã khai báo' : '⏳ Đang chọn...'}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSimPlayerId(p.id)}
                            className="px-3 py-1.5 rounded-xl bg-purple-800/70 hover:bg-purple-700 text-xs font-bold text-white flex items-center gap-1 shrink-0"
                          >
                            📱 Chọn trên máy này
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {game.phase === 'role_reveal' && (() => {
// ... existing code ...
            <button onClick={() => patchRoom({ status: 'lobby', game: null, roleAck: {}, roleClaims: {}, remoteActions: {}, hunterAction: null, discussionReady: {}, votes: {}, verdictVotes: {}, reclaimRequests: {} })} className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 font-black text-base">
              🔄 CHƠI VÁN MỚI (GIỮ PHÒNG #{roomCode})
            </button>
// ... existing code ...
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
                  {gmTab === 'logs' && [...game.logs].reverse().map((l, i) => (
                    <div key={i} className="p-3 rounded-xl bg-slate-950/70 border border-purple-500/20 text-xs text-slate-200"><strong className="text-amber-400 mr-2">[{l.type === 'night' ? `Đêm ${l.round}` : `Ngày ${l.round}`}]</strong>{l.text}</div>
                  ))}
                  {gmTab === 'tools' && (
                    <div className="space-y-3">
                      <button disabled={!history.length} onClick={handleUndo} className="w-full p-3.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 font-bold text-sm disabled:opacity-40 flex items-center justify-center gap-2"><Undo2 className="w-4 h-4" /> Hoàn tác bước trước ({history.length})</button>
                      <button onClick={() => { setGmOpen(false); skipStepNow(); }} className="w-full p-3.5 rounded-xl bg-purple-900/60 border border-purple-400/40 text-purple-200 font-bold text-sm flex items-center justify-center gap-2"><SkipForward className="w-4 h-4" /> Bỏ qua bước hiện tại</button>
                      <button onClick={() => { setGmOpen(false); patchRoom({ status: 'lobby', game: null, roleClaims: {}, reclaimRequests: {} }); }} className="w-full p-3.5 rounded-xl bg-red-950/70 border border-red-500/50 text-red-300 font-bold text-sm flex items-center justify-center gap-2"><RotateCcw className="w-4 h-4" /> Hủy ván & Về Sảnh Chờ</button>
                    </div>
                  )}
// ... existing code ...
