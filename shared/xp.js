/**
 * Level progression from tracked sets — no separate XP currency.
 * Total sets come from WorkoutLog history (completed tracker sets, or legacy counts).
 */
(function () {
  var STORE_KEY = 'strongman_level_sets_v1';
  var METRIC = 'sets_v1';

  function userId() {
    var u = typeof window.getCurrentUser === 'function' ? window.getCurrentUser() : null;
    return u && u.id != null ? String(u.id) : 'guest';
  }

  function storageKey() {
    return STORE_KEY + '_u' + userId();
  }

  function emptyState() {
    return { totalSets: 0, metric: METRIC, updatedAt: null };
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(storageKey());
      if (!raw) return emptyState();
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return emptyState();
      return {
        totalSets: Math.max(0, Math.floor(Number(parsed.totalSets) || 0)),
        metric: METRIC,
        updatedAt: parsed.updatedAt || null,
      };
    } catch (e) {
      return emptyState();
    }
  }

  function saveState(state) {
    try {
      state.metric = METRIC;
      state.updatedAt = new Date().toISOString();
      localStorage.setItem(storageKey(), JSON.stringify(state));
    } catch (e) {}
  }

  function isSetObject(s) {
    return s && typeof s === 'object' && !Array.isArray(s);
  }

  function countSetsInExercise(ex) {
    if (!ex) return 0;
    if (Array.isArray(ex.sets) && ex.sets.length && isSetObject(ex.sets[0])) {
      var n = 0;
      for (var i = 0; i < ex.sets.length; i++) {
        var s = ex.sets[i];
        if (s && (s.completed || s.done)) n += 1;
      }
      return n;
    }
    var sw = Array.isArray(ex.setWeights) ? ex.setWeights.length : 0;
    var sr = Array.isArray(ex.setReps) ? ex.setReps.length : 0;
    if (sw || sr) return Math.max(sw, sr);
    var parsed = parseInt(ex.sets, 10);
    if (!isNaN(parsed) && parsed > 0) return parsed;
    if (ex.reps || ex.weight) return 1;
    return 0;
  }

  function countTrackedSetsInSession(session) {
    if (!session) return 0;
    var total = 0;
    var td = session.trackerData;
    if (td && Array.isArray(td.exercises)) {
      td.exercises.forEach(function (ex) {
        total += countSetsInExercise(ex);
      });
      return total;
    }
    (session.exercises || []).forEach(function (ex) {
      total += countSetsInExercise(ex);
    });
    (session.blocks || []).forEach(function (blk) {
      (blk.exercises || []).forEach(function (ex) {
        total += countSetsInExercise(ex);
      });
    });
    (session.lifts || []).forEach(function (ex) {
      total += countSetsInExercise(ex);
    });
    return total;
  }

  function countTrackedSetsFromHistory() {
    var total = 0;
    if (window.WorkoutLog && typeof window.WorkoutLog.getSessions === 'function') {
      (window.WorkoutLog.getSessions() || []).forEach(function (s) {
        total += countTrackedSetsInSession(s);
      });
    }
    return total;
  }

  /**
   * Levels cap at 100. Progress is driven only by sets you actually logged.
   */
  var MAX_LEVEL = 100;

  function setsNeededForLevel(level) {
    var lv = Math.max(1, Math.floor(Number(level) || 1));
    if (lv >= MAX_LEVEL) return 0;
    if (lv <= 49) return Math.round(12 + 3.2 * Math.pow(lv, 1.22));
    return Math.round(280 + 9 * Math.pow(lv - 49, 1.4));
  }

  function totalSetsToReachLevel(level) {
    var target = Math.max(1, Math.min(MAX_LEVEL, Math.floor(Number(level) || 1)));
    if (target <= 1) return 0;
    var total = 0;
    for (var L = 1; L < target; L++) total += setsNeededForLevel(L);
    return total;
  }

  function levelFromSets(totalSets) {
    var sets = Math.max(0, Math.floor(Number(totalSets) || 0));
    var level = 1;
    var remaining = sets;
    while (level < MAX_LEVEL) {
      var need = setsNeededForLevel(level);
      if (remaining < need) break;
      remaining -= need;
      level += 1;
    }
    var needForNext = level >= MAX_LEVEL ? 0 : setsNeededForLevel(level);
    var intoLevel = level >= MAX_LEVEL ? 0 : remaining;
    return {
      level: level,
      totalSets: sets,
      totalXp: sets, // legacy alias — value is tracked sets
      intoLevel: intoLevel,
      needForNext: needForNext,
      progress:
        level >= MAX_LEVEL
          ? 1
          : needForNext > 0
            ? Math.max(0, Math.min(1, intoLevel / needForNext))
            : 0,
      maxed: level >= MAX_LEVEL,
    };
  }

  function recomputeFromHistory(opts) {
    opts = opts || {};
    var state = loadState();
    var before = state.totalSets;
    var total = countTrackedSetsFromHistory();
    state.totalSets = total;
    saveState(state);
    var gained = Math.max(0, total - before);
    if (!opts.silent) emitUpdate(state, gained);
    if (opts.sync !== false) syncToServer(state);
    return { gained: gained, state: state, level: levelFromSets(state.totalSets) };
  }

  /** @deprecated XP awards removed — levels recompute from tracked sets. */
  function awardSession(_session, opts) {
    return recomputeFromHistory(opts);
  }

  /** @deprecated */
  function awardPr(_record, opts) {
    return recomputeFromHistory(Object.assign({}, opts, { sync: false }));
  }

  /** @deprecated */
  function awardBadge(_achievementId, opts) {
    return recomputeFromHistory(Object.assign({}, opts, { sync: false }));
  }

  function getSnapshot() {
    var state = loadState();
    // Prefer live history when available so the bar matches the log.
    var total =
      window.WorkoutLog && typeof window.WorkoutLog.getSessions === 'function'
        ? countTrackedSetsFromHistory()
        : state.totalSets;
    if (total !== state.totalSets) {
      state.totalSets = total;
      saveState(state);
    }
    var level = levelFromSets(total);
    return {
      totalSets: total,
      totalXp: total,
      level: level,
      maxLevel: MAX_LEVEL,
      metric: METRIC,
    };
  }

  function formatSets(n) {
    var v = Math.max(0, Math.round(Number(n) || 0));
    if (v >= 10000) return (v / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    return String(v);
  }

  function emitUpdate(state, gained) {
    var level = levelFromSets(state.totalSets);
    var detail = {
      totalSets: state.totalSets,
      totalXp: state.totalSets,
      gained: gained || 0,
      level: level,
    };
    try {
      document.dispatchEvent(new CustomEvent('strongman:xp-updated', { detail: detail }));
    } catch (e) {}
    try {
      document.dispatchEvent(new CustomEvent('strongman:level-updated', { detail: detail }));
    } catch (e) {}
  }

  var syncTimer = null;
  function syncToServer(state) {
    var u = typeof window.getCurrentUser === 'function' ? window.getCurrentUser() : null;
    if (!u || u.id == null || typeof window.apiPut !== 'function') return;
    var total = state ? state.totalSets : loadState().totalSets;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(function () {
      window
        .apiPut('/users/' + u.id + '/xp', { totalXp: total, totalSets: total, metric: METRIC })
        .then(function (res) {
          if (!res || !res.ok) return null;
          return res.json();
        })
        .then(function (data) {
          if (!data) return;
          var serverSets =
            data.totalSets != null
              ? Math.max(0, Number(data.totalSets) || 0)
              : data.totalXp != null
                ? Math.max(0, Number(data.totalXp) || 0)
                : null;
          if (serverSets == null) return;
          var cur = loadState();
          // History is authoritative when we have local sessions; otherwise adopt server.
          var localSessions =
            window.WorkoutLog && typeof window.WorkoutLog.getSessions === 'function'
              ? window.WorkoutLog.getSessions() || []
              : [];
          if (localSessions.length) return;
          if (serverSets !== cur.totalSets) {
            cur.totalSets = serverSets;
            saveState(cur);
            emitUpdate(cur, 0);
          }
        })
        .catch(function () {});
    }, 400);
  }

  function pullFromServer() {
    var u = typeof window.getCurrentUser === 'function' ? window.getCurrentUser() : null;
    if (!u || u.id == null || typeof window.apiGet !== 'function') {
      recomputeFromHistory({ silent: true, sync: false });
      return Promise.resolve(getSnapshot());
    }
    return window
      .apiGet('/users/' + u.id + '/xp')
      .then(function (res) {
        if (!res || !res.ok) return null;
        return res.json();
      })
      .then(function (data) {
        var localSessions =
          window.WorkoutLog && typeof window.WorkoutLog.getSessions === 'function'
            ? window.WorkoutLog.getSessions() || []
            : [];
        if (!localSessions.length && data) {
          var serverSets =
            data.totalSets != null
              ? Math.max(0, Number(data.totalSets) || 0)
              : data.metric === METRIC && data.totalXp != null
                ? Math.max(0, Number(data.totalXp) || 0)
                : null;
          // Ignore pre-migration XP totals (no metric) when we have no local history yet.
          if (serverSets != null) {
            var cur = loadState();
            cur.totalSets = serverSets;
            saveState(cur);
          }
        }
        var result = recomputeFromHistory({ silent: true, sync: true });
        emitUpdate(result.state, 0);
        return getSnapshot();
      })
      .catch(function () {
        recomputeFromHistory({ silent: true, sync: false });
        return getSnapshot();
      });
  }

  function applyPublicSets(totalSets) {
    var sets = Math.max(0, Math.floor(Number(totalSets) || 0));
    var level = levelFromSets(sets);
    return {
      totalSets: sets,
      totalXp: sets,
      level: level,
    };
  }

  function onHistoryMaybeChanged() {
    recomputeFromHistory({ silent: false, sync: true });
  }

  try {
    window.addEventListener('strongman:workout-saved', onHistoryMaybeChanged);
    document.addEventListener('strongman:training-synced', onHistoryMaybeChanged);
  } catch (e) {}

  window.StrongmanXp = {
    MAX_LEVEL: MAX_LEVEL,
    METRIC: METRIC,
    awardSession: awardSession,
    awardPr: awardPr,
    awardBadge: awardBadge,
    recomputeFromHistory: recomputeFromHistory,
    getSnapshot: getSnapshot,
    countTrackedSetsInSession: countTrackedSetsInSession,
    levelFromSets: levelFromSets,
    levelFromXp: levelFromSets,
    setsNeededForLevel: setsNeededForLevel,
    xpNeededForLevel: setsNeededForLevel,
    totalSetsToReachLevel: totalSetsToReachLevel,
    totalXpToReachLevel: totalSetsToReachLevel,
    formatSets: formatSets,
    formatXp: formatSets,
    pullFromServer: pullFromServer,
    syncToServer: function () {
      syncToServer(loadState());
    },
    applyPublicXp: applyPublicSets,
    applyPublicSets: applyPublicSets,
  };
})();
