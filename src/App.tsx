// ... existing code ...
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
// ... existing code ...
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
                <p className="text-xs sm:text-sm font-black text-emerald-200">
                  🎮 Đang bật: Chủ phòng kiêm Người chơi ({hostSeat.name})
                </p>
                <p className="text-[11px] text-slate-300 leading-relaxed mt-0.5">
                  Khi vào ván, máy bạn vừa hiện bài &amp; thao tác như người chơi, vừa chạy ngầm Loa Quản Trò tự động — hạn chế lộ bài vô ý.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onHostLeaveSeat}
              className="px-3.5 py-2 rounded-xl bg-slate-950/90 border border-slate-600 hover:border-amber-400 text-xs font-bold text-slate-200 shrink-0"
            >
              Chuyển về Chỉ làm Quản trò
            </button>
          </div>
        ) : (
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-950/50 via-purple-950/60 to-slate-950/80 border border-amber-400/45 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="flex-1 min-w-0">
              <p className="text-xs font-black text-amber-200">🎮 Bạn muốn vừa làm Chủ phòng vừa tham gia chơi trên máy này?</p>
              <p className="text-[11px] text-slate-400">Nhập tên của bạn hoặc bấm &quot;Ngồi ghế này&quot; ở bất kỳ ghế nào bên dưới.</p>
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
              <button
                type="button"
                onClick={onHostJoinAsPlayer}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 font-black text-xs hover:brightness-110 shrink-0"
              >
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
                    <button
                      type="button"
                      onClick={() => onHostClaimSeat(lp.id)}
                      className="px-1.5 py-1 rounded-md bg-amber-500/20 border border-amber-400/50 text-amber-200 hover:bg-amber-500/35 text-[10px] font-black"
                      title="Ngồi ghế này để chơi trên máy Quản trò"
                    >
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
// ... existing code ...
  // Identity
  const [myPlayerId, setMyPlayerId] = useState(null);
  const [hostPlayerId, setHostPlayerId] = useState(null);
  const [hostJoinName, setHostJoinName] = useState('');
  const [simPlayerId, setSimPlayerId] = useState(null);
// ... existing code ...
      setRoomCode(savedSession.roomCode);
      setJoinCode(savedSession.roomCode);
      if (savedSession.mode === 'host') {
        setHostPlayerId(savedSession.hostPlayerId || null);
        setClientMode('host');
      } else {
        setMyPlayerId(savedSession.playerId);
        setClientMode('player');
      }
    } catch (e) {}
  };
// ... existing code ...
  const isHostEngine = clientMode === 'host';
  const isHostPlaying = isHostEngine && Boolean(hostPlayerId) && !simPlayerId;
  const isPureHostView = isHostEngine && !hostPlayerId && !simPlayerId;
  const activePlayerId = simPlayerId || (isHostPlaying ? hostPlayerId : myPlayerId);
  const activePlayer = game?.players?.find((p) => p.id === activePlayerId) || null;
  const activeLobbyPlayer = lobbyPlayers.find((p) => p.id === activePlayerId) || null;

  // Persist hostPlayerId in localStorage when Host changes seat
  useEffect(() => {
    if (clientMode === 'host' && roomCode) {
      const sess = { mode: 'host', roomCode, hostPlayerId: hostPlayerId || null };
      setSavedSession(sess);
      try { localStorage.setItem(SESSION_KEY, JSON.stringify(sess)); } catch (e) {}
    }
  }, [clientMode, roomCode, hostPlayerId]);

  // Drop a stale host seat (e.g. restored from localStorage but the seat no longer exists)
  const hostSeatGraceRef = useRef(0);
  useEffect(() => {
    if (!hostPlayerId || !roomData) return;
    if (Date.now() - hostSeatGraceRef.current < 5000) return; // just claimed: wait for snapshot
    const inLobby = lobbyPlayers.some((p) => p.id === hostPlayerId);
    const inGame = Boolean(game?.players?.some((p) => p.id === hostPlayerId));
    if (!inLobby && !inGame) setHostPlayerId(null);
  }, [hostPlayerId, roomData, lobbyPlayers, game]);
// ... existing code ...
    setRoomCode(code);
    setHostPlayerId(null);
    setClientMode('host');
    setRoleCounts(suggestRolesForCount(6));
    const sess = { mode: 'host', roomCode: code, hostPlayerId: null };
    setSavedSession(sess);
    try { localStorage.setItem(SESSION_KEY, JSON.stringify(sess)); } catch (e) {}
  };

  const handleHostJoinAsPlayer = async () => {
    if (!roomCode) return;
    soundEngine.playClick();
    const name = hostJoinName.trim() || 'Chủ phòng';
    const id = `hostp_${Date.now().toString(36)}`;
    const av = AVATARS[lobbyPlayers.length % AVATARS.length].id;
    setHostJoinName('');
    hostSeatGraceRef.current = Date.now();
    setHostPlayerId(id);
    try {
      await patchRoom({
        [`remotePlayers.${id}`]: { id, name, avatar: av, isRemote: true, seatOrder: lobbyPlayers.length, joinedAt: Date.now() },
      });
    } catch (e) {
      setHostPlayerId(null);
    }
  };

  const handleHostClaimSeat = async (seatId) => {
    if (!roomCode || !seatId) return;
    soundEngine.playClick();
    hostSeatGraceRef.current = Date.now();
    setHostPlayerId(seatId);
    try {
      await patchRoom({ [`remotePlayers.${seatId}.isRemote`]: true });
    } catch (e) {
      setHostPlayerId(null);
    }
  };

  const handleHostLeaveSeat = async () => {
    soundEngine.playClick();
    const seat = lobbyPlayers.find((p) => p.id === hostPlayerId);
    setHostPlayerId(null);
    if (!seat) return;
    try {
      if (String(seat.id).startsWith('hostp_')) {
        await patchRoom({ [`remotePlayers.${seat.id}`]: deleteField() }); // seat created by host -> remove
      } else {
        await patchRoom({ [`remotePlayers.${seat.id}.isRemote`]: false }); // offline seat -> give it back
      }
    } catch (e) {}
  };
// ... existing code ...
    setRoomCode('');
    setRoomData(null);
    setMyPlayerId(null);
    setHostPlayerId(null);
    setSimPlayerId(null);
    setReclaimMode(false);
    setReclaimTargetId(null);
    setMyReclaimReqId(null);
    setClientMode('landing');
  };
// ... existing code ...
  const handleRemovePlayer = async (id) => {
    soundEngine.playClick();
    if (id === hostPlayerId) setHostPlayerId(null);
    await patchRoom({ [`remotePlayers.${id}`]: deleteField() });
  };
// ... existing code ...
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
    } catch (e) {
      if (typeof quickText !== 'string') setChatInput(text);
    }
  };
// ... existing code ...
  const lastSpokenKeyRef = useRef('');
  useEffect(() => {
    if (!isHostEngine || !game) return;
    const spokenKey = `${game.phase}_${game.nightStepIndex}_${game.nightResting}_${game.nightNumber}_${game.dayNumber}`;
    if (lastSpokenKeyRef.current === spokenKey) return;
    lastSpokenKeyRef.current = spokenKey;
    const sc = getScript(game);
    if (sc && voiceEnabled) speakVietnamese(sc, true);
    if (game.phase === 'day_defense') soundEngine.playHeartbeat();
    if (game.phase === 'day_verdict') soundEngine.playGavel();
  }, [isHostEngine, game?.phase, game?.nightStepIndex, game?.nightResting, game?.nightNumber, game?.dayNumber, voiceEnabled, getScript]);
// ... existing code ...
  useEffect(() => {
    if (!isHostEngine || !game || game.phase !== 'role_claim') {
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
  }, [isHostEngine, game?.phase, claimValidation.allClaimed, claimValidation.isValid, voiceEnabled]);

  // ==========================================================================
  // AUTO-GM TIMER & EARLY ADVANCE
  // ==========================================================================

  const stepKey = game
    ? `${game.phase}_${game.nightNumber}_${game.dayNumber}_${game.nightStepIndex}_${nightResting ? 'r' : 'a'}_${game.pendingHunters?.[0] || ''}_${game.accusedId || ''}_${roomData?.runoffIds ? 'rv' : ''}`
    : 'none';

  useEffect(() => {
    if (!isHostEngine || !game) return;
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
  }, [isHostEngine, stepKey]);

  useEffect(() => {
    if (!isHostEngine || !game || !game.rules.autoMode || autoPaused || game.phase === 'game_over' || game.phase === 'role_claim' || autoCountdown <= 0) return;
    const t = setInterval(() => setAutoCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [isHostEngine, game?.phase, game?.rules?.autoMode, autoPaused, autoCountdown]);
// ... existing code ...
  // Timeout auto-advance (never auto-timeout role_claim)
  useEffect(() => {
    if (!isHostEngine || !game || !game.rules.autoMode || autoPaused || game.phase === 'game_over' || game.phase === 'role_claim' || autoCountdown > 0 || autoKey !== stepKey) return;
    if (lockRef.current === stepKey) return;
    lockRef.current = stepKey;
    skipStepNow();
  }, [isHostEngine, game, autoPaused, autoCountdown, autoKey, stepKey, skipStepNow]);

  // Early auto-advance when all required players submitted
  useEffect(() => {
    if (!isHostEngine || !game || !game.rules.autoMode || autoPaused || nightResting || lockRef.current === stepKey) return;
    let fn = null;
// ... existing code ...
    if (fn) {
      const t = setTimeout(() => {
        if (lockRef.current === stepKey) return;
        lockRef.current = stepKey;
        fn();
      }, delayMs);
      return () => clearTimeout(t);
    }
  }, [isHostEngine, game, autoPaused, nightResting, stepKey, currentNightStep, isDeadRoleStep, claimValidation.allClaimed, claimValidation.isValid, finalizePhysicalRoles, roomData?.roleAck, roomData?.remoteActions, roomData?.hunterAction, roomData?.discussionReady, roomData?.verdictVotes, mergedVotes, commitGame, startNight, advanceNight, buildPatchFromRemote, executeHunterShoot, startVoting, evaluateVotes, evaluateVerdict]);
// ... existing code ...
            {game.phase === 'role_reveal' && (
              <>
                <button disabled={acked} onClick={() => patchRoom({ [`roleAck.${activePlayer.id}`]: true })} className={`w-full py-3.5 rounded-xl font-black text-sm ${acked ? 'bg-emerald-900/60 text-emerald-300' : 'bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950'}`}>
                  {acked ? '✓ Đã hiểu vai! Chờ người khác...' : 'ĐÃ HIỂU VAI & SẴN SÀNG'}
                </button>
                {isHostPlaying && (
                  <p className="text-[11px] font-bold text-amber-200/90 pt-1">
                    👑 Tiến độ cả phòng: {game.players.filter((p) => roomData?.roleAck?.[p.id]).length}/{game.players.length} người đã xong
                  </p>
                )}
              </>
            )}
          </div>
        )}
// ... existing code ...
        {/* DAY VOTE */}
        {game.phase === 'day_vote' && activePlayer && (activePlayer.alive || isHostPlaying) && (() => {
          const myVote = roomData?.votes?.[activePlayer.id];
          const voteCandidates = roomData?.runoffIds ? living.filter((t) => roomData.runoffIds.includes(t.id)) : living;
          const offlineVoters = isHostPlaying ? game.players.filter((p) => !p.isRemote && p.alive) : [];
          return (
            <div className="rounded-3xl bg-[#161024] border border-amber-500/40 p-5 space-y-3">
              <h3 className="text-base font-black text-amber-300 text-center">⚖️ Bỏ Phiếu Treo Cổ</h3>
              {activePlayer.alive ? (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    {voteCandidates.map((t) => (
                      <button key={t.id} onClick={() => patchRoom({ [`votes.${activePlayer.id}`]: t.id })} className={`p-3 rounded-xl border text-left text-xs font-bold flex justify-between ${myVote === t.id ? 'bg-red-600 border-red-300 text-white' : 'bg-slate-950 border-purple-500/30 text-slate-200'}`}>
                        <span>{getAvatarMeta(t.avatar).icon} {t.name}</span>{myVote === t.id && <Check className="w-4 h-4" />}
                      </button>
                    ))}
                  </div>
                  <button onClick={() => patchRoom({ [`votes.${activePlayer.id}`]: 'skip' })} className={`w-full py-2.5 rounded-xl border text-xs font-bold ${myVote === 'skip' ? 'bg-slate-600 text-white' : 'bg-slate-950 border-slate-800 text-slate-400'}`}>Bỏ phiếu trắng</button>
                </>
              ) : (
                <p className="text-center text-xs text-slate-400">Bạn đã chết — chờ dân làng bỏ phiếu.</p>
              )}
              {offlineVoters.length > 0 && (
                <div className="pt-3 border-t border-purple-500/25 space-y-2">
                  <p className="text-xs font-black text-amber-300">📝 Nhập phiếu hộ người chơi Offline</p>
                  <div className="space-y-1.5">
                    {offlineVoters.map((p) => (
                      <div key={p.id} className="p-2 rounded-xl bg-slate-950/75 border border-purple-500/25 flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white truncate">{getAvatarMeta(p.avatar).icon} {p.name}</span>
                        <select
                          value={roomData?.votes?.[p.id] || ''}
                          onChange={(e) => patchRoom({ [`votes.${p.id}`]: e.target.value ? e.target.value : deleteField() })}
                          className="bg-slate-900 border border-purple-500/40 rounded-lg px-2 py-1 text-xs text-amber-200 focus:outline-none"
                        >
                          <option value="">-- Chưa chọn --</option>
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
// ... existing code ...
        {game.phase === 'day_verdict' && activePlayer && (() => {
          const mv = roomData?.verdictVotes?.[activePlayer.id];
          const offlineJurors = isHostPlaying ? game.players.filter((p) => !p.isRemote && p.alive && p.id !== game.accusedId) : [];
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
              {offlineJurors.length > 0 && (
                <div className="pt-3 border-t border-amber-500/25 text-left space-y-2">
                  <p className="text-xs font-black text-amber-300 text-center">📝 Phán quyết hộ người chơi Offline</p>
                  <div className="space-y-1.5">
                    {offlineJurors.map((p) => {
                      const curV = roomData?.verdictVotes?.[p.id];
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
                </div>
              )}
            </div>
          );
        })()}
// ... existing code ...
            {isHostEngine && !simPlayerId && roomCode && (
              <button onClick={() => setShowQrModal(true)} className="px-2.5 py-2 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-200 text-xs font-bold flex items-center gap-1">
                <QrCode className="w-4 h-4 text-amber-400" /><span className="hidden sm:inline">Mã QR</span>
              </button>
            )}
            <button onClick={toggleWakeLock} className={`px-2 py-2 rounded-lg border text-xs font-bold flex items-center gap-1 ${wakeLockActive ? 'bg-amber-500/25 border-amber-400 text-amber-200' : 'bg-slate-900/60 border-slate-700 text-slate-400'}`} title="Giữ sáng màn hình">
              <SunMedium className="w-4 h-4" /><span className="hidden lg:inline">Giữ sáng</span>
            </button>
            <button onClick={() => setAmbientEnabled((a) => !a)} className={`p-2 rounded-lg border ${ambientEnabled ? 'bg-orange-900/60 border-orange-400/50 text-amber-300' : 'bg-slate-900/60 border-slate-700 text-slate-500'}`} title="Âm thanh môi trường"><Music className="w-4 h-4" /></button>
            <button onClick={() => setSfxEnabled((s) => !s)} className={`p-2 rounded-lg border ${sfxEnabled ? 'bg-purple-900/50 border-purple-500/40 text-amber-300' : 'bg-slate-900/60 border-slate-700 text-slate-500'}`} title="Hiệu ứng SFX">{sfxEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}</button>
            {isHostEngine && !simPlayerId && (
              <>
                <button onClick={() => setVoiceEnabled((v) => !v)} className={`p-2 rounded-lg border ${voiceEnabled ? 'bg-purple-900/50 border-purple-500/40 text-amber-300' : 'bg-slate-900/60 border-slate-700 text-slate-500'}`} title="Giọng đọc tiếng Việt">{voiceEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}</button>
                {!isHostPlaying && (
                  <button onClick={() => setRules((r) => ({ ...r, tabletopMode: !r.tabletopMode }))} className={`px-2.5 py-2 rounded-lg border text-xs font-bold flex items-center gap-1 ${rules.tabletopMode ? 'bg-emerald-700 border-emerald-400 text-white' : 'bg-slate-900/60 border-slate-700 text-slate-300'}`} title="Chế độ Giữa bàn chống lộ bài">
                    <Monitor className="w-4 h-4" /><span className="hidden sm:inline">{rules.tabletopMode ? 'Giữa bàn: BẬT' : 'Giữa bàn'}</span>
                  </button>
                )}
                {game && (
                  <button
                    onClick={() => {
                      if (isHostPlaying) {
                        setConfirmModal({
                          title: 'Mở Bảng Quản Trò?',
                          message: 'Bạn đang tham gia chơi ván này! Bảng Quản Trò có chứa thông tin vai trò. Bạn chỉ nên dùng tab Hoàn tác & Công cụ để tránh lộ bài.',
                          onConfirm: () => { setConfirmModal(null); setGmTab('tools'); setGmUnlocked(false); setGmOpen(true); },
                        });
                      } else if (rules.tabletopMode) {
                        setConfirmModal({ title: 'Tắt chế độ Giữa bàn?', message: 'Mở Bảng Quản Trò sẽ hiển thị vai trò bí mật.', onConfirm: () => { setRules((r) => ({ ...r, tabletopMode: false })); setConfirmModal(null); setGmTab('players'); setGmOpen(true); setGmUnlocked(false); } });
                      } else { setGmTab('players'); setGmOpen(true); setGmUnlocked(false); }
                    }}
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
        {isHostEngine && !simPlayerId && game && game.phase !== 'game_over' && (
          <div className="max-w-5xl mx-auto mt-2.5 pt-2.5 border-t border-purple-500/20 flex flex-wrap items-center justify-between gap-2">
// ... existing code ...
      <main className="relative z-10 max-w-5xl mx-auto px-3 sm:px-6 py-5 pb-28">
        {isHostEngine && !simPlayerId && pendingReclaims.length > 0 && (
          <div className="mb-4 space-y-2">
// ... existing code ...
        {/* PLAYER VIEW OR SIMULATOR OR HOST-AS-PLAYER IN ACTIVE GAME */}
        {(clientMode === 'player' || simPlayerId || (isHostPlaying && game && game.phase !== 'game_over')) && renderPlayerScreen()}

        {/* HOST LOBBY */}
        {isHostEngine && !simPlayerId && !game && (
          <LobbyView
            roomCode={roomCode} joinUrl={joinUrl} syncStatus={syncStatus} copiedLink={copiedLink}
            onCopyLink={async () => { try { await navigator.clipboard.writeText(joinUrl); setCopiedLink(true); setTimeout(() => setCopiedLink(false), 2000); } catch (e) {} }}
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
// ... existing code ...
        {/* GAME OVER (BOTH PURE HOST AND HOST-AS-PLAYER) */}
        {isHostEngine && !simPlayerId && game?.phase === 'game_over' && game.victory && (
          <div className="space-y-5">
// ... existing code ...
      {gmOpen && game && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3">
          <div className="w-full max-w-2xl max-h-[90vh] rounded-3xl bg-[#110c1c] border border-amber-500/40 flex flex-col overflow-hidden">
            <div className="px-5 py-4 bg-purple-950/60 border-b border-purple-500/30 flex justify-between items-center">
              <h3 className="font-black text-amber-200 text-base flex items-center gap-2"><ShieldAlert className="w-5 h-5 text-amber-400" /> BẢNG BÍ MẬT QUẢN TRÒ</h3>
              <button onClick={() => setGmOpen(false)} className="p-1.5 rounded-lg bg-slate-900 text-slate-300"><X className="w-5 h-5" /></button>
            </div>
            <div className="flex border-b border-purple-500/20 px-4 pt-2 gap-2">
              {[{ id: 'players', label: 'Vai trò & Kỹ năng' }, { id: 'logs', label: `Lịch sử (${game.logs.length})` }, { id: 'tools', label: 'Hoàn tác & Công cụ' }].map((t) => (
                <button key={t.id} onClick={() => setGmTab(t.id)} className={`px-3 py-2 text-xs font-bold border-b-2 ${gmTab === t.id ? 'border-amber-400 text-amber-300' : 'border-transparent text-slate-400'}`}>{t.label}</button>
              ))}
            </div>
            <div className="p-4 overflow-y-auto space-y-2.5 flex-1">
              {gmTab !== 'tools' && !gmUnlocked ? (
                <div className="p-8 text-center space-y-4">
                  <Lock className="w-12 h-12 text-amber-400 mx-auto" />
                  <p className="text-sm text-slate-300">
                    {isHostPlaying
                      ? 'Bạn đang tham gia chơi ván này! Mở khóa sẽ làm lộ toàn bộ vai trò bí mật.'
                      : 'Chỉ dành cho Quản trò — chứa toàn bộ vai trò & trạng thái bí mật.'}
                  </p>
                  <button onClick={() => setGmUnlocked(true)} className="px-6 py-3 rounded-xl bg-amber-500 text-slate-950 font-black text-sm inline-flex items-center gap-2"><Unlock className="w-4 h-4" /> Mở khóa</button>
                </div>
              ) : (
                <>
                  {gmTab === 'players' && (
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
                  {gmTab === 'logs' && [...game.logs].reverse().map((l, i) => (
                    <div key={i} className="p-3 rounded-xl bg-slate-950/70 border border-purple-500/20 text-xs text-slate-200"><strong className="text-amber-400 mr-2">[{l.type === 'night' ? `Đêm ${l.round}` : `Ngày ${l.round}`}]</strong>{l.text}</div>
                  ))}
                  {gmTab === 'tools' && (
                    <div className="space-y-3">
                      <button disabled={!history.length} onClick={handleUndo} className="w-full p-3.5 rounded-xl bg-amber-500/20 border border-amber-400/50 text-amber-200 font-bold text-sm disabled:opacity-40 flex items-center justify-center gap-2"><Undo2 className="w-4 h-4" /> Hoàn tác bước trước ({history.length})</button>
                      <button onClick={() => { setGmOpen(false); skipStepNow(); }} className="w-full p-3.5 rounded-xl bg-purple-900/60 border border-purple-400/40 text-purple-200 font-bold text-sm flex items-center justify-center gap-2"><SkipForward className="w-4 h-4" /> Bỏ qua bước hiện tại</button>
                      <button onClick={() => { setGmOpen(false); setConfirmModal({ title: 'Hủy ván & về Sảnh Chờ?', message: 'Toàn bộ tiến trình ván hiện tại sẽ bị xóa và không thể hoàn tác.', onConfirm: () => { setConfirmModal(null); patchRoom({ status: 'lobby', game: null, roleClaims: {}, reclaimRequests: {}, votes: {}, verdictVotes: {}, roleAck: {}, remoteActions: {}, hunterAction: null, discussionReady: {}, runoffIds: deleteField() }); } }); }} className="w-full p-3.5 rounded-xl bg-red-950/70 border border-red-500/50 text-red-300 font-bold text-sm flex items-center justify-center gap-2"><RotateCcw className="w-4 h-4" /> Hủy ván & Về Sảnh Chờ</button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
// ... existing code ...
