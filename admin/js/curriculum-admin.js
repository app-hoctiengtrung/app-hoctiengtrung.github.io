function genId(prefix) {
  return prefix + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function setCurriculumStatus(text) {
  document.getElementById("curriculumStatus").textContent = text || "";
}

function populateLevelSelect(selectId) {
  var select = document.getElementById(selectId);
  var previous = select.value;
  select.innerHTML = "";
  var i;
  for (i = 0; i < DATA.levels.length; i++) {
    var opt = document.createElement("option");
    opt.value = DATA.levels[i].id;
    opt.text = DATA.levels[i].name;
    select.appendChild(opt);
  }
  if (previous && Array.prototype.some.call(select.options, function (o) { return o.value === previous; })) {
    select.value = previous;
  }
}

function populateUnitSelect(selectId) {
  var select = document.getElementById(selectId || "unitSelect");
  var previous = select.value;
  select.innerHTML = "";
  var l, u;
  for (l = 0; l < DATA.levels.length; l++) {
    var level = DATA.levels[l];
    for (u = 0; u < level.units.length; u++) {
      var opt = document.createElement("option");
      opt.value = level.units[u].id;
      opt.text = level.name + " › " + level.units[u].name;
      select.appendChild(opt);
    }
  }
  if (previous && Array.prototype.some.call(select.options, function (o) { return o.value === previous; })) {
    select.value = previous;
  }
}

function buildActionBtn(label, className, onClick) {
  var btn = document.createElement("button");
  btn.className = className;
  btn.type = "button";
  btn.textContent = label;
  btn.addEventListener("click", onClick);
  return btn;
}

/* ---------- Cấp ---------- */

function renderLevelList() {
  var wrap = document.getElementById("levelListWrap");
  wrap.innerHTML = "";
  if (!DATA.levels.length) {
    var empty = document.createElement("div");
    empty.className = "admin-status";
    empty.textContent = "Chưa có Cấp nào.";
    wrap.appendChild(empty);
    return;
  }
  var table = document.createElement("table");
  table.className = "admin-table";
  var tbody = document.createElement("tbody");
  DATA.levels.forEach(function (level, idx) {
    var tr = document.createElement("tr");
    var nameTd = document.createElement("td");
    nameTd.textContent = level.name + " (" + level.units.length + " bài)";
    tr.appendChild(nameTd);

    var moveTd = document.createElement("td");
    var upBtn = buildActionBtn("↑", "admin-btn-secondary", function () { moveLevel(level.id, -1); });
    upBtn.disabled = idx === 0;
    var downBtn = buildActionBtn("↓", "admin-btn-secondary", function () { moveLevel(level.id, 1); });
    downBtn.disabled = idx === DATA.levels.length - 1;
    moveTd.appendChild(upBtn);
    moveTd.appendChild(downBtn);
    tr.appendChild(moveTd);

    var actionTd = document.createElement("td");
    actionTd.appendChild(buildActionBtn("Xóa", "admin-btn-danger", function () {
      handleDeleteLevel(level.id);
    }));
    tr.appendChild(actionTd);

    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  wrap.appendChild(table);
}

async function moveLevel(levelId, direction) {
  var idx = DATA.levels.findIndex(function (l) { return l.id === levelId; });
  var swapIdx = idx + direction;
  if (idx === -1 || swapIdx < 0 || swapIdx >= DATA.levels.length) {
    return;
  }
  var a = DATA.levels[idx];
  var b = DATA.levels[swapIdx];
  await supabaseClient.from("game_levels").update({ sort_order: swapIdx }).eq("id", a.id);
  await supabaseClient.from("game_levels").update({ sort_order: idx }).eq("id", b.id);
  await refreshCurriculumEverywhere();
}

async function handleAddLevel() {
  var name = document.getElementById("newLevelName").value.trim();
  if (!name) {
    window.alert("Cần nhập tên Cấp");
    return;
  }
  setCurriculumStatus("Đang tạo Cấp...");
  var result = await supabaseClient.from("game_levels").insert({ id: genId("l"), name: name, sort_order: DATA.levels.length });
  if (result.error) {
    setCurriculumStatus("Lỗi tạo Cấp: " + result.error.message);
    return;
  }
  document.getElementById("newLevelName").value = "";
  setCurriculumStatus("Đã tạo Cấp \"" + name + "\".");
  await refreshCurriculumEverywhere();
}

async function handleDeleteLevel(levelId) {
  var level = findLevelById(levelId);
  if (level && level.units.length > 0) {
    window.alert("Cấp này còn " + level.units.length + " bài, hãy xóa hết bài trong Cấp trước.");
    return;
  }
  if (!window.confirm("Xóa Cấp \"" + (level ? level.name : levelId) + "\"?")) {
    return;
  }
  var result = await supabaseClient.from("game_levels").delete().eq("id", levelId);
  if (result.error) {
    window.alert("Lỗi xóa: " + result.error.message);
    return;
  }
  setCurriculumStatus("Đã xóa Cấp.");
  await refreshCurriculumEverywhere();
}

/* ---------- Bài ---------- */

function renderUnitList() {
  var wrap = document.getElementById("unitListWrap");
  wrap.innerHTML = "";
  var levelId = document.getElementById("manageUnitLevelPicker").value;
  var level = findLevelById(levelId);
  var units = level ? level.units : [];

  if (!units.length) {
    var empty = document.createElement("div");
    empty.className = "admin-status";
    empty.textContent = "Cấp này chưa có bài nào.";
    wrap.appendChild(empty);
    return;
  }

  var table = document.createElement("table");
  table.className = "admin-table";
  var tbody = document.createElement("tbody");
  units.forEach(function (unit, idx) {
    var tr = document.createElement("tr");
    var nameTd = document.createElement("td");
    nameTd.textContent = unit.name;
    tr.appendChild(nameTd);

    var moveTd = document.createElement("td");
    var upBtn = buildActionBtn("↑", "admin-btn-secondary", function () { moveUnit(unit.id, -1); });
    upBtn.disabled = idx === 0;
    var downBtn = buildActionBtn("↓", "admin-btn-secondary", function () { moveUnit(unit.id, 1); });
    downBtn.disabled = idx === units.length - 1;
    moveTd.appendChild(upBtn);
    moveTd.appendChild(downBtn);
    tr.appendChild(moveTd);

    var actionTd = document.createElement("td");
    actionTd.appendChild(buildActionBtn("Soạn từ vựng", "admin-btn-primary", function () {
      selectUnitForComposing(unit.id);
    }));
    actionTd.appendChild(buildActionBtn("Xóa", "admin-btn-danger", function () {
      handleDeleteUnit(unit.id);
    }));
    tr.appendChild(actionTd);

    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  wrap.appendChild(table);
}

async function moveUnit(unitId, direction) {
  var levelId = document.getElementById("manageUnitLevelPicker").value;
  var level = findLevelById(levelId);
  if (!level) {
    return;
  }
  var idx = level.units.findIndex(function (u) { return u.id === unitId; });
  var swapIdx = idx + direction;
  if (idx === -1 || swapIdx < 0 || swapIdx >= level.units.length) {
    return;
  }
  var a = level.units[idx];
  var b = level.units[swapIdx];
  await supabaseClient.from("game_units").update({ sort_order: swapIdx }).eq("id", a.id);
  await supabaseClient.from("game_units").update({ sort_order: idx }).eq("id", b.id);
  await refreshCurriculumEverywhere();
}

async function handleAddUnit() {
  var levelId = document.getElementById("addUnitLevelPicker").value;
  var name = document.getElementById("newUnitName").value.trim();
  if (!levelId) {
    window.alert("Chưa có Cấp nào, hãy tạo Cấp trước");
    return;
  }
  if (!name) {
    window.alert("Cần nhập tên bài");
    return;
  }
  var level = findLevelById(levelId);
  setCurriculumStatus("Đang tạo bài...");
  var newId = genId("u");
  var result = await supabaseClient.from("game_units").insert({ id: newId, level_id: levelId, name: name, sort_order: level ? level.units.length : 0 });
  if (result.error) {
    setCurriculumStatus("Lỗi tạo bài: " + result.error.message);
    return;
  }
  document.getElementById("newUnitName").value = "";
  setCurriculumStatus("Đã tạo bài \"" + name + "\".");
  await refreshCurriculumEverywhere();
  selectUnitForComposing(newId);
}

async function handleDeleteUnit(unitId) {
  var vocabCountResult = await supabaseClient.from("game_vocab").select("id", { count: "exact", head: true }).eq("unit_id", unitId);
  var vocabCount = vocabCountResult.count || 0;
  var warnMsg = vocabCount > 0 ? ("Xóa bài này sẽ xóa luôn " + vocabCount + " từ vựng bên trong, không thể khôi phục. ") : "";
  if (!window.confirm(warnMsg + "Bạn có chắc chắn muốn xóa bài này?")) {
    return;
  }
  if (vocabCount > 0) {
    var vocabRows = await supabaseClient.from("game_vocab").select("audio_zh_url, audio_vi_url").eq("unit_id", unitId);
    await supabaseClient.from("game_vocab").delete().eq("unit_id", unitId);
    await Promise.all((vocabRows.data || []).map(function (row) {
      return Promise.all([deleteAudioFileForUrl(row.audio_zh_url), deleteAudioFileForUrl(row.audio_vi_url)]);
    }));
  }
  var result = await supabaseClient.from("game_units").delete().eq("id", unitId);
  if (result.error) {
    window.alert("Lỗi xóa: " + result.error.message);
    return;
  }
  setCurriculumStatus("Đã xóa bài.");
  await refreshCurriculumEverywhere();
}

/* ---------- soạn nội dung ---------- */

function selectUnitForComposing(unitId) {
  document.getElementById("unitSelect").value = unitId;
  updateComposeBreadcrumb();
  document.getElementById("unitsManageView").style.display = "none";
  document.getElementById("unitsComposeView").style.display = "block";
  loadVocabTable();
}

function updateComposeBreadcrumb() {
  var unitId = document.getElementById("unitSelect").value;
  var unit = findUnitById(unitId);
  var level = unit ? findLevelById(unit.level_id) : null;
  var parts = [];
  if (level) {
    parts.push(level.name);
  }
  if (unit) {
    parts.push(unit.name);
  }
  document.getElementById("composeBreadcrumb").textContent = "Đang soạn: " + parts.join(" › ");
}

function showUnitsManageView() {
  document.getElementById("unitsManageView").style.display = "block";
  document.getElementById("unitsComposeView").style.display = "none";
}

/* ---------- refresh ---------- */

async function refreshCurriculumEverywhere() {
  await loadCurriculumData();
  populateLevelSelect("manageUnitLevelPicker");
  populateLevelSelect("addUnitLevelPicker");
  populateUnitSelect();
  renderLevelList();
  renderUnitList();
}

function initCurriculumManage() {
  populateLevelSelect("manageUnitLevelPicker");
  populateLevelSelect("addUnitLevelPicker");
  renderLevelList();
  renderUnitList();
  showUnitsManageView();

  document.getElementById("addLevelBtn").addEventListener("click", handleAddLevel);
  document.getElementById("addUnitBtn").addEventListener("click", handleAddUnit);
  document.getElementById("manageUnitLevelPicker").addEventListener("change", renderUnitList);
  document.getElementById("backToUnitListBtn").addEventListener("click", showUnitsManageView);
}
