# Razorpay Payment Demo & SDK Inspector

Interactive Razorpay payment demo using the official **`razorpay`** Node.js SDK and **`checkout.js`**, supporting both **Standard Gateway** and **Magic Checkout (1-Click)** flows. Built to run locally or deploy directly to **Vercel**.

## Features
- **Standard Gateway & Magic Checkout (1-Click)**: Toggle between standard Checkout and Magic Checkout (`line_items`, `line_items_total`, `customer_details.shipping_address`, `one_click_checkout: true`).
- **Full Official SDK Flow**:
  - `rzp.orders.create()`
  - `validatePaymentVerification()` (HMAC-SHA256 signature verification)
  - `rzp.payments.fetch()`
  - `rzp.payments.refund()` (full or partial) & `rzp.payments.capture()`
- **Response Inspector**: Inspect raw JSON across tabs (**Checkout Response**, **SDK Order**, **SDK Verify**, **SDK Fetch**, **Refund / Capture**, and **SDK Snippet**).
- **Session Transaction Log**: View past test runs and export logs as **JSON** or **CSV**.
- **Checkout Customization**: Customize Merchant Name, Description, Theme Color, Payment Method Filter, Logo URL, and `readonly` prefilled contact details.
- **Responsive Design**: Mobile-friendly layout.

---

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create a `.env` file from `.env.example` and add your Razorpay **Test Mode** credentials:
   ```env
   RAZORPAY_KEY_ID=rzp_test_your_key_id
   RAZORPAY_KEY_SECRET=your_test_key_secret
   ```
3. Start the server:
   ```bash
   npm start
   ```
4. Open **http://127.0.0.1:3456** in your browser.

---

## Deploy to Vercel

1. Import this repository in **Vercel**.
2. Add the following **Environment Variables** in **Project Settings → Environment Variables**:
   - `RAZORPAY_KEY_ID` (`rzp_test_...`)
   - `RAZORPAY_KEY_SECRET` (your test key secret)
3. Deploy — Vercel serves `public/` at `/` and maps `api/*.js` automatically.

---

## API Endpoints

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/create-order` | `POST` | Creates a Razorpay order via `rzp.orders.create()` (supports Magic Checkout `line_items`) |
| `/api/verify-payment` | `POST` | Verifies `razorpay_signature` via `validatePaymentVerification()` and fetches payment details |
| `/api/fetch-payment` | `POST` | Fetches payment details via `rzp.payments.fetch()` |
| `/api/refund-payment` | `POST` | Issues a full or partial refund via `rzp.payments.refund()` |
| `/api/capture-payment` | `POST` | Captures an authorized payment via `rzp.payments.capture()` |
| `/api/shipping-info` | `POST` | Magic Checkout Shipping & COD serviceability webhook (`serviceable`, `cod`, `cod_fee`) |
| `/api/config` | `GET` | Reports whether server `.env` credentials are configured |
| `/api/health` | `GET` | Health check endpoint |

---

## Razorpay Test Mode Details

Inside the Razorpay Test Checkout popup, you can test with:
- **UPI**: `success@razorpay` (success) or `failure@razorpay` (failure)
- **Test Card**: `4111 1111 1111 1111` (any future expiry, any 3-digit CVV)
