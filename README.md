# 🛒 Costco Splitter

A web app for splitting Costco receipts between multiple people. Upload a PDF receipt, assign items to people, and instantly see what everyone owes — with tax prorated by taxable items.

---

## Features

- **PDF receipt parsing** — drop in your Costco receipt PDF and items are auto-extracted with prices, discounts, and tax codes
- **Product images** — searches for product images via Serper.dev so you can visually identify items
- **Smart tax proration** — tax is split proportionally based on each person's taxable items (not total spend)
- **Item assignment** — tap names to assign each item to one or more people
- **Custom split** — split a single item unevenly (e.g. 70% / 30%) via the edit modal
- **Edit & delete items** — fix any parsing mistakes inline
- **Multiple receipts** — add items from a second receipt into the same session
- **Download summary** — save a PNG screenshot of the results
- **Copy to clipboard** — copy the split summary as text for iMessage / group chat
- **QR code sharing** — share a link to the results via QR code
- **Mark as paid** — track who has paid back
- **Session history** — recent sessions saved locally so you can revisit them
- **3D animated UI** — glassmorphism cards, 3D page flip transitions, floating particles, shooting stars, animated blobs

---

## Tech Stack

| Layer | Tech |
|---|---|
| Frontend | React 18 + TypeScript + Vite |
| Styling | Tailwind CSS v4 |
| Backend | Spring Boot 3.3 (Java) |
| Database | MongoDB |
| PDF parsing | Apache PDFBox 3.0 |
| Image search | Serper.dev API |
| Screenshot | html2canvas |
| QR code | qrcode.react |

---

## Project Structure

```
costcoExpense/
├── backend/                  # Spring Boot API
│   ├── src/main/java/com/costco/expense/
│   │   ├── controller/       # REST endpoints
│   │   ├── model/            # Session, Item, ParseResult
│   │   ├── repository/       # MongoDB repos
│   │   └── service/          # Business logic + PDF parsing + image search
│   └── .env                  # API keys (see setup)
└── frontend/                 # React app
    └── src/
        ├── api.ts            # API client
        ├── App.tsx           # Page transitions + layout
        └── pages/
            ├── SetupPage.tsx    # Step 1 — add people
            ├── ReceiptPage.tsx  # Step 2 — upload PDF
            ├── ItemsPage.tsx    # Step 3 — review & assign items
            └── ResultsPage.tsx  # Step 4 — split results
```

---

## Setup

### Prerequisites

- Java 17+
- Node.js 18+
- MongoDB running locally on `mongodb://localhost:27017`
- [Serper.dev](https://serper.dev) API key (free tier available)

### Backend

```bash
cd backend

# Create .env file
echo "SERPER_API_KEY=your_key_here" > .env

# Build and run
mvn package -DskipTests
java -jar target/expense-0.0.1-SNAPSHOT.jar
```

Backend runs on `http://localhost:8080`

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on `http://localhost:5173`

---

## API Endpoints

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/sessions` | Create a new session with people |
| `GET` | `/api/sessions/:id` | Get session details |
| `POST` | `/api/sessions/:id/items` | Add an item |
| `PUT` | `/api/sessions/:id/items/:index` | Update an item (edit/custom split) |
| `DELETE` | `/api/sessions/:id/items/:index` | Delete an item |
| `PATCH` | `/api/sessions/:id/tax` | Set the tax amount |
| `GET` | `/api/sessions/:id/calculate` | Calculate per-person totals |
| `POST` | `/api/receipt/parse` | Parse a Costco receipt PDF |
| `POST` | `/api/receipt/search/batch` | Batch image search for item names |

---

## How It Works

1. **People** — enter names of everyone splitting the bill
2. **Receipt** — upload your Costco receipt PDF (from the Costco app → Orders → Download PDF)
3. **Items** — review parsed items, fix any mistakes, assign owners, add missing items
4. **Results** — see what each person owes, download or share the summary

### Tax calculation

Tax is prorated by taxable spend per person:

```
person_tax = (person_taxable_spend / total_taxable_spend) × total_tax
person_total = person_item_spend + person_tax
```

### Discount handling

Costco receipts show discounts as separate lines (e.g. `4.00-`). The parser applies them to the preceding item automatically.

### CRV deposits

CRV bottle deposits (`EE/XXXXXX 5.25`) are parsed and added to the correct item.

---

## Receipt Tips

- Get the PDF from the **Costco app** → Orders → select order → Download
- The parser handles: item numbers (4–9 digits), discounts, tax codes (Y/N/A/E/F), CRV deposits, and bag fees
- Items with tax code `Y` or `A` are marked taxable and included in tax proration
