# ✦ LUXE RESALE — Second-Hand Luxury Finder

> Find Luxury. Pay Less.  
> A full-stack AI-powered platform for discovering pre-owned designer pieces.

---

## 🌍 Live Demo

🔗 https://secondhandluxury.onrender.com/

Experience the application live and explore AI-powered luxury resale searches using real eBay listings.

---

## 🖼️ Preview

Dark editorial luxury aesthetic · Black & Gold · Cormorant Garamond typography  
Desktop grid layout · Mobile responsive · Wishlist · AI query enhancement

---

## ✨ Features

- **AI Query Enhancement** — Gemini extracts brand, category, and price range from natural language
- **Real eBay Listings** — Live results via eBay Browse API
- **Wishlist** — Save items locally with one click
- **Filters** — Filter by brand, condition, sort by price
- **Responsive** — Desktop + mobile friendly
- **Luxury UI** — Dark gold editorial design

---

## 🛠 Tech Stack

| Layer    | Tech                     |
|----------|--------------------------|
| Frontend | HTML5, CSS3, Vanilla JS  |
| Backend  | Python Flask             |
| AI       | Google Gemini API        |
| Products | eBay Browse API          |

---

## 🚀 Setup

### 1. Clone & install

```bash
git clone https://github.com/yourname/luxe-resale
cd luxe-resale
pip install -r requirements.txt
```

### 2. Get API keys

**Gemini API:**
1. Go to https://aistudio.google.com/app/apikey
2. Create a new API key

**eBay API:**
1. Go to https://developer.ebay.com/my/keys
2. Create a production app
3. Note your App ID (Client ID) and Client Secret

### 3. Configure environment

```bash
cp .env.example .env
# Edit .env and fill in your keys:
#   GEMINI_API_KEY=...
#   EBAY_APP_ID=...
#   EBAY_CLIENT_SECRET=...
```

### 4. Run

```bash
flask run
# or
python app.py
```

Open http://localhost:5000

---

## 📁 Project Structure

```
second-hand-luxury-finder/
├── app.py                 # Flask backend + API integrations
├── requirements.txt
├── .env.example
├── templates/
│   └── index.html         # Main page
└── static/
    ├── css/style.css      # Luxury styling
    └── js/script.js       # Search, filters, wishlist
```

---

## 🌐 Deployment

### Render (recommended)

1. Push to GitHub
2. Create a new Web Service on [render.com](https://render.com)
3. Set environment variables in Render dashboard
4. Build command: `pip install -r requirements.txt`
5. Start command: `gunicorn app:app`

### Railway

1. Connect GitHub repo at [railway.app](https://railway.app)
2. Add env vars in Variables tab
3. Auto-deploys on push

---

## 🔮 Future Scope

- [ ] Multi-platform (Vestiaire, Depop, Vinted)
- [ ] Price history charts
- [ ] Authentication + cloud wishlist
- [ ] Mobile app (React Native)
- [ ] Price drop alerts

---

## 📝 License

MIT
