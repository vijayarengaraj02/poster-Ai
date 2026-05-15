// ============================================================
//  supabase.js — Supabase Configuration & Helper Functions
// ============================================================
//
//  HOW TO SETUP SUPABASE:
//  1. Go to https://supabase.com and create a free account
//  2. Create a new project
//  3. Go to Project Settings > API
//  4. Copy your "Project URL" and "anon public" key below
//  5. Go to Storage > Create a bucket named "poster-files" (make it Public)
//  6. Go to Table Editor > Create table "extractions" with columns:
//       - id (int8, primary key, auto-increment)
//       - created_at (timestamptz, default: now())
//       - file_name (text)
//       - original_url (text)
//       - extracted_text (text)
//       - image_url (text, nullable)
//  7. In SQL Editor, run:
//       CREATE POLICY "Allow public insert" ON extractions FOR INSERT WITH CHECK (true);
//       CREATE POLICY "Allow public select" ON extractions FOR SELECT USING (true);
// ============================================================

const SUPABASE_URL = 'https://YOUR_PROJECT_ID.supabase.co';   // 🔁 Replace this
const SUPABASE_ANON_KEY = 'YOUR_ANON_PUBLIC_KEY';              // 🔁 Replace this

const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ---- Storage: Upload file to Supabase bucket ----
async function uploadFileToSupabase(file) {
  const ext = file.name.split('.').pop();
  const uniqueName = `posters/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

  const { data, error } = await supabase.storage
    .from('poster-files')
    .upload(uniqueName, file, { cacheControl: '3600', upsert: false });

  if (error) throw new Error('Upload failed: ' + error.message);

  const { data: urlData } = supabase.storage
    .from('poster-files')
    .getPublicUrl(uniqueName);

  return urlData.publicUrl;
}

// ---- DB: Save extraction result ----
async function saveExtractionToDB({ fileName, originalUrl, extractedText, imageUrl }) {
  const { data, error } = await supabase
    .from('extractions')
    .insert([{ file_name: fileName, original_url: originalUrl, extracted_text: extractedText, image_url: imageUrl || null }])
    .select()
    .single();

  if (error) throw new Error('DB save failed: ' + error.message);
  return data;
}

// ---- DB: Fetch history ----
async function fetchHistory() {
  const { data, error } = await supabase
    .from('extractions')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(20);

  if (error) throw new Error('Fetch failed: ' + error.message);
  return data;
}

// ---- DB: Delete extraction ----
async function deleteExtraction(id) {
  const { error } = await supabase
    .from('extractions')
    .delete()
    .eq('id', id);

  if (error) throw new Error('Delete failed: ' + error.message);
}
