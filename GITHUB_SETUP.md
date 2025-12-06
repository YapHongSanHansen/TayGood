# GitHub Setup Instructions

## Quick Start Guide

Follow these steps to upload your Ryt Bank app to GitHub:

### Step 1: Install Git (if not already installed)

**Windows:**
- Download from: https://git-scm.com/download/win
- Run the installer
- Use default settings

**Mac:**
```bash
# If you have Homebrew
brew install git

# Or download from: https://git-scm.com/download/mac
```

**Linux:**
```bash
sudo apt-get install git
```

### Step 2: Open Terminal/Command Prompt

Navigate to your project folder:
```bash
cd "c:\Users\kyexe\Downloads\drive-download-20251206T045202Z-3-001"
```

### Step 3: Initialize Git Repository

```bash
git init
```

### Step 4: Add All Files

```bash
git add .
```

**Note:** The `.gitignore` file will automatically exclude:
- `.env` (your API keys)
- `ryt_bank.db` (database file)
- `__pycache__/` (Python cache)
- Other sensitive/temporary files

### Step 5: Create Your First Commit

```bash
git commit -m "Initial commit: Ryt Bank app with receipt OCR and bill splitting"
```

### Step 6: Create GitHub Repository

1. Go to [GitHub.com](https://github.com)
2. Sign in (or create an account)
3. Click the **"+"** icon in the top right
4. Select **"New repository"**
5. Fill in:
   - **Repository name**: `ryt-bank-app` (or your preferred name)
   - **Description**: "Ryt Bank - Smart Banking App with Receipt OCR and Bill Splitting"
   - **Visibility**: Choose Public or Private
   - **DO NOT** check "Initialize with README" (we already have one)
6. Click **"Create repository"**

### Step 7: Connect Local Repository to GitHub

GitHub will show you commands. Use these:

```bash
git remote add origin https://github.com/YOUR_USERNAME/ryt-bank-app.git
git branch -M main
git push -u origin main
```

Replace `YOUR_USERNAME` with your actual GitHub username.

### Step 8: Verify Upload

1. Refresh your GitHub repository page
2. You should see all your files
3. Make sure `.env` and `ryt_bank.db` are NOT visible (they're in .gitignore)

## Making Updates

After making changes to your code:

```bash
# 1. Check what changed
git status

# 2. Add changed files
git add .

# 3. Commit with a message
git commit -m "Description of your changes"

# 4. Push to GitHub
git push
```

## Important Security Notes

✅ **DO:**
- Commit code files
- Commit README.md
- Commit configuration files (but not .env)

❌ **DON'T:**
- Commit `.env` file (contains API keys)
- Commit database files
- Commit sensitive information

The `.gitignore` file is already configured to protect you!

## Troubleshooting

### "Permission denied" error
- Make sure you're logged into GitHub
- You may need to set up SSH keys or use a personal access token

### "Repository not found" error
- Check that the repository name matches
- Make sure you have permission to push

### Need to update .gitignore
If you accidentally committed sensitive files:
```bash
# Remove from git (but keep local file)
git rm --cached .env

# Commit the removal
git commit -m "Remove sensitive files"

# Push
git push
```

## Next Steps

After uploading to GitHub:
1. Add a description to your repository
2. Add topics/tags (e.g., "hackathon", "banking", "fintech")
3. Consider adding a license
4. Share your repository link with judges!

---

**Your code is now on GitHub! 🎉**
