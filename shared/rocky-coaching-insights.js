(function () {
  'use strict';

  var LEG_PATTERNS = /\b(leg|squat|lunge|deadlift|calf|hamstring|quad|glute|rdl|hip thrust)\b/i;
  var PUSH_PATTERNS = /\b(bench|press|push|chest|shoulder|tricep|dip|fly|ohp)\b/i;
  var PULL_PATTERNS = /\b(pull|row|lat|back|bicep|chin|curl)\b/i;
  var ARM_PATTERNS = /\b(curl|tricep|bicep|arm|skull)\b/i;
  var CHEST_PATTERNS = /\b(bench|chest|fly|flies|pec|push.?up|pushup|incline|decline|db press|dumbbell press)\b/i;

  /** Named muscle groups Rocky watches for over/under-training. */
  var MUSCLE_GROUPS = [
    {
      id: 'chest',
      label: 'chest',
      pattern:
        /\b(bench|chest|fly|flies|pec|push.?up|pushup|incline|decline|cable crossover|pec deck)\b/i,
      underDays: 10,
      overHits7d: 4,
    },
    {
      id: 'back',
      label: 'back',
      pattern: /\b(pull.?up|chin.?up|lat|row|pulldown|deadlift|back|meadows|seal row)\b/i,
      underDays: 10,
      overHits7d: 4,
    },
    {
      id: 'quads',
      label: 'quads / legs',
      pattern: /\b(squat|leg press|lunge|leg extension|quad|hack squat|split squat|step.?up)\b/i,
      underDays: 10,
      overHits7d: 4,
    },
    {
      id: 'hamstrings',
      label: 'hamstrings',
      pattern: /\b(rdl|romanian|hamstring|leg curl|good morning|nordic)\b/i,
      underDays: 12,
      overHits7d: 4,
    },
    {
      id: 'shoulders',
      label: 'shoulders',
      pattern: /\b(shoulder|ohp|overhead press|lateral raise|rear delt|face pull|military press|arnold)\b/i,
      underDays: 10,
      overHits7d: 5,
    },
    {
      id: 'arms',
      label: 'arms',
      pattern: /\b(curl|tricep|bicep|skull|pushdown|hammer curl|preacher)\b/i,
      underDays: 12,
      overHits7d: 5,
    },
    {
      id: 'glutes',
      label: 'glutes',
      pattern: /\b(hip thrust|glute|kickback|abduct|cable pull.?through)\b/i,
      underDays: 12,
      overHits7d: 4,
    },
    {
      id: 'core',
      label: 'core',
      pattern: /\b(core|ab\b|crunch|plank|hanging leg|cable crunch|pallof)\b/i,
      underDays: 14,
      overHits7d: 6,
    },
  ];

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

  function daysBetween(fromMs, toMs) {
    return Math.floor((toMs - fromMs) / 86400000);
  }

  function exerciseNamesInSession(s) {
    var names = [];
    (s.exercises || []).forEach(function (ex) {
      if (ex && ex.name) names.push(String(ex.name));
    });
    if (s.blocks) {
      (s.blocks || []).forEach(function (blk) {
        (blk.exercises || []).forEach(function (ex) {
          if (ex && ex.name) names.push(String(ex.name));
        });
      });
    }
    return names;
  }

  function sessionMatchesPattern(s, pattern) {
    return exerciseNamesInSession(s).some(function (name) {
      return pattern.test(name);
    });
  }

  function sessionHasChestWork(s) {
    return exerciseNamesInSession(s).some(function (name) {
      return CHEST_PATTERNS.test(name);
    });
  }

  function daysSinceLastMatch(sessions, pattern) {
    var now = Date.now();
    var sorted = (sessions || [])
      .slice()
      .sort(function (a, b) {
        return sessionTimestamp(b) - sessionTimestamp(a);
      });
    for (var i = 0; i < sorted.length; i++) {
      if (sessionMatchesPattern(sorted[i], pattern)) {
        return daysBetween(sessionTimestamp(sorted[i]), now);
      }
    }
    return sorted.length ? 999 : null;
  }

  function avgRecentIntensity(sessions, limit) {
    var sorted = (sessions || [])
      .slice()
      .sort(function (a, b) {
        return sessionTimestamp(b) - sessionTimestamp(a);
      })
      .slice(0, limit || 5);
    var sum = 0;
    var n = 0;
    sorted.forEach(function (s) {
      var v = parseInt(s.totalIntensity, 10);
      if (!isNaN(v) && v >= 0) {
        sum += v;
        n += 1;
      }
    });
    return n ? sum / n : null;
  }

  function findLastPushSession(sessions) {
    var sorted = (sessions || [])
      .slice()
      .sort(function (a, b) {
        return sessionTimestamp(b) - sessionTimestamp(a);
      });
    for (var i = 0; i < sorted.length; i++) {
      var s = sorted[i];
      if (s.split && /\bpush\b/i.test(String(s.split))) return s;
      if (s.title && /\bpush\b/i.test(String(s.title))) return s;
      if (sessionMatchesPattern(s, PUSH_PATTERNS)) return s;
    }
    return null;
  }

  function hasSeenInfoGuide() {
    try {
      return localStorage.getItem('strongman-info-seen') === '1';
    } catch (e) {
      return false;
    }
  }

  function hasSeenLearnGuide() {
    try {
      return localStorage.getItem('strongman-learn-seen') === '1';
    } catch (e) {
      return false;
    }
  }

  function getUserExperience() {
    try {
      if (typeof window.getCurrentUser !== 'function') return '';
      var u = window.getCurrentUser();
      return u && u.experience ? String(u.experience).toLowerCase() : '';
    } catch (e) {
      return '';
    }
  }

  function isBeginnerUser() {
    var exp = getUserExperience();
    return !exp || exp === 'beginner';
  }

  function hasConsistentUse(sessions) {
    var list = (sessions || [])
      .slice()
      .sort(function (a, b) {
        return sessionTimestamp(a) - sessionTimestamp(b);
      });
    if (list.length < 3) return false;
    var firstMs = sessionTimestamp(list[0]);
    var lastMs = sessionTimestamp(list[list.length - 1]);
    if (daysBetween(firstMs, lastMs) >= 6) return true;
    var dayKeys = {};
    list.forEach(function (s) {
      var k = sessionDateKey(s);
      if (k) dayKeys[k] = true;
    });
    return Object.keys(dayKeys).length >= 4;
  }

  function normalizeExerciseKey(name) {
    return String(name || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function parseWeight(v) {
    if (v == null || v === '') return null;
    var n = parseFloat(String(v).replace(/[^\d.]/g, ''));
    return isNaN(n) || n <= 0 ? null : n;
  }

  function parseReps(v) {
    if (v == null || v === '') return null;
    var n = parseInt(String(v).replace(/[^\d]/g, ''), 10);
    return isNaN(n) || n <= 0 ? null : n;
  }

  /** Best working-set load proxy for an exercise entry. */
  function exercisePeakLoad(ex) {
    if (!ex) return null;
    var peaks = [];
    var weights = Array.isArray(ex.setWeights) ? ex.setWeights : [];
    var reps = Array.isArray(ex.setReps) ? ex.setReps : [];
    var i;
    for (i = 0; i < Math.max(weights.length, reps.length); i++) {
      var w = parseWeight(weights[i] != null ? weights[i] : ex.weight);
      var r = parseReps(reps[i] != null ? reps[i] : ex.reps);
      if (w != null) peaks.push(w * (r != null ? Math.min(r, 12) : 1));
    }
    if (!peaks.length) {
      var w0 = parseWeight(ex.weight);
      if (w0 == null) return null;
      var r0 = parseReps(ex.reps) || 1;
      return w0 * Math.min(r0, 12);
    }
    return Math.max.apply(null, peaks);
  }

  function collectExerciseHistory(sessions) {
    var map = {};
    (sessions || []).forEach(function (s) {
      var ts = sessionTimestamp(s);
      var day = sessionDateKey(s);
      var list = [];
      (s.exercises || []).forEach(function (ex) {
        list.push(ex);
      });
      (s.blocks || []).forEach(function (blk) {
        (blk.exercises || []).forEach(function (ex) {
          list.push(ex);
        });
      });
      list.forEach(function (ex) {
        if (!ex || !ex.name) return;
        var key = normalizeExerciseKey(ex.name);
        if (!key || key.length < 3) return;
        var load = exercisePeakLoad(ex);
        if (load == null) return;
        if (!map[key]) map[key] = { name: String(ex.name), samples: [] };
        map[key].samples.push({ ts: ts, day: day, load: load });
      });
    });
    Object.keys(map).forEach(function (key) {
      map[key].samples.sort(function (a, b) {
        return a.ts - b.ts;
      });
    });
    return map;
  }

  /**
   * Flag lifts that stayed flat/down across the last 3+ logged performances
   * over at least ~10 days (enough runway to expect overload).
   */
  function detectStalledProgressiveOverload(sessions) {
    var history = collectExerciseHistory(sessions);
    var stalled = [];
    Object.keys(history).forEach(function (key) {
      var samples = history[key].samples;
      if (samples.length < 3) return;
      var recent = samples.slice(-4);
      if (recent.length < 3) return;
      var spanDays = daysBetween(recent[0].ts, recent[recent.length - 1].ts);
      if (spanDays < 10) return;
      var first = recent[0].load;
      var last = recent[recent.length - 1].load;
      if (!(first > 0)) return;
      var change = (last - first) / first;
      var mid = recent[Math.floor(recent.length / 2)].load;
      var flatish = change <= 0.02 && mid <= first * 1.03;
      if (flatish || change < -0.03) {
        stalled.push({
          name: history[key].name,
          changePct: Math.round(change * 100),
          sessions: recent.length,
          days: spanDays,
        });
      }
    });
    stalled.sort(function (a, b) {
      return a.changePct - b.changePct;
    });
    return stalled;
  }

  function analyzeMuscleBalance(sessions) {
    var now = Date.now();
    var weekAgo = now - 7 * 86400000;
    var over = [];
    var under = [];
    MUSCLE_GROUPS.forEach(function (g) {
      var hits7 = 0;
      var lastTs = 0;
      (sessions || []).forEach(function (s) {
        if (!sessionMatchesPattern(s, g.pattern)) return;
        var ts = sessionTimestamp(s);
        if (ts >= weekAgo) hits7 += 1;
        if (ts > lastTs) lastTs = ts;
      });
      if (hits7 >= g.overHits7d) {
        over.push({ label: g.label, hits: hits7, id: g.id });
      }
      if (lastTs > 0) {
        var gap = daysBetween(lastTs, now);
        if (gap >= g.underDays) {
          under.push({ label: g.label, days: gap, id: g.id });
        }
      } else if ((sessions || []).length >= 4) {
        // Trained enough overall that a complete miss still counts as under.
        under.push({ label: g.label, days: 999, id: g.id });
      }
    });
    over.sort(function (a, b) {
      return b.hits - a.hits;
    });
    under.sort(function (a, b) {
      return b.days - a.days;
    });
    return { over: over, under: under };
  }

  function coachFocusName(label) {
    var l = String(label || '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
    if (/quad|leg/.test(l)) return 'legs';
    if (/hamstring/.test(l)) return 'hamstrings';
    if (/glute/.test(l)) return 'glutes';
    if (/shoulder/.test(l)) return 'shoulders';
    if (/arm/.test(l)) return 'arms';
    if (/chest/.test(l)) return 'chest';
    if (/back/.test(l)) return 'back';
    if (/core/.test(l)) return 'core';
    return l || 'that area';
  }

  /** Singular, sentence-case area label for formal snapshot headers (e.g. legs → Leg). */
  function formalAreaLabel(label) {
    var n = coachFocusName(label);
    var map = {
      legs: 'Leg',
      hamstrings: 'Hamstring',
      glutes: 'Glute',
      shoulders: 'Shoulder',
      arms: 'Arm',
      chest: 'Chest',
      back: 'Back',
      core: 'Core',
    };
    if (map[n]) return map[n];
    if (!n || n === 'that area') return 'Training';
    return n.charAt(0).toUpperCase() + n.slice(1);
  }

  function buildCoachingCallouts(sessions, opts) {
    opts = opts || {};
    var callouts = [];
    var list = (sessions || [])
      .slice()
      .sort(function (a, b) {
        return sessionTimestamp(b) - sessionTimestamp(a);
      });
    var beginner = isBeginnerUser();
    var limit = opts.limit || 6;

    if (beginner) {
      callouts.push({
        text: 'New to training? Start with the beginner guide.',
        tone: 'neutral',
        linkHref: '/learn',
        linkLabel: 'Beginner guide',
        issue: 'Beginner foundations are required',
        headline: 'Start with the beginner guide.',
        problem: 'Skip the basics and form breaks stick.',
        fix: 'Open the beginner guide before you load heavy.',
        why:
          'Your profile is set to Beginner, so learning comes first. Form, machines, and simple progressions matter more than heavy loading right now.',
      });
    }

    if (!list.length) {
      if (beginner) {
        callouts.push({
          text: 'No sessions yet — ask Rocky for a simple machine workout, then start from Home.',
          tone: 'neutral',
          linkHref: '/log?workout=1',
          linkLabel: 'Start workout',
          issue: 'Training data is unavailable',
          headline: 'Log your first workout.',
          problem: 'No logged session means nothing to coach from.',
          fix: 'Start a simple workout from Home or Log and save it.',
          why:
            'Without a logged session, there is nothing to score or correct. One simple workout unlocks balance checks, overload tracking, and sharper tips.',
        });
        return callouts.slice(0, limit);
      }
      if (!hasSeenInfoGuide()) {
        callouts.push({
          text: 'Finish the product guide first so your logging stays intentional.',
          tone: 'neutral',
          linkHref: '/info',
          linkLabel: 'Open the guide',
          issue: 'Product setup is incomplete',
          headline: 'Finish the product guide.',
          problem: 'Logging without orientation gets messy fast.',
          fix: 'Finish the guide, then log one intentional workout.',
          why:
            'The product guide is unfinished and there are still no workouts logged. Orientation first avoids random logging — then coaching can run from real sessions.',
        });
      } else {
        callouts.push({
          text: 'No workouts logged yet. Log your first session to unlock personal coaching.',
          tone: 'neutral',
          issue: 'Training log is empty',
          headline: 'Log your first session.',
          problem: 'An empty log keeps coaching generic.',
          fix: 'Do one workout today and log the sets.',
          why:
            'Your account is set up, but there are still zero sessions to analyze. The first logged workout turns generic advice into personal callouts.',
        });
      }
      return callouts.slice(0, limit);
    }

    if (!hasConsistentUse(list)) {
      if (beginner) {
        callouts.push({
          text: 'Keep logging — after a week of consistent training, tips get sharper. Prefer machines and cables for now.',
          tone: 'neutral',
          linkHref: hasSeenLearnGuide() ? '/log?workout=1' : '/learn',
          linkLabel: hasSeenLearnGuide() ? 'Start workout' : 'Beginner guide',
          issue: 'Training history is insufficient',
          headline: 'Train consistently this week.',
          problem: 'Sparse logs keep coaching cautious.',
          fix: 'Train and log for a full week on machines and cables.',
          why:
            'About a week of consistent logs is needed before muscle-balance and overload patterns are trustworthy. Early tips stay measured so beginners build the habit without noisy criticism.',
        });
      } else {
        callouts.push({
          text: 'Build a week of consistent sessions — coaching gets sharper with more history.',
          tone: 'neutral',
          issue: 'Training history is insufficient',
          headline: 'Train consistently this week.',
          problem: 'Not enough history yet for precise callouts.',
          fix: 'Log sessions across the next seven days.',
          why:
            'There are not enough recent sessions to call out overwork, under-training, or stalled lifts with confidence. Consistency over the next week is what makes the coaching precise.',
        });
      }
      return callouts.slice(0, limit);
    }

    var balance = analyzeMuscleBalance(list);
    if (balance.over.length) {
      var o = balance.over[0];
      var oName = coachFocusName(o.label);
      var oFormal = formalAreaLabel(o.label);
      callouts.push({
        text:
          o.label +
          ' appears in ' +
          o.hits +
          ' of your last 7 days — that area needs more recovery before the next hard exposure.',
        tone: 'warn',
        issue: oFormal + ' training load is elevated',
        headline: 'Give your ' + oName + ' more recovery.',
        problem: 'Too much ' + oName + ' work raises injury risk.',
        fix: 'Keep ' + oName + ' light or off your next hard session.',
        why:
          o.label +
          ' showed up in ' +
          o.hits +
          ' sessions over the last 7 days — above the recovery threshold for that area. High weekly hit rate matters because connective tissue and performance usually need more rest between hard exposures.',
      });
    }
    if (balance.under.length) {
      var u = balance.under[0];
      var uName = coachFocusName(u.label);
      var uFormal = formalAreaLabel(u.label);
      var gapLabel = u.days >= 900 ? 'rarely' : u.days + ' days';
      callouts.push({
        text:
          u.days >= 900
            ? u.label + ' barely appears in your logs. Prioritize it in the next few sessions.'
            : u.label + ' has not been trained in ' + gapLabel + '. Slot it back into the split.',
        tone: 'neutral',
        issue: uFormal + ' volume is insufficient',
        headline: 'You need to train ' + uName + '.',
        problem: 'Skipping ' + uName + ' builds imbalances and hurts athleticism.',
        fix: 'Add ' + uName + ' to your next one or two sessions.',
        action: { label: 'Apply Changes to Your Plan', href: '/log#split', intent: 'rebalance' },
        why:
          u.days >= 900
            ? 'Across your logged history, ' +
              u.label +
              ' barely appears. Neglected areas tend to become weak links for injury risk and long-term progress.'
            : u.label +
              ' has not been trained in ' +
              u.days +
              ' days — past the under-training threshold. Long gaps matter because strength and tissue resilience drop when stimulus disappears.',
      });
      if (balance.under.length > 1 && callouts.length < limit) {
        var u2 = balance.under[1];
        if (u2.days < 900 && u2.days >= 10) {
          var u2Name = coachFocusName(u2.label);
          var u2Formal = formalAreaLabel(u2.label);
          callouts.push({
            text: u2.label + ' is also under-trained (' + u2.days + ' days). Rebalance the split.',
            tone: 'neutral',
            issue: u2Formal + ' volume is insufficient',
            headline: 'Train ' + u2Name + ' again.',
            problem: u2Name + ' has been cold for ' + u2.days + ' days.',
            fix: 'Add a ' + u2Name + ' movement to your next session.',
            action: { label: 'Apply Changes to Your Plan', href: '/log#split', intent: 'rebalance' },
            why:
              u2.label +
              ' is another cold spot at ' +
              u2.days +
              ' days. Multiple under-trained areas in the same week usually means the split is skewed, not just one missed session.',
          });
        }
      }
    }

    var stalled = detectStalledProgressiveOverload(list);
    if (stalled.length) {
      var top = stalled[0];
      var verb =
        top.changePct < 0
          ? 'slipped about ' + Math.abs(top.changePct) + '%'
          : 'has not moved';
      callouts.push({
        text:
          top.name +
          ' ' +
          verb +
          ' across your last ' +
          top.sessions +
          ' logs (~' +
          top.days +
          ' days). Add a little load, a rep, or tighten rest.',
        tone: 'warn',
        issue: 'Progress on ' + top.name + ' has stalled',
        headline: 'Progress ' + top.name + '.',
        problem: 'Same load week after week stalls strength.',
        fix: 'Add weight, a rep, or tighten rest on ' + top.name + '.',
        why:
          top.name +
          ' has shown little or no progress across ' +
          top.sessions +
          ' recent logs (~' +
          top.days +
          ' days). Flat or declining load matters because progressive overload is the main driver of getting stronger — repeating the same stimulus usually means the lift needs a nudge.',
      });
      if (stalled.length > 1 && callouts.length < limit) {
        callouts.push({
          text:
            stalled
              .slice(1, 3)
              .map(function (s) {
                return s.name;
              })
              .join(' and ') + ' also look stalled. Chase small week-to-week wins.',
          tone: 'neutral',
          issue: 'Progress across multiple lifts has stalled',
          headline: 'Chase small weekly wins.',
          problem: 'Several lifts are stalled at once.',
          fix: 'Progress one primary lift by a small margin.',
          why:
            'More than one lift is stuck at the same time. That often points to recovery, effort, or programming — not just one stubborn exercise.',
        });
      }
    }

    var legDays = daysSinceLastMatch(list, LEG_PATTERNS);
    if (legDays != null && legDays >= 10 && !balance.under.some(function (x) {
      return x.id === 'quads' || x.id === 'hamstrings';
    })) {
      callouts.push({
        text: 'No leg work in ' + legDays + ' days. Schedule a lower-body session this week.',
        tone: 'warn',
        issue: 'Leg volume is insufficient',
        headline: 'You need to train legs.',
        problem: 'Skipping legs builds imbalances and hurts athleticism.',
        fix: 'Schedule a lower-body session this week.',
        action: { label: 'Apply Changes to Your Plan', href: '/log#split', intent: 'rebalance' },
        why:
          'No leg work has shown up in ' +
          legDays +
          ' days. Lower-body gaps matter quickly because legs are large muscle groups and skipping them skews total training stimulus and athleticism.',
      });
    }

    var lastPush = findLastPushSession(list);
    if (lastPush && !sessionHasChestWork(lastPush)) {
      var pushLabel = lastPush.split && /\bpush\b/i.test(String(lastPush.split)) ? 'push day' : 'push session';
      callouts.push({
        text:
          'Your last ' +
          pushLabel +
          ' had no chest work — add a press, fly, or push-up variation next time.',
        tone: 'neutral',
        issue: 'Push sessions lack chest work',
        headline: 'Add chest to push days.',
        problem: 'Push without chest leaves the session incomplete.',
        fix: 'Add a press, fly, or push-up next push day.',
        why:
          'Your most recent push-labeled session had no chest movements. Push days are usually built around horizontal pressing — skipping chest often means an incomplete session, not a deliberate specialization.',
      });
    }

    var avgIntensity = avgRecentIntensity(list, 4);
    if (avgIntensity != null && avgIntensity >= 78) {
      callouts.push({
        text: beginner
          ? 'Effort is running high — leave 1–2 reps in reserve and keep form clean.'
          : 'Recent sessions are running very hard. Dial intensity down before form or recovery slip.',
        tone: 'warn',
        issue: 'Training intensity is elevated',
        headline: 'Dial intensity down.',
        problem: 'Near-max effort every set raises injury risk.',
        fix: beginner
          ? 'Leave 1–2 reps in reserve on primary lifts.'
          : 'Keep 1–2 reps in reserve on main sets.',
        why:
          'Recent sessions average around ' +
          Math.round(avgIntensity) +
          '% effort. Sustained high intensity raises injury risk and form breakdown when every set is taken to the edge.',
      });
    } else if (avgIntensity != null && avgIntensity <= 35 && list.length >= 3) {
      callouts.push({
        text: beginner
          ? 'Sessions have been light lately — when form feels solid, nudge the weight up a little.'
          : 'Recent sessions have been too easy to drive progress. Raise load or effort on primary lifts.',
        tone: 'neutral',
        issue: 'Training intensity is low',
        headline: 'Raise effort on primary lifts.',
        problem: 'Sessions have been too light to drive progress.',
        fix: beginner
          ? 'Nudge main-lift weight up when form feels solid.'
          : 'Increase load or effort on primary lifts.',
        why:
          'Recent sessions average around ' +
          Math.round(avgIntensity) +
          '% effort. Persistently light work limits progress once technique is solid.',
      });
    }

    var lastSessionMs = sessionTimestamp(list[0]);
    var daysSinceWorkout = daysBetween(lastSessionMs, Date.now());
    if (daysSinceWorkout >= 5) {
      callouts.push({
        text:
          daysSinceWorkout +
          ' days since your last workout. Resume this week to protect momentum.',
        tone: 'warn',
        issue: 'Training gap is extended',
        headline: 'Get back in the gym.',
        problem: 'Long gaps kill momentum and weekly volume.',
        fix: 'Complete one session in the next two days.',
        action: { label: 'Apply Changes to Your Plan', href: '/log#split', intent: 'ease_back' },
        why:
          'It has been ' +
          daysSinceWorkout +
          ' days since your last logged session. Gaps of five or more days erode momentum and weekly volume — and make the weekly coaching read noisier.',
      });
    }

    var weekSessions = list.filter(function (s) {
      return sessionTimestamp(s) >= Date.now() - 7 * 86400000;
    });
    var armOnlyWeek =
      weekSessions.length >= 2 &&
      weekSessions.every(function (s) {
        var names = exerciseNamesInSession(s).join(' ');
        return ARM_PATTERNS.test(names) && !LEG_PATTERNS.test(names) && !PUSH_PATTERNS.test(names);
      });
    if (armOnlyWeek) {
      callouts.push({
        text: 'This week looks arm-dominant. Add legs or a full push session for balance.',
        tone: 'warn',
        issue: 'Training week is arm-dominant',
        headline: 'Balance beyond arms.',
        problem: 'An arms-only week underdevelops larger muscle groups.',
        fix: 'Add legs or a full push day this week.',
        why:
          'Every session this week looks arm-dominant with little legs or push work. Fine as a short specialty block — risky as the default pattern.',
      });
    }

    var pushDays = daysSinceLastMatch(list, PUSH_PATTERNS);
    var pullDays = daysSinceLastMatch(list, PULL_PATTERNS);
    if (pushDays != null && pullDays != null && pushDays <= 3 && pullDays >= 14) {
      callouts.push({
        text: 'Push work is current, but pull is ' + pullDays + ' days cold. Rebalance the next session.',
        tone: 'warn',
        issue: 'Pull volume is insufficient',
        headline: 'You need more pull work.',
        problem: 'Push without pull stresses posture and shoulders.',
        fix: 'Make the next session pull-focused.',
        why:
          'You trained push recently (within ' +
          pushDays +
          ' days) but pull work is ' +
          pullDays +
          ' days cold. Strong pressing without pulling often pulls posture and shoulder health the wrong way.',
      });
    }

    var WS = window.WorkoutSplit;
    if (WS && WS.hasUserConfigured && WS.hasUserConfigured()) {
      var state = WS.load();
      var todayIdx = WS.mondayIndexFromDate(new Date());
      var todayName = (state.days && state.days[todayIdx]) || '';
      if (todayName && !/rest/i.test(todayName)) {
        var todayKey = sessionDateKey({ createdAt: new Date().toISOString() });
        var trainedToday = list.some(function (s) {
          return sessionDateKey(s) === todayKey;
        });
        if (!trainedToday) {
          callouts.push({
            text: 'Today is ' + todayName + ' on your split. Complete it to stay on plan.',
            tone: 'neutral',
            issue: 'Scheduled session is pending',
            headline: 'Do today’s ' + todayName + '.',
            problem: 'Skipping a split day leaves weekly volume incomplete.',
            fix: 'Start today’s planned workout and log it.',
            why:
              'Your saved split lists today as ' +
              todayName +
              ', and nothing is logged yet. Missing a scheduled session breaks the plan you already chose.',
          });
        }
      }
    }

    if (!callouts.length) {
      callouts.push({
        text: 'Training looks balanced and disciplined. Keep the habits that earned this week.',
        tone: 'neutral',
        issue: 'Training remains on track',
        headline: 'Keep doing what works.',
        problem: 'No red flags — don’t drift from the habits that got you here.',
        fix: 'Show up, progress one lift, and log honestly.',
        why:
          'Recent volume, balance, overload, and intensity look clean — no sharp outlier. Protect the habits that produced this read.',
      });
    }

    return callouts.slice(0, limit);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderCalloutHtml(callout, compact) {
    var tone = callout.tone || 'neutral';
    var linkHtml = callout.linkHref
      ? '<a href="' +
        escapeHtml(callout.linkHref) +
        '" class="' +
        (compact ? 'wd-coach-insight-link' : 'dash-roast-link') +
        '">' +
        escapeHtml(callout.linkLabel || 'Learn more') +
        ' →</a>'
      : '';
    if (compact) {
      return (
        '<article class="wd-coach-insight wd-coach-insight--' +
        tone +
        '" role="listitem"><p class="wd-coach-insight-text">' +
        escapeHtml(callout.text) +
        '</p>' +
        linkHtml +
        '</article>'
      );
    }
    return null;
  }

  function shortenInsight(text, maxLen) {
    var t = String(text || '').replace(/\s+/g, ' ').trim();
    maxLen = maxLen || 110;
    if (t.length <= maxLen) return t;
    var cut = t.slice(0, maxLen - 1);
    var sp = cut.lastIndexOf(' ');
    if (sp > 48) cut = cut.slice(0, sp);
    return cut.replace(/[.,;:!?-]+$/, '') + '…';
  }

  function renderInto(container, sessions, opts) {
    opts = opts || {};
    if (!container) return;
    var limit = opts.limit != null ? opts.limit : opts.hierarchy ? 3 : 6;
    var callouts = buildCoachingCallouts(sessions, { limit: limit });
    if (opts.compact) {
      container.innerHTML =
        '<p class="wd-coach-insights-label">Rocky noticed</p>' +
        '<div class="wd-coach-insights-list" role="list">' +
        callouts
          .map(function (c) {
            return renderCalloutHtml(c, true);
          })
          .join('') +
        '</div>';
      return;
    }
    container.innerHTML = '';
    if (!callouts.length) return;

    var useHierarchy = opts.hierarchy !== false;
    callouts.forEach(function (c, idx) {
      var tone = c.tone || 'neutral';
      var isPrimary = useHierarchy && idx === 0;
      var article = document.createElement('article');
      article.className =
        'dash-roast-card dash-roast-card--' +
        tone +
        (isPrimary ? ' dash-roast-card--primary' : ' dash-roast-card--secondary');
      article.setAttribute('role', 'listitem');
      var icon =
        tone === 'warn'
          ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 9v4M12 17h.01"/><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/></svg>'
          : tone === 'tease'
            ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/></svg>'
            : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l1.2 3.6L17 8l-3.8 1.2L12 13l-1.2-3.8L7 8l3.8-1.4L12 3z"/></svg>';
      var linkHtml = c.linkHref
        ? '<a href="' +
          escapeHtml(c.linkHref) +
          '" class="dash-roast-link">' +
          escapeHtml(c.linkLabel || 'Learn more') +
          ' →</a>'
        : '';
      var body = isPrimary ? c.text : shortenInsight(c.text, 96);
      if (isPrimary) {
        article.innerHTML =
          '<div class="dash-roast-copy">' +
          '<p class="dash-roast-kicker">Primary insight</p>' +
          '<p class="dash-roast-text">' +
          escapeHtml(body) +
          '</p>' +
          linkHtml +
          '</div>';
      } else {
        article.innerHTML =
          '<span class="dash-roast-icon" aria-hidden="true">' +
          icon +
          '</span><div class="dash-roast-copy"><p class="dash-roast-text">' +
          escapeHtml(body) +
          '</p>' +
          linkHtml +
          '</div>';
      }
      container.appendChild(article);
    });
  }

  window.RockyCoachingInsights = {
    MUSCLE_GROUPS: MUSCLE_GROUPS,
    buildCallouts: buildCoachingCallouts,
    renderInto: renderInto,
    hasConsistentUse: hasConsistentUse,
    isBeginnerUser: isBeginnerUser,
    analyzeMuscleBalance: analyzeMuscleBalance,
    detectStalledProgressiveOverload: detectStalledProgressiveOverload,
  };
})();
