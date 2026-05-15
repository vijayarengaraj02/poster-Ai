# 🪄 PosterSplit — Poster Text & Image Extractor

Upload a poster → Get **text** and **images** extracted separately using Claude AI + Supabase.

---

## 📁 Project Structure

```
poster-extractor/
├── index.html       → Main webpage (UI)
├── style.css        → All styles
├── app.js           → App logic + Claude AI API calls
├── supabase.js      → Supabase config + DB/Storage helpers
└── README.md        → This file
```

---

## ⚙️ Setup Instructions

### Step 1: Claude API Key

1. Go to https://console.anthropic.com
2. Create an API key
3. Open `app.js` and replace:
   ```js
   const CLAUDE_API_KEY = 'YOUR_CLAUDE_API_KEY_HERE';
   ```

> ⚠️ **Production warning**: Never expose API keys in frontend code.  
> For production, create a simple backend proxy (Node.js/Express or Supabase Edge Function).

---

### Step 2: Supabase Setup

1. Go to https://supabase.com → Create account → New Project

2. **Get your keys**: Project Settings → API  
   Copy "Project URL" and "anon public" key

3. Open `supabase.js` and replace:
   ```js
   const SUPABASE_URL = 'https://YOUR_PROJECT_ID.supabase.co';
   const SUPABASE_ANON_KEY = 'YOUR_ANON_PUBLIC_KEY';
   ```

4. **Create Storage Bucket**:
   - Go to Storage → New Bucket → Name: `poster-files` → Make it **Public**

5. **Create Database Table**:
   - Go to Table Editor → New Table → Name: `extractions`
   - Add these columns:

   | Column | Type | Default | Notes |
   |--------|------|---------|-------|
   | id | int8 | auto-increment | Primary Key |
   | created_at | timestamptz | now() | |
   | file_name | text | | |
   | original_url | text | | |
   | extracted_text | text | | |
   | image_url | text | nullable | |

6. **Set Row Level Security policies** (SQL Editor):
   ```sql
   -- Allow anyone to insert
   CREATE POLICY "Allow public insert" ON extractions 
   FOR INSERT WITH CHECK (true);

   -- Allow anyone to read
   CREATE POLICY "Allow public select" ON extractions 
   FOR SELECT USING (true);

   -- Allow anyone to delete
   CREATE POLICY "Allow public delete" ON extractions 
   FOR DELETE USING (true);
   ```

---

### Step 3: Run the Website

**Option A: Simple (no server needed)**
- Just open `index.html` in your browser directly!

**Option B: Local dev server**
```bash
npx serve .
# or
python3 -m http.server 3000
```
Then visit `http://localhost:3000`

**Option C: Deploy**
- Upload all 4 files to Netlify / Vercel / GitHub Pages
- It works as a static site!

---

## 🚀 How It Works

```
User uploads poster
       ↓
File is previewed in browser
       ↓
Click "Extract Now"
       ↓
Image uploaded to Supabase Storage (gets a public URL)
       ↓
Image sent to Claude AI (as base64)
       ↓
Claude extracts: TEXT + IMAGE DESCRIPTIONS
       ↓
Results displayed on page
       ↓
User clicks "Save to History" → Saved in Supabase DB
       ↓
History section shows all past extractions
```

---

## 🎨 Features

- ✅ Drag & drop or browse file upload
- ✅ Real-time image preview
- ✅ AI-powered text extraction (Claude Vision)
- ✅ Visual element description
- ✅ Copy text to clipboard
- ✅ Download extracted text as .txt
- ✅ Download image
- ✅ Save results to Supabase
- ✅ View extraction history
- ✅ Delete history items
- ✅ Dark mode UI
- ✅ Toast notifications
- ✅ Mobile responsive

---

## 🛠 Tech Stack

| Part | Technology |
|------|-----------|
| Frontend | HTML, CSS, JavaScript (Vanilla) |
| AI Extraction | Claude AI (claude-opus-4-5 with Vision) |
| Database | Supabase (PostgreSQL) |
| File Storage | Supabase Storage |
| Fonts | Google Fonts (Syne + DM Sans) |

---

## 💡 Production Tips

1. **Backend proxy** for API key safety:
   Create a Supabase Edge Function to call Claude API:
   ```
   supabase functions new extract-poster
   ```

2. **Authentication**: Add Supabase Auth so each user sees only their history

3. **Rate limiting**: Add usage limits per user

4. **PDF support**: Use a PDF-to-image library before sending to Claude

---

Built with ❤️ using Claude AI + Supabase
