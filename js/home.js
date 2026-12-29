/* =====================================================================
   Your Dourosek — Main Page Logic (index.html)
   Countdown Timer, Live Search, 6-Stream Drill-Down & Latest Files
   ===================================================================== */

/**
 * لتعديل موعد بكالوريا 2027، توجه إلى متغير BAC_TARGET_DATE في ملف:
 * js/shared.js (محدد افتراضياً على 15 جوان 2027 الساعة 08:00 بتوقيت الجزائر)
 */

let allFiles = [];
let selectedStreamId = null;
let selectedSubject = "ALL";
let selectedCategory = "الكل";
let showAllLatest = false;

document.addEventListener("DOMContentLoaded", () => {
  renderSharedLayout("home");
  startCountdown();
  renderStreamsGrid();
  setupSearchHandlers();
  setupDrilldownHandlers();
  loadAllFiles();
});

/* ---------------------------------------------------------------------
   Live Countdown Timer to BAC 2027
   --------------------------------------------------------------------- */
function startCountdown() {
  const daysEl = document.getElementById("cd-days");
  const hoursEl = document.getElementById("cd-hours");
  const minutesEl = document.getElementById("cd-minutes");
  const secondsEl = document.getElementById("cd-seconds");
  if (!daysEl || !hoursEl || !minutesEl || !secondsEl) return;

  const targetTime = new Date(BAC_TARGET_DATE).getTime();

  function tick() {
    const now = Date.now();
    const diff = targetTime - now;

    if (diff <= 0) {
      daysEl.textContent = "00";
      hoursEl.textContent = "00";
      minutesEl.textContent = "00";
      secondsEl.textContent = "00";
      return;
    }

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor((diff / 1000) % 60);

    daysEl.textContent = String(days).padStart(2, "0");
    hoursEl.textContent = String(hours).padStart(2, "0");
    minutesEl.textContent = String(minutes).padStart(2, "0");
    secondsEl.textContent = String(seconds).padStart(2, "0");
  }

  tick();
  setInterval(tick, 1000);
}

/* ---------------------------------------------------------------------
   Load Database (data.json)
   --------------------------------------------------------------------- */
async function loadAllFiles() {
  const latestGrid = document.getElementById("latest-files-grid");
  const badge = document.getElementById("total-files-badge");

  try {
    allFiles = await fetchDatabase();
    allFiles.sort((a, b) => String(b.dateAdded || "").localeCompare(String(a.dateAdded || "")));

    if (badge) {
      badge.textContent = `${allFiles.length} ملف متاح`;
    }

    renderStreamsGrid();
    renderLatestFiles();
  } catch (err) {
    if (latestGrid) {
      latestGrid.innerHTML = `
        <div class="col-span-full yd-surface rounded-2xl p-8 text-center">
          <p class="font-bold text-base mb-1">تعذر تحميل قاعدة البيانات (data.json)</p>
          <p class="text-sm yd-text-muted">تأكد من تشغيل الموقع عبر خادم محلي (مثل Live Server) أو استضافته على GitHub Pages / Cloudflare Pages.</p>
        </div>
      `;
    }
  }
}

/* ---------------------------------------------------------------------
   6 Algerian BAC Streams Grid
   --------------------------------------------------------------------- */
function renderStreamsGrid() {
  const grid = document.getElementById("streams-grid");
  if (!grid) return;

  grid.innerHTML = BAC_STREAMS.map((stream) => {
    const count = allFiles.filter((f) => f.stream === stream.id).length;
    const isActive = selectedStreamId === stream.id;

    return `
      <button
        type="button"
        data-stream-card="${stream.id}"
        class="text-right yd-surface yd-card-hover rounded-2xl p-5 flex items-start gap-4 cursor-pointer ${isActive ? "ring-2 ring-blue-600 dark:ring-sky-400" : ""}"
      >
        <div class="w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${stream.accentLight} ${stream.accentDark}">
          ${stream.icon}
        </div>
        <div class="min-w-0 flex-1">
          <div class="flex items-center justify-between gap-2">
            <h3 class="text-lg font-extrabold truncate">${escapeHtml(stream.name)}</h3>
            <span class="text-xs font-bold yd-text-muted shrink-0">${allFiles.length ? `${count} ملف` : `${stream.subjects.length} مادة`}</span>
          </div>
          <p class="text-xs sm:text-sm yd-text-muted mt-1 leading-relaxed">
            ${escapeHtml(stream.shortDesc)}
          </p>
        </div>
      </button>
    `;
  }).join("");

  grid.querySelectorAll("[data-stream-card]").forEach((btn) => {
    btn.addEventListener("click", () => {
      openStreamDrilldown(btn.getAttribute("data-stream-card"));
    });
  });
}

/* ---------------------------------------------------------------------
   Interactive Drill-Down (Subjects -> Filter Tabs -> Files)
   --------------------------------------------------------------------- */
function setupDrilldownHandlers() {
  const closeBtn = document.getElementById("close-drilldown-btn");
  if (closeBtn) {
    closeBtn.addEventListener("click", () => {
      selectedStreamId = null;
      document.getElementById("drilldown-section")?.classList.add("hidden");
      renderStreamsGrid();
    });
  }
}

function openStreamDrilldown(streamId) {
  const stream = getStreamById(streamId);
  if (!stream) return;

  selectedStreamId = streamId;
  selectedSubject = "ALL";
  selectedCategory = "الكل";

  renderStreamsGrid();

  const section = document.getElementById("drilldown-section");
  const titleEl = document.getElementById("drilldown-stream-title");
  const subtitleEl = document.getElementById("drilldown-stream-subtitle");

  if (titleEl) titleEl.textContent = `شعبة ${stream.name}`;
  if (subtitleEl) subtitleEl.textContent = `${stream.subjects.length} مادة دراسية — اضغط على أي مادة لتصفية الملفات حسب النوع`;

  renderSubjectsGrid(stream);
  renderCategoryTabs();
  renderDrilldownFiles(stream);

  section?.classList.remove("hidden");
  section?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderSubjectsGrid(stream) {
  const container = document.getElementById("subjects-grid");
  if (!container) return;

  const totalStreamFiles = allFiles.filter((f) => f.stream === stream.id).length;

  const allBtn = `
    <button
      type="button"
      data-subject-btn="ALL"
      class="px-3.5 py-2.5 rounded-xl text-sm font-bold border text-right flex items-center justify-between gap-2 transition-all cursor-pointer ${
        selectedSubject === "ALL"
          ? "yd-accent-bg border-transparent shadow-sm"
          : "yd-surface-alt hover:border-blue-600 dark:hover:border-sky-400"
      }"
    >
      <span class="truncate">جميع المواد</span>
      <span class="text-xs opacity-80 shrink-0">${totalStreamFiles}</span>
    </button>
  `;

  const subjectButtons = stream.subjects
    .map((subject) => {
      const count = allFiles.filter((f) => f.stream === stream.id && f.subject === subject).length;
      const isActive = selectedSubject === subject;
      return `
        <button
          type="button"
          data-subject-btn="${escapeHtml(subject)}"
          class="px-3.5 py-2.5 rounded-xl text-sm font-semibold border text-right flex items-center justify-between gap-2 transition-all cursor-pointer ${
            isActive
              ? "yd-accent-bg border-transparent font-bold shadow-sm"
              : "yd-surface-alt hover:border-blue-600 dark:hover:border-sky-400"
          }"
        >
          <span class="truncate">${escapeHtml(subject)}</span>
          <span class="text-xs opacity-75 shrink-0">${count}</span>
        </button>
      `;
    })
    .join("");

  container.innerHTML = allBtn + subjectButtons;

  container.querySelectorAll("[data-subject-btn]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedSubject = btn.getAttribute("data-subject-btn");
      renderSubjectsGrid(stream);
      renderDrilldownFiles(stream);
    });
  });
}

function renderCategoryTabs() {
  const container = document.getElementById("category-tabs");
  if (!container) return;

  container.innerHTML = RESOURCE_CATEGORIES.map((category) => {
    const activeClass = selectedCategory === category ? "active" : "";
    return `
      <button
        type="button"
        data-category-tab="${escapeHtml(category)}"
        class="yd-tab shrink-0 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer ${activeClass}"
      >
        ${escapeHtml(category)}
      </button>
    `;
  }).join("");

  container.querySelectorAll("[data-category-tab]").forEach((tab) => {
    tab.addEventListener("click", () => {
      selectedCategory = tab.getAttribute("data-category-tab");
      renderCategoryTabs();
      const stream = getStreamById(selectedStreamId);
      if (stream) renderDrilldownFiles(stream);
    });
  });
}

function renderDrilldownFiles(stream) {
  const grid = document.getElementById("drilldown-files-grid");
  const titleEl = document.getElementById("drilldown-results-title");
  const countEl = document.getElementById("drilldown-results-count");
  if (!grid) return;

  const filtered = allFiles.filter((file) => {
    const matchStream = file.stream === stream.id;
    const matchSubject = selectedSubject === "ALL" || file.subject === selectedSubject;
    const matchCategory = selectedCategory === "الكل" || file.category === selectedCategory;
    return matchStream && matchSubject && matchCategory;
  });

  if (titleEl) {
    titleEl.textContent =
      selectedSubject === "ALL"
        ? `ملفات شعبة ${stream.name} (${selectedCategory})`
        : `${selectedSubject} — ${selectedCategory}`;
  }
  if (countEl) {
    countEl.textContent = `${filtered.length} نتيجة`;
  }

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="col-span-full yd-surface-alt rounded-2xl p-8 text-center">
        <p class="font-bold mb-1">لا توجد ملفات مطابقة لهذا التصنيف حالياً</p>
        <p class="text-sm yd-text-muted">جرب اختيار "الكل" أو مادة أخرى، أو أضف ملفات جديدة من صفحة الإدارة.</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = filtered.map(createFileCardHtml).join("");
}

/* ---------------------------------------------------------------------
   Latest Added Files Section
   --------------------------------------------------------------------- */
function renderLatestFiles() {
  const grid = document.getElementById("latest-files-grid");
  const toggleBtn = document.getElementById("toggle-all-files-btn");
  if (!grid) return;

  const limit = 9;
  const visible = showAllLatest ? allFiles : allFiles.slice(0, limit);
  grid.innerHTML = visible.map(createFileCardHtml).join("");

  if (toggleBtn) {
    if (allFiles.length > limit) {
      toggleBtn.classList.remove("hidden");
      toggleBtn.textContent = showAllLatest
        ? "عرض أحدث الملفات فقط"
        : `عرض جميع الملفات (${allFiles.length})`;
      toggleBtn.onclick = () => {
        showAllLatest = !showAllLatest;
        renderLatestFiles();
      };
    } else {
      toggleBtn.classList.add("hidden");
    }
  }
}

/* ---------------------------------------------------------------------
   Instant Live Search
   --------------------------------------------------------------------- */
function setupSearchHandlers() {
  const input = document.getElementById("live-search-input");
  const clearBtn = document.getElementById("clear-search-btn");
  const closeBtn = document.getElementById("close-search-results");
  const resultsSection = document.getElementById("search-results-section");
  const resultsGrid = document.getElementById("search-results-grid");
  const resultsCount = document.getElementById("search-results-count");

  if (!input || !resultsSection || !resultsGrid) return;

  function performSearch(query) {
    const q = query.trim().toLowerCase();
    clearBtn?.classList.toggle("hidden", !q);

    if (!q) {
      resultsSection.classList.add("hidden");
      return;
    }

    const matches = allFiles.filter((file) => {
      const hay = [file.title, file.subject, file.streamLabel, file.stream, file.category, file.year]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });

    resultsSection.classList.remove("hidden");
    if (resultsCount) {
      resultsCount.textContent =
        matches.length > 0
          ? `تم العثور على ${matches.length} ملف مطابق لـ "${query.trim()}"`
          : `لم يتم العثور على نتائج لـ "${query.trim()}"`;
    }

    if (matches.length === 0) {
      resultsGrid.innerHTML = `
        <div class="col-span-full yd-surface rounded-2xl p-8 text-center">
          <p class="font-bold mb-1">لا توجد ملفات مطابقة لبحثك</p>
          <p class="text-sm yd-text-muted">جرب البحث باسم مادة مثل: رياضيات، فيزياء، فلسفة، علوم طبيعية...</p>
        </div>
      `;
    } else {
      resultsGrid.innerHTML = matches.map(createFileCardHtml).join("");
    }
  }

  input.addEventListener("input", () => performSearch(input.value));

  clearBtn?.addEventListener("click", () => {
    input.value = "";
    performSearch("");
    input.focus();
  });

  closeBtn?.addEventListener("click", () => {
    input.value = "";
    performSearch("");
  });

  document.querySelectorAll(".quick-search-tag").forEach((tag) => {
    tag.addEventListener("click", () => {
      input.value = tag.textContent.trim();
      performSearch(input.value);
      resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
}
