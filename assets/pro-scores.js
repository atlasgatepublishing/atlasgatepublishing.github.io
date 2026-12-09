/* Atlas Gate Publishing: live pro scores for the Sports page.
   Reads the ESPN scoreboard feeds for six leagues and renders today's
   games into the Pro Scores section of sports.html. Refreshes every
   60 seconds while the page is open. A failed feed only marks its own
   league block; the rest of the page is never touched. All data from
   the feeds is written with textContent, never as markup. */
(function () {
  'use strict';

  var LEAGUES = [
    { id: 'pro-nba', name: 'NBA', path: 'basketball/nba' },
    { id: 'pro-nfl', name: 'NFL', path: 'football/nfl' },
    { id: 'pro-mlb', name: 'MLB', path: 'baseball/mlb' },
    { id: 'pro-nhl', name: 'NHL', path: 'hockey/nhl' },
    { id: 'pro-mls', name: 'MLS', path: 'soccer/usa.1' },
    { id: 'pro-wnba', name: 'WNBA', path: 'basketball/wnba' }
  ];
  var API = 'https://site.api.espn.com/apis/site/v2/sports/';
  var REFRESH_MS = 60000;

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function teamLabel(competitor) {
    var team = (competitor && competitor.team) || {};
    var name = team.displayName || team.abbreviation || 'Team';
    var record = '';
    if (competitor && competitor.records && competitor.records.length) {
      for (var i = 0; i < competitor.records.length; i++) {
        if (competitor.records[i] && competitor.records[i].summary) {
          record = competitor.records[i].summary;
          break;
        }
      }
    }
    return record ? name + ' (' + record + ')' : name;
  }

  function startOfDay(d) {
    var c = new Date(d.getTime());
    c.setHours(0, 0, 0, 0);
    return c;
  }

  function endOfDay(d) {
    var c = new Date(d.getTime());
    c.setHours(23, 59, 59, 999);
    return c;
  }

  /* Pick what to show for a league. First choice: the current slate,
     meaning live games, finals from today or last night, and games
     scheduled for today or tomorrow. If there is no current slate,
     fall back to the next scheduled games in the feed. If neither
     exists, the caller shows the plain no games line. */
  function pickEvents(events) {
    var now = new Date();
    var yesterdayStart = startOfDay(now);
    yesterdayStart.setDate(yesterdayStart.getDate() - 1);
    var todayEnd = endOfDay(now);
    var tomorrowEnd = endOfDay(now);
    tomorrowEnd.setDate(tomorrowEnd.getDate() + 1);

    function stateOf(ev) {
      return (ev.status && ev.status.type && ev.status.type.state) || '';
    }
    function when(ev) {
      return new Date(ev.date);
    }

    var slate = events.filter(function (ev) {
      var d = when(ev);
      if (isNaN(d.getTime())) return false;
      var st = stateOf(ev);
      if (st === 'in') return true;
      if (st === 'post') return d >= yesterdayStart && d <= todayEnd;
      if (st === 'pre') return d <= tomorrowEnd && d >= yesterdayStart;
      return false;
    });
    slate.sort(function (a, b) { return when(a) - when(b); });
    if (slate.length) return { list: slate, upcoming: false };

    var upcoming = events.filter(function (ev) {
      return stateOf(ev) === 'pre' && !isNaN(when(ev).getTime());
    });
    upcoming.sort(function (a, b) { return when(a) - when(b); });
    if (upcoming.length) return { list: upcoming, upcoming: true };

    return { list: [], upcoming: false };
  }

  function statusText(ev) {
    var status = ev.status || {};
    var type = status.type || {};
    var state = type.state || '';
    var start = new Date(ev.date);
    if (state === 'pre') {
      var time = start.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      if (startOfDay(start).getTime() === startOfDay(new Date()).getTime()) {
        return 'Today · ' + time;
      }
      var day = start.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
      return day + ' · ' + time;
    }
    if (state === 'in') {
      var detail = type.detail || type.shortDetail || 'Live';
      var clock = status.displayClock || '';
      if (clock && detail.indexOf(clock) === -1) detail = detail + ' · ' + clock;
      return detail;
    }
    if (state === 'post') {
      return type.shortDetail || type.detail || 'Final';
    }
    return type.shortDetail || type.detail || '';
  }

  function gameRow(ev) {
    var comp = (ev.competitions && ev.competitions[0]) || null;
    if (!comp || !comp.competitors || comp.competitors.length < 2) return null;
    var away = null, home = null;
    comp.competitors.forEach(function (c) {
      if (c.homeAway === 'away') away = c;
      else if (c.homeAway === 'home') home = c;
    });
    if (!away) away = comp.competitors[0];
    if (!home) home = comp.competitors[1];

    var state = (ev.status && ev.status.type && ev.status.type.state) || '';
    var row = el('div', 'pro-game');
    row.appendChild(el('span', 'pro-match',
      teamLabel(away) + ' at ' + teamLabel(home)));
    if (state === 'in' || state === 'post') {
      var aScore = away.score != null && away.score !== '' ? String(away.score) : '';
      var hScore = home.score != null && home.score !== '' ? String(home.score) : '';
      if (aScore !== '' && hScore !== '') {
        row.appendChild(el('span', 'pro-score', aScore + ' - ' + hScore));
      }
    }
    var status = el('span', 'pro-status' + (state === 'in' ? ' live' : ''), statusText(ev));
    row.appendChild(status);
    return row;
  }

  function renderError(container) {
    container.replaceChildren(
      el('p', 'pro-msg', 'Scores could not be loaded right now. They will be tried again shortly.'));
  }

  function renderLeague(league, data) {
    var container = document.getElementById(league.id);
    if (!container) return;
    var events = (data && data.events) || [];
    var picked = pickEvents(events);
    if (!picked.list.length) {
      container.replaceChildren(el('p', 'pro-msg', 'No games today.'));
      return;
    }
    var frag = document.createDocumentFragment();
    if (picked.upcoming) {
      frag.appendChild(el('p', 'pro-next', 'Next scheduled games:'));
    }
    var shown = 0;
    picked.list.forEach(function (ev) {
      var row = gameRow(ev);
      if (row) { frag.appendChild(row); shown++; }
    });
    if (!shown) {
      container.replaceChildren(el('p', 'pro-msg', 'No games today.'));
      return;
    }
    container.replaceChildren(frag);
  }

  function loadLeague(league) {
    var container = document.getElementById(league.id);
    if (!container) return;
    fetch(API + league.path + '/scoreboard')
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) { renderLeague(league, data); })
      .catch(function () { renderError(document.getElementById(league.id)); });
  }

  function loadAll() {
    LEAGUES.forEach(loadLeague);
  }

  loadAll();
  setInterval(loadAll, REFRESH_MS);
  window.AtlasGateProScores = true;
})();
