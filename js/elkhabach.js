/* =====================================================================
   Your Dourosek — "الخباش" (Al-Khabach) AI Tutor Chat Controller
   ===================================================================== */

const KH_API_URL = "https://elkhabach-api.zakariabs2009-ddd.workers.dev";
const KH_HISTORY_KEY = "yd_elkhabach_history_v1";
const KH_SUBJECT_KEY = "yd_elkhabach_subject_v1";

const KH_SUBJECTS = [
  "عامة",
  "الرياضيات",
  "الفيزياء",
  "العلوم الطبيعية",
  "الفلسفة",
  "التاريخ والجغرافيا",
  "الأدب العربي",
];

const KH_SUGGESTIONS = {
  "عامة": [
    "اشرحلي منهجية النص العلمي في العلوم الطبيعية",
    "كيف نحل معادلة تفاضلية في الفيزياء؟",
    "ماهي خطوات المقالة الجدلية في الفلسفة؟",
    "أعطني ملخص أهم نهايات الدالة الأسية",
  ],
  "الرياضيات": [
    "احسب لي نهاية الدالة $f(x) = (x+1)e^{-x}$ عند $+\\infty$",
    "كيف نبرهن وجود حل وحيد بمبرهنة القيم المتوسطة؟",
    "اشرحلي خطوات البرهان بالتراجع مع مثال",
  ],
  "الفيزياء": [
    "أعطني خطوات إيجاد المعادلة التفاضلية لشحن مكثفة",
    "كيف نطبق القانون الثاني لنيوتن في حركة قذيفة؟",
    "اشرحلي طريقة جدول التقدم والسرعة الحجمية للتفاعل",
  ],
  "العلوم الطبيعية": [
    "ماهي منهجية تحليل وثيقة في البكالوريا؟",
    "اشرحلي مراحل الترجمة في تركيب البروتين",
    "أعطني خطوات كتابة نص علمي يأخذ العلامة الكاملة",
  ],
  "الفلسفة": [
    "ماهي خطوات المقالة الجدلية بالتفصيل؟",
    "الفرق بين الاستقصاء بالوضع والجدل",
    "كيف أستشهد بأقوال الفلاسفة بطريقة منهجية؟",
  ],
  "التاريخ والجغرافيا": [
    "عرّف المصطلحات: الحرب الباردة، القطب الواحد، الحياد الإيجابي",
    "منهجية التعليق على منحنى أو أعمدة بيانية",
    "أبرز أسباب سقوط الاتحاد السوفيتي باختصار",
  ],
  "الأدب العربي": [
    "ماهو الفرق بين الشعر التعليمي والمهجري؟",
    "كيف أحدد النمط ومؤشراته في البناء الفكري؟",
    "اشرحلي إعراب الجمل التي لها محل من الإعراب",
  ],
};

let khState = {
  subject: localStorage.getItem(KH_SUBJECT_KEY) || "عامة",
  messages: [],
  pendingImage: null, // { base64, mimeType, dataUrl, name, sizeLabel }
  isLoading: false,
};

/* ---------------------------------------------------------------------
   Safe Markdown + KaTeX Renderer
   --------------------------------------------------------------------- */
function khEscapeHtml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function khRenderFormatted(rawText) {
  const source = String(rawText || "");
  const mathTokens = [];

  const stashMath = (match) => {
    const idx = mathTokens.length;
    mathTokens.push(match);
    return `%%KHMATH_${idx}%%`;
  };

  // Protect fenced code blocks first so $ inside code isn't treated as math
  const codeTokens = [];
  let working = source.replace(/```[\s\S]*?```/g, (m) => {
    const idx = codeTokens.length;
    codeTokens.push(m);
    return `%%KHCODE_${idx}%%`;
  });

  // Protect LaTeX display and inline equations before Markdown parses _ or *
  working = working
    .replace(/\$\$[\s\S]+?\$\$/g, stashMath)
    .replace(/\\\[[\s\S]+?\\\]/g, stashMath)
    .replace(/\\\([\s\S]+?\\\)/g, stashMath)
    .replace(/\$(?!\s)([^$\n]+?)(?<!\s)\$/g, stashMath);

  // Escape any raw HTML from model output to prevent XSS
  working = khEscapeHtml(working);

  // Restore fenced code blocks (escaped inside by Marked)
  working = working.replace(/%%KHCODE_(\d+)%%/g, (_, i) => codeTokens[Number(i)] || "");

  let html = "";
  if (window.marked && typeof window.marked.parse === "function") {
    html = window.marked.parse(working, {
      gfm: true,
      breaks: true,
    });
  } else {
    html = working
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\n/g, "<br>");
  }

  // Restore LaTeX tokens verbatim (HTML-escaped safely for text nodes)
  html = html.replace(/%%KHMATH_(\d+)%%/g, (_, i) => {
    const raw = mathTokens[Number(i)] || "";
    return khEscapeHtml(raw);
  });

  return html;
}

function khApplyKaTeX(container) {
  if (!container) return;
  if (typeof window.renderMathInElement === "function") {
    try {
      window.renderMathInElement(container, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "\\[", right: "\\]", display: true },
          { left: "$", right: "$", display: false },
          { left: "\\(", right: "\\)", display: false },
        ],
        throwOnError: false,
        strict: false,
      });
    } catch (e) {
      // Fallback gracefully if a formula is malformed
    }
  }
}

/* ---------------------------------------------------------------------
   Persistence Helpers
   --------------------------------------------------------------------- */
function khLoadHistory() {
  try {
    const raw = localStorage.getItem(KH_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(-40) : [];
  } catch {
    return [];
  }
}

function khSaveHistory() {
  try {
    // Store text-only messages to keep localStorage lightweight
    const compact = khState.messages.slice(-40).map((m) => ({
      role: m.role,
      text: m.text,
      subject: m.subject || "",
      hasImage: Boolean(m.imageDataUrl || m.hasImage),
      isError: Boolean(m.isError),
    }));
    localStorage.setItem(KH_HISTORY_KEY, JSON.stringify(compact));
  } catch {
    // Ignore storage quota errors
  }
}

/* ---------------------------------------------------------------------
   UI Renderers
   --------------------------------------------------------------------- */
function khRenderSubjects() {
  const wrap = document.getElementById("kh-subject-chips");
  if (!wrap) return;

  if (!KH_SUBJECTS.includes(khState.subject)) {
    khState.subject = "عامة";
  }

  wrap.innerHTML = KH_SUBJECTS.map((subj) => {
    const active = khState.subject === subj;
    const cls = active
      ? "yd-accent-bg shadow-sm border-transparent"
      : "yd-surface-alt yd-text-secondary border yd-border hover:border-blue-600 dark:hover:border-sky-400";
    return `
      <button
        type="button"
        role="tab"
        aria-selected="${active}"
        data-kh-subject="${khEscapeHtml(subj)}"
        class="px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all shrink-0 cursor-pointer ${cls}"
      >
        ${khEscapeHtml(subj)}
      </button>
    `;
  }).join("");

  wrap.querySelectorAll("[data-kh-subject]").forEach((btn) => {
    btn.addEventListener("click", () => {
      khState.subject = btn.getAttribute("data-kh-subject");
      localStorage.setItem(KH_SUBJECT_KEY, khState.subject);
      khRenderSubjects();
      khRenderMessages();
    });
  });
}

function khBuildWelcomeCard() {
  const prompts = KH_SUGGESTIONS[khState.subject] || KH_SUGGESTIONS["عامة"];
  return `
    <div class="flex items-start gap-2.5">
      <div class="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-700 to-sky-500 dark:from-sky-400 dark:to-blue-600 text-white dark:text-slate-950 flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09Z" />
        </svg>
      </div>
      <div class="flex-1 min-w-0 max-w-[90%]">
        <div class="rounded-2xl rounded-tr-sm p-3.5 sm:p-4 yd-surface-alt border yd-border shadow-sm">
          <div class="flex items-center gap-2 mb-1.5">
            <span class="text-sm font-extrabold">مرحباً بك مع "الخباش"</span>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold yd-accent-soft">${khEscapeHtml(khState.subject)}</span>
          </div>
          <p class="text-sm leading-relaxed yd-text-secondary">
            أنا أستاذك الذكي في منصة <strong>Your Dourosek</strong> — أساعدك في حل تمارين البكالوريا الجزائرية وشرح الدروس بدقة تامة <strong>وفق المنهاج الرسمي ومنهجية التصحيح المعتمدة</strong> من وزارة التربية الوطنية.
          </p>
          <p class="text-xs yd-text-muted mt-2">
            اختر المادة من الأعلى، اكتب سؤالك، أو اضغط على أيقونة الكاميرا لإرفاق صورة التمرين.
          </p>
        </div>

        <div class="mt-3 flex flex-wrap gap-2">
          ${prompts.map((p) => `
            <button
              type="button"
              data-kh-prompt="${khEscapeHtml(p)}"
              class="text-right px-3 py-2 rounded-xl text-xs font-semibold yd-surface border yd-border hover:border-blue-600 dark:hover:border-sky-400 transition-colors cursor-pointer leading-snug"
            >
              ${khEscapeHtml(p)}
            </button>
          `).join("")}
        </div>
      </div>
    </div>
  `;
}

function khBuildMessageNode(msg, index) {
  if (msg.role === "user") {
    return `
      <div class="flex justify-start">
        <div class="max-w-[88%] sm:max-w-[78%] rounded-2xl rounded-tl-sm px-4 py-3 yd-accent-bg shadow-sm">
          ${msg.subject ? `<div class="text-[10px] font-bold opacity-85 mb-1">${khEscapeHtml(msg.subject)}</div>` : ""}
          ${msg.imageDataUrl ? `<img src="${msg.imageDataUrl}" alt="صورة التمرين المرفقة" class="max-h-56 rounded-xl mb-2 border border-white/25 object-contain bg-black/10" />` : (msg.hasImage ? `<div class="text-[11px] opacity-90 mb-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white/15"><span>صورة مرفقة</span></div>` : "")}
          ${msg.text ? `<div class="text-sm leading-relaxed whitespace-pre-wrap break-words">${khEscapeHtml(msg.text)}</div>` : ""}
        </div>
      </div>
    `;
  }

  const bubbleClass = msg.isError
    ? "bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-200"
    : "yd-surface-alt border yd-border";

  return `
    <div class="flex items-start gap-2.5">
      <div class="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-700 to-sky-500 dark:from-sky-400 dark:to-blue-600 text-white dark:text-slate-950 flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09Z" />
        </svg>
      </div>
      <div class="flex-1 min-w-0 max-w-[92%] sm:max-w-[85%]">
        <div class="rounded-2xl rounded-tr-sm px-4 py-3 shadow-sm ${bubbleClass}">
          <div class="kh-prose">${khRenderFormatted(msg.text)}</div>
          ${!msg.isError ? `
            <div class="mt-2.5 pt-2 border-t yd-border flex items-center justify-end">
              <button
                type="button"
                data-kh-copy="${index}"
                class="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold yd-text-muted hover:text-blue-700 dark:hover:text-sky-300 transition-colors cursor-pointer"
              >
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15.666 3.888A2.25 2.25 0 0 0 13.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 0 1-.75.75H9a.75.75 0 0 1-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 0 1-2.25 2.25H6.75A2.25 2.25 0 0 1 4.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 0 1 1.927-.184"/></svg>
                <span>نسخ الإجابة</span>
              </button>
            </div>
          ` : ""}
        </div>
      </div>
    </div>
  `;
}

function khBuildLoadingNode() {
  return `
    <div id="kh-loading-row" class="flex items-start gap-2.5">
      <div class="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-700 to-sky-500 dark:from-sky-400 dark:to-blue-600 text-white dark:text-slate-950 flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
        <svg class="w-4 h-4 animate-pulse" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09Z" />
        </svg>
      </div>
      <div class="rounded-2xl rounded-tr-sm px-4 py-3 yd-surface-alt border yd-border shadow-sm inline-flex items-center gap-3">
        <span class="text-sm font-bold yd-text-secondary">الخباش راهو يخمم...</span>
        <span class="inline-flex items-center gap-1" aria-hidden="true">
          <span class="kh-dot"></span>
          <span class="kh-dot"></span>
          <span class="kh-dot"></span>
        </span>
      </div>
    </div>
  `;
}

function khScrollToBottom() {
  const box = document.getElementById("kh-messages");
  if (!box) return;
  requestAnimationFrame(() => {
    box.scrollTop = box.scrollHeight;
  });
}

function khRenderMessages() {
  const box = document.getElementById("kh-messages");
  if (!box) return;

  const parts = [khBuildWelcomeCard()];
  khState.messages.forEach((msg, idx) => {
    parts.push(khBuildMessageNode(msg, idx));
  });
  if (khState.isLoading) {
    parts.push(khBuildLoadingNode());
  }

  box.innerHTML = parts.join("");

  // Render LaTeX inside welcome prompt chips + all messages
  khApplyKaTeX(box);

  // Wire quick prompt chips
  box.querySelectorAll("[data-kh-prompt]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const prompt = btn.getAttribute("data-kh-prompt");
      const input = document.getElementById("kh-input");
      if (input && !khState.isLoading) {
        input.value = prompt;
        khAutoResize(input);
        khSendMessage();
      }
    });
  });

  // Wire copy reply buttons
  box.querySelectorAll("[data-kh-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const idx = Number(btn.getAttribute("data-kh-copy"));
      const msg = khState.messages[idx];
      if (!msg) return;
      try {
        await navigator.clipboard.writeText(msg.text);
        if (typeof showToast === "function") showToast("تم نسخ الإجابة بنجاح");
      } catch {
        const temp = document.createElement("textarea");
        temp.value = msg.text;
        document.body.appendChild(temp);
        temp.select();
        document.execCommand("copy");
        temp.remove();
        if (typeof showToast === "function") showToast("تم نسخ الإجابة بنجاح");
      }
    });
  });

  khScrollToBottom();
}

/* ---------------------------------------------------------------------
   Image Upload & Preview
   --------------------------------------------------------------------- */
function khFormatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function khClearImage() {
  khState.pendingImage = null;
  const input = document.getElementById("kh-image-input");
  const preview = document.getElementById("kh-image-preview");
  if (input) input.value = "";
  if (preview) preview.classList.add("hidden");
}

function khHandleImageFile(file) {
  if (!file) return;
  if (!file.type || !file.type.startsWith("image/")) {
    if (typeof showToast === "function") showToast("يرجى اختيار ملف صورة صالح (JPG أو PNG)");
    return;
  }
  if (file.size > 6 * 1024 * 1024) {
    if (typeof showToast === "function") showToast("حجم الصورة كبير جداً (الحد الأقصى 6 ميغابايت)");
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    const dataUrl = String(reader.result || "");
    const commaIdx = dataUrl.indexOf(",");
    const rawBase64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;

    khState.pendingImage = {
      base64: rawBase64,
      mimeType: file.type || "image/jpeg",
      dataUrl,
      name: file.name || "صورة التمرين",
      sizeLabel: khFormatSize(file.size),
    };

    const preview = document.getElementById("kh-image-preview");
    const img = document.getElementById("kh-preview-img");
    const nameEl = document.getElementById("kh-preview-name");
    const sizeEl = document.getElementById("kh-preview-size");

    if (img) img.src = dataUrl;
    if (nameEl) nameEl.textContent = khState.pendingImage.name;
    if (sizeEl) sizeEl.textContent = `${khState.pendingImage.sizeLabel} — جاهزة للإرسال مع سؤالك`;
    if (preview) preview.classList.remove("hidden");
  };
  reader.onerror = () => {
    if (typeof showToast === "function") showToast("تعذر قراءة الصورة، حاول مرة أخرى");
  };
  reader.readAsDataURL(file);
}

/* ---------------------------------------------------------------------
   Send Message to Cloudflare Worker Gemini Proxy
   --------------------------------------------------------------------- */
function khAutoResize(el) {
  el.style.height = "auto";
  el.style.height = Math.min(el.scrollHeight, 128) + "px";
}

function khSetControlsDisabled(disabled) {
  const sendBtn = document.getElementById("kh-send-btn");
  const uploadBtn = document.getElementById("kh-upload-btn");
  if (sendBtn) sendBtn.disabled = disabled;
  if (uploadBtn) uploadBtn.disabled = disabled;
}

async function khSendMessage() {
  if (khState.isLoading) return;

  const input = document.getElementById("kh-input");
  const text = (input?.value || "").trim();
  const img = khState.pendingImage;

  if (!text && !img) {
    input?.focus();
    return;
  }

  // Push user message
  khState.messages.push({
    role: "user",
    text: text || "قم بحل/شرح التمرين الموضح في الصورة وفق منهجية البكالوريا الجزائرية.",
    subject: khState.subject,
    imageDataUrl: img ? img.dataUrl : null,
    hasImage: Boolean(img),
  });

  // Reset input controls
  if (input) {
    input.value = "";
    khAutoResize(input);
  }
  khClearImage();

  khState.isLoading = true;
  khSetControlsDisabled(true);
  khRenderMessages();

  // Build exact API payload
  const payload = {
    message: text || "قم بحل/شرح التمرين الموضح في الصورة وفق منهجية البكالوريا الجزائرية.",
    subject: khState.subject,
  };
  if (img) {
    payload.imageBase64 = img.base64;
    payload.mimeType = img.mimeType;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 45000);

  try {
    const res = await fetch(KH_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    const rawText = await res.text();
    let data = null;
    try {
      data = rawText ? JSON.parse(rawText) : null;
    } catch {
      data = null;
    }

    if (!res.ok) {
      const statusInfo = `HTTP ${res.status}${res.statusText ? " " + res.statusText : ""}`;
      const bodyDetail = data?.error || data?.message || rawText.trim() || "(empty response body)";
      throw new Error(`${statusInfo} — ${bodyDetail}`);
    }

    const reply = data?.reply;
    if (!reply || typeof reply !== "string") {
      throw new Error(`Invalid response (HTTP ${res.status}): ${rawText.trim() || "(empty reply)"}`);
    }

    khState.messages.push({
      role: "assistant",
      text: reply,
    });
  } catch (err) {
    clearTimeout(timeoutId);
    const isTimeout = err?.name === "AbortError";
    const errDetail = isTimeout
      ? `Timeout (AbortError): ${err?.message || "request exceeded 45s"}`
      : `${err?.name ? err.name + ": " : ""}${err?.message || String(err)}`;
    console.error("[Al-Khabach API Error]", err);
    khState.messages.push({
      role: "assistant",
      isError: true,
      text: `**تفاصيل الخطأ (وضع التصحيح):**\n\n\`\`\`\n${errDetail}\n\`\`\`\n\n*الرابط:* \`${KH_API_URL}\``,
    });
  } finally {
    khState.isLoading = false;
    khSetControlsDisabled(false);
    khSaveHistory();
    khRenderMessages();
  }
}

/* ---------------------------------------------------------------------
   Init
   --------------------------------------------------------------------- */
document.addEventListener("DOMContentLoaded", () => {
  if (typeof initShared === "function") {
    initShared("elkhabach");
  } else if (typeof renderSharedLayout === "function") {
    renderSharedLayout("elkhabach");
  }

  khState.messages = khLoadHistory();
  khRenderSubjects();
  khRenderMessages();

  const form = document.getElementById("kh-form");
  const input = document.getElementById("kh-input");
  const uploadBtn = document.getElementById("kh-upload-btn");
  const imageInput = document.getElementById("kh-image-input");
  const removeImgBtn = document.getElementById("kh-remove-image-btn");
  const clearBtn = document.getElementById("kh-clear-btn");

  form?.addEventListener("submit", (e) => {
    e.preventDefault();
    khSendMessage();
  });

  input?.addEventListener("input", () => khAutoResize(input));
  input?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && window.innerWidth >= 768) {
      e.preventDefault();
      khSendMessage();
    }
  });

  uploadBtn?.addEventListener("click", () => imageInput?.click());
  imageInput?.addEventListener("change", () => {
    const file = imageInput.files?.[0];
    if (file) khHandleImageFile(file);
  });
  removeImgBtn?.addEventListener("click", khClearImage);

  clearBtn?.addEventListener("click", () => {
    khState.messages = [];
    localStorage.removeItem(KH_HISTORY_KEY);
    khClearImage();
    khRenderMessages();
    if (typeof showToast === "function") showToast("تم مسح المحادثة");
  });

  // Re-run KaTeX once deferred scripts finish loading
  window.addEventListener("load", () => {
    const box = document.getElementById("kh-messages");
    khApplyKaTeX(box);
  });
});
