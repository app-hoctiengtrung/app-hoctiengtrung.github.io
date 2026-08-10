async function loadVocabForUnit(unitId) {
  var result = await supabaseClient
    .from("game_vocab")
    .select("*")
    .eq("unit_id", unitId)
    .order("sort_order", { ascending: true });

  var rows = result.data || [];
  return rows.map(function (row) {
    return {
      id: row.id,
      zh: row.word_zh,
      pinyin: row.pinyin,
      vi: row.meaning_vi,
      emoji: row.emoji,
      imageUrl: row.image_url,
      audioZhUrl: row.audio_zh_url,
      audioViUrl: row.audio_vi_url
    };
  });
}
