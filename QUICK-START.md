# Quick Start - Release in 5 Minutes

## Option 2: CLI Automated Release ⚡

### Prerequisites (One-time setup)

1. **Install GitHub CLI:**
   ```bash
   winget install --id GitHub.cli
   ```

2. **Login:**
   ```bash
   gh auth login
   ```
   Choose: GitHub.com → HTTPS → Login with browser

### Release (Every time)

**One command does everything:**

```bash
cd packages/printer-service
release-cli.bat
```

**That's it!** ✅

The script automatically:
- Builds the .exe
- Creates GitHub repo
- Pushes code
- Creates release
- Updates download URLs

### Your Download URL

After the script completes, your URL will be:
```
https://github.com/YOUR_USERNAME/tabeza-printer-service/releases/latest/download/tabeza-printer-service.exe
```

### Test It

1. Start app: `pnpm dev:staff`
2. Go to printer setup page
3. Click download button
4. Install and verify

### Commit Changes

```bash
git add .
git commit -m "Update printer service URLs"
git push
```

---

## Manual Steps (If Automated Fails)

### 1. Build
```bash
pnpm build:printer-service
```

### 2. Create Repo
```bash
gh repo create tabeza-printer-service --public
```

### 3. Push Code
```bash
cd packages/printer-service
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/tabeza-printer-service.git
git push -u origin main
```

### 4. Create Release
```bash
gh release create v1.0.0 \
  dist/tabeza-printer-service.exe \
  dist/install.bat \
  dist/README.txt \
  --title "Tabeza Printer Service v1.0.0"
```

### 5. Update URLs
```bash
cd ../..
node packages/printer-service/update-download-urls.js YOUR_USERNAME
```

---

## Troubleshooting

**"gh: command not found"**
→ Install GitHub CLI: `winget install --id GitHub.cli`

**"Not logged in"**
→ Run: `gh auth login`

**"Build failed"**
→ Run: `cd packages/printer-service && pnpm install`

**"Repository exists"**
→ That's fine! Script will skip creation

---

## Full Documentation

- **CLI Guide:** `CLI-RELEASE-GUIDE.md`
- **Detailed Steps:** `QUICK-RELEASE-GUIDE.md`
- **Checklist:** `RELEASE-CHECKLIST.md`
- **Overview:** `PRINTER-SERVICE-RELEASE-SUMMARY.md`

---

**Time to release:** ~2 minutes ⚡
**Difficulty:** Easy 🟢
**Automation:** Full ✅
