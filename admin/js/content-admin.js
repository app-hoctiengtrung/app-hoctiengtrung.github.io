var VOCAB_AUDIO_BUCKET = "vocab-audio";
var VOCAB_AUDIO_PUBLIC_PREFIX = "/storage/v1/object/public/" + VOCAB_AUDIO_BUCKET + "/";

async function isAudioUrlStillReferenced(url) {
  var checks = await Promise.all([
    supabaseClient.from("game_vocab").select("id", { count: "exact", head: true }).eq("audio_zh_url", url),
    supabaseClient.from("game_vocab").select("id", { count: "exact", head: true }).eq("audio_vi_url", url)
  ]);
  return checks.some(function (r) { return (r.count || 0) > 0; });
}

async function deleteAudioFileForUrl(url) {
  if (!url) {
    return;
  }
  var idx = url.indexOf(VOCAB_AUDIO_PUBLIC_PREFIX);
  if (idx === -1) {
    return;
  }
  var stillReferenced = await isAudioUrlStillReferenced(url);
  if (stillReferenced) {
    return;
  }
  var path = url.slice(idx + VOCAB_AUDIO_PUBLIC_PREFIX.length);
  await supabaseClient.storage.from(VOCAB_AUDIO_BUCKET).remove([path]);
}

function makeTd(text) {
  var td = document.createElement("td");
  td.textContent = text || "";
  return td;
}

function makeAudioTd(url) {
  var td = document.createElement("td");
  if (url) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "admin-audio-play-btn";
    btn.textContent = "▶ Nghe";
    btn.addEventListener("click", function () {
      new Audio(url).play();
    });
    td.appendChild(btn);
  } else {
    td.textContent = "—";
  }
  return td;
}

async function loadVocabTable() {
  var unitId = document.getElementById("unitSelect").value;
  var wrap = document.getElementById("vocabTableWrap");
  wrap.textContent = "Đang tải...";

  var result = await supabaseClient
    .from("game_vocab")
    .select("*")
    .eq("unit_id", unitId)
    .order("sort_order", { ascending: true });

  if (result.error) {
    wrap.textContent = "Lỗi tải dữ liệu: " + result.error.message;
    return;
  }

  renderVocabTable(result.data);
}

var currentVocabRows = [];
var editingVocabId = null;

function renderVocabTable(rows) {
  currentVocabRows = rows;
  var wrap = document.getElementById("vocabTableWrap");
  wrap.innerHTML = "";

  if (!rows.length) {
    var empty = document.createElement("div");
    empty.className = "admin-status";
    empty.textContent = "Bài này chưa có từ vựng nào.";
    wrap.appendChild(empty);
    return;
  }

  var deleteAllBtn = document.createElement("button");
  deleteAllBtn.className = "admin-btn-danger";
  deleteAllBtn.type = "button";
  deleteAllBtn.textContent = "Xóa tất cả từ vựng";
  deleteAllBtn.addEventListener("click", handleDeleteAllVocab);
  wrap.appendChild(deleteAllBtn);

  var table = document.createElement("table");
  table.className = "admin-table";

  var thead = document.createElement("thead");
  var headRow = document.createElement("tr");
  var headers = ["Từ (Hán)", "Pinyin", "Nghĩa (VI)", "Audio Trung", "Audio Việt", ""];
  var i;
  for (i = 0; i < headers.length; i++) {
    var th = document.createElement("th");
    th.textContent = headers[i];
    headRow.appendChild(th);
  }
  thead.appendChild(headRow);
  table.appendChild(thead);

  var tbody = document.createElement("tbody");
  for (i = 0; i < rows.length; i++) {
    tbody.appendChild(buildVocabRow(rows[i]));
  }
  table.appendChild(tbody);

  wrap.appendChild(table);
}

async function handleDeleteAllVocab() {
  var unitId = document.getElementById("unitSelect").value;
  if (!window.confirm("Xóa toàn bộ " + currentVocabRows.length + " từ vựng trong bài này? Không thể khôi phục.")) {
    return;
  }
  var rows = currentVocabRows;
  var result = await supabaseClient.from("game_vocab").delete().eq("unit_id", unitId);
  if (result.error) {
    window.alert("Lỗi xóa: " + result.error.message);
    return;
  }
  await Promise.all(rows.map(function (row) {
    return Promise.all([deleteAudioFileForUrl(row.audio_zh_url), deleteAudioFileForUrl(row.audio_vi_url)]);
  }));
  loadVocabTable();
}

function makeInputTd(value) {
  var td = document.createElement("td");
  var input = document.createElement("input");
  input.type = "text";
  input.value = value || "";
  input.className = "admin-inline-input";
  td.appendChild(input);
  td.inputEl = input;
  return td;
}

function buildVocabRow(row) {
  if (editingVocabId === row.id) {
    return buildVocabEditRow(row);
  }

  var tr = document.createElement("tr");
  tr.appendChild(makeTd(row.word_zh));
  tr.appendChild(makeTd(row.pinyin));
  tr.appendChild(makeTd(row.meaning_vi));
  tr.appendChild(makeAudioTd(row.audio_zh_url));
  tr.appendChild(makeAudioTd(row.audio_vi_url));

  var actionsTd = document.createElement("td");
  var editBtn = document.createElement("button");
  editBtn.className = "admin-btn-secondary";
  editBtn.type = "button";
  editBtn.textContent = "Sửa";
  editBtn.addEventListener("click", function () {
    editingVocabId = row.id;
    renderVocabTable(currentVocabRows);
  });
  actionsTd.appendChild(editBtn);

  var delBtn = document.createElement("button");
  delBtn.className = "admin-btn-danger";
  delBtn.type = "button";
  delBtn.textContent = "Xóa";
  delBtn.addEventListener("click", function () {
    deleteVocab(row);
  });
  actionsTd.appendChild(delBtn);
  tr.appendChild(actionsTd);

  return tr;
}

function buildVocabEditRow(row) {
  var tr = document.createElement("tr");
  tr.className = "editing-row";

  var wordTd = makeInputTd(row.word_zh);
  var pinyinTd = makeInputTd(row.pinyin);
  var meaningTd = makeInputTd(row.meaning_vi);

  tr.appendChild(wordTd);
  tr.appendChild(pinyinTd);
  tr.appendChild(meaningTd);
  tr.appendChild(makeAudioTd(row.audio_zh_url));
  tr.appendChild(makeAudioTd(row.audio_vi_url));

  var actionsTd = document.createElement("td");

  var saveBtn = document.createElement("button");
  saveBtn.className = "admin-btn-primary";
  saveBtn.type = "button";
  saveBtn.textContent = "Lưu";

  var cancelBtn = document.createElement("button");
  cancelBtn.className = "admin-btn-danger";
  cancelBtn.type = "button";
  cancelBtn.textContent = "Hủy";
  cancelBtn.addEventListener("click", function () {
    editingVocabId = null;
    renderVocabTable(currentVocabRows);
  });

  saveBtn.addEventListener("click", async function () {
    var newWordZh = wordTd.inputEl.value.trim();
    var newPinyin = pinyinTd.inputEl.value.trim();
    var newMeaningVi = meaningTd.inputEl.value.trim();

    if (!newWordZh || !newMeaningVi) {
      window.alert("Chữ Hán và Nghĩa tiếng Việt không được để trống");
      return;
    }

    saveBtn.disabled = true;
    cancelBtn.disabled = true;

    var wordChanged = newWordZh !== row.word_zh;
    var meaningChanged = newMeaningVi !== row.meaning_vi;
    var updatePayload = {
      word_zh: newWordZh,
      pinyin: newPinyin,
      meaning_vi: newMeaningVi
    };

    if (wordChanged || meaningChanged) {
      saveBtn.textContent = "Đang tạo âm thanh...";
      var noop = function () {};
      if (wordChanged) {
        updatePayload.audio_zh_url = await generateAudio(newWordZh, "zh-CN", row.unit_id + "/" + row.id + "_zh.mp3", noop);
      }
      if (meaningChanged) {
        updatePayload.audio_vi_url = await generateAudio(newMeaningVi, "vi", row.unit_id + "/" + row.id + "_vi.mp3", noop);
      }
    } else {
      saveBtn.textContent = "Đang lưu...";
    }

    var result = await supabaseClient.from("game_vocab").update(updatePayload).eq("id", row.id);

    if (result.error) {
      window.alert("Lỗi lưu: " + result.error.message);
      saveBtn.disabled = false;
      cancelBtn.disabled = false;
      saveBtn.textContent = "Lưu";
      return;
    }

    editingVocabId = null;
    loadVocabTable();
  });

  actionsTd.appendChild(saveBtn);
  actionsTd.appendChild(cancelBtn);
  tr.appendChild(actionsTd);

  return tr;
}

async function deleteVocab(row) {
  if (!window.confirm("Xóa từ này?")) {
    return;
  }
  var result = await supabaseClient.from("game_vocab").delete().eq("id", row.id);
  if (result.error) {
    window.alert("Lỗi xóa: " + result.error.message);
    return;
  }
  await Promise.all([deleteAudioFileForUrl(row.audio_zh_url), deleteAudioFileForUrl(row.audio_vi_url)]);
  loadVocabTable();
}

async function generateAudio(text, lang, path, statusSetter) {
  try {
    var resp = await fetch(GENERATE_AUDIO_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + SUPABASE_ANON_KEY
      },
      body: JSON.stringify({ text: text, lang: lang, path: path })
    });
    var data = await resp.json();
    if (!resp.ok || data.error) {
      statusSetter("Lỗi tạo âm thanh (" + lang + "): " + (data.error || resp.status));
      return null;
    }
    return data.url;
  } catch (err) {
    statusSetter("Lỗi kết nối tới generate-audio: " + err);
    return null;
  }
}

async function translateToVietnamese(text, statusSetter) {
  try {
    var resp = await fetch(TRANSLATE_TEXT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + SUPABASE_ANON_KEY
      },
      body: JSON.stringify({ text: text })
    });
    var data = await resp.json();
    if (!resp.ok || data.error) {
      statusSetter("Lỗi dịch \"" + text + "\": " + (data.error || resp.status));
      return "";
    }
    return data.translation || "";
  } catch (err) {
    statusSetter("Lỗi kết nối dịch thuật: " + err);
    return "";
  }
}

function sleep(ms) {
  return new Promise(function (resolve) {
    setTimeout(resolve, ms);
  });
}

function setBulkStatus(text) {
  document.getElementById("bulkStatus").textContent = text;
}

function parseBulkLine(line) {
  if (line.indexOf("|") !== -1) {
    var parts = line.split("|");
    return {
      word_zh: (parts[0] || "").trim(),
      pinyin: (parts[1] || "").trim(),
      meaning_vi: (parts[2] || "").trim()
    };
  }
  return {
    word_zh: line.trim(),
    pinyin: "",
    meaning_vi: ""
  };
}

function parseBulkText(text) {
  var lines = text.split("\n");
  var items = [];
  var i;
  for (i = 0; i < lines.length; i++) {
    var raw = lines[i].trim();
    if (raw) {
      items.push(parseBulkLine(raw));
    }
  }
  return items;
}

var bulkAddInProgress = false;

async function handleBulkAdd(e) {
  e.preventDefault();

  if (bulkAddInProgress) {
    return;
  }

  var unitId = document.getElementById("unitSelect").value;
  var text = document.getElementById("bulkTextarea").value;
  var items = parseBulkText(text);

  if (!items.length) {
    window.alert("Chưa dán dữ liệu nào.");
    return;
  }

  var validItems = items.filter(function (it) { return !!it.word_zh; });

  var submitBtn = document.querySelector("#bulkAddForm button[type=submit]");
  bulkAddInProgress = true;
  if (submitBtn) {
    submitBtn.disabled = true;
  }

  try {
    var existingWordsResult = await supabaseClient.from("game_vocab").select("id, word_zh").eq("unit_id", unitId);
    var existingWordSet = {};
    (existingWordsResult.data || []).forEach(function (row) {
      existingWordSet[row.word_zh.trim().toLowerCase()] = true;
    });
    var nextSortOrder = (existingWordsResult.data || []).length;

    var successCount = 0;
    var duplicateSkipped = [];
    var i;
    for (i = 0; i < validItems.length; i++) {
      var item = validItems[i];
      var dedupeKey = item.word_zh.trim().toLowerCase();
      if (existingWordSet[dedupeKey]) {
        duplicateSkipped.push(item.word_zh);
        continue;
      }
      existingWordSet[dedupeKey] = true;

      setBulkStatus("Đang xử lý " + (i + 1) + "/" + validItems.length + ": " + item.word_zh + "...");

      if (!item.meaning_vi) {
        item.meaning_vi = await translateToVietnamese(item.word_zh, setBulkStatus);
      }

      var insertResult = await supabaseClient
        .from("game_vocab")
        .insert({
          unit_id: unitId,
          sort_order: nextSortOrder + i,
          word_zh: item.word_zh,
          pinyin: item.pinyin,
          meaning_vi: item.meaning_vi
        })
        .select()
        .single();

      if (insertResult.error) {
        setBulkStatus("Lỗi lưu \"" + item.word_zh + "\": " + insertResult.error.message);
        continue;
      }

      var row = insertResult.data;

      var audioZhUrl = await generateAudio(item.word_zh, "zh-CN", unitId + "/" + row.id + "_zh.mp3", setBulkStatus);
      var audioViUrl = await generateAudio(item.meaning_vi, "vi", unitId + "/" + row.id + "_vi.mp3", setBulkStatus);

      await supabaseClient
        .from("game_vocab")
        .update({ audio_zh_url: audioZhUrl, audio_vi_url: audioViUrl })
        .eq("id", row.id);

      successCount++;
      loadVocabTable();
      await sleep(800);
    }

    var summary = "Xong! Đã thêm " + successCount + "/" + validItems.length + " từ.";
    if (duplicateSkipped.length) {
      summary += " Bỏ qua " + duplicateSkipped.length + " từ đã có sẵn trong bài: " + duplicateSkipped.join(", ") + ".";
    }
    setBulkStatus(summary);

    document.getElementById("bulkTextarea").value = "";
    loadVocabTable();
  } finally {
    bulkAddInProgress = false;
    if (submitBtn) {
      submitBtn.disabled = false;
    }
  }
}
