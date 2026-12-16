// ... existing code ...
const huntsWithWolves = (p) => p.faction === FACTIONS.WEREWOLF || p.role === 'white_wolf' || p.infected;
const hasRole = (players, id) => players.some((p) => p.role === id);
const isAliveRole = (players, id) => players.some((p) => p.role === id && p.alive);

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
// ... existing code ...
function ChatDrawer({
  open, onClose, channels, activeChannel, setActiveChannel,
  chats, senderId, restriction, input, setInput, onSend,
}) {
  if (!open || channels.length === 0) return null;
  const visible = chats.filter((m) => m.channel === activeChannel);
  const wolfQuickMsgs = ['👍 Đồng ý', '🔄 Đổi mục tiêu', '🔮 Tôi giả Tiên tri', '🛡️ Chừa Bảo vệ'];

  return (
// ... existing code ...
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
// ... existing code ...
  const [joinAvatar, setJoinAvatar] = useState(AVATARS[0].id);
  const [joinError, setJoinError] = useState('');
  const [savedSession, setSavedSession] = useState(null);
  const [reclaimMode, setReclaimMode] = useState(false);
  const [reclaimTargetId, setReclaimTargetId] = useState(null);
  const [myReclaimReqId, setMyReclaimReqId] = useState(null);

  // Firestore State
// ... existing code ...
    try {
      await setDoc(roomRef(code), {
        roomCode: code, hostUid: user.uid, status: 'lobby',
        remotePlayers: initial, game: null, roleAck: {}, remoteActions: {},
        hunterAction: null, discussionReady: {}, votes: {}, verdictVotes: {}, runoffIds: null, reclaimRequests: {},
        createdAt: Date.now(), updatedAt: Date.now(),
      });
    } catch (e) {
// ... existing code ...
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
    if (roomData?.game?.players) {
      patch['game.players'] = roomData.game.players.map((p) => (p.id === req.targetPlayerId ? { ...p, isRemote: true } : p));
    }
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
    setReclaimMode(false);
    setReclaimTargetId(null);
    setMyReclaimReqId(null);
    setClientMode('landing');
  };
// ... existing code ...
  const handleSendChat = async (quickText = null) => {
    const text = (typeof quickText === 'string' ? quickText : chatInput).trim();
    if (!text || !roomCode || chatRestriction) return;
    if (typeof quickText !== 'string') setChatInput('');
    soundEngine.playClick();
    try {
// ... existing code ...
      roleAck: {}, remoteActions: {}, hunterAction: null, discussionReady: {}, votes: {}, verdictVotes: {}, reclaimRequests: {},
    });
  };
// ... existing code ...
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
// ... existing code ...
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
// ... existing code ...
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
// ... existing code ...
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
// ... existing code ...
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
// ... existing code ...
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
// ... existing code ...
            <button onClick={() => patchRoom({ status: 'lobby', game: null, roleAck: {}, remoteActions: {}, hunterAction: null, discussionReady: {}, votes: {}, verdictVotes: {}, reclaimRequests: {} })} className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 font-black text-base">
              🔄 CHƠI VÁN MỚI (GIỮ PHÒNG #{roomCode})
            </button>
// ... existing code ...
                      <button onClick={() => { setGmOpen(false); patchRoom({ status: 'lobby', game: null, reclaimRequests: {} }); }} className="w-full p-3.5 rounded-xl bg-red-950/70 border border-red-500/50 text-red-300 font-bold text-sm flex items-center justify-center gap-2"><RotateCcw className="w-4 h-4" /> Hủy ván & Về Sảnh Chờ</button>
// ... existing code ...
