const STORAGE_KEY = "for_you_v1";
const DEFAULT_START_DATE_TIME = "2024-06-05T00:00";

const elements = {
  intro: document.getElementById("intro"),
  app: document.getElementById("app"),
  accept: document.getElementById("acceptButton"),
  reject: document.getElementById("rejectButton"),
  stars: document.getElementById("stars"),
  bgText: document.getElementById("bgText"),
  countdown: document.getElementById("countdown"),
  timeNote: document.getElementById("timeNote"),
  startDateInput: document.getElementById("startDateInput"),
  anniversaryInput: document.getElementById("anniversaryInput"),
  saveDatesButton: document.getElementById("saveDatesButton"),
  resetButton: document.getElementById("resetButton"),
  sinceDays: document.getElementById("sinceDays"),
  untilDays: document.getElementById("untilDays"),
  messageCount: document.getElementById("messageCount"),
  focusWriteBtn: document.getElementById("focusWriteBtn"),
  toggleAmbientBtn: document.getElementById("toggleAmbientBtn"),
  newLineBtn: document.getElementById("newLineBtn"),
  dailyLine: document.getElementById("dailyLine"),
  messageForm: document.getElementById("messageForm"),
  messageInput: document.getElementById("messageInput"),
  messages: document.getElementById("messages"),
  exportButton: document.getElementById("exportButton"),
  clearButton: document.getElementById("clearButton"),
};

const LINES = [
  "愿我们把平凡的日子，过成闪光的诗。",
  "你是我在人间，最坚定的偏爱。",
  "星河滚烫，你是人间理想。",
  "从此以后，风有方向，心有归处。",
  "爱不是答案，爱是一起把答案写出来。",
  "愿我们在漫长岁月里，依旧保有惊喜与心动。",
];

let state = loadState();
let timers = { tick: 0, ambient: 0 };
let starfield = null;

init();

function init() {
  starfield = createStarfield(elements.stars);
  timers.ambient = window.setInterval(() => spawnBgText(), 880);

  elements.accept.addEventListener("click", onAccept);
  elements.reject.addEventListener("pointerenter", shyReject);
  elements.reject.addEventListener("click", shyReject);

  elements.saveDatesButton.addEventListener("click", saveDates);
  elements.resetButton.addEventListener("click", resetAll);
  elements.toggleAmbientBtn.addEventListener("click", toggleAmbient);
  elements.focusWriteBtn.addEventListener("click", () => {
    elements.messageInput.focus({ preventScroll: true });
    elements.messageInput.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  elements.newLineBtn.addEventListener("click", () => {
    state.dailyLine = randomLine();
    persistState();
    renderDailyLine();
  });

  elements.messageForm.addEventListener("submit", onSubmitMessage);
  elements.messageInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      elements.messageForm.requestSubmit();
    }
  });

  elements.exportButton.addEventListener("click", exportMessages);
  elements.clearButton.addEventListener("click", clearMessages);

  applyAcceptedUI();
  hydrateInputs();
  renderDailyLine();
  renderMessages();
  startTicker();
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        accepted: false,
        startDateTime: DEFAULT_START_DATE_TIME,
        anniversaryDate: "",
        dailyLine: randomLine(),
        messages: [],
        ambientOff: false,
      };
    }

    const parsed = JSON.parse(raw);
    return {
      accepted: Boolean(parsed.accepted),
      startDateTime:
        typeof parsed.startDateTime === "string" && parsed.startDateTime
          ? parsed.startDateTime
          : DEFAULT_START_DATE_TIME,
      anniversaryDate:
        typeof parsed.anniversaryDate === "string" ? parsed.anniversaryDate : "",
      dailyLine: typeof parsed.dailyLine === "string" ? parsed.dailyLine : randomLine(),
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
      ambientOff: Boolean(parsed.ambientOff),
    };
  } catch {
    return {
      accepted: false,
      startDateTime: DEFAULT_START_DATE_TIME,
      anniversaryDate: "",
      dailyLine: randomLine(),
      messages: [],
      ambientOff: false,
    };
  }
}

function persistState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function applyAcceptedUI() {
  if (state.accepted) {
    elements.intro.classList.add("hidden");
    elements.app.hidden = false;
  } else {
    elements.intro.classList.remove("hidden");
    elements.app.hidden = true;
  }

  if (state.ambientOff) {
    document.body.classList.add("ambient-off");
    elements.toggleAmbientBtn.innerHTML =
      '<i class="ri-blur-on-line" aria-hidden="true"></i><span>开启氛围</span>';
  } else {
    document.body.classList.remove("ambient-off");
    elements.toggleAmbientBtn.innerHTML =
      '<i class="ri-blur-off-line" aria-hidden="true"></i><span>关闭氛围</span>';
  }
}

function onAccept() {
  state.accepted = true;
  persistState();
  elements.intro.classList.add("fade-out");

  window.setTimeout(() => {
    elements.intro.classList.add("hidden");
    elements.app.hidden = false;
  }, 520);
}

function shyReject() {
  const card = elements.intro.querySelector(".intro-card");
  if (!card) return;

  const rect = card.getBoundingClientRect();
  const padding = 18;
  const maxX = rect.width - elements.reject.offsetWidth - padding * 2;
  const maxY = rect.height - elements.reject.offsetHeight - padding * 2;

  const x = padding + Math.max(0, Math.random() * maxX);
  const y = padding + Math.max(0, Math.random() * maxY);

  elements.reject.style.position = "absolute";
  elements.reject.style.left = `${x}px`;
  elements.reject.style.top = `${y}px`;
  elements.reject.style.transform = "translateZ(0)";
}

function hydrateInputs() {
  if (state.startDateTime) {
    elements.startDateInput.value = state.startDateTime;
  }
  if (state.anniversaryDate) {
    elements.anniversaryInput.value = state.anniversaryDate;
  }
}

function saveDates() {
  const start = elements.startDateInput.value;
  const anniversary = elements.anniversaryInput.value;

  state.startDateTime = start;
  state.anniversaryDate = anniversary;
  persistState();
  updateTimeNote();
  tick();
}

function resetAll() {
  localStorage.removeItem(STORAGE_KEY);
  state = loadState();
  elements.startDateInput.value = state.startDateTime;
  elements.anniversaryInput.value = state.anniversaryDate;
  elements.reject.removeAttribute("style");
  applyAcceptedUI();
  renderDailyLine();
  renderMessages();
  updateTimeNote();
  tick();
}

function toggleAmbient() {
  state.ambientOff = !state.ambientOff;
  persistState();
  applyAcceptedUI();
}

function startTicker() {
  updateTimeNote();
  tick();
  window.clearInterval(timers.tick);
  timers.tick = window.setInterval(() => tick(), 1000);
}

function tick() {
  updateTimeNote();
  renderStats();
  renderCountdown();
}

function updateTimeNote() {
  const parts = [];
  if (state.startDateTime) parts.push("已设置开始");
  if (state.anniversaryDate) parts.push("已设置纪念日");
  elements.timeNote.textContent = parts.length ? parts.join(" · ") : "未设置时间锚点";
}

function renderStats() {
  elements.messageCount.textContent = String(state.messages.length);

  const now = Date.now();
  if (state.startDateTime) {
    const start = new Date(state.startDateTime).getTime();
    const days = Math.max(0, Math.floor((now - start) / 86400000));
    elements.sinceDays.textContent = String(days);
  } else {
    elements.sinceDays.textContent = "—";
  }

  if (state.anniversaryDate) {
    const target = new Date(`${state.anniversaryDate}T00:00:00`).getTime();
    const days = Math.max(0, Math.ceil((target - now) / 86400000));
    elements.untilDays.textContent = String(days);
  } else {
    elements.untilDays.textContent = "—";
  }
}

function renderCountdown() {
  const now = Date.now();

  if (!state.startDateTime && !state.anniversaryDate) {
    elements.countdown.textContent = "请先设置时间锚点";
    return;
  }

  const lines = [];

  if (state.startDateTime) {
    const start = new Date(state.startDateTime).getTime();
    const diff = Math.max(0, now - start);
    const parts = splitDuration(diff);
    lines.push(
      `已相伴 ${parts.days} 天 ${pad2(parts.hours)}:${pad2(parts.minutes)}:${pad2(parts.seconds)}`
    );
  }

  if (state.anniversaryDate) {
    const target = new Date(`${state.anniversaryDate}T00:00:00`).getTime();
    const diff = target - now;
    if (diff > 0) {
      const parts = splitDuration(diff);
      lines.push(
        `距下个纪念日 ${parts.days} 天 ${pad2(parts.hours)}:${pad2(parts.minutes)}:${pad2(parts.seconds)}`
      );
    } else {
      lines.push("纪念日到了：今天也要好好爱你。");
    }
  }

  elements.countdown.textContent = lines.join("\n");
}

function splitDuration(ms) {
  const totalSeconds = Math.floor(ms / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds };
}

function pad2(num) {
  return String(num).padStart(2, "0");
}

function randomLine() {
  return LINES[Math.floor(Math.random() * LINES.length)];
}

function renderDailyLine() {
  elements.dailyLine.textContent = state.dailyLine;
}

function onSubmitMessage(event) {
  event.preventDefault();
  const text = elements.messageInput.value.trim();
  if (!text) return;

  const item = {
    id: crypto.randomUUID(),
    text,
    createdAt: Date.now(),
  };

  state.messages.unshift(item);
  state.messages = state.messages.slice(0, 120);
  persistState();

  elements.messageInput.value = "";
  renderMessages();
  tick();
}

function renderMessages() {
  const container = elements.messages;
  container.innerHTML = "";

  if (!state.messages.length) {
    const empty = document.createElement("div");
    empty.className = "message-item";
    empty.innerHTML =
      '<div class="message-text" style="color: rgba(255,255,255,0.64)">还没有记录。写下第一句，让记忆开始发光。</div>';
    container.appendChild(empty);
    return;
  }

  for (const item of state.messages) {
    const wrapper = document.createElement("div");
    wrapper.className = "message-item";

    const meta = document.createElement("div");
    meta.className = "message-meta";

    const time = document.createElement("div");
    time.textContent = formatTime(item.createdAt);

    const tools = document.createElement("div");
    tools.className = "message-tools";

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "btn ghost small";
    copyBtn.innerHTML = '<i class="ri-file-copy-2-line"></i><span>复制</span>';
    copyBtn.addEventListener("click", () => copyText(item.text));

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "btn ghost small";
    delBtn.innerHTML = '<i class="ri-delete-bin-6-line"></i><span>删除</span>';
    delBtn.addEventListener("click", () => deleteMessage(item.id));

    tools.append(copyBtn, delBtn);
    meta.append(time, tools);

    const text = document.createElement("div");
    text.className = "message-text";
    text.textContent = item.text;

    wrapper.append(meta, text);
    container.appendChild(wrapper);
  }
}

function deleteMessage(id) {
  state.messages = state.messages.filter((item) => item.id !== id);
  persistState();
  renderMessages();
  tick();
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const temp = document.createElement("textarea");
    temp.value = text;
    temp.style.position = "fixed";
    temp.style.left = "-9999px";
    document.body.appendChild(temp);
    temp.focus();
    temp.select();
    document.execCommand("copy");
    temp.remove();
  }
}

function clearMessages() {
  state.messages = [];
  persistState();
  renderMessages();
  tick();
}

function exportMessages() {
  const payload = {
    exportedAt: new Date().toISOString(),
    startDateTime: state.startDateTime,
    anniversaryDate: state.anniversaryDate,
    messages: state.messages,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "for-you-memories.json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function formatTime(ts) {
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function spawnBgText() {
  if (state.ambientOff) return;

  const words = ["FOREVER", "TOGETHER", "LOVER", "是你", "心动", "星光", "余生", "偏爱"];
  const span = document.createElement("span");
  span.className = "bg-float";
  span.style.setProperty("--dur", `${3200 + Math.random() * 2200}ms`);
  span.style.left = `${Math.random() * 100}%`;
  span.style.top = `${18 + Math.random() * 82}%`;
  span.textContent = words[Math.floor(Math.random() * words.length)];
  elements.bgText.appendChild(span);

  window.setTimeout(() => span.remove(), 6000);
}

function createStarfield(container) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  container.appendChild(canvas);

  let w = 0;
  let h = 0;
  let stars = [];

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = Math.floor(window.innerWidth * dpr);
    h = Math.floor(window.innerHeight * dpr);
    canvas.width = w;
    canvas.height = h;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    initStars();
  };

  const initStars = () => {
    const count = Math.floor((w * h) / 52000);
    stars = new Array(count).fill(0).map(() => {
      const z = Math.random();
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        r: 0.6 + z * 1.8,
        a: 0.12 + z * 0.55,
        v: 0.08 + z * 0.22,
        t: Math.random() * Math.PI * 2,
      };
    });
  };

  const draw = () => {
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);

    const gradient = ctx.createRadialGradient(w * 0.2, h * 0.1, 0, w * 0.2, h * 0.1, w);
    gradient.addColorStop(0, "rgba(167,127,255,0.10)");
    gradient.addColorStop(0.55, "rgba(0,0,0,0)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    for (const s of stars) {
      s.t += s.v * 0.02;
      const tw = (Math.sin(s.t) + 1) * 0.5;
      ctx.beginPath();
      ctx.fillStyle = `rgba(255,255,255,${s.a * (0.55 + tw * 0.75)})`;
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    requestAnimationFrame(draw);
  };

  window.addEventListener("resize", resize, { passive: true });
  resize();
  requestAnimationFrame(draw);

  return {
    destroy() {
      window.removeEventListener("resize", resize);
      canvas.remove();
    },
  };
}