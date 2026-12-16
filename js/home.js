(function () {
  var welcomeEl = document.getElementById('home-welcome-title');
  var athleteContextEl = document.getElementById('dash-athlete-context');
  var countdownsEl = document.getElementById('dash-countdowns');
  var sportTipEl = document.getElementById('dash-sport-tip');
  var startBtn = document.getElementById('dash-start-workout');
  var startHintEl = document.getElementById('dash-start-hint');
  var workoutTitleEl = document.getElementById('dash-comp-workout-title');
  var createWorkoutTitleEl = document.getElementById('dash-create-workout-title');
  var todayBlurbEl = document.getElementById('dash-today-blurb');
  var todayOptionsEl = document.getElementById('dash-today-options');
  var coachTip1TitleEl = document.getElementById('dash-coach-tip-1-title');
  var coachTip1ProblemEl = document.getElementById('dash-coach-tip-1-problem');
  var coachTip1FixEl = document.getElementById('dash-coach-tip-1-fix');
  var coachTip1ActionEl = document.getElementById('dash-coach-tip-1-action');
  var coachTip2TitleEl = document.getElementById('dash-coach-tip-2-title');
  var coachTip2ProblemEl = document.getElementById('dash-coach-tip-2-problem');
  var coachTip2FixEl = document.getElementById('dash-coach-tip-2-fix');
  var coachTip2ActionEl = document.getElementById('dash-coach-tip-2-action');
  var FOCUS_MUSCLES = {
    push: ['chest', 'shoulders', 'triceps'],
    pull: ['back', 'biceps', 'rear delts'],
    legs: ['quads', 'hamstrings', 'glutes', 'calves'],
    lower: ['quads', 'hamstrings', 'glutes', 'calves'],
    upper: ['chest', 'back', 'shoulders', 'arms'],
    arms: ['biceps', 'triceps'],
    chest: ['chest', 'triceps'],
    back: ['back', 'biceps'],
    shoulders: ['shoulders', 'triceps'],
    full: ['chest', 'back', 'legs', 'shoulders'],
    'full body': ['chest', 'back', 'legs', 'shoulders'],
  };
  var dailyRootEl = document.getElementById('dash-daily-root');
  var rockyBannerEl = document.getElementById('dash-rocky-banner');
  var heroDurationEl = document.getElementById('dash-hero-duration');

  function sessionDateKey(s) {
    if (s && s.date) return String(s.date).slice(0, 10);
    if (s && s.createdAt) {
      var d = new Date(s.createdAt);
      if (!isNaN(d.getTime())) {
        return (
          d.getFullYear() +
          '-' +
          String(d.getMonth() + 1).padStart(2, '0') +
          '-' +
          String(d.getDate()).padStart(2, '0')
        );
      }
    }
    return '';
  }

  function sessionTimestamp(s) {
    if (s && s.createdAt) {
      var t = Date.parse(s.createdAt);
      if (!isNaN(t)) return t;
    }
    var key = sessionDateKey(s);
    if (key) {
      var p = key.split('-');
      var d = new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10));
      if (!isNaN(d.getTime())) return d.getTime();
    }
    return 0;
  }

  function countSetsInSession(s) {
    var total = 0;
    function countEx(ex) {
      if (!ex) return;
      var sw = Array.isArray(ex.setWeights) ? ex.setWeights.length : 0;
      var sr = Array.isArray(ex.setReps) ? ex.setReps.length : 0;
      if (sw || sr) total += Math.max(sw, sr);
      else if (ex.sets) {
        var n = parseInt(ex.sets, 10);
        if (!isNaN(n) && n > 0) total += n;
        else if (ex.reps || ex.weight) total += 1;
      } else if (ex.reps || ex.weight) total += 1;
    }
    (s.exercises || []).forEach(countEx);
    (s.blocks || []).forEach(function (blk) {
      (blk.exercises || []).forEach(countEx);
    });
    return total;
  }

  function countExercisesInSession(s) {
    var n = (s.exercises || []).length;
    (s.blocks || []).forEach(function (blk) {
      n += (blk.exercises || []).length;
    });
    return n;
  }

  function weeklyGoalTarget() {
    var WS = window.WorkoutSplit;
    if (WS && typeof WS.hasUserConfigured === 'function' && WS.hasUserConfigured()) {
      var state = typeof WS.load === 'function' ? WS.load() : null;
      var days = (state && state.days) || [];
      var training = days.filter(function (d) {
        return d && !/rest/i.test(String(d));
      });
      if (training.length) return Math.min(6, Math.max(2, training.length));
    }
    return 4;
  }

  function computeStats(sessions) {
    var now = new Date();
    var weekAgo = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
    var weekMs = weekAgo.getTime();
    var weekCount = 0;
    var weekSets = 0;
    var dayKeys = {};
    var weekDayKeys = currentWeekDayKeys();
    var weekKeySet = {};
    weekDayKeys.forEach(function (k) {
      weekKeySet[k] = true;
    });
    var weekSetsByDay = {};
    weekDayKeys.forEach(function (k) {
      weekSetsByDay[k] = 0;
    });

    (sessions || []).forEach(function (s) {
      var ts = sessionTimestamp(s);
      var key = sessionDateKey(s);
      var sets = countSetsInSession(s);
      if (key) dayKeys[key] = true;
      if (key && weekKeySet[key]) {
        weekSetsByDay[key] = (weekSetsByDay[key] || 0) + Math.max(1, sets);
      }
      if (ts >= weekMs) {
        weekCount += 1;
        weekSets += sets;
      }
    });

    var streak = 0;
    var cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    for (var i = 0; i < 365; i++) {
      var k =
        cursor.getFullYear() +
        '-' +
        String(cursor.getMonth() + 1).padStart(2, '0') +
        '-' +
        String(cursor.getDate()).padStart(2, '0');
      if (dayKeys[k]) {
        streak += 1;
        cursor.setDate(cursor.getDate() - 1);
      } else if (i === 0) {
        cursor.setDate(cursor.getDate() - 1);
        continue;
      } else {
        break;
      }
    }

    var trainedThisWeek = 0;
    weekDayKeys.forEach(function (k) {
      if (weekSetsByDay[k] > 0) trainedThisWeek += 1;
    });

    return {
      weekCount: weekCount,
      streak: streak,
      weekSets: weekSets,
      totalSessions: (sessions || []).length,
      weekGoal: weeklyGoalTarget(),
      dayKeys: dayKeys,
      weekDayKeys: weekDayKeys,
      weekSetsByDay: weekSetsByDay,
      trainedThisWeek: trainedThisWeek,
    };
  }

  function formatRelativeDay(ts) {
    if (!ts) return '';
    var now = new Date();
    var startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    var startThat = new Date(ts);
    startThat = new Date(startThat.getFullYear(), startThat.getMonth(), startThat.getDate()).getTime();
    var diffDays = Math.round((startToday - startThat) / 86400000);
    if (diffDays <= 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return diffDays + ' days ago';
    return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }

  function sessionDisplayTitle(s) {
    if (!s) return 'Last session';
    var title = (s.title || s.splitName || s.split || '').trim();
    if (title) return title;
    var n = countExercisesInSession(s);
    if (n) return n + (n === 1 ? ' exercise' : ' exercises');
    return 'Training session';
  }

  function getTodayPlan() {
    if (window.DailyPlan && typeof window.DailyPlan.buildPlan === 'function') {
      return window.DailyPlan.buildPlan();
    }
    return null;
  }

  function getFocusShort(plan) {
    if (!plan) return 'Training';
    if (plan.restDay) return 'Rest';
    if (plan.dayLabel) {
      var raw = String(plan.dayLabel).trim();
      if (raw && !/^rest$/i.test(raw) && !/^open\s*day$/i.test(raw)) return raw;
    }
    if (plan.suggestion && plan.suggestion.focus) {
      var f = String(plan.suggestion.focus);
      var short = f.indexOf('(') > 0 ? f.slice(0, f.indexOf('(')).trim() : f;
      if (short && !/^open\s*day$/i.test(short) && !/^training day$/i.test(short)) {
        return short;
      }
    }
    return 'Training';
  }

  function titleCaseFocus(focus) {
    return String(focus || 'Training')
      .toLowerCase()
      .split(/\s+/)
      .map(function (w) {
        if (!w) return w;
        if (w === 'and' || w === 'or') return w;
        return w.charAt(0).toUpperCase() + w.slice(1);
      })
      .join(' ');
  }

  function musclesForFocus(label) {
    var key = String(label || '')
      .toLowerCase()
      .replace(/[^a-z\s+]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!key || /^rest$/.test(key)) return [];
    if (FOCUS_MUSCLES[key]) return FOCUS_MUSCLES[key].slice();
    var found = [];
    Object.keys(FOCUS_MUSCLES).forEach(function (k) {
      if (key.indexOf(k) !== -1) {
        FOCUS_MUSCLES[k].forEach(function (m) {
          if (found.indexOf(m) === -1) found.push(m);
        });
      }
    });
    return found;
  }

  function getMusclesForPlan(plan) {
    var focusStr = plan && plan.suggestion && plan.suggestion.focus;
    if (focusStr) {
      var paren = String(focusStr).match(/\(([^)]+)\)/);
      if (paren) {
        return paren[1]
          .split(/,\s*/)
          .map(function (s) {
            return s.trim();
          })
          .filter(Boolean);
      }
    }
    return musclesForFocus(getFocusShort(plan));
  }

  function formatMuscleList(muscles) {
    var list = (muscles || []).filter(Boolean);
    if (!list.length) return '';
    if (list.length === 1) return list[0];
    if (list.length === 2) return list[0] + ' and ' + list[1];
    return list.slice(0, -1).join(', ') + ', and ' + list[list.length - 1];
  }

  function workoutAdjective(focus) {
    var t = titleCaseFocus(focus);
    if (/^legs$/i.test(t) || /^lower$/i.test(t)) return 'Leg';
    if (/^arms$/i.test(t)) return 'Arm';
    if (/full\s*body/i.test(t)) return 'Full-Body';
    return t || 'Training';
  }

  function padIndex(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function weekOfYear(d) {
    var date = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    var dayNum = (date.getDay() + 6) % 7;
    date.setDate(date.getDate() - dayNum + 3);
    var firstThursday = new Date(date.getFullYear(), 0, 4);
    var week =
      1 +
      Math.round(
        ((date.getTime() - firstThursday.getTime()) / 86400000 -
          3 +
          ((firstThursday.getDay() + 6) % 7)) /
          7
      );
    return week;
  }

  function formatTodayPageTitle(live, isRest, focus) {
    if (live) return 'Today — Live';
    if (isRest) return 'Today — Rest';
    return 'Today — ' + (focus || 'Training');
  }

  function setTodayPageTitle(text) {
    if (!text) return;
    if (window.PageTitleChrome && typeof window.PageTitleChrome.setTitle === 'function') {
      window.PageTitleChrome.setTitle(text);
    } else if (welcomeEl) {
      welcomeEl.textContent = text;
    }
  }

  function renderHeader() {
    var plan = getTodayPlan();
    var WD = window.WorkoutDashboard;
    var live = WD && typeof WD.isLiveWorkoutActive === 'function' && WD.isLiveWorkoutActive();
    var focus = titleCaseFocus(getFocusShort(plan));
    var isRest = !!(plan && plan.restDay);
    setTodayPageTitle(formatTodayPageTitle(live, isRest, focus));
  }

  function countWeekDaysDone(stats) {
    var weekSetsByDay = (stats && stats.weekSetsByDay) || {};
    var keys = (stats && stats.weekDayKeys) || currentWeekDayKeys();
    var count = 0;
    keys.forEach(function (key) {
      if ((weekSetsByDay[key] || 0) > 0 || (stats.dayKeys && stats.dayKeys[key])) count += 1;
    });
    return count;
  }

  function isStreakMilestone(days) {
    var milestones = [5, 10, 20, 50, 100, 200, 360, 400, 720];
    return milestones.indexOf(Number(days) || 0) !== -1;
  }

  function renderWeekProgress(stats) {
    var daysDone = countWeekDaysDone(stats);
    var streak = Math.max(0, Number((stats && stats.streak) || 0) || 0);
    var daysEl = document.getElementById('dash-week-meta-days');
    var streakEl = document.getElementById('dash-week-meta-streak');
    var metaEl = document.getElementById('dash-week-meta');
    if (daysEl) daysEl.textContent = daysDone + '/7 days';
    if (streakEl) {
      streakEl.textContent = streak + '-day streak';
      streakEl.classList.toggle('is-milestone', isStreakMilestone(streak));
    }
    if (metaEl) {
      metaEl.setAttribute(
        'aria-label',
        daysDone + ' of 7 days trained this week, ' + streak + '-day streak'
      );
    }
  }

  function renderSummary(stats) {
    renderWeekProgress(stats);
    var weekEl = document.getElementById('dash-stat-week');
    var streakEl = document.getElementById('dash-stat-streak');
    var volumeEl = document.getElementById('dash-stat-volume');
    var totalEl = document.getElementById('dash-stat-total');
    if (weekEl) weekEl.textContent = String(stats.weekCount);
    if (streakEl) streakEl.textContent = String(stats.streak);
    if (volumeEl) volumeEl.textContent = String(stats.weekSets);
    if (totalEl) totalEl.textContent = String(stats.totalSessions);
    renderXpBar();
  }

  function renderXpBar() {
    var XP = window.StrongmanXp;
    if (!XP || typeof XP.getSnapshot !== 'function') return;
    var snap = XP.getSnapshot();
    var totalSets = snap.totalSets != null ? snap.totalSets : snap.totalXp || 0;
    var level =
      snap.level ||
      (typeof XP.levelFromSets === 'function'
        ? XP.levelFromSets(totalSets)
        : XP.levelFromXp(totalSets));
    var levelEl = document.getElementById('dash-xp-level');
    var totalEl = document.getElementById('dash-xp-total');
    var fillEl = document.getElementById('dash-xp-fill');
    var metaEl = document.getElementById('dash-xp-meta');
    var trackEl = document.getElementById('dash-xp-track');
    var pct = Math.round((level.progress || 0) * 100);
    if (level.maxed) pct = 100;
    if (levelEl) levelEl.textContent = 'Level ' + level.level;
    if (totalEl) {
      var fmt =
        typeof XP.formatSets === 'function'
          ? XP.formatSets
          : typeof XP.formatXp === 'function'
            ? XP.formatXp
            : String;
      totalEl.textContent = fmt(level.totalSets != null ? level.totalSets : totalSets) + ' sets';
    }
    if (fillEl) fillEl.style.width = pct + '%';
    if (trackEl) {
      trackEl.setAttribute('aria-valuenow', String(pct));
      trackEl.setAttribute(
        'aria-valuetext',
        level.maxed
          ? 'Level ' + level.level + ', max level'
          : 'Level ' + level.level + ', ' + pct + ' percent to next level'
      );
    }
    if (metaEl) {
      if (level.maxed || !level.needForNext) {
        metaEl.textContent = 'Max level ' + (snap.maxLevel || 100);
      } else {
        metaEl.textContent =
          Math.round(level.intoLevel) +
          ' / ' +
          Math.round(level.needForNext) +
          ' sets to Level ' +
          (level.level + 1);
      }
    }
  }

  function renderXpStats() {
    renderXpBar();
  }

  function collectSessionExercises(s) {
    var out = [];
    function pushEx(ex) {
      if (!ex || !ex.name) return;
      out.push(ex);
    }
    (s.exercises || []).forEach(pushEx);
    (s.blocks || []).forEach(function (blk) {
      (blk.exercises || []).forEach(pushEx);
    });
    if (s.trackerData && Array.isArray(s.trackerData.exercises)) {
      s.trackerData.exercises.forEach(pushEx);
    }
    return out;
  }

  function sessionsForDay(sessions, dayKey) {
    return (sessions || []).filter(function (s) {
      return sessionDateKey(s) === dayKey;
    });
  }

  function closeDayDetail() {
    var backdrop = document.getElementById('dash-day-backdrop');
    var dialog = document.getElementById('dash-day-dialog');
    if (backdrop) {
      backdrop.classList.remove('is-open');
      backdrop.setAttribute('aria-hidden', 'true');
    }
    if (dialog) {
      dialog.hidden = true;
      dialog.classList.remove('is-open');
      dialog.setAttribute('aria-hidden', 'true');
    }
    document.body.style.overflow = '';
  }

  function openDayDetail(dayKey, label) {
    var backdrop = document.getElementById('dash-day-backdrop');
    var dialog = document.getElementById('dash-day-dialog');
    var titleEl = document.getElementById('dash-day-title');
    var bodyEl = document.getElementById('dash-day-body');
    if (!dialog || !bodyEl) return;
    var sessions = [];
    if (window.WorkoutLog && typeof window.WorkoutLog.getSessions === 'function') {
      sessions = sessionsForDay(window.WorkoutLog.getSessions(), dayKey);
    }
    if (titleEl) titleEl.textContent = label || dayKey;

    var exercises = [];
    sessions.forEach(function (s) {
      collectSessionExercises(s).forEach(function (ex) {
        exercises.push(ex);
      });
    });

    var html = '';
    if (!sessions.length) {
      html += '<p class="dash-day-empty">No workouts logged this day.</p>';
    } else {
      html += '<ul class="dash-day-session-list">';
      sessions.forEach(function (s) {
        var title = s.title || s.splitName || 'Workout';
        var meta = [];
        if (s.time) meta.push(String(s.time).slice(0, 5));
        var n = collectSessionExercises(s).length;
        if (n) meta.push(n + (n === 1 ? ' exercise' : ' exercises'));
        html +=
          '<li class="dash-day-session">' +
          '<strong class="dash-day-session-title">' +
          String(title).replace(/</g, '&lt;') +
          '</strong>' +
          (meta.length
            ? '<span class="dash-day-session-meta">' + meta.join(' · ') + '</span>'
            : '') +
          '</li>';
      });
      html += '</ul>';
    }

    if (window.MuscleMap && typeof window.MuscleMap.renderPair === 'function' && exercises.length) {
      html +=
        '<section class="dash-day-muscles" aria-label="Muscles hit">' +
        window.MuscleMap.renderPair(exercises, { title: 'Muscles hit' }) +
        '</section>';
    } else if (sessions.length) {
      html += '<p class="dash-day-empty">No clear muscle targets from these sessions.</p>';
    }

    bodyEl.innerHTML = html;
    if (backdrop) {
      backdrop.classList.add('is-open');
      backdrop.setAttribute('aria-hidden', 'false');
    }
    dialog.hidden = false;
    dialog.classList.add('is-open');
    dialog.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function workoutIconHtml() {
    if (window.TrainingTimeline && typeof window.TrainingTimeline.iconForType === 'function') {
      return window.TrainingTimeline.iconForType('workout');
    }
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"' +
      ' stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M6.5 9.5v5M17.5 9.5v5M4 11v2M20 11v2M8 8h8v8H8z"/></svg>'
    );
  }

  function sessionSubtitleLines(s) {
    var lines = [];
    var names = collectSessionExercises(s)
      .map(function (ex) {
        return String(ex.name || '').trim();
      })
      .filter(Boolean);
    names.slice(0, 3).forEach(function (name) {
      lines.push(name);
    });
    if (names.length > 3) lines.push('+' + (names.length - 3) + ' more');
    if (!lines.length) {
      if (s.cardio && s.cardio.minutes) {
        lines.push((s.cardio.activity || 'Cardio') + ' · ' + s.cardio.minutes + ' min');
      } else if (s.notes) {
        lines.push(String(s.notes).slice(0, 60));
      }
    }
    return lines;
  }

  function renderRecentWorkouts(sessions) {
    var rail = document.getElementById('dash-rw-rail');
    var empty = document.getElementById('dash-rw-empty');
    if (!rail) return;
    var list = (sessions || [])
      .slice()
      .sort(function (a, b) {
        return sessionTimestamp(b) - sessionTimestamp(a);
      })
      .slice(0, 8);

    rail.innerHTML = '';
    if (empty) empty.hidden = list.length > 0;
    if (!list.length) return;

    list.forEach(function (s) {
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'dash-rw-card';
      card.setAttribute('role', 'listitem');

      var icon = document.createElement('span');
      icon.className = 'dash-rw-card-icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.innerHTML = workoutIconHtml();

      var when = document.createElement('span');
      when.className = 'dash-rw-card-when';
      when.textContent = formatRelativeDay(sessionTimestamp(s));

      var title = document.createElement('div');
      title.className = 'dash-rw-card-title';
      title.textContent = sessionDisplayTitle(s);

      var lines = document.createElement('div');
      lines.className = 'dash-rw-card-lines';
      sessionSubtitleLines(s)
        .slice(0, 3)
        .forEach(function (text) {
          var line = document.createElement('span');
          line.className = 'dash-rw-card-line';
          line.textContent = text;
          lines.appendChild(line);
        });

      var foot = document.createElement('div');
      foot.className = 'dash-rw-card-foot';
      var sets = countSetsInSession(s);
      if (sets) {
        var setChip = document.createElement('span');
        setChip.className = 'dash-rw-card-chip';
        setChip.textContent = sets + ' set' + (sets === 1 ? '' : 's');
        foot.appendChild(setChip);
      }
      if (s.totalIntensity != null && s.totalIntensity !== '' && !isNaN(s.totalIntensity)) {
        var intChip = document.createElement('span');
        intChip.className = 'dash-rw-card-chip dash-rw-card-chip--accent';
        intChip.textContent = 'RPE ' + s.totalIntensity;
        foot.appendChild(intChip);
      }
      var chev = document.createElement('span');
      chev.className = 'dash-rw-card-chevron';
      chev.setAttribute('aria-hidden', 'true');
      chev.textContent = '›';
      foot.appendChild(chev);

      card.appendChild(icon);
      card.appendChild(when);
      card.appendChild(title);
      if (lines.childNodes.length) card.appendChild(lines);
      card.appendChild(foot);

      var dayKey = sessionDateKey(s);
      var dayLabel = new Date(sessionTimestamp(s)).toLocaleDateString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });
      card.title = dayLabel + ' — view workouts';
      card.addEventListener('click', function () {
        openDayDetail(dayKey, dayLabel);
      });
      rail.appendChild(card);
    });
  }

  function setRecommendedCta() {
    /* Legacy dual-CTA highlight removed — Today options handle recommendation. */
  }

  function makeTodayCta(label, intent, opts) {
    opts = opts || {};
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className =
      'dash-cta' +
      (opts.recommended ? ' dash-cta--recommended dash-cta--primary' : ' dash-cta--secondary') +
      (opts.live ? ' dash-cta--live' : '');
    btn.setAttribute('data-today-intent', JSON.stringify(intent || {}));
    var labelEl = document.createElement('span');
    labelEl.className = 'dash-cta-label';
    labelEl.textContent = label;
    var arrow = document.createElement('span');
    arrow.className = 'dash-cta-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '→';
    btn.appendChild(labelEl);
    btn.appendChild(arrow);
    return btn;
  }

  function makeTodaySubheader(index, title, opts) {
    opts = opts || {};
    var head = document.createElement('header');
    head.className = 'dash-tip-head dash-tip-head--today';
    var idx = document.createElement('span');
    idx.className = 'dash-tip-index' + (opts.complete ? ' dash-tip-index--done' : '');
    idx.setAttribute('aria-label', opts.complete ? title + ' complete' : 'Step ' + index);
    idx.textContent = opts.complete ? '✓' : padIndex(index);
    var h3 = document.createElement('h3');
    h3.className = 'dash-tip-issue dash-tip-issue--sub';
    h3.textContent = title;
    head.appendChild(idx);
    head.appendChild(h3);
    return head;
  }

  function makeOtherOptionsToggle(panelId) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dash-today-more';
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', panelId);
    btn.setAttribute('data-today-more', '1');
    var label = document.createElement('span');
    label.className = 'dash-today-more-label';
    label.textContent = 'Other options';
    var chevron = document.createElement('span');
    chevron.className = 'dash-today-more-chevron';
    chevron.setAttribute('aria-hidden', 'true');
    chevron.textContent = '▾';
    btn.appendChild(label);
    btn.appendChild(chevron);
    return btn;
  }

  function makeTodayRecBlurb(text) {
    if (!text) return null;
    var p = document.createElement('p');
    p.className = 'dash-today-rec-blurb';
    p.textContent = text;
    return p;
  }

  function makeTodayStep(index, title, primaryNode, extraNodes, blurbText, opts) {
    opts = opts || {};
    var article = document.createElement('article');
    article.className = 'dash-tip dash-today-option';
    if (opts.kind) article.classList.add('dash-today-option--' + opts.kind);
    if (opts.emphasize) article.classList.add('dash-today-option--focus');
    if (opts.complete) article.classList.add('dash-today-option--complete');
    article.appendChild(makeTodaySubheader(index, title, { complete: !!opts.complete }));
    var actions = document.createElement('div');
    actions.className = 'dash-tip-actions';
    if (opts.complete) {
      var done = document.createElement('p');
      done.className = 'dash-today-complete-label';
      done.textContent = opts.completeLabel || 'Completed';
      actions.appendChild(done);
    } else if (primaryNode) {
      var primaryWrap = document.createElement('div');
      primaryWrap.className = 'dash-today-rec';
      var blurb = makeTodayRecBlurb(blurbText);
      if (blurb) primaryWrap.appendChild(blurb);
      var panelId = 'dash-today-more-' + index;
      var extras = (extraNodes || []).filter(Boolean);
      var ctaRow = document.createElement('div');
      ctaRow.className = 'dash-today-cta-row';
      ctaRow.appendChild(primaryNode);
      if (extras.length) {
        var toggle = makeOtherOptionsToggle(panelId);
        ctaRow.appendChild(toggle);
        var panel = document.createElement('div');
        panel.className = 'dash-today-more-panel';
        panel.id = panelId;
        panel.hidden = true;
        extras.forEach(function (node) {
          panel.appendChild(node);
        });
        primaryWrap.appendChild(ctaRow);
        actions.appendChild(primaryWrap);
        actions.appendChild(panel);
      } else {
        primaryWrap.appendChild(ctaRow);
        actions.appendChild(primaryWrap);
      }
    }
    article.appendChild(actions);
    return article;
  }

  function sessionTypeLabel(type, timeLabel) {
    return String(type || 'Session') + ' (~' + String(timeLabel || '30 mins') + ')';
  }

  function workoutPrimaryTimeLabel(intent, opts) {
    opts = opts || {};
    if (opts.live) {
      var WD = window.WorkoutDashboard;
      if (WD && typeof WD.getElapsedLabel === 'function') {
        return WD.getElapsedLabel();
      }
      return 'Resume';
    }
    var duration = intent && intent.duration != null ? Number(intent.duration) : NaN;
    if (!isNaN(duration) && duration > 0) {
      if (duration >= 60) return '~1 hr';
      return '~' + duration + ' min';
    }
    return '~30 min';
  }

  function workoutMuscleBlurb(focus) {
    var muscles = formatMuscleList(musclesForFocus(focus));
    if (muscles) return 'Hits ' + muscles + '.';
    return 'Hits the main patterns for this session.';
  }

  function recoveryBlurb(kind) {
    var k = String(kind || 'stretching').toLowerCase();
    if (k === 'mobility') return 'Open stiff joints and move better under load.';
    if (k === 'cardio') return 'Raise blood flow and clear fatigue without heavy loading.';
    return 'Relieve soreness and decrease injury risk.';
  }

  function buildTrainingChoices(focus, preferShort) {
    var adj = workoutAdjective(focus);
    var list = [
      {
        id: 'aes60',
        label: sessionTypeLabel('Aesthetics ' + adj + ' Workout', '1 hour'),
        intent: { style: 'aesthetics', duration: 60, focus: focus, shortened: false },
      },
      {
        id: 'aes30',
        label: sessionTypeLabel('Aesthetics ' + adj + ' Workout', '30 mins'),
        intent: { style: 'aesthetics', duration: 30, focus: focus, shortened: true },
      },
      {
        id: 'ath60',
        label: sessionTypeLabel('Athletics ' + adj + ' Workout', '1 hour'),
        intent: { style: 'athletics', duration: 60, focus: focus, shortened: false },
      },
      {
        id: 'ath30',
        label: sessionTypeLabel('Athletics ' + adj + ' Workout', '30 mins'),
        intent: { style: 'athletics', duration: 30, focus: focus, shortened: true },
      },
    ];
    var recommendedId = preferShort ? 'aes30' : 'aes60';
    return {
      recommended: list.filter(function (item) {
        return item.id === recommendedId;
      })[0],
      others: list.filter(function (item) {
        return item.id !== recommendedId;
      }),
    };
  }

  function buildRecoveryChoices(recommendWhich) {
    var list = [
      {
        id: 'stretching',
        label: sessionTypeLabel('Stretching', '10 mins'),
        intent: { style: 'recovery', kind: 'stretching', duration: 10, focus: 'Recovery' },
      },
      {
        id: 'mobility',
        label: sessionTypeLabel('Mobility Workout', '15 mins'),
        intent: { style: 'recovery', kind: 'mobility', duration: 15, focus: 'Recovery' },
      },
      {
        id: 'cardio',
        label: sessionTypeLabel('Cardio', '20 mins'),
        intent: { style: 'recovery', kind: 'cardio', duration: 20, focus: 'Recovery' },
      },
    ];
    var recommendedId = recommendWhich || 'stretching';
    return {
      recommended: list.filter(function (item) {
        return item.id === recommendedId;
      })[0],
      others: list.filter(function (item) {
        return item.id !== recommendedId;
      }),
    };
  }

  function makeCustomAndSkipCtas() {
    return [
      makeTodayCta('Custom', { style: 'custom', focus: 'Custom' }, {}),
      makeTodayCta('Skip today', { style: 'skip' }, {}),
    ];
  }

  function wasSkippedToday(todayKey) {
    try {
      return localStorage.getItem('strongman-skip-day') === todayKey;
    } catch (e) {
      return false;
    }
  }

  function setSkippedToday(todayKey) {
    try {
      if (todayKey) localStorage.setItem('strongman-skip-day', todayKey);
      else localStorage.removeItem('strongman-skip-day');
    } catch (e) {}
  }

  function renderWorkoutComp(sessions) {
    var plan = getTodayPlan();
    var focus = titleCaseFocus(getFocusShort(plan));
    var WD = window.WorkoutDashboard;
    var live = WD && typeof WD.isLiveWorkoutActive === 'function' && WD.isLiveWorkoutActive();
    var now = new Date();
    var todayKey =
      now.getFullYear() +
      '-' +
      String(now.getMonth() + 1).padStart(2, '0') +
      '-' +
      String(now.getDate()).padStart(2, '0');
    var trainedToday = (sessions || []).some(function (s) {
      return sessionDateKey(s) === todayKey;
    });
    var skippedToday = wasSkippedToday(todayKey);
    var preferShort =
      !!(plan && (plan.primaryAction === 'modified' || plan.primaryAction === 'light'));
    var isRest = !!(plan && plan.restDay);
    var focusLower = String(focus || 'training').toLowerCase();

    var exCount = plan && Array.isArray(plan.exercises) ? plan.exercises.length : 0;
    var mins = exCount > 0 ? Math.min(90, Math.max(30, exCount * 8 + 15)) : 45;
    var primaryLabel = mins + ' minute ' + focusLower + ' workout';
    var secondaryLabel = '45 minute even-out session';
    if (live) primaryLabel = 'Continue workout';
    else if (isRest) primaryLabel = '10 minute mobility workout';
    else if (preferShort) {
      primaryLabel = Math.min(mins, 35) + ' minute easy ' + focusLower + ' session';
      secondaryLabel = '10 minute mobility workout';
    }
    setRecommendedCta();
    if (workoutTitleEl) workoutTitleEl.textContent = primaryLabel;
    if (createWorkoutTitleEl) createWorkoutTitleEl.textContent = secondaryLabel;
    if (heroDurationEl) heroDurationEl.textContent = live ? 'Live' : '~' + mins + ' min';
    if (startHintEl) {
      if (live && WD && typeof WD.getElapsedLabel === 'function') {
        startHintEl.textContent = WD.getElapsedLabel() + ' elapsed · tap to resume';
      } else if (trainedToday) {
        startHintEl.textContent = 'Already trained today — optional second session.';
      } else if (preferShort) {
        startHintEl.textContent = 'Train careful — sport load is high.';
      } else if (isRest) {
        startHintEl.textContent = 'Optional mobility or full rest.';
      } else {
        startHintEl.textContent = primaryLabel;
      }
    }

    setTodayPageTitle(formatTodayPageTitle(live, isRest, focus));

    if (todayBlurbEl) {
      todayBlurbEl.textContent = '';
      todayBlurbEl.hidden = true;
    }

    if (!todayOptionsEl) return;
    todayOptionsEl.textContent = '';
    syncDashScrollLock();

    // Emphasize Workout until it's done; then shift focus to Recovery.
    var workoutDone = !!(trainedToday || skippedToday);
    var emphasizeWorkout = !workoutDone;
    var emphasizeRecovery = workoutDone;

    if (live) {
      var continueIntent = { style: 'continue', focus: focus };
      var continueLabel = workoutPrimaryTimeLabel(continueIntent, { live: true });
      var liveWorkoutExtras = makeCustomAndSkipCtas();
      todayOptionsEl.appendChild(
        makeTodayStep(
          1,
          'Workout',
          makeTodayCta(continueLabel, continueIntent, { recommended: true, live: true }),
          liveWorkoutExtras,
          workoutMuscleBlurb(focus),
          { kind: 'workout', emphasize: true }
        )
      );
      var liveRecovery = buildRecoveryChoices('stretching');
      todayOptionsEl.appendChild(
        makeTodayStep(
          2,
          'Recovery',
          makeTodayCta(liveRecovery.recommended.label, liveRecovery.recommended.intent, {
            recommended: true,
          }),
          liveRecovery.others.map(function (item) {
            return makeTodayCta(item.label, item.intent, {});
          }),
          recoveryBlurb(liveRecovery.recommended.id),
          { kind: 'recovery', emphasize: false }
        )
      );
      return;
    }

    var trainFocus = isRest ? 'Full Body' : focus;
    var training = buildTrainingChoices(trainFocus, preferShort || isRest);
    var recovery = buildRecoveryChoices('stretching');

    var workoutPrimary = makeTodayCta(
      workoutPrimaryTimeLabel(training.recommended.intent),
      training.recommended.intent,
      { recommended: true }
    );
    var workoutExtras = training.others
      .map(function (item) {
        return makeTodayCta(item.label, item.intent, {});
      })
      .concat(makeCustomAndSkipCtas());

    todayOptionsEl.appendChild(
      makeTodayStep(
        1,
        'Workout',
        workoutPrimary,
        workoutExtras,
        workoutMuscleBlurb(trainFocus),
        {
          kind: 'workout',
          emphasize: emphasizeWorkout,
          complete: workoutDone,
          completeLabel: skippedToday ? 'Skipped for today' : 'Workout complete',
        }
      )
    );

    var recoveryPrimary = makeTodayCta(
      recovery.recommended.label,
      recovery.recommended.intent,
      { recommended: true }
    );
    var recoveryExtras = recovery.others.map(function (item) {
      return makeTodayCta(item.label, item.intent, {});
    });
    todayOptionsEl.appendChild(
      makeTodayStep(
        2,
        'Recovery',
        recoveryPrimary,
        recoveryExtras,
        recoveryBlurb(recovery.recommended.id),
        { kind: 'recovery', emphasize: emphasizeRecovery }
      )
    );
  }

  function firstSentence(text) {
    var t = String(text || '').replace(/\s+/g, ' ').trim();
    if (!t) return '';
    var m = t.match(/^(.+?[.!?])(?:\s+|$)/);
    return m ? m[1].trim() : t;
  }

  function splitProblemFix(text, why, nextStep) {
    var t = String(text || '').replace(/\s+/g, ' ').trim();
    var w = String(why || '').replace(/\s+/g, ' ').trim();
    var fix =
      (nextStep && String(nextStep).trim()) ||
      '';
    var problem = '';

    var em = t.split(/\s*[—–]\s+/);
    if (em.length >= 2 && em[0].length >= 8) {
      problem = em[0].trim();
      if (!fix) fix = em.slice(1).join(' — ').trim();
    } else {
      var sent = t.match(/^(.+?[.!?])\s+(.+)$/);
      if (sent) {
        problem = sent[1].trim();
        if (!fix) fix = sent[2].trim();
      }
    }

    if (!problem) problem = firstSentence(w) || t;
    if (!fix) {
      fix = 'Make one targeted adjustment this week and keep logging honestly.';
    }
    return { problem: problem, fix: fix };
  }

  function shortenSurface(text, maxLen) {
    var t = String(text || '').replace(/\s+/g, ' ').trim();
    maxLen = maxLen || 88;
    if (t.length <= maxLen) return t;
    var cut = t.slice(0, maxLen - 1);
    var sp = cut.lastIndexOf(' ');
    if (sp > 36) cut = cut.slice(0, sp);
    return cut.replace(/[.,;:!?-]+$/, '') + '…';
  }

  function splitCoachTip(callout) {
    var text = String((callout && (callout.text || callout.body)) || '').trim();
    var issue = String((callout && callout.issue) || '').trim();
    var why = String((callout && callout.why) || '').trim();
    var nextStep = callout && callout.nextStep ? String(callout.nextStep).trim() : '';
    var headline = callout && callout.headline ? String(callout.headline).trim() : '';
    var base;
    if (headline) {
      base = { title: headline, body: text || headline };
    } else if (callout && callout.title) {
      base = { title: String(callout.title).trim(), body: text || String(callout.title).trim() };
    } else if (!text) {
      base = { title: 'Stay on plan.', body: 'Open Coach for a fresh read on your training.' };
    } else {
      var em = text.split(/\s*[—–]\s+/);
      if (em.length >= 2 && em[0].length >= 8 && em[0].length <= 72) {
        base = {
          title: ensureSentence(em.slice(1).join(' — ').trim() || em[0].trim()),
          body: em[0].trim(),
        };
      } else {
        var sent = text.match(/^(.+?[.!?])\s+(.+)$/);
        if (sent) {
          base = {
            title: ensureSentence(sent[2].trim()),
            body: sent[1].trim(),
          };
        } else if (text.length > 48) {
          var cut = text.slice(0, 44).replace(/\s+\S*$/, '');
          base = { title: ensureSentence(cut), body: text };
        } else {
          base = { title: ensureSentence(text), body: 'This stood out in your recent training.' };
        }
      }
    }
    base.issue = issue || base.title;
    base.headline = headline || base.title;
    base.why =
      why ||
      'This stood out in your recent training pattern. Keep logging so the report stays precise.';
    if (callout && callout.summary) base.summary = String(callout.summary).trim();
    if (callout && callout.reassurance) base.reassurance = String(callout.reassurance).trim();
    if (nextStep) base.nextStep = nextStep;

    var split = splitProblemFix(
      text,
      why,
      nextStep || (callout && callout.fix) || ''
    );
    base.problem =
      (callout && callout.problem && String(callout.problem).trim()) ||
      split.problem ||
      base.body;
    base.fix =
      (callout && callout.fix && String(callout.fix).trim()) ||
      split.fix;
    if (!base.nextStep) base.nextStep = base.fix;
    if (callout && callout.action) {
      base.action = Object.assign({}, callout.action, {
        label: normalizeTipActionLabel(callout.action.label),
      });
    }
    base.gist = shortenSurface(
      String((callout && callout.gist) || issue || base.issue || base.headline || '')
        .replace(/[.!?]+$/, '')
        .trim(),
      52
    );
    base.headline = shortenSurface(ensureSentence(base.headline), 52);
    base.problem = shortenSurface(base.problem, 88);
    base.fix = shortenSurface(base.fix, 72);
    return base;
  }

  function ensureSentence(text) {
    var t = String(text || '').replace(/\s+/g, ' ').trim();
    if (!t) return '';
    if (!/[.!?]$/.test(t)) t += '.';
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  var coachTipsState = [];

  function cleanTipFixText(fixText) {
    return String(fixText || '')
      .replace(/^\s*Recommend\.?\s*/i, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function tipActionFor(tip) {
    if (tip && tip.action && tip.action.label) {
      return {
        label: normalizeTipActionLabel(tip.action.label),
        href: tip.action.href || '/log#split',
        intent: tip.action.intent || '',
      };
    }
    var hay = [
      tip && tip.issue,
      tip && tip.headline,
      tip && tip.title,
      tip && tip.problem,
      tip && tip.fix,
      tip && tip.why,
    ]
      .join(' ')
      .toLowerCase();

    if (/training gap|get back in the gym|days since|long gap|haven.?t trained|resume this week|gap is extended/.test(hay)) {
      return {
        label: 'Apply Changes to Your Plan',
        href: '/log#split',
        intent: 'ease_back',
      };
    }
    if (
      /under-?trained|neglect|imbalance|need to train|slot it back|add .+ to your|volume is insufficient|training load is elevated|legs|quad|hamstring|glute|chest|back|shoulder|pull|push/.test(
        hay
      )
    ) {
      return {
        label: 'Apply Changes to Your Plan',
        href: '/log#split',
        intent: 'rebalance',
      };
    }
    if (/log every set|logging|thin logs|log weights/.test(hay)) {
      return { label: 'Open log', href: '/log', intent: 'log' };
    }
    if (/train today|split day|start today|do today|session today/.test(hay)) {
      return { label: 'Start workout', href: '/log?workout=1', intent: 'start' };
    }
    return { label: 'View stats', href: '/stats', intent: 'stats' };
  }

  function normalizeTipActionLabel(label) {
    var t = String(label || '').trim();
    if (/^update routine$/i.test(t)) return 'Apply Changes to Your Plan';
    return t;
  }

  function tipGistText(tip) {
    var raw =
      (tip && tip.gist) ||
      (tip && tip.issue) ||
      (tip && tip.headline) ||
      (tip && tip.title) ||
      '';
    var t = shortenSurface(String(raw).replace(/[.!?]+$/, ''), 64).trim();
    if (!t) return '';
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  function setTipFixEl(el, fixText) {
    if (!el) return;
    el.textContent = cleanTipFixText(fixText);
  }

  function currentWeekDayKeys() {
    var now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var start = new Date(today);
    start.setDate(today.getDate() - today.getDay());
    var keys = [];
    for (var i = 0; i < 7; i++) {
      var day = new Date(start);
      day.setDate(start.getDate() + i);
      keys.push(
        day.getFullYear() +
          '-' +
          String(day.getMonth() + 1).padStart(2, '0') +
          '-' +
          String(day.getDate()).padStart(2, '0')
      );
    }
    return keys;
  }

  function snapshotVisualKind(tip) {
    var hay = [
      tip && tip.issue,
      tip && tip.gist,
      tip && tip.headline,
      tip && tip.fix,
      tip && tip.why,
    ]
      .join(' ')
      .toLowerCase();
    if (
      /volume|leg|chest|back|shoulder|pull|push|arm|glute|hamstring|quad|balance|imbalance|muscle|overwork|under/.test(
        hay
      )
    ) {
      return 'week-bars';
    }
    return 'day-dots';
  }

  function renderSnapshotWeekBars(container, stats) {
    var labels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    var keys = (stats && stats.weekDayKeys) || currentWeekDayKeys();
    var weekSetsByDay = (stats && stats.weekSetsByDay) || {};
    var now = new Date();
    var todayKey =
      now.getFullYear() +
      '-' +
      String(now.getMonth() + 1).padStart(2, '0') +
      '-' +
      String(now.getDate()).padStart(2, '0');
    var maxSets = 0;
    keys.forEach(function (key) {
      maxSets = Math.max(maxSets, weekSetsByDay[key] || 0);
    });
    if (maxSets < 1) maxSets = 1;

    var wrap = document.createElement('div');
    wrap.className = 'dash-snapshot-weekbars';
    keys.forEach(function (key, i) {
      var sets = weekSetsByDay[key] || 0;
      var trained = sets > 0;
      var isFuture = key > todayKey;
      var col = document.createElement('div');
      col.className =
        'dash-snapshot-weekbar' +
        (trained ? ' is-active' : '') +
        (key === todayKey ? ' is-today' : '') +
        (isFuture ? ' is-future' : '');
      var fill = document.createElement('span');
      fill.className = 'dash-snapshot-weekbar-fill';
      var pct;
      if (trained) {
        pct = Math.max(28, Math.round((sets / maxSets) * 100));
      } else if (isFuture) {
        pct = 14;
      } else {
        pct = 18;
      }
      fill.style.height = pct + '%';
      fill.title = trained ? sets + (sets === 1 ? ' set' : ' sets') : isFuture ? 'Upcoming' : 'No session';
      var label = document.createElement('span');
      label.className = 'dash-snapshot-weekbar-label';
      label.textContent = labels[i];
      col.appendChild(fill);
      col.appendChild(label);
      wrap.appendChild(col);
    });
    container.appendChild(wrap);
  }

  function renderSnapshotDayDots(container, stats) {
    var goal = Math.max(2, Math.min(7, (stats && stats.weekGoal) || weeklyGoalTarget() || 4));
    var keys = (stats && stats.weekDayKeys) || currentWeekDayKeys();
    var weekSetsByDay = (stats && stats.weekSetsByDay) || {};
    var dayKeys = (stats && stats.dayKeys) || {};
    var done = 0;
    keys.forEach(function (key) {
      if ((weekSetsByDay[key] || 0) > 0 || dayKeys[key]) done += 1;
    });
    done = Math.min(goal, done);

    var wrap = document.createElement('div');
    wrap.className = 'dash-snapshot-daydots';
    var row = document.createElement('div');
    row.className = 'dash-snapshot-daydots-row';
    for (var i = 0; i < goal; i++) {
      var dot = document.createElement('span');
      dot.className = 'dash-snapshot-daydot' + (i < done ? ' is-filled' : '');
      row.appendChild(dot);
    }
    var meta = document.createElement('span');
    meta.className = 'dash-snapshot-daydots-meta';
    meta.textContent = done + ' / ' + goal + ' days';
    wrap.appendChild(row);
    wrap.appendChild(meta);
    container.appendChild(wrap);
  }

  function renderSnapshotVisual(el, tip, stats) {
    if (!el) return;
    el.innerHTML = '';
    var kind = snapshotVisualKind(tip);
    if (kind === 'week-bars') renderSnapshotWeekBars(el, stats);
    else renderSnapshotDayDots(el, stats);
  }

  function setTipActionEl(el, tip) {
    if (!el) return;
    var action = tipActionFor(tip);
    if (!action || !action.label) {
      el.hidden = true;
      return;
    }
    el.hidden = false;
    el.href = action.href || '/log#split';
    if (action.intent) el.setAttribute('data-tip-intent', action.intent);
    else el.removeAttribute('data-tip-intent');
    var labelText = normalizeTipActionLabel(action.label);
    var label = el.querySelector('.dash-cta-label');
    if (label) label.textContent = labelText;
    else el.textContent = labelText;
  }

  function rememberTipActionIntent(intent, tip) {
    if (!intent) return;
    try {
      var note = '';
      if (intent === 'ease_back') {
        note =
          'Coming back after time off. Build a simpler beginner-friendly week so I can restart consistently without overdoing it.';
      } else if (intent === 'rebalance') {
        note =
          'Rebalance my split. Priority from snapshot: ' +
          String((tip && (tip.headline || tip.title || tip.issue)) || 'under-trained muscles') +
          '.';
      }
      sessionStorage.setItem(
        'strongman_snapshot_action',
        JSON.stringify({
          intent: intent,
          note: note,
          at: Date.now(),
        })
      );
    } catch (e) {}
  }

  function renderRockyComp(sessions) {
    var stats = computeStats(sessions);
    var defaults = [
      {
        title: 'Consistency has declined',
        headline: 'Consistency has declined',
        body: 'Get one clean session in.',
        issue: 'Consistency has declined',
        gist: 'Consistency has declined',
        problem: 'Missed sessions cut weekly volume fast.',
        fix: 'Do the recommended session and log it.',
        why:
          'When there is no sharper flag, the priority is consistency. Most progress comes from sessions completed — not from a perfect program you skip.',
        summary: 'Consistency is the highest-leverage move right now.',
        reassurance:
          'This is a habit cue, not a critique. Showing up protects weekly volume and keeps coaching accurate.',
        nextStep: 'Complete the recommended session today and log every set.',
        action: { label: 'Start workout', href: '/log?workout=1', intent: 'start' },
      },
      {
        title: 'Logging detail is insufficient',
        headline: 'Logging detail is insufficient',
        body: 'Cleaner logs, clearer coaching.',
        issue: 'Logging detail is insufficient',
        gist: 'Logging detail is insufficient',
        problem: 'Thin logs make coaching less precise.',
        fix: 'Log weights and reps before you leave.',
        why:
          'Balance, overload, and intensity notes are built from your log. Sparse logging leaves gaps; denser history makes each report more useful.',
        summary: 'Logging quality drives how useful coaching can be.',
        reassurance:
          'You do not need perfect notes — honest weights and reps are enough.',
        nextStep: 'Log today’s work before you leave the gym.',
        action: { label: 'Open log', href: '/log', intent: 'log' },
      },
    ];
    var tips = defaults.slice();
    var RCI = window.RockyCoachingInsights;
    if (RCI && typeof RCI.buildCallouts === 'function') {
      var callouts = RCI.buildCallouts(sessions, { limit: 2 }) || [];
      if (callouts.length) {
        tips = callouts.slice(0, 2).map(splitCoachTip);
        while (tips.length < 2) tips.push(defaults[tips.length]);
      }
    }
    coachTipsState = tips;

    // Snapshot cards: 01/02 + formal gist + Fix line + graphic (no reasoning blurb).
    if (coachTip1TitleEl) coachTip1TitleEl.textContent = tipGistText(tips[0]);
    if (coachTip1ProblemEl) coachTip1ProblemEl.textContent = '';
    setTipFixEl(coachTip1FixEl, tips[0].fix);
    setTipActionEl(coachTip1ActionEl, tips[0]);
    renderSnapshotVisual(document.getElementById('dash-coach-tip-1-visual'), tips[0], stats);
    if (coachTip2TitleEl) coachTip2TitleEl.textContent = tipGistText(tips[1]);
    if (coachTip2ProblemEl) coachTip2ProblemEl.textContent = '';
    setTipFixEl(coachTip2FixEl, tips[1].fix);
    setTipActionEl(coachTip2ActionEl, tips[1]);
    renderSnapshotVisual(document.getElementById('dash-coach-tip-2-visual'), tips[1], stats);
  }

  function buildTipReport(tip) {
    var issue = String((tip && tip.issue) || (tip && tip.title) || 'Training note').trim();
    var title = tipGistText(tip) || String((tip && tip.headline) || (tip && tip.title) || issue).trim();
    var detail = String((tip && tip.why) || '').trim();
    var summary =
      (tip && tip.summary) ||
      (title + ' This stood out against your recent training pattern.');
    var reassurance =
      (tip && tip.reassurance) ||
      String((tip && tip.problem) || '').trim() ||
      'Treat this as a precise coaching note — not a judgment. Patterns like this appear when volume, recovery, balance, or logging drift. Catching them early keeps progress clean.';
    var nextStep =
      (tip && tip.nextStep) ||
      (tip && tip.fix) ||
      'Keep logging with honest weights and reps. Make one targeted adjustment this week — recovery, a missing movement, or a small load increase — rather than rebuilding the whole plan.';
    if (!detail) {
      detail =
        'Recent sessions were checked for balance, overload, intensity, and consistency. This note rose to the top because the signal was clearer than the surrounding noise.';
    }
    return {
      title: title,
      summary: summary,
      issue: issue,
      detail: detail,
      reassurance: reassurance,
      nextStep: nextStep,
    };
  }

  function openTipWhyDialog(index) {
    var tip = coachTipsState[index];
    if (!tip) return;
    var report = buildTipReport(tip);
    var backdrop = document.getElementById('dash-tip-why-backdrop');
    var dialog = document.getElementById('dash-tip-why-dialog');
    var titleEl = document.getElementById('dash-tip-why-title');
    var summaryEl = document.getElementById('dash-tip-why-summary');
    var issueEl = document.getElementById('dash-tip-why-issue');
    var copyEl = document.getElementById('dash-tip-why-copy');
    var reassuranceEl = document.getElementById('dash-tip-why-reassurance');
    var nextEl = document.getElementById('dash-tip-why-next');
    var scrollEl = document.getElementById('dash-tip-why-body');
    if (!dialog) return;
    if (titleEl) titleEl.textContent = report.title;
    if (summaryEl) summaryEl.textContent = report.summary;
    if (issueEl) issueEl.textContent = report.issue;
    if (copyEl) copyEl.textContent = report.detail;
    if (reassuranceEl) reassuranceEl.textContent = report.reassurance;
    if (nextEl) nextEl.textContent = report.nextStep;
    if (scrollEl) scrollEl.scrollTop = 0;
    if (backdrop) {
      backdrop.classList.add('is-open');
      backdrop.setAttribute('aria-hidden', 'false');
    }
    dialog.hidden = false;
    dialog.classList.add('is-open');
    dialog.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeTipWhyDialog() {
    var backdrop = document.getElementById('dash-tip-why-backdrop');
    var dialog = document.getElementById('dash-tip-why-dialog');
    if (backdrop) {
      backdrop.classList.remove('is-open');
      backdrop.setAttribute('aria-hidden', 'true');
    }
    if (dialog) {
      dialog.hidden = true;
      dialog.classList.remove('is-open');
      dialog.setAttribute('aria-hidden', 'true');
    }
    document.body.style.overflow = '';
  }

  function renderRecentComp() {
    /* Catch-up comps replaced by level bar */
  }

  function renderPrComp() {
    /* Catch-up comps replaced by level bar */
  }

  function renderAthleteContext() {
    if (sportTipEl) {
      sportTipEl.textContent = '';
      sportTipEl.hidden = true;
    }
    var AC = window.AthleteContext;
    var user = typeof window.getCurrentUser === 'function' ? window.getCurrentUser() : null;
    if (countdownsEl && AC && user) {
      var items = AC.getUpcomingCountdowns(user, 2);
      if (items.length) {
        countdownsEl.innerHTML = items
          .map(function (item) {
            return (
              '<span class="dash-countdown-chip"><strong>' +
              item.countdown +
              '</strong> ' +
              item.label +
              ' · ' +
              item.sport +
              '</span>'
            );
          })
          .join('');
        countdownsEl.hidden = false;
      } else {
        countdownsEl.innerHTML = '';
        countdownsEl.hidden = true;
      }
    }
  }

  function renderDailyPlan() {
    /* Home uses the plan complications UI instead of the daily card. */
    if (dailyRootEl) {
      dailyRootEl.hidden = true;
      dailyRootEl.innerHTML = '';
    }
  }

  function showRockyBanner(html) {
    if (!rockyBannerEl) return;
    if (!html || !String(html).trim()) {
      hideRockyBanner();
      return;
    }
    rockyBannerEl.innerHTML = html;
    rockyBannerEl.hidden = false;
    rockyBannerEl.setAttribute('aria-hidden', 'false');
  }

  function hideRockyBanner() {
    if (!rockyBannerEl) return;
    rockyBannerEl.hidden = true;
    rockyBannerEl.setAttribute('aria-hidden', 'true');
    rockyBannerEl.innerHTML = '';
  }

  function refreshRockyCoachStatus() {
    hideRockyBanner();
  }

  function refreshWorkoutCta() {
    var WL = window.WorkoutLog;
    var sessions = WL && typeof WL.getSessions === 'function' ? WL.getSessions() : [];
    renderWorkoutComp(sessions);
  }

  function refreshDashboard() {
    var WL = window.WorkoutLog;
    var sessions = WL && typeof WL.getSessions === 'function' ? WL.getSessions() : [];
    var stats = computeStats(sessions);
    renderHeader();
    renderSummary(stats);
    renderWorkoutComp(sessions);
    renderRockyComp(sessions);
    renderRecentComp(sessions);
    renderRecentWorkouts(sessions);
    renderPrComp();
    renderAthleteContext();
    renderDailyPlan();
    if (window.RockySetupAlert && typeof window.RockySetupAlert.renderAll === 'function') {
      window.RockySetupAlert.renderAll();
    }
    if (window.Achievements && typeof window.Achievements.celebrateNewUnlocks === 'function') {
      var u = typeof window.getCurrentUser === 'function' ? window.getCurrentUser() : null;
      if (u && u.id) {
        var fresh = window.Achievements.celebrateNewUnlocks(u) || [];
        if (fresh.length) persistHomeBadges(fresh);
      }
    }
    renderHomeBadges();
  }

  var HOME_BADGES_KEY = 'strongman-home-new-badges';

  function persistHomeBadges(fresh) {
    if (!fresh || !fresh.length) return;
    var existing = loadHomeBadges();
    var seen = {};
    existing.forEach(function (b) {
      if (b && b.id) seen[b.id] = true;
    });
    fresh.forEach(function (a) {
      if (!a || !a.id || seen[a.id]) return;
      var iconHtml = '';
      if (window.Achievements && typeof window.Achievements.iconSvgForKind === 'function') {
        iconHtml = window.Achievements.iconSvgForKind(a.kind);
      }
      existing.unshift({
        id: a.id,
        name: a.title || a.name || 'Badge',
        iconHtml: iconHtml,
      });
      seen[a.id] = true;
    });
    try {
      sessionStorage.setItem(HOME_BADGES_KEY, JSON.stringify(existing.slice(0, 12)));
    } catch (e) {}
  }

  function loadHomeBadges() {
    try {
      var raw = sessionStorage.getItem(HOME_BADGES_KEY);
      if (!raw) return [];
      var arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function clearHomeBadges() {
    try {
      sessionStorage.removeItem(HOME_BADGES_KEY);
    } catch (e) {}
  }

  function renderHomeBadges() {
    var strip = document.getElementById('dash-badges-strip');
    var list = document.getElementById('dash-badges-list');
    if (!strip || !list) return;
    var badges = loadHomeBadges();
    if (!badges.length) {
      strip.hidden = true;
      list.innerHTML = '';
      return;
    }
    strip.hidden = false;
    list.innerHTML = '';
    badges.forEach(function (b) {
      var a = document.createElement('span');
      a.className = 'dash-badge-chip';
      var icon = document.createElement('span');
      icon.className = 'dash-badge-chip-icon';
      icon.setAttribute('aria-hidden', 'true');
      if (b.iconHtml) icon.innerHTML = b.iconHtml;
      else icon.textContent = '★';
      var name = document.createElement('span');
      name.className = 'dash-badge-chip-name';
      name.textContent = b.name || 'Badge';
      var neu = document.createElement('span');
      neu.className = 'dash-badge-chip-new';
      neu.textContent = 'New';
      a.appendChild(icon);
      a.appendChild(name);
      a.appendChild(neu);
      list.appendChild(a);
    });
  }

  (function bindHomeBadgesDismiss() {
    var btn = document.getElementById('dash-badges-dismiss');
    if (!btn || btn.dataset.bound === '1') return;
    btn.dataset.bound = '1';
    btn.addEventListener('click', function () {
      clearHomeBadges();
      renderHomeBadges();
    });
  })();

  function loadDashboard() {
    var TS = window.TrainingSync;
    var afterSync = function () {
      if (window.CoachMemory && typeof window.CoachMemory.syncFromServerAsync === 'function') {
        window.CoachMemory.syncFromServerAsync().then(
          function () {
            refreshDashboard();
          },
          function () {
            refreshDashboard();
          }
        );
        return;
      }
      refreshDashboard();
    };
    if (TS && typeof TS.syncAll === 'function') {
      var cu = typeof window.getCurrentUser === 'function' ? window.getCurrentUser() : null;
      if (cu && cu.token) {
        TS.syncAll({ callback: afterSync });
        return;
      }
    }
    afterSync();
  }

  (function bindTipWhy() {
    var why1 = document.getElementById('dash-coach-tip-1-why');
    var why2 = document.getElementById('dash-coach-tip-2-why');
    var fullReport = document.getElementById('dash-snapshot-full-report');
    var closeBtn = document.getElementById('dash-tip-why-close');
    var backdrop = document.getElementById('dash-tip-why-backdrop');
    if (why1) why1.addEventListener('click', function () { openTipWhyDialog(0); });
    if (why2) why2.addEventListener('click', function () { openTipWhyDialog(1); });
    if (fullReport) {
      fullReport.addEventListener('click', function () {
        openTipWhyDialog(0);
      });
    }
    if (closeBtn) closeBtn.addEventListener('click', closeTipWhyDialog);
    if (backdrop) backdrop.addEventListener('click', closeTipWhyDialog);
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      var dialog = document.getElementById('dash-tip-why-dialog');
      if (dialog && !dialog.hidden) {
        closeTipWhyDialog();
        e.preventDefault();
      }
    });
  })();

  (function bindTipActions() {
    [coachTip1ActionEl, coachTip2ActionEl].forEach(function (el, index) {
      if (!el || el.dataset.bound === '1') return;
      el.dataset.bound = '1';
      el.addEventListener('click', function () {
        var tip = coachTipsState[index];
        var intent = el.getAttribute('data-tip-intent') || (tip && tip.action && tip.action.intent) || '';
        rememberTipActionIntent(intent, tip);
      });
    });
  })();

  window.addEventListener('strongman:training-synced', function () {
    refreshDashboard();
  });

  document.addEventListener('strongman:xp-updated', function () {
    renderXpBar();
  });

  renderHeader();
  refreshRockyCoachStatus();
  loadDashboard();

  function launchWorkoutFromDashboard(intent) {
    var WD = window.WorkoutDashboard;
    var now = new Date();
    var todayKey =
      now.getFullYear() +
      '-' +
      String(now.getMonth() + 1).padStart(2, '0') +
      '-' +
      String(now.getDate()).padStart(2, '0');

    if (intent && intent.style === 'skip') {
      setSkippedToday(todayKey);
      refreshWorkoutCta();
      return;
    }
    if (intent && intent.style === 'unskip') {
      setSkippedToday('');
      refreshWorkoutCta();
      return;
    }

    if (
      intent &&
      intent.style === 'continue' &&
      WD &&
      typeof WD.isLiveWorkoutActive === 'function' &&
      WD.isLiveWorkoutActive()
    ) {
      if (typeof WD.resumeWorkout === 'function') WD.resumeWorkout();
      else window.location.href = '/log?workout=1';
      return;
    }
    if (
      (!intent || intent.style === 'continue') &&
      WD &&
      typeof WD.isLiveWorkoutActive === 'function' &&
      WD.isLiveWorkoutActive()
    ) {
      if (typeof WD.resumeWorkout === 'function') WD.resumeWorkout();
      else window.location.href = '/log?workout=1';
      return;
    }
    try {
      if (window.WorkoutSession && typeof window.WorkoutSession.clearSession === 'function') {
        window.WorkoutSession.clearSession();
      }
      if (window.WorkoutPredict && typeof window.WorkoutPredict.clearSessionEquipment === 'function') {
        window.WorkoutPredict.clearSessionEquipment();
      }
      localStorage.removeItem('strongman-wd-adv-supersets');
      localStorage.removeItem('strongman-wd-adv-dropsets');
      localStorage.removeItem('strongman-session-equipment');
      sessionStorage.removeItem('strongman-apply-today-routine');
      if (intent && intent.style === 'skip') {
        /* handled above */
      } else if (intent && typeof intent === 'object') {
        sessionStorage.setItem('strongman-workout-intent', JSON.stringify(intent));
      } else {
        sessionStorage.removeItem('strongman-workout-intent');
      }
      if (intent && (intent.style === 'custom' || intent.style === 'aesthetics' || intent.style === 'athletics' || intent.style === 'recovery' || intent.style === 'continue')) {
        setSkippedToday('');
      }
    } catch (e) {}
    window.location.href = '/log?workout=1';
  }

  function syncDashScrollLock() {
    var anyOpen =
      !!todayOptionsEl &&
      !!todayOptionsEl.querySelector('.dash-today-more-panel:not([hidden])');
    document.body.classList.toggle('dash-today-more-open', anyOpen);
    if (anyOpen) {
      // Drop any leftover dialog inline locks so the expanded page can scroll.
      document.documentElement.style.overflow = '';
      document.documentElement.style.height = '';
      document.body.style.overflow = '';
      document.body.style.height = '';
      document.body.style.maxHeight = '';
    } else {
      pinHomeToTop();
    }
  }

  if (todayOptionsEl) {
    todayOptionsEl.addEventListener('click', function (e) {
      var moreBtn =
        e.target && e.target.closest ? e.target.closest('[data-today-more]') : null;
      if (moreBtn && todayOptionsEl.contains(moreBtn)) {
        var panelId = moreBtn.getAttribute('aria-controls');
        var panel = panelId ? document.getElementById(panelId) : null;
        if (!panel) return;
        var open = panel.hidden;
        panel.hidden = !open;
        moreBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
        moreBtn.classList.toggle('is-open', open);
        syncDashScrollLock();
        if (open && panel.scrollIntoView) {
          requestAnimationFrame(function () {
            try {
              panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            } catch (errScroll) {
              panel.scrollIntoView(false);
            }
          });
        }
        return;
      }
      var btn = e.target && e.target.closest ? e.target.closest('[data-today-intent]') : null;
      if (!btn || !todayOptionsEl.contains(btn)) return;
      var raw = btn.getAttribute('data-today-intent');
      var intent = null;
      try {
        intent = raw ? JSON.parse(raw) : null;
      } catch (err) {
        intent = null;
      }
      launchWorkoutFromDashboard(intent);
    });
  }

  document.addEventListener('strongman:xp-updated', function () {
    renderXpStats();
  });
  if (window.StrongmanXp && typeof window.StrongmanXp.pullFromServer === 'function') {
    window.StrongmanXp.pullFromServer().then(function () {
      renderXpStats();
    });
  } else {
    renderXpStats();
  }

  (function bindDayDetail() {
    var closeBtn = document.getElementById('dash-day-close');
    var backdrop = document.getElementById('dash-day-backdrop');
    if (closeBtn) closeBtn.addEventListener('click', closeDayDetail);
    if (backdrop) backdrop.addEventListener('click', closeDayDetail);
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      var dialog = document.getElementById('dash-day-dialog');
      if (dialog && dialog.classList.contains('is-open')) {
        closeDayDetail();
        e.preventDefault();
      }
    });
  })();

  document.addEventListener('workout-live-changed', function () {
    refreshWorkoutCta();
    var WL = window.WorkoutLog;
    renderRecentComp(WL && typeof WL.getSessions === 'function' ? WL.getSessions() : []);
  });

  window.addEventListener('storage', function (e) {
    if (e.key && e.key.indexOf('strongman_live_workout_v1') === 0) refreshWorkoutCta();
    if (e.key && e.key.indexOf('strongman_workouts') === 0) refreshDashboard();
    if (e.key && e.key.indexOf('strongman-coach-') === 0) refreshRockyCoachStatus();
  });

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && document.body.getAttribute('data-current-page') === 'home') {
      refreshRockyCoachStatus();
      if (window.TrainingSync && typeof window.TrainingSync.syncAll === 'function') {
        window.TrainingSync.syncAll({ callback: function () { refreshDashboard(); } });
      } else {
        loadDashboard();
      }
    }
  });

  window.refreshHomeWorkoutCta = refreshWorkoutCta;

  try {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  } catch (eScrollRest) {}
  function pinHomeToTop() {
    window.scrollTo(0, 0);
    if (document.documentElement) document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
  }
  pinHomeToTop();
  syncDashScrollLock();
  window.addEventListener('load', pinHomeToTop);
  document.addEventListener('DOMContentLoaded', pinHomeToTop);
})();
