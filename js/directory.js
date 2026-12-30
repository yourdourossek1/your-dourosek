/* Your Dourosek — Custom Stream Selector & 7-Section Directory */
const STREAM_KEY = "yd_selected_stream";
let activeStreamFilter = "all";

const STREAM_CHOICES = [
  { id: "all", label: "جميع الشعب", color: "text-blue-700 dark:text-sky-300", emoji: "📚" },
  { id: "sciences", label: "علوم تجريبية", color: "text-emerald-700 dark:text-emerald-300", emoji: "🧪" },
  { id: "math", label: "رياضيات", color: "text-indigo-700 dark:text-indigo-300", emoji: "📐" },
  { id: "tech", label: "تقني رياضي", color: "text-cyan-700 dark:text-cyan-300", emoji: "⚙️" },
  { id: "gestion", label: "تسيير واقتصاد", color: "text-amber-700 dark:text-amber-300", emoji: "📊" },
  { id: "letters", label: "آداب وفلسفة", color: "text-orange-700 dark:text-orange-300", emoji: "📖" },
  { id: "languages", label: "لغات أجنبية", color: "text-rose-700 dark:text-rose-300", emoji: "🌍" },
];

const DIRECTORY_SECTIONS = [
  {
    title: "الأخبار والمستجدات",
    items: [
      { label: "تسجيلات بكالوريا 2027", icon: "📝", badge: "جديد", action: "news", cat: "تسجيلات" },
      { label: "مستجدات البكالوريا", icon: "📢", action: "news", cat: "الكل" },
    ],
  },
  {
    title: "الدروس والملخصات",
    items: [
      { label: "ملخصات وسلاسل تمارين", icon: "📚", action: "filter", cat: ["ملخصات الدروس", "سلاسل تمارين بالحل"] },
      { label: "مراجع وكتب خارجية", icon: "📘", action: "filter", kw: ["كتاب", "مرجع", "سلسلة", "مطبوعة", "كليك"] },
      { label: "حقائب ودرايفات المتفوقين", icon: "🗂️", action: "filter", kw: ["حقيبة", "درايف", "drive", "شامل"] },
      { label: "قصص وتجارب الناجحين", icon: "🌟", action: "scroll", target: "#stories-section" },
      { label: "دليل المراجع المعتمدة 2027", icon: "✅", action: "filter", kw: ["مراجع", "ملخص شامل", "كتاب", "2027"] },
    ],
  },
  {
    title: "البكالوريات والمواضيع",
    items: [
      { label: "حوليات وحلول البكالوريا", icon: "📄", action: "filter", cat: ["مواضيع البكالوريا"] },
      { label: "نماذج التميز", icon: "🏆", action: "filter", kw: ["التميز", "تميز", "مقترح"] },
      { label: "البكالوريات التجريبية", icon: "🧪", action: "filter", kw: ["تجريبي", "تجريبية", "اختبار"] },
      { label: "مواضيع أشبال الأمة", icon: "🎖️", action: "filter", kw: ["أشبال الأمة", "أشبال"] },
      { label: "سلاسل عقبة بن نافع", icon: "🏅", action: "filter", kw: ["عقبة بن نافع", "عقبة"] },
      { label: "محاكي امتحان البكالوريا", icon: "⏱️", action: "filter", cat: ["مواضيع البكالوريا", "فروض واختبارات"] },
    ],
  },
  {
    title: "البرامج والتحديات",
    items: [
      { label: "البرامج الشهرية", icon: "📅", href: "./plans.html" },
      { label: "خطط التفوق للمواد", icon: "🎯", href: "./plans.html#study-plans-grid" },
      { label: "تحديات المراجعة", icon: "🔥", href: "./plans.html" },
    ],
  },
  {
    title: "الأدوات الذكية",
    items: [
      { label: "حاسبة حقوق تسجيل الأحرار", icon: "💳", badge: "جديد", action: "tool", tool: "fees" },
      { label: "حاسبة معدل البكالوريا", icon: "🧮", href: "./calculator.html" },
      { label: "حاسبة معدل الفصل الأول", icon: "📊", badge: "جديد", href: "./calculator.html" },
      { label: "حاسبة المعدل الموزون", icon: "⚖️", action: "tool", tool: "weighted" },
      { label: "العد التنازلي للبكالوريا", icon: "⏳", action: "scroll", target: "#countdown-grid" },
      { label: "نموذج ورقة الإجابة", icon: "📋", action: "tool", tool: "sheet" },
    ],
  },
  {
    title: "التوجيه الجامعي",
    items: [
      { label: "دليل النظام الجامعي", icon: "🎓", href: "./orientation.html?tab=majors" },
      { label: "الدليل الوزاري للتخصصات", icon: "📖", href: "./orientation.html?tab=majors" },
      { label: "دليل التجنيد العسكري", icon: "🛡️", href: "./orientation.html?tab=military" },
      { label: "اكتشف التخصصات", icon: "🧭", href: "./orientation.html?tab=majors" },
      { label: "معدلات القبول 2026", icon: "📈", href: "./orientation.html?tab=thresholds" },
    ],
  },
  {
    title: "عن المنصة",
    items: [
      { label: "شارك معنا", icon: "🤝", action: "info", info: "share" },
      { label: "قيّم تجربتك", icon: "⭐", action: "info", info: "rate" },
      { label: "لوحة شرف المتفوقين", icon: "🥇", action: "scroll", target: "#stories-section" },
      { label: "ادعم المنصة", icon: "💙", action: "info", info: "support" },
      { label: "معلومات عنا", icon: "ℹ️", action: "info", info: "about" },
      { label: "اتصل بنا", icon: "✉️", action: "contact" },
    ],
  },
];

function getSavedStream() {
  try {
    const val = localStorage.getItem(STREAM_KEY);
    if (val && STREAM_CHOICES.some((s) => s.id === val)) return val;
  } catch (e) {}
  return "all";
}

function updateStreamTriggerUI() {
  const found = STREAM_CHOICES.find((s) => s.id === activeStreamFilter) || STREAM_CHOICES[0];
  const label = document.getElementById("stream-trigger-label");
  const icon = document.getElementById("stream-trigger-icon");
  if (label) label.textContent = found.label;
  if (icon) icon.textContent = found.emoji;
}

function renderStreamModalOptions() {
  const container = document.getElementById("stream-modal-options");
  if (!container) return;
  container.innerHTML = STREAM_CHOICES.map((s) => {
    const selected = s.id === activeStreamFilter ? "is-selected" : "";
    return `
      <button type="button" data-pick-stream="${s.id}" class="yd-stream-option ${selected}">
        <span class="text-lg shrink-0">${s.emoji}</span>
        <span class="truncate">${escapeHtml(s.label)}</span>
      </button>
    `;
  }).join("");

  container.querySelectorAll("[data-pick-stream]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeStreamFilter = btn.getAttribute("data-pick-stream");
      try { localStorage.setItem(STREAM_KEY, activeStreamFilter); } catch (e) {}
      updateStreamTriggerUI();
      renderStreamModalOptions();
      closeStreamModal();
      if (lastActiveItem) openFilteredViewer(lastActiveItem);
      showToast(`تم اختيار: ${(STREAM_CHOICES.find((x) => x.id === activeStreamFilter) || STREAM_CHOICES[0]).label}`);
    });
  });
}

function openStreamModal() {
  document.getElementById("yd-stream-backdrop")?.classList.add("open");
  const modal = document.getElementById("yd-stream-modal");
  if (modal) { modal.classList.add("open"); modal.setAttribute("aria-hidden", "false"); }
  document.getElementById("stream-selector-trigger")?.setAttribute("aria-expanded", "true");
}

function closeStreamModal() {
  document.getElementById("yd-stream-backdrop")?.classList.remove("open");
  const modal = document.getElementById("yd-stream-modal");
  if (modal) { modal.classList.remove("open"); modal.setAttribute("aria-hidden", "true"); }
  document.getElementById("stream-selector-trigger")?.setAttribute("aria-expanded", "false");
}

function openInfoModal(title, htmlBody) {
  const titleEl = document.getElementById("info-modal-title");
  const bodyEl = document.getElementById("info-modal-body");
  const modal = document.getElementById("yd-info-modal");
  if (titleEl) titleEl.textContent = title;
  if (bodyEl) bodyEl.innerHTML = htmlBody;
  document.getElementById("yd-info-backdrop")?.classList.add("open");
  if (modal) { modal.classList.add("open"); modal.setAttribute("aria-hidden", "false"); }
}

function closeInfoModal() {
  document.getElementById("yd-info-backdrop")?.classList.remove("open");
  const modal = document.getElementById("yd-info-modal");
  if (modal) { modal.classList.remove("open"); modal.setAttribute("aria-hidden", "true"); }
}

let lastActiveItem = null;

function openFilteredViewer(item) {
  lastActiveItem = item;
  const viewer = document.getElementById("catalog-viewer-section");
  const titleEl = document.getElementById("catalog-viewer-title");
  const subEl = document.getElementById("catalog-viewer-subtitle");
  const countEl = document.getElementById("catalog-viewer-count");
  const gridEl = document.getElementById("catalog-preview-grid");
  if (!viewer || !gridEl) return;

  const streamObj = STREAM_CHOICES.find((s) => s.id === activeStreamFilter) || STREAM_CHOICES[0];
  const files = typeof allFiles !== "undefined" ? allFiles : [];

  const matched = files.filter((f) => {
    const streamOk = activeStreamFilter === "all" || f.stream === activeStreamFilter || f.stream === "all";
    if (!streamOk) return false;
    if (Array.isArray(item.cat)) return item.cat.includes(f.category);
    if (Array.isArray(item.kw)) {
      const hay = `${f.title} ${f.subject} ${f.category}`.toLowerCase();
      return item.kw.some((k) => hay.includes(k.toLowerCase()));
    }
    return true;
  });

  if (subEl) subEl.textContent = `الشعبة: ${streamObj.label}`;
  if (titleEl) titleEl.textContent = item.label;
  if (countEl) countEl.textContent = matched.length > 36 ? `${matched.length} ملف (أول 36)` : `${matched.length} ملف`;

  gridEl.innerHTML = matched.length
    ? matched.slice(0, 36).map(createFileCardHtml).join("")
    : `<div class="col-span-full yd-surface-alt rounded-2xl p-6 text-center text-sm yd-text-muted">لا توجد ملفات مطابقة لهذا القسم حالياً في الشعبة المختارة. جرّب اختيار "جميع الشعب".</div>`;

  viewer.classList.remove("hidden");
  viewer.scrollIntoView({ behavior: "smooth", block: "start" });
}

function handleSmartTool(tool) {
  if (tool === "fees") {
    openInfoModal("حاسبة حقوق تسجيل الأحرار 2027", `
      <div class="space-y-3">
        <label class="flex items-center justify-between gap-2 p-3 rounded-xl yd-surface-alt cursor-pointer">
          <span class="font-bold">هل سبق لك الحصول على شهادة البكالوريا؟</span>
          <input type="checkbox" id="fee-has-bac" class="w-5 h-5 accent-blue-600" />
        </label>
        <div class="p-4 rounded-2xl yd-accent-soft text-center">
          <div class="text-xs font-bold mb-1">حقوق التسجيل التقديرية</div>
          <div id="fee-result" class="text-3xl font-black tabular-nums">3,000 دج</div>
          <div class="text-[11px] opacity-80 mt-1">تقدير مرجعي — تحقق من موقع الديوان الوطني قبل الدفع.</div>
        </div>
      </div>
    `);
    const cb = document.getElementById("fee-has-bac");
    const res = document.getElementById("fee-result");
    cb?.addEventListener("change", () => {
      res.textContent = cb.checked ? "5,000 دج" : "3,000 دج";
    });
  } else if (tool === "weighted") {
    openInfoModal("حاسبة المعدل الموزون (الجامعات والمدارس)", `
      <div class="space-y-3">
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-bold mb-1">معدل البكالوريا</label>
            <input type="number" id="w-bac" min="0" max="20" step="0.01" class="yd-input text-center font-bold" placeholder="15.50" />
          </div>
          <div>
            <label class="block text-xs font-bold mb-1">نقطة المادة الأساسية</label>
            <input type="number" id="w-core" min="0" max="20" step="0.25" class="yd-input text-center font-bold" placeholder="17.00" />
          </div>
        </div>
        <div class="p-4 rounded-2xl yd-accent-soft text-center">
          <div class="text-xs font-bold mb-1">المعدل الموزون (2×بكالوريا + المادة ÷ 3)</div>
          <div id="w-result" class="text-3xl font-black tabular-nums">0.00</div>
        </div>
      </div>
    `);
    const calc = () => {
      const b = Math.min(20, Math.max(0, parseFloat(document.getElementById("w-bac")?.value) || 0));
      const c = Math.min(20, Math.max(0, parseFloat(document.getElementById("w-core")?.value) || 0));
      const r = document.getElementById("w-result");
      if (r) r.textContent = ((b * 2 + c) / 3).toFixed(2);
    };
    document.getElementById("w-bac")?.addEventListener("input", calc);
    document.getElementById("w-core")?.addEventListener("input", calc);
  } else if (tool === "sheet") {
    openInfoModal("نموذج ورقة الإجابة الرسمية", `
      <p>احرص في امتحان البكالوريا على تنظيم ورقة الإجابة وفق الخطوات التالية:</p>
      <ul class="list-disc pr-5 space-y-1.5">
        <li>اكتب الاسم واللقب ورقم التسجيل بخط واضح في الإطار المخصص فقط.</li>
        <li>اختر موضوعاً واحداً فقط (الأول أو الثاني) ولا تدمج إجابات الموضوعين.</li>
        <li>رقّم كل إجابة بدقة وفق تسلسل الأسئلة وأبرز النتائج النهائية.</li>
        <li>تجنب استعمال المصحح الأبيض في ورقة الامتحان واستعمل خطاً خفيفاً للشطب.</li>
      </ul>
    `);
  }
}

function handleAboutInfo(key) {
  const map = {
    share: ["شارك معنا", `<p>هل لديك ملخصات أو مواضيع بكالوريا منظمة؟ يمكنك إرسالها عبر مجتمع Telegram الرسمي أو استخدام صفحة <a href="./admin.html" class="yd-accent-text font-bold underline">Admin JSON</a> لإضافتها بسرعة.</p>`],
    rate: ["قيّم تجربتك", `<p>يسعدنا سماع رأيك لتطوير منصة ديور دروسك باستمرار. تواصل معنا عبر قناة Telegram أو البريد الإلكتروني في نافذة «اتصل بنا».</p>`],
    support: ["ادعم المنصة", `<p>أفضل دعم للمنصة هو مشاركتها مع زملائك في الثانوية ومجموعات المراجعة ليصل المحتوى المجاني لكل تلميذ.</p>`],
    about: ["معلومات عن Your Dourosek", `<p>منصة تعليمية جزائرية مجانية ومبسطة تهدف لمرافقة تلاميذ البكالوريا (BAC 2027) عبر جميع الشعب الست بتنظيم الملخصات، المواضيع، الأدوات الذكية، والتوجيه الجامعي.</p>`],
  };
  const pair = map[key];
  if (pair) openInfoModal(pair[0], pair[1]);
}

function renderDirectorySections() {
  const container = document.getElementById("sections-directory");
  if (!container) return;

  container.innerHTML = DIRECTORY_SECTIONS.map((sec) => {
    const cardsHtml = sec.items.map((item, idx) => {
      const badge = item.badge ? `<span class="yd-new-badge">${escapeHtml(item.badge)}</span>` : "";
      const inner = `
        ${badge}
        <span class="yd-section-icon text-xl">${item.icon}</span>
        <span class="yd-section-title">${escapeHtml(item.label)}</span>
      `;
      if (item.href) {
        return `<a href="${item.href}" class="yd-section-card">${inner}</a>`;
      }
      return `<button type="button" data-dir-sec="${escapeHtml(sec.title)}" data-dir-idx="${idx}" class="yd-section-card">${inner}</button>`;
    }).join("");

    return `
      <div>
        <div class="yd-cat-heading">
          <span class="yd-cat-heading-bar"></span>
          <h3 class="text-lg sm:text-xl font-extrabold">${escapeHtml(sec.title)}</h3>
        </div>
        <div class="grid grid-cols-2 gap-3 sm:gap-4">${cardsHtml}</div>
      </div>
    `;
  }).join("");

  container.querySelectorAll("button[data-dir-sec]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const sec = DIRECTORY_SECTIONS.find((s) => s.title === btn.getAttribute("data-dir-sec"));
      const item = sec?.items[Number(btn.getAttribute("data-dir-idx"))];
      if (!item) return;
      if (item.action === "filter") openFilteredViewer(item);
      else if (item.action === "news") {
        if (typeof selectedNewsCategory !== "undefined" && item.cat) {
          selectedNewsCategory = item.cat;
          if (typeof renderNewsSection === "function") renderNewsSection();
        }
        document.querySelector("#news-section")?.scrollIntoView({ behavior: "smooth" });
      } else if (item.action === "scroll" && item.target) {
        document.querySelector(item.target)?.scrollIntoView({ behavior: "smooth" });
      } else if (item.action === "tool") handleSmartTool(item.tool);
      else if (item.action === "info") handleAboutInfo(item.info);
      else if (item.action === "contact") {
        document.querySelector("[data-open-contact]")?.click();
      }
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  activeStreamFilter = getSavedStream();
  updateStreamTriggerUI();
  renderStreamModalOptions();
  renderDirectorySections();

  document.getElementById("stream-selector-trigger")?.addEventListener("click", openStreamModal);
  document.getElementById("yd-stream-backdrop")?.addEventListener("click", closeStreamModal);
  document.querySelectorAll("[data-close-stream-modal]").forEach((b) => b.addEventListener("click", closeStreamModal));

  document.getElementById("yd-info-backdrop")?.addEventListener("click", closeInfoModal);
  document.querySelectorAll("[data-close-info-modal]").forEach((b) => b.addEventListener("click", closeInfoModal));

  document.getElementById("close-catalog-viewer-btn")?.addEventListener("click", () => {
    lastActiveItem = null;
    document.getElementById("catalog-viewer-section")?.classList.add("hidden");
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { closeStreamModal(); closeInfoModal(); }
  });
});
