var state = {
  openLevelId: null,
  openUnitId: null,
  selectedActivity: null
};

function buildBreadcrumbText(level, unit, activity) {
  var parts = [level.name];
  if (unit.name) {
    parts.push(unit.name);
  }
  parts.push(activity.name);
  return parts.join(" › ");
}

function renderSidebar() {
  var sidebar = document.getElementById("sidebar");
  sidebar.innerHTML = "";

  var sidebarTitle = document.createElement("div");
  sidebarTitle.className = "sidebar-title";
  sidebarTitle.textContent = "📚 Chọn bài học";
  sidebar.appendChild(sidebarTitle);

  var levelList = document.createElement("div");
  levelList.className = "class-list";
  var i;
  for (i = 0; i < DATA.levels.length; i++) {
    levelList.appendChild(buildLevelItem(DATA.levels[i]));
  }
  sidebar.appendChild(levelList);
}

function buildLevelItem(level) {
  var wrap = document.createElement("div");
  wrap.className = "class-item";

  var isOpen = state.openLevelId === level.id;

  var header = document.createElement("div");
  header.className = "class-header" + (isOpen ? " open" : "");

  var name = document.createElement("span");
  name.className = "class-name";
  name.textContent = level.name;
  header.appendChild(name);

  var chevron = document.createElement("span");
  chevron.className = "chevron" + (isOpen ? " open" : "");
  chevron.textContent = "▸";
  header.appendChild(chevron);

  header.addEventListener("click", function () {
    state.openLevelId = isOpen ? null : level.id;
    state.openUnitId = null;
    renderSidebar();
  });

  wrap.appendChild(header);

  if (isOpen) {
    var unitList = document.createElement("div");
    unitList.className = "unit-list";
    var i;
    for (i = 0; i < level.units.length; i++) {
      unitList.appendChild(buildUnitItem(level.units[i]));
    }
    wrap.appendChild(unitList);
  }

  return wrap;
}

function buildUnitItem(unit) {
  var wrap = document.createElement("div");
  wrap.className = "unit-item";

  var isOpen = state.openUnitId === unit.id;

  var header = document.createElement("div");
  header.className = "unit-header" + (isOpen ? " open" : "");

  var name = document.createElement("span");
  name.className = "unit-name";
  name.textContent = unit.name;
  header.appendChild(name);

  header.addEventListener("click", function () {
    state.openUnitId = isOpen ? null : unit.id;
    renderSidebar();
  });

  wrap.appendChild(header);

  if (isOpen) {
    var list = document.createElement("div");
    list.className = "activity-list";
    var i;
    for (i = 0; i < unit.activities.length; i++) {
      list.appendChild(buildActivityItem(unit, unit.activities[i]));
    }
    wrap.appendChild(list);
  }

  return wrap;
}

function buildActivityItem(unit, activity) {
  var item = document.createElement("div");
  var isSelected = state.selectedActivity && state.selectedActivity.unit.id === unit.id && state.selectedActivity.activity.id === activity.id;
  item.className = "activity-item" + (isSelected ? " selected" : "");

  var label = document.createElement("span");
  label.textContent = activity.name;
  item.appendChild(label);

  item.addEventListener("click", function () {
    state.selectedActivity = { unit: unit, activity: activity };
    document.getElementById("sidebar").classList.remove("mobile-open");
    renderSidebar();
    renderMainContent();
  });

  return item;
}

async function renderMainContent() {
  var main = document.getElementById("mainContent");
  main.innerHTML = "";

  if (!state.selectedActivity) {
    var placeholder = document.createElement("div");
    placeholder.className = "placeholder";
    placeholder.textContent = "👈 Chọn một dạng bài ở menu bên trái để bắt đầu học";
    main.appendChild(placeholder);
    return;
  }

  var level = findLevelById(state.selectedActivity.unit.level_id);
  var unit = state.selectedActivity.unit;
  var activity = state.selectedActivity.activity;
  var breadcrumbText = buildBreadcrumbText(level, unit, activity);

  var loading = document.createElement("div");
  loading.className = "placeholder";
  loading.textContent = "Đang tải nội dung...";
  main.appendChild(loading);

  var items = await loadVocabForUnit(unit.id);

  if (!state.selectedActivity || state.selectedActivity.unit.id !== unit.id || state.selectedActivity.activity.id !== activity.id) {
    return;
  }

  if (!items.length) {
    main.innerHTML = "";
    var empty = document.createElement("div");
    empty.className = "placeholder";
    empty.textContent = "Bài này chưa có nội dung.";
    main.appendChild(empty);
    return;
  }

  main.innerHTML = "";

  if (activity.type === "flashcard") {
    renderFlashcard(main, breadcrumbText, items, unit.id);
  } else if (activity.type === "quiz") {
    renderQuiz(main, breadcrumbText, items, unit.id, activity.maxQuestions, activity.format);
  } else if (activity.type === "typing") {
    renderTyping(main, breadcrumbText, items, unit.id, activity.maxQuestions);
  } else if (activity.type === "missing-letter") {
    renderMissingLetter(main, breadcrumbText, items, unit.id, activity.maxQuestions);
  }
}

document.addEventListener("DOMContentLoaded", async function () {
  document.getElementById("sidebar").innerHTML = '<div class="placeholder">Đang tải...</div>';

  await loadCurriculumData();
  renderSidebar();
  renderMainContent();

  document.getElementById("sidebarToggleBtn").addEventListener("click", function () {
    document.getElementById("sidebar").classList.toggle("mobile-open");
  });
});
