var VOCAB_ACTIVITY_TEMPLATE = [
  { id: "a1", name: "Thẻ đọc", type: "flashcard", locked: false },
  { id: "a2", name: "Trắc nghiệm", type: "quiz", format: "word-to-meaning", locked: false },
  { id: "a3", name: "Nghe - chọn nghĩa", type: "quiz", format: "text-to-word", locked: false },
  { id: "a4", name: "Đánh máy nghĩa tiếng Việt", type: "typing", locked: false },
  { id: "a5", name: "Khuyết chữ Hán", type: "missing-letter", locked: false }
];

var DATA = { levels: [] };

async function loadCurriculumData() {
  var levelsResult = await supabaseClient.from("game_levels").select("*").order("sort_order", { ascending: true });
  var unitsResult = await supabaseClient.from("game_units").select("*").order("sort_order", { ascending: true });

  var levels = (levelsResult.data || []).map(function (row) {
    return { id: row.id, name: row.name, sort_order: row.sort_order, units: [] };
  });

  var levelById = {};
  var i;
  for (i = 0; i < levels.length; i++) {
    levelById[levels[i].id] = levels[i];
  }

  var unitRows = unitsResult.data || [];
  for (i = 0; i < unitRows.length; i++) {
    var urow = unitRows[i];
    var level = levelById[urow.level_id];
    if (!level) {
      continue;
    }
    level.units.push({
      id: urow.id,
      level_id: urow.level_id,
      name: urow.name,
      sort_order: urow.sort_order,
      progress: "",
      activities: VOCAB_ACTIVITY_TEMPLATE
    });
  }

  DATA.levels = levels;
}

function findLevelById(levelId) {
  var i;
  for (i = 0; i < DATA.levels.length; i++) {
    if (DATA.levels[i].id === levelId) {
      return DATA.levels[i];
    }
  }
  return null;
}

function findUnitById(unitId) {
  var l, u;
  for (l = 0; l < DATA.levels.length; l++) {
    for (u = 0; u < DATA.levels[l].units.length; u++) {
      if (DATA.levels[l].units[u].id === unitId) {
        return DATA.levels[l].units[u];
      }
    }
  }
  return null;
}
