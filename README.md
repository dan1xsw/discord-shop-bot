# 🛒 Discord Shop Bot

A complete Discord shop bot — **one `/setup` command builds the whole server**: roles, categories, channels, and permissions.

## ✨ What it does

### `/setup` builds everything in seconds
- **5 roles** with proper hierarchy: 👑 Shop Owner → 🛠️ Staff → 💎 VIP Customer → 🛒 Customer → 👋 Member
- **5 categories**: Information, Shop, Orders, Support, Staff Only
- **13 channels** with correct read/write/visibility permissions
- **Welcome content** pre-filled in rules, FAQ, announcements, products, and ticket channels

### Shop commands
| Command | Who can use | What it does |
|---|---|---|
| `/setup` | Admins | Build the entire server structure |
| `/shop` | Everyone | Browse all products (VIP items hidden from non-VIPs) |
| `/buy product-id:<id>` | Everyone | Purchase a product — logs to staff, decrements stock, optionally grants a role |
| `/addproduct ...` | Staff | Add a new product to the shop |
| `/removeproduct id:<id>` | Staff | Remove a product |

---

## 🚀 Quick start

### 1. Create your Discord application
1. Go to https://discord.com/developers/applications
2. Click **New Application** → name it whatever
3. Sidebar → **Bot** → **Reset Token** → copy the token (keep secret!)
4. **Privileged Gateway Intents**: enable **Server Members Intent** and **Message Content Intent**
5. Sidebar → **OAuth2 → URL Generator**:
   - Scopes: `bot`, `applications.commands`
   - Bot permissions: `Administrator` (easiest) or pick: Manage Channels, Manage Roles, Send Messages, View Channels, Manage Messages
6. Copy the generated URL, open it, and invite the bot to your server
7. **Important:** in Server Settings → Roles, drag the bot's role to the top of the list

### 2. Install the bot
```bash
# Requires Node.js 18 or higher
node --version

# Install dependencies
npm install
```

### 3. Configure
```bash
cp .env.example .env
```
Then edit `.env`:
- `DISCORD_TOKEN` — the bot token from step 1
- `CLIENT_ID` — the Application ID (same page in the developer portal)
- `GUILD_ID` — your server ID (right-click your server in Discord with Developer Mode on → Copy Server ID)

### 4. Register slash commands and start the bot
```bash
node deploy-commands.js   # registers /setup, /shop, /buy, etc.
node index.js             # starts the bot
```

### 5. Run setup in Discord
In your server, type `/setup` and the bot will build everything.

---

## 🛍️ Adding products

After setup, staff can add products like this:

```
/addproduct id:vip-month name:VIP Membership (1 month) description:Get access to VIP channels and exclusive products price:9.99 stock:-1 emoji:💎 currency:USD reward-role:💎 VIP Customer
```

The `reward-role` field is powerful — set it to `💎 VIP Customer` and buyers are automatically promoted to VIP on purchase. Use `-1` for unlimited stock.

---

## 🧩 Project layout

```
discord-shop-bot/
├── index.js              # Bot entry point
├── deploy-commands.js    # Slash command registration
├── package.json
├── .env.example
├── commands/
│   ├── setup.js          # ⭐ The big one — builds the whole server
│   ├── shop.js           # Browse products
│   ├── buy.js            # Purchase
│   ├── addproduct.js     # Staff: add product
│   └── removeproduct.js  # Staff: remove product
├── lib/
│   └── store.js          # JSON product storage
└── data/
    └── products.json     # Product database (auto-created)
```

---

## 🔧 Customizing

- **Edit roles/channels:** open `commands/setup.js` — the `rolesToCreate` and `structure` arrays at the top are easy to modify.
- **Edit welcome messages:** scroll to Step 4 in `setup.js` and adjust the embeds.
- **Switch from in-bot currency to real money:** the `/buy` command currently just records orders. To integrate Stripe/PayPal, wire up a webhook in `buy.js` before the stock decrement.
- **Persistent database:** the JSON file works for small shops. For production, replace `lib/store.js` with a real database (SQLite, Postgres, MongoDB).

---

## 🐛 Troubleshooting

| Problem | Fix |
|---|---|
| `Missing Permissions` during `/setup` | Drag the bot's role to the top of the role list in Server Settings |
| Slash commands don't appear | Run `node deploy-commands.js` again; make sure `CLIENT_ID` and `GUILD_ID` are correct in `.env` |
| `DISCORD_TOKEN missing` | Copy `.env.example` to `.env` and fill in your token |
| Bot doesn't come online | Check that you enabled the privileged intents in the developer portal |
| `/setup` runs but creates duplicates | The script skips channels/roles that already exist by name — rename or delete the duplicates manually |

---

## 📜 License

MIT — use it however you like. Have fun building your shop! 🚀
