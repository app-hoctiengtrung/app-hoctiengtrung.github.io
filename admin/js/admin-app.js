document.addEventListener("DOMContentLoaded", async function () {
  await loadCurriculumData();
  initCurriculumManage();

  document.getElementById("unitSelect").addEventListener("change", loadVocabTable);
  document.getElementById("bulkAddForm").addEventListener("submit", handleBulkAdd);
});
