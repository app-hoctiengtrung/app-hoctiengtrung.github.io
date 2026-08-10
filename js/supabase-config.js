// Project Supabase riêng cho app tiếng Trung (KHÔNG dùng chung với app tiếng Anh / tiếng Hàn)
var SUPABASE_URL = "https://btqnixbtmxaczqleyppm.supabase.co";
var SUPABASE_ANON_KEY = "sb_publishable_2wAmHjovm2c1kbKSKGpgbg_lJVFzTiD";

// URL của Edge Function "generate-audio" sau khi deploy (Dashboard > Edge Functions)
var GENERATE_AUDIO_URL = SUPABASE_URL + "/functions/v1/generate-audio";

// URL của Edge Function "translate-text" sau khi deploy
var TRANSLATE_TEXT_URL = SUPABASE_URL + "/functions/v1/translate-text";

var supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
