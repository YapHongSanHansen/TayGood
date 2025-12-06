# Troubleshooting Sign Up Issues

## Common Issues and Solutions

### 1. "Cannot connect to server" Error

**Problem:** The backend server is not running.

**Solution:**
1. Make sure you've started the server:
   - Double-click `START.bat` (Windows)
   - Or run: `python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload`
2. Check that you see: `INFO: Uvicorn running on http://127.0.0.1:8000`
3. Keep the server window open while using the app

### 2. "Email already registered" or "Username already taken"

**Problem:** You're trying to register with credentials that already exist.

**Solution:**
- Use a different email address
- Use a different username
- Or delete the database file (`ryt_bank.db`) to start fresh

### 3. "Password must be at least 6 characters"

**Problem:** Your password is too short.

**Solution:**
- Use a password with at least 6 characters

### 4. "Invalid email address"

**Problem:** The email format is incorrect.

**Solution:**
- Make sure the email includes "@" and a domain (e.g., user@example.com)

### 5. Database Errors

**Problem:** Database file is corrupted or locked.

**Solution:**
1. Stop the server
2. Delete `ryt_bank.db` file
3. Restart the server (database will be recreated automatically)

### 6. CORS Errors

**Problem:** Browser blocking requests due to CORS.

**Solution:**
- Make sure you're opening `app.html` from the file system (file://) or
- Use a local web server
- The backend already has CORS enabled, so this shouldn't be an issue

## Testing the Server

1. **Check if server is running:**
   - Open browser and go to: http://localhost:8000
   - You should see: `{"message":"Ryt Bank API","status":"running"}`

2. **Check health endpoint:**
   - Go to: http://localhost:8000/api/health
   - Should show database connection status

## Debug Steps

1. **Open Browser Console (F12)**
   - Look for any error messages
   - Check the Network tab to see if requests are being sent

2. **Check Server Logs**
   - Look at the server window for error messages
   - Any Python errors will be shown there

3. **Verify Dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Check .env File**
   - Make sure `.env` exists (even if empty is okay for basic features)
   - Format: `OPENAI_API_KEY=your_key_here`

## Still Having Issues?

1. Check the browser console (F12) for detailed error messages
2. Check the server window for backend errors
3. Make sure all fields are filled in the registration form
4. Try a different browser
5. Clear browser cache and try again
