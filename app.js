// web/clock.ts
var FORM = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", hourCycle: "h23" });
var ahead = 0;
var set = (now) => {
  ahead = now - Date.now();
};
function berlin() {
  const at = Object.fromEntries(FORM.formatToParts(Date.now() + ahead).map(({ type, value }) => [type, Number(value)]));
  const minute = at.hour * 60 + at.minute;
  return { day: Date.UTC(at.year, at.month - 1, at.day) / 864e5, minute };
}
var closed = () => {
  const { day, minute } = berlin();
  return day - (minute < 15 ? 2 : 1);
};
var dated = (day) => new Date(day * 864e5).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

// web/kept.ts
function kept(name2) {
  try {
    return JSON.parse(localStorage.getItem(`web.${name2}`));
  } catch {
    return null;
  }
}
function keep(name2, value) {
  try {
    localStorage.setItem(`web.${name2}`, JSON.stringify(value));
  } catch {
  }
}
function drop(name2) {
  try {
    localStorage.removeItem(`web.${name2}`);
  } catch {
  }
}

// web/count.ts
var never = kept("uncounted") === true || navigator.globalPrivacyControl === true || navigator.doNotTrack === "1";
var seen = /* @__PURE__ */ new Set();
var first = (...key) => {
  const k = JSON.stringify(key);
  return !seen.has(k) && Boolean(seen.add(k));
};
var steps = [];
var open = false;
var off = never;
var clock = null;
function count({ step, city = "", what = "", bike = "", note = "" }) {
  if (off) return;
  steps.push({ step, city, what, bike, note, there: first(step, city, what), visit: first(step, /^[123]$/.test(what) ? "level" : what, null) });
  clock ??= window.setTimeout(send, 8e3);
}
function send() {
  clearTimeout(clock ?? void 0);
  clock = null;
  if (!open || !steps.length) return;
  const body = JSON.stringify({ steps: steps.splice(0, 60) });
  fetch("/api/open/count", { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: true }).catch(() => {
  });
  if (steps.length) send();
}
function met(admin) {
  if (admin) {
    off = true;
    steps = [];
    return;
  }
  open = true;
  if (steps.length) clock ??= window.setTimeout(send, 8e3);
}
addEventListener("pagehide", send);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) send();
});

// web/login.ts
var service;
var client;
var short = null;
var setUp = (config) => {
  ({ logins: service, client } = config);
};
var known = () => Boolean(kept("login"));
async function cognito(what, body) {
  const reply = await fetch(service, { method: "POST", headers: { "content-type": "application/x-amz-json-1.1", "x-amz-target": `AWSCognitoIdentityProviderService.${what}` }, body: JSON.stringify({ ClientId: client, ...body }) });
  const out = await reply.json().catch(() => ({}));
  if (reply.ok) return out;
  throw Object.assign(new Error(out.message), { name: String(out.__type).split("#").pop() });
}
async function sendCode(email2, { join: join2, invite = null }) {
  if (join2) {
    try {
      const reply = await fetch("/api/open/signup", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: email2, code: invite }) });
      const how = reply.ok ? await reply.json() : reply.status === 429 ? "many" : "broken";
      if (how !== "ok") return how;
    } catch (error) {
      return problem(error);
    }
  }
  try {
    const { Session, ChallengeName } = await cognito("InitiateAuth", { AuthFlow: "USER_AUTH", AuthParameters: { USERNAME: email2, PREFERRED_CHALLENGE: "EMAIL_OTP" } });
    if (ChallengeName !== "EMAIL_OTP") return "broken";
    keep("asked", { email: email2, session: Session, at: Date.now() });
    return "ok";
  } catch (error) {
    return problem(error);
  }
}
var asked = () => {
  const a = kept("asked");
  return a && Date.now() - a.at < 15 * 6e4 ? a : null;
};
async function signIn(code3) {
  const was = asked();
  if (!was) return "old";
  try {
    const out = await cognito("RespondToAuthChallenge", { ChallengeName: "EMAIL_OTP", Session: was.session, ChallengeResponses: { USERNAME: was.email, EMAIL_OTP_CODE: code3 } });
    if (!out.AuthenticationResult) {
      if (out.Session) keep("asked", { ...was, session: out.Session });
      return "wrong";
    }
    keep("login", out.AuthenticationResult.RefreshToken);
    take(out.AuthenticationResult);
    drop("asked");
    return "ok";
  } catch (error) {
    const { name: name2 } = error;
    if (name2 === "CodeMismatchException") return "wrong";
    if (name2 === "NotAuthorizedException" || name2 === "ExpiredCodeException") return "old";
    return problem(error);
  }
}
var problem = (error) => ({ InvalidParameterException: "form", TooManyRequestsException: "many", LimitExceededException: "many", TypeError: "offline" })[error.name] ?? "broken";
var take = ({ AccessToken, ExpiresIn }) => {
  short = { token: AccessToken, until: Date.now() + (ExpiresIn - 60) * 1e3 };
};
var renewing = null;
async function token() {
  if (!known()) return null;
  if (short && short.until > Date.now()) return short.token;
  renewing ??= cognito("InitiateAuth", { AuthFlow: "REFRESH_TOKEN_AUTH", AuthParameters: { REFRESH_TOKEN: kept("login") } }).then((out) => take(out.AuthenticationResult)).finally(() => {
    renewing = null;
  });
  try {
    await renewing;
  } catch (error) {
    if (error.name !== "NotAuthorizedException") throw error;
    forget();
    return null;
  }
  return short.token;
}
function forget() {
  short = null;
  drop("login");
}
async function signOut() {
  const key = kept("login");
  forget();
  if (key) await cognito("RevokeToken", { Token: key }).catch(() => {
  });
}

// web/rides.ts
var all = () => Object.fromEntries(Object.entries(kept("rides") ?? {}).filter(([, { ride }]) => ride.day > closed()));
var nameOf = ({ day, level }) => `${day}.${level}`;
function add(id, ride, owner) {
  const list = all();
  const old = list[nameOf(ride)];
  if (old && (old.owner === null || old.owner === owner) && old.ride.shownMs <= ride.shownMs) old.id = id;
  else list[nameOf(ride)] = { id, ride, owner };
  keep("rides", list);
}
var waiting = (who) => Object.values(all()).filter(({ owner }) => owner === null || owner === who);
function claim(who) {
  const list = all();
  for (const one of Object.values(list)) one.owner ??= who;
  keep("rides", list);
}
function forget2(day, who) {
  keep("rides", Object.fromEntries(Object.entries(all()).filter(([, one]) => one.ride.day !== day || one.owner !== null && one.owner !== who)));
}
function done({ id, ride }) {
  const list = all();
  if (list[nameOf(ride)]?.id === id) delete list[nameOf(ride)];
  keep("rides", list);
}

// src/game-server/name.js
var NAME = "Flitzefietse";

// web/sheets.ts
var sheet = document.getElementById("sheet");
var some = (list) => list.filter((i) => i !== null && i !== void 0 && i !== false);
function el(name2, props = {}, ...inside) {
  const [tag, kind2] = name2.split(".");
  const out = document.createElement(tag);
  if (kind2) out.className = kind2;
  for (const [key, value] of Object.entries(props)) {
    if (key === "on") out.addEventListener(tag === "input" ? "change" : "click", value);
    else if (key.includes("-")) out.setAttribute(key, value);
    else out[key] = value;
  }
  out.append(...some(inside));
  return out;
}
var showing = 0;
var about = "";
function show(title, ...inside) {
  showing++;
  about = "";
  sheet.replaceChildren(el("header", {}, el("h1", { id: "title" }, title), el("button.x", { on: close, "aria-label": "Close" }, "\xD7")), ...some(inside));
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
  return showing;
}
var close = () => sheet.close();
sheet.addEventListener("click", (e) => {
  if (e.target === sheet) close();
});
sheet.addEventListener("close", () => {
  showing++;
  about = "";
});
var say = (title, ...lines) => show(title, ...lines.map((line) => el("p", {}, line)), el("button.main", { on: close }, "OK"));
var small = () => el("p.soft", {}, el("a", { href: "/privacy.html", target: "_blank" }, "Privacy"), " \xB7 ", el("a", { href: "/rules.html", target: "_blank" }, "Rules"), " \xB7 ", el("a", { href: "/imprint.html", target: "_blank" }, "Imprint"));
var WORDS = {
  form: "That doesn\u2019t look like an email address",
  many: "Too many tries. Wait a few minutes",
  offline: "No connection. Try again",
  broken: "That didn\u2019t work. Try again later",
  wrong: "That isn\u2019t the code. Look at the latest email",
  old: "This code has run out. Get a new one"
};
function form(field, label, send2, ...more2) {
  const note = el("p.bad", { role: "alert" });
  const button = el("button.main", { type: "submit" }, label);
  const out = el("form", { noValidate: true }, field, note, ...more2, button);
  out.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (button.disabled) return;
    button.disabled = true;
    note.textContent = "";
    try {
      note.textContent = await send2(field.value.trim()) || "";
    } catch {
      note.textContent = WORDS.offline;
    }
    button.disabled = false;
  });
  return out;
}
async function email(app2) {
  const mine = show("Keep your place", el("p", {}, "One moment"));
  let league = null;
  let only = true;
  try {
    ({ only, league } = await app2.ask("invite", { code: app2.invite }));
  } catch {
    if (mine === showing) say("No connection", "Your ride is kept on this device. Try again later.");
    return;
  }
  if (mine !== showing) return;
  if (only && !league) notInvited(app2);
  else askEmail(app2, { join: true, league });
}
function notInvited(app2, full = false) {
  show(
    full ? "No more new players today" : "Only for invited players",
    el("p", {}, full ? "So many people joined today that we had to stop. Try again tomorrow, or play on without a place." : "The ranking is for invited players for now. Open the link you got, or play on without a place."),
    el("button.main", { on: close }, "Play on"),
    el("button.plain", { on: () => askEmail(app2, { join: false }) }, "I already have an account"),
    small()
  );
}
function askEmail(app2, { join: join2, league }) {
  const field = el("input", { type: "email", name: "email", autocomplete: "email", placeholder: "you@example.com", "aria-label": "Email address" });
  show(
    league ? `Join ${league}?` : join2 ? "Keep your place" : "Welcome back",
    league && el("p", {}, "The others will see your username and times, and from the day after, how you built your ways."),
    el("p", {}, "We\u2019ll send you a code. No password."),
    form(field, "Send me a code", async (address) => {
      if (!/^\S+@\S+\.\S+$/.test(address)) return WORDS.form;
      const how = await sendCode(address, { join: join2, invite: app2.invite });
      if (how === "invite" || how === "full") return notInvited(app2, how === "full");
      if (how !== "ok") return WORDS[how];
      app2.count("code");
      code(app2);
    }),
    small()
  );
  field.focus();
}
function code(app2, given = "") {
  const was = asked();
  if (!was) return given ? say("Open it where you asked", "This link only works in the browser where you asked for the code. There, you can also type it in:", given) : email(app2);
  const field = el("input.code", { type: "text", inputMode: "numeric", autocomplete: "one-time-code", maxLength: 10, value: given, "aria-label": "Code" });
  const more2 = el("button.plain", { type: "button", disabled: true }, "Send again");
  const mine = show(
    "Your code",
    el("p", {}, `We sent a code to ${was.email}. It can take a minute, and it may be in the spam folder.`),
    form(field, "Sign in", async (typed2) => {
      const how = await signIn(typed2.replace(/\s/g, ""));
      if (how !== "ok") return WORDS[how];
      await signedIn(app2);
    }),
    more2,
    el("button.plain", { on: () => email(app2) }, "Another address")
  );
  setTimeout(() => {
    if (mine === showing) more2.disabled = false;
  }, Math.max(0, was.at + 6e4 - Date.now()));
  more2.addEventListener("click", async () => {
    more2.disabled = true;
    const how = await sendCode(was.email, { join: false });
    if (mine !== showing) return;
    if (how === "ok") code(app2);
    else more2.textContent = WORDS[how];
  });
  if (!given) field.focus();
}
async function signedIn(app2) {
  await app2.fetchMe();
  if (!app2.me) return say("That didn\u2019t work", "Try again later.");
  app2.count("login");
  if (app2.invite) await joinNow(app2);
  await app2.changed();
  if (app2.me?.username) ranking(app2);
  else name(app2);
}
async function joinNow(app2) {
  const how = await app2.ask("join", { code: app2.invite }).catch(() => null);
  if (!how) return;
  app2.invite = null;
  drop("invite");
}
async function join(app2) {
  const { league } = await app2.ask("invite", { code: app2.invite }).catch(() => ({ league: null }));
  if (!league) return say("This link doesn\u2019t work", "Ask for a new one.");
  if (app2.me.leagues.some((l) => l.name === league)) {
    app2.invite = null;
    drop("invite");
    return ranking(app2);
  }
  show(
    `Join ${league}?`,
    el("p", {}, "The others will see your username and times, and from the day after, how you built your ways."),
    el("button.main", { on: async () => {
      await joinNow(app2);
      await app2.changed();
      ranking(app2);
    } }, "Join"),
    el("button.plain", { on: () => {
      app2.invite = null;
      drop("invite");
      close();
    } }, "No, thanks")
  );
}
function name(app2) {
  const old = app2.me.username;
  const field = el("input", { type: "text", maxLength: 16, autocapitalize: "none", spellcheck: false, value: old ?? `Rider${Math.floor(100 + Math.random() * 900)}`, "aria-label": "Username" });
  field.autocomplete = "off";
  show(
    old ? "Change your name" : "Choose a name",
    el("p", {}, "Everyone can see it in the ranking."),
    form(field, old ? "Change it" : "That\u2019s me", async (typed2) => {
      const how = await app2.ask("name", { name: typed2 });
      if (how === "invite") {
        show(
          "Only for invited players",
          el("p", {}, "The ranking is for invited players for now. Open the link you got, or play on without a place."),
          el("button.main", { on: close }, "Play on"),
          el("button", { on: () => remove(app2) }, "Delete my login")
        );
        return null;
      }
      if (how !== "ok") return { taken: "That name is taken", form: "Use 3 to 16 letters or digits", other: "Please take another name" }[how] ?? WORDS.broken;
      if (!old) app2.count("named");
      await app2.changed();
      if (old) account(app2);
      else ranking(app2);
    }, !old && el("p.soft", {}, "The day after a ride, others can watch how you built your way: your league, and everyone if you\u2019re in the first ten. You can switch this off under Account."))
  );
}
var last = {};
var game = null;
async function names(app2) {
  game ??= await import(`${app2.game}src/names.js`);
  return game;
}
var timeText = (ms) => {
  const s = Math.floor(ms / 100) / 10;
  return `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;
};
var CUPS = { Gold: "\u{1F947}", Silver: "\u{1F948}", Bronze: "\u{1F949}" };
async function ranking(app2, { day, level, league, note } = {}) {
  const now = berlin();
  const today = app2.days?.today?.day ?? now.day;
  day ??= last.day ?? today;
  level ??= last.level ?? 1;
  const mine = app2.me?.leagues[0] ?? null;
  if (league === void 0) league = last.league === void 0 || !mine ? mine?.id ?? null : last.league;
  last = { day, level, league };
  const go = (more2) => ranking(app2, { ...last, ...more2 });
  const list = el("ol", {}, el("p", {}, "One moment"));
  const press = (on, text, act) => el("button", { "aria-pressed": on, on: act }, text);
  const over = day <= closed();
  const left = 1440 - now.minute;
  const until = over ? "Final" : day < now.day ? "Closes at 00:15 in Berlin" : `Open until midnight in Berlin, ${left > 59 ? `${Math.floor(left / 60)} h ` : ""}${left % 60} min left`;
  const title = document.createTextNode(`Level ${level}`);
  const was = about;
  const id = show(
    "",
    el("div.date", {}, el("button", { disabled: day <= (app2.first ?? day), "aria-label": "Day before", on: () => go({ day: day - 1 }) }, "\u2190"), el("b", {}, day === now.day ? "Today" : dated(day)), el("button", { disabled: day >= today, "aria-label": "Day after", on: () => go({ day: day + 1 }) }, "\u2192")),
    el("div.tabs", {}, ...[1, 2, 3].map((n) => press(n === level, `Level ${n}`, () => go({ level: n })))),
    mine && el("div.tabs", {}, press(league === mine.id, mine.name, () => go({ league: mine.id })), press(!league, "Everyone", () => go({ league: null }))),
    note && el("p.bad", {}, note),
    list,
    el("p.soft", {}, until, !over && el("br"), !over && `Tomorrow you can watch how the first ten${mine ? " and your league" : ""} built their ways`),
    !app2.me && el("button.main", { on: () => account(app2) }, "Get a place"),
    small()
  );
  sheet.querySelector("h1").append(title);
  if (was !== "ranking") app2.count("ranking");
  about = "ranking";
  try {
    const [rows, info, { brief, planOf, BIKES, medal }] = await Promise.all([app2.ask("ranking", { day, level, league }), day === app2.days?.today?.day ? app2.days.today : app2.ask("day", { day }), names(app2)]);
    if (id !== showing) return;
    if (!info) {
      list.replaceChildren(el("p", {}, "There was no city on this day"));
      return;
    }
    const plan = info.levels[level];
    const called = plan.name ?? planOf(info.city, level, plan.event)?.name;
    title.textContent = `${brief(info.city).name}, level ${level}${called ? `: ${called}` : ""}`;
    let before = 0;
    list.replaceChildren(...rows.map((r) => {
      const gap = r.me && r.place > before + 1 && rows.length > 50;
      before = r.place;
      const cup = CUPS[medal(plan.gold, r.ms / 1e3) ?? ""];
      const titled = () => cup ? `${cup} ${r.username}` : r.username;
      const line = el(
        gap ? "li.gap" : "li",
        {},
        el("span.place", {}, String(r.place)),
        el("b", {}, r.me ? titled() : el("button.name", { on: () => player(app2, r.username) }, titled())),
        el("small", {}, `${BIKES[r.bike]?.name ?? "Bike"}, ${r.jokers ? `${r.jokers} joker${r.jokers > 1 ? "s" : ""}` : "no jokers"}`),
        el("time", {}, timeText(r.ms)),
        r.watch && el("button", { "aria-label": `Watch how ${r.username} built it`, on: async (e) => {
          const button = e.currentTarget;
          button.disabled = true;
          if (await app2.watch(day, level, r.username).catch(() => false)) close();
          else button.textContent = "\u2013";
        } }, "\u25B6")
      );
      line.classList.toggle("me", r.me);
      return line;
    }));
    if (!rows.length) list.replaceChildren(el("p", {}, over ? "Nobody rode this level" : "Nobody yet. Be the first"));
  } catch {
    if (id === showing) list.replaceChildren(el("p", {}, "No connection"), el("button", { on: () => go({}) }, "Try again"));
  }
}
function player(app2, name2) {
  const note = el("p.soft", { role: "status" });
  const send2 = (what) => async (e) => {
    const button = e.currentTarget;
    button.disabled = true;
    const ok = await app2.ask("tell", { words: `Reported ${what} of ${name2}, day ${last.day}, level ${last.level}`, report: "", about: name2 }).catch(() => null);
    note.textContent = ok === "ok" ? "Thank you. We\u2019ll look at it" : "That didn\u2019t work. Try again later";
    button.disabled = ok === "ok";
  };
  show(
    name2,
    el("p", {}, "Is something not all right?"),
    el("div.row", {}, el("button", { on: send2("the name") }, "Report this name"), el("button", { on: send2("the time") }, "Report this time")),
    note,
    app2.me?.admin && el("h2", {}, "Admin"),
    app2.me?.admin && el("div.row", {}, sure("Take out of all rankings", async () => {
      if (await app2.ask("hide", { name: name2, on: true }) !== "ok") throw new Error("hide");
      ranking(app2);
    }, "Take them out?")),
    el("button.plain", { on: () => ranking(app2) }, "Back to the ranking")
  );
}
function account(app2, after) {
  if (after) last = { ...last, ...after };
  const { me } = app2;
  app2.count("account");
  if (!me) return asked() ? code(app2) : email(app2);
  if (me.offline) return say("No connection", "Your rides are kept on this device.");
  if (!me.username) return name(app2);
  const flip = (text, line, on, act) => {
    const box = el("input", { type: "checkbox", checked: on, on: async () => {
      box.disabled = true;
      try {
        await act(box.checked);
      } catch {
        box.checked = !box.checked;
      }
      box.disabled = false;
    } });
    return el("label.switch", {}, el("span", {}, text, el("small", {}, line)), box);
  };
  const share = async (button, url, text) => {
    if (navigator.share) return navigator.share({ url, text }).catch(() => {
    });
    await navigator.clipboard.writeText(url);
    button.textContent = "Copied";
  };
  const league = me.leagues[0];
  const link = el("button", { hidden: !me.profile, on: (e) => share(e.currentTarget, app2.link(), `${me.username} on ${NAME}`) }, "Share the link");
  show(
    me.username,
    el("div.row", {}, el("button", { on: () => name(app2) }, "Change name"), el("button", { on: () => ranking(app2) }, "Ranking")),
    me.admin && el("div.row", {}, el("span", {}, "How people play"), el("a.button", { href: "/stats.html" }, "Stats")),
    league && el("h2", {}, league.name),
    league && el("div.row", {}, el("span", {}, `${league.members} member${league.members > 1 ? "s" : ""}`), el("button", { on: (e) => share(e.currentTarget, `${location.origin}/join/${league.code}`, `Ride with ${league.name} on ${NAME}`) }, "Invite"), sure("Leave", async () => {
      await app2.ask("leave", { league: league.id });
      await app2.changed();
      account(app2);
    })),
    el("h2", {}, "What others see"),
    flip("Let others watch how I built my ways", "From the day after a ride", me.replays, async (on) => {
      await app2.ask("replays", { on });
      me.replays = on;
    }),
    flip("Share my profile by link", "Everyone with the link sees your name, times, medals and bikes", Boolean(me.profile), async (on) => {
      me.profile = await app2.ask("share", { on });
      link.hidden = !me.profile;
      app2.sayProgress();
    }),
    link,
    el("h2", {}, "Account"),
    el("div.row", {}, el("button", { on: async () => {
      await app2.signOut();
      close();
    } }, "Sign out"), sure("Delete my account", () => remove(app2), "Delete everything?")),
    small()
  );
}
async function remove(app2) {
  try {
    await app2.remove();
  } catch {
    return say("That didn\u2019t work", "Your account is still there. Try again later.");
  }
  say("Deleted", "Your account, times and ways are gone.");
}
function sure(text, act, question = "Sure?") {
  const button = el("button", { on: async () => {
    if (button.textContent !== question) {
      button.textContent = question;
      button.classList.add("danger");
      return;
    }
    button.disabled = true;
    try {
      await act();
    } catch {
      button.disabled = false;
      button.textContent = "Try again later";
    }
  } }, text);
  return button;
}

// web/app.ts
var frame = document.getElementById("game");
var game2 = frame.contentWindow;
var app = { game: frame.getAttribute("src").replace(/[^/]*$/, ""), me: null, days: null, first: null, invite: null };
var tell = (message) => game2.postMessage(message, location.origin);
var Offline = class extends Error {
};
app.ask = async (name2, body = {}, anyone = false) => {
  let key = null;
  let reply;
  let ended = !anyone && known();
  try {
    key = anyone ? null : await token();
    ended &&= !key;
    if (ended) app.me = null;
    reply = await fetch(`/api/${key ? "my" : "open"}/${name2}`, { method: "POST", headers: { "content-type": "application/json", ...key && { authorization: `Bearer ${key}` } }, body: JSON.stringify(body) });
  } catch {
    throw new Offline();
  }
  if (reply.status === 401) {
    forget();
    app.me = null;
    throw new Error("login");
  }
  if (!reply.ok && ended) throw new Error("login");
  if (!reply.ok) throw new Offline();
  return reply.json();
};
var mark = "";
var markNow = () => {
  const { day, minute } = berlin();
  return `${day} ${minute < 15}`;
};
var asking = null;
app.fetchDays = () => asking ??= (async () => {
  try {
    const { today, yesterday, first: first2, now } = await app.ask("days", {}, true);
    set(now);
    mark = markNow();
    app.days = { today, yesterday };
    app.first = first2;
    keep("days", { days: app.days, first: first2 });
  } catch (error) {
    const last3 = kept("days");
    if (!last3 || last3.days.today?.day !== berlin().day) throw error;
    app.days = last3.days;
    app.first = last3.first;
  } finally {
    asking = null;
  }
})();
var said = "";
function sayDay() {
  if (!ready || !app.days?.today) return;
  const player2 = (app.me ?? (known() ? kept("me") : null))?.username ?? null;
  const message = { type: "day", ...app.days, player: player2, ...app.me?.admin && app.trials && { trials: app.trials } };
  if (said === (said = JSON.stringify(message))) return;
  tell(message);
}
app.link = () => app.me?.profile ? `${location.origin}/p/${app.me.profile}` : null;
app.sayProgress = () => {
  if (ready && app.me) tell({ type: "progress", who: app.me.id, progress: app.me.progress, link: app.link() });
};
setInterval(async () => {
  if (mark === markNow() || document.hidden || !ready) return;
  await new Promise((go) => {
    setTimeout(go, Math.random() * 4e3);
  });
  await app.fetchDays().then(sayDay, () => {
  });
}, 5e3);
app.fetchMe = async () => {
  await whoIsIt();
  met(app.me?.admin);
};
async function whoIsIt() {
  if (!known()) {
    app.me = null;
    return;
  }
  try {
    app.me = await app.ask("me");
    keep("me", { id: app.me.id, username: app.me.username });
    app.trials = app.me.admin ? await app.ask("cities").catch(() => null) : null;
  } catch (error) {
    const last3 = kept("me");
    if (error instanceof Offline && last3 && known()) app.me = { ...last3, admin: false, offline: true, leagues: [], replays: true, progress: null, profile: null };
    else app.me = null;
  }
}
app.changed = async () => {
  await app.fetchMe();
  sayDay();
  if (app.me && !app.me.offline) app.sayProgress();
  if (app.me) {
    claim(app.me.id);
    await handIn();
  }
};
app.signOut = async () => {
  await signOut();
  drop("me");
  drop("progress");
  app.me = null;
  sayDay();
};
app.remove = async () => {
  await app.ask("delete");
  await app.signOut();
};
var working = null;
var again;
var more = false;
function handIn() {
  more = Boolean(working);
  return working ??= handAllIn().finally(() => {
    working = null;
    if (more) return handIn();
  });
}
async function handAllIn() {
  clearTimeout(again);
  for (const one of waiting(app.me?.id ?? null)) {
    const { id, ride } = one;
    const later = (why, more2 = {}) => tell({ type: "waiting", id, why, ...more2 });
    try {
      if (!app.me) {
        later("login", await app.ask("place", { day: ride.day, level: ride.level, ms: ride.shownMs }).catch(() => ({})) ?? {});
        continue;
      }
      if (!app.me.username) {
        later("name");
        continue;
      }
      const out = await app.ask("ride", { ride });
      const { why } = out;
      if (!why) tell({ type: "result", id, ms: out.ms, best: out.best, place: out.place, riders: out.riders });
      else later(why);
      if (why === "slow down") again = window.setTimeout(handIn, 61e3);
      else if (why !== "name" && why !== "login") done(one);
    } catch {
      later(app.me ? "offline" : "login");
      again = window.setTimeout(handIn, 3e4);
    }
  }
}
addEventListener("online", async () => {
  if (app.me?.offline) await app.changed();
  else handIn();
  sendProgress();
});
async function sendProgress() {
  const progress = kept("progress");
  if (!progress || progress.who !== app.me?.id) return;
  try {
    await app.ask("progress", { progress: progress.progress });
    app.me.progress = progress.progress;
    drop("progress");
  } catch {
  }
}
var ready = false;
var greeted = false;
var FROM_GAME = {
  async ready() {
    if (greeted) return;
    greeted = true;
    await profile;
    if (app.profile) tell({ type: "profile", ...app.profile });
    ready = true;
    sayDay();
    await met2;
    sayDay();
    app.sayProgress();
    if (app.me) handIn();
  },
  step: (step) => count(step),
  ride({ id, ride }) {
    add(id, ride, app.me?.id ?? null);
    handIn();
  },
  unplayed: ({ day, level }) => ranking(app, { day, level, note: "This replay doesn\u2019t work any more" }),
  progress({ progress }) {
    if (!app.me) return;
    keep("progress", { who: app.me.id, progress });
    sendProgress();
  },
  async feedback({ text, report }) {
    const ok = await app.ask("tell", { words: String(text ?? ""), report: String(report ?? "") }).catch(() => null);
    tell({ type: "told", ok: ok === "ok" });
  },
  async reset() {
    const ok = await app.ask("reset").catch(() => null) === "ok";
    if (ok) forget2(app.days.today.day, app.me.id);
    tell({ type: "wiped", ok });
  },
  open({ what, day, level }) {
    if (what === "reload") location.reload();
    if (what === "ranking") ranking(app, { day, level });
    if (what === "account") account(app, level && { day, level });
  }
};
addEventListener("message", async ({ source, origin, data }) => {
  if (source !== game2 || origin !== location.origin || !Object.hasOwn(FROM_GAME, data?.type)) return;
  if (data.type !== "ready" && data.type !== "step") await met2;
  FROM_GAME[data.type](data);
});
var early = () => {
  if (game2.bikerider) FROM_GAME.ready({ rules: "" });
};
app.watch = async (day, level, name2) => {
  const [info, replay] = await Promise.all([app.ask("day", { day }), app.ask("replay", { day, level, name: name2 })]);
  if (!info || !replay) return false;
  tell({ type: "replay", day: info, level, replay });
  return true;
};
var [, kind, code2] = location.pathname.match(/^\/(join|p)\/([\w-]{1,40})$/) ?? [];
var typed = location.hash.match(/^#code=(\d{4,10})$/)?.[1];
if (kind !== "p") history.replaceState(null, "", "/");
if (kind === "join") keep("invite", code2);
app.invite = kept("invite");
app.count = (step) => count({ step });
count({ step: "opened", note: { join: "invite", p: "profile" }[kind] ?? "" });
var profile = (async () => {
  if (kind === "p") app.profile = await app.ask("profile", { code: code2 }, true).catch(() => null);
})();
var last2 = kept("days");
if (last2?.days.today?.day === berlin().day) [app.days, app.first] = [last2.days, last2.first];
app.fetchDays().then(sayDay, () => {
  retry();
});
var setUp2 = async () => setUp(await (await fetch("/config.json", { cache: "no-cache" })).json());
var met2 = (async () => {
  await setUp2().catch(function again2() {
    setTimeout(() => setUp2().then(app.changed, again2), 4e3);
  });
  await app.fetchMe();
})();
function retry() {
  setTimeout(() => app.fetchDays().then(sayDay, retry), 4e3);
}
early();
await Promise.all([profile, met2]);
if (kind === "p" && !app.profile) say("This profile isn\u2019t shared any more", "You can still ride today\u2019s city.");
if (typed) code(app, typed);
if (kind === "join" && app.me) join(app);
