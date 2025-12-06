// Ryt Bank App - Main JavaScript
const API_BASE_URL = 'http://localhost:8000';

// Global state
let currentUser = null;
let authToken = null;
let friends = [];
let receipts = [];
let transactions = [];
let billSplits = [];
let selectedFriends = [];
let billItems = [];
let currentReceipt = null;
let currentLanguage = 'en';
let itemAssignments = {}; // {itemId: [friendIds]}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    setupEventListeners();
    checkServerConnection();
    updateTranslations(); // Initialize translations
});

// Check server connection on load
async function checkServerConnection() {
    try {
        const response = await fetch(`${API_BASE_URL}/`);
        if (response.ok) {
            console.log('✓ Server is running');
        }
    } catch (error) {
        console.warn('⚠ Server not responding:', error);
        // Show warning if on login/register screen
        const loginScreen = document.getElementById('loginScreen');
        const registerScreen = document.getElementById('registerScreen');
        if (loginScreen.classList.contains('active') || registerScreen.classList.contains('active')) {
            setTimeout(() => {
                if (!document.querySelector('.server-warning')) {
                    const warning = document.createElement('div');
                    warning.className = 'server-warning';
                    warning.style.cssText = 'position: fixed; top: 20px; left: 50%; transform: translateX(-50%); background: #ef4444; color: white; padding: 12px 20px; border-radius: 8px; z-index: 10000; box-shadow: 0 4px 6px rgba(0,0,0,0.1);';
                    warning.innerHTML = '⚠ Server not running! Please start the server (START.bat)';
                    document.body.appendChild(warning);
                    setTimeout(() => warning.remove(), 5000);
                }
            }, 2000);
        }
    }
}

// Check if user is logged in
function checkAuth() {
    const token = localStorage.getItem('authToken');
    const user = localStorage.getItem('currentUser');
    
    if (token && user) {
        authToken = token;
        currentUser = JSON.parse(user);
        showScreen('appScreen');
        loadUserData();
    } else {
        showScreen('loginScreen');
    }
}

// Setup event listeners
function setupEventListeners() {
    // Login form
    document.getElementById('loginForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        await login();
    });
    
    // Register form
    document.getElementById('registerForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        await register();
    });
    
    // Receipt file input
    document.getElementById('receiptFileInput').addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            showReceiptPreview(file);
        }
    });
    
    // Split bill form
    document.getElementById('splitBillForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        await createBillSplit();
    });
}

// Screen management
function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    document.getElementById(screenId).classList.add('active');
}

// Tab management
function showTab(tabId) {
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('bg-white/10');
        const label = item.querySelector('.text-white, .text-slate-400');
        if (label) {
            label.classList.remove('text-white');
            label.classList.add('text-slate-400');
        }
    });
    
    const tabElement = document.getElementById(tabId + 'Tab');
    if (tabElement) {
        tabElement.classList.add('active');
    }
    
    const navItem = document.querySelector(`[onclick="showTab('${tabId}')"]`);
    if (navItem) {
        navItem.classList.add('bg-white/10');
        const label = navItem.querySelector('.text-slate-400');
        if (label) {
            label.classList.remove('text-slate-400');
            label.classList.add('text-white');
        }
    }
    
    // Load data when switching tabs
    if (tabId === 'home') {
        loadTransactions();
    } else if (tabId === 'receipts') {
        loadReceipts();
    } else if (tabId === 'friends') {
        loadFriends();
    }
}

// Authentication
async function login() {
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;
    
    try {
        const formData = new FormData();
        formData.append('username', username);
        formData.append('password', password);
        
        const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (response.ok) {
            authToken = data.access_token;
            currentUser = data.user;
            localStorage.setItem('authToken', authToken);
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            showScreen('appScreen');
            loadUserData();
        } else {
            alert('Login failed: ' + (data.detail || 'Invalid credentials'));
        }
    } catch (error) {
        alert('Error: ' + error.message);
    }
}

async function register() {
    const username = document.getElementById('regUsername').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const password = document.getElementById('regPassword').value;
    const fullName = document.getElementById('regFullName').value.trim();
    
    // Validation
    if (!username || !email || !password || !fullName) {
        alert('Please fill in all fields');
        return;
    }
    
    if (password.length < 6) {
        alert('Password must be at least 6 characters');
        return;
    }
    
    // Show loading state
    const submitBtn = document.querySelector('#registerForm button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Creating Account...';
    submitBtn.disabled = true;
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify({ 
                username, 
                email, 
                password, 
                full_name: fullName 
            })
        });
        
        let data;
        try {
            data = await response.json();
        } catch (e) {
            // If response is not JSON, get text
            const text = await response.text();
            throw new Error(`Server error: ${response.status} - ${text}`);
        }
        
        if (response.ok) {
            alert('Account created successfully! Please login.');
            // Clear form
            document.getElementById('registerForm').reset();
            showScreen('loginScreen');
        } else {
            // Show detailed error
            const errorMsg = data.detail || data.message || JSON.stringify(data);
            alert('Registration failed: ' + errorMsg);
            console.error('Registration error:', data);
        }
    } catch (error) {
        console.error('Registration error:', error);
        if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
            alert('Cannot connect to server. Please make sure the server is running on http://localhost:8000\n\nStart the server by running START.bat');
        } else {
            alert('Error: ' + error.message);
        }
    } finally {
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
    }
}

function logout() {
    localStorage.removeItem('authToken');
    localStorage.removeItem('currentUser');
    authToken = null;
    currentUser = null;
    showScreen('loginScreen');
}

// Load user data
async function loadUserData() {
    if (!authToken) return;
    
    try {
        await Promise.all([
            loadUserInfo(),
            loadReceipts(),
            loadTransactions(),
            loadFriends()
        ]);
    } catch (error) {
        console.error('Error loading data:', error);
    }
}

async function loadUserInfo() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        const data = await response.json();
        
        if (response.ok) {
            currentUser = data;
            document.getElementById('userName').textContent = data.username;
            document.getElementById('userBalance').textContent = data.balance.toFixed(2);
            document.getElementById('profileName').textContent = data.full_name || data.username;
            document.getElementById('profileEmail').textContent = data.email;
            const initials = (data.full_name || data.username).charAt(0).toUpperCase();
            document.getElementById('profileInitials').textContent = initials;
            document.getElementById('headerInitials').textContent = initials;
        }
    } catch (error) {
        console.error('Error loading user info:', error);
    }
}

// Receipts
function uploadReceipt() {
    showModal('receiptUploadModal');
}

function showReceiptPreview(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
        document.getElementById('previewImage').src = e.target.result;
        const preview = document.getElementById('receiptPreview');
        preview.classList.remove('hidden');
        preview.classList.add('block');
    };
    reader.readAsDataURL(file);
}

async function processReceipt() {
    const fileInput = document.getElementById('receiptFileInput');
    const file = fileInput.files[0];
    
    if (!file) {
        alert('Please select an image');
        return;
    }
    
    // Check file size (10MB limit)
    if (file.size > 10 * 1024 * 1024) {
        alert('Image file is too large. Maximum size is 10MB.');
        return;
    }
    
    // Show loading state
    const processBtn = document.querySelector('#receiptUploadModal button:last-of-type');
    const originalText = processBtn ? processBtn.textContent : 'Process Receipt';
    if (processBtn) {
        processBtn.textContent = 'Processing...';
        processBtn.disabled = true;
    }
    
    try {
        const formData = new FormData();
        formData.append('file', file);
        
        const response = await fetch(`${API_BASE_URL}/api/receipts/upload`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${authToken}` },
            body: formData
        });
        
        let data;
        try {
            data = await response.json();
        } catch (e) {
            const text = await response.text();
            throw new Error(`Server error: ${response.status} - ${text}`);
        }
        
        if (response.ok) {
            // Get full receipt details
            const receiptId = data.receipt.id;
            await showReceiptSplitPage(receiptId);
            closeModal('receiptUploadModal');
            // Reset file input
            fileInput.value = '';
            document.getElementById('receiptPreview').classList.add('hidden');
        } else {
            const errorMsg = data.detail || data.message || 'Failed to process receipt';
            alert('Error: ' + errorMsg);
            console.error('Receipt processing error:', data);
        }
    } catch (error) {
        console.error('Receipt processing error:', error);
        if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
            alert('Cannot connect to server. Please make sure the server is running.');
        } else {
            alert('Error: ' + error.message);
        }
    } finally {
        if (processBtn) {
            processBtn.textContent = originalText;
            processBtn.disabled = false;
        }
    }
}

async function loadReceipts() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/receipts`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        const data = await response.json();
        
        if (data.success) {
            receipts = data.receipts;
            displayReceipts();
        }
    } catch (error) {
        console.error('Error loading receipts:', error);
    }
}

function displayReceipts() {
    const container = document.getElementById('receiptsList');
    
    if (receipts.length === 0) {
        container.innerHTML = '<div class="text-center py-16"><div class="text-6xl mb-4">🧾</div><h3 class="text-lg font-semibold text-slate-900 mb-2">No receipts yet</h3><p class="text-sm text-slate-500">Upload your first receipt!</p></div>';
        return;
    }
    
    container.innerHTML = receipts.map(receipt => `
        <div class="bg-white rounded-ryt-lg p-5 shadow-md hover:shadow-lg transition-all cursor-pointer active:scale-[0.98]" onclick="showReceiptDetails(${receipt.id})">
            <div class="flex items-start justify-between mb-3">
                <h4 class="text-base font-semibold text-slate-900 flex-1">${receipt.merchant_name || 'Unknown'}</h4>
                ${receipt.location_lat && receipt.location_lng ? '<span class="text-lg">📍</span>' : ''}
            </div>
            <p class="text-xs text-slate-500 mb-3">${receipt.date || ''} ${receipt.time || ''}</p>
            <div class="text-2xl font-bold bg-gradient-to-r from-ryt-blue to-ryt-purple bg-clip-text text-transparent">RM ${receipt.total.toFixed(2)}</div>
        </div>
    `).join('');
}

// Transactions
async function loadTransactions() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/transactions`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        const data = await response.json();
        
        if (data.success) {
            transactions = data.transactions;
            displayTransactions();
        }
    } catch (error) {
        console.error('Error loading transactions:', error);
    }
}

function displayTransactions() {
    const container = document.getElementById('transactionsList');
    
    if (transactions.length === 0) {
        container.innerHTML = '<div class="text-center py-12"><div class="text-5xl mb-3">📊</div><h3 class="text-base font-semibold text-slate-700">No transactions yet</h3></div>';
        return;
    }
    
    container.innerHTML = transactions.map(t => {
        const isPositive = t.type === 'deposit';
        const icon = t.type === 'deposit' ? '💰' : t.type === 'withdrawal' ? '💸' : '🔄';
        
        return `
            <div class="bg-white rounded-ryt-lg p-4 flex items-center justify-between shadow-md">
                <div class="flex items-center gap-3">
                    <div class="w-12 h-12 rounded-ryt bg-gradient-to-br from-blue-50 to-purple-50 flex items-center justify-center text-2xl">
                        ${icon}
                    </div>
                    <div>
                        <h4 class="text-base font-semibold text-slate-900">${t.description || t.type}</h4>
                        <p class="text-xs text-slate-500">${new Date(t.timestamp).toLocaleDateString()}</p>
                    </div>
                </div>
                <div class="text-base font-bold ${isPositive ? 'text-emerald-600' : 'text-red-600'}">
                    ${isPositive ? '+' : '-'}RM ${Math.abs(t.amount).toFixed(2)}
                </div>
            </div>
        `;
    }).join('');
}

// Friends
async function loadFriends() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/friends`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        const data = await response.json();
        
        if (data.success) {
            friends = data.friends;
            displayFriends();
            displayFriendsChecklist();
        }
    } catch (error) {
        console.error('Error loading friends:', error);
    }
}

function displayFriends() {
    const container = document.getElementById('friendsList');
    
    if (friends.length === 0) {
        container.innerHTML = '<div class="text-center py-16"><div class="text-6xl mb-4">👥</div><h3 class="text-lg font-semibold text-slate-900 mb-2">No friends yet</h3><p class="text-sm text-slate-500">Add friends to split bills!</p></div>';
        return;
    }
    
    container.innerHTML = friends.map(friend => `
        <div class="bg-white rounded-ryt-lg p-4 flex items-center gap-3 shadow-md">
            <div class="w-14 h-14 rounded-full bg-gradient-to-br from-ryt-blue to-ryt-purple text-white flex items-center justify-center font-semibold text-xl shadow-lg">
                ${friend.username.charAt(0).toUpperCase()}
            </div>
            <div class="flex-1">
                <h4 class="text-base font-semibold text-slate-900">${friend.username}</h4>
                <p class="text-xs text-slate-500">${friend.email}</p>
            </div>
        </div>
    `).join('');
}

function displayFriendsChecklist() {
    const container = document.getElementById('friendsChecklist');
    
    if (friends.length === 0) {
        container.innerHTML = '<p style="color: var(--text-light);">Add friends first to split bills</p>';
        return;
    }
    
    container.innerHTML = friends.map(friend => `
        <div class="friend-checkbox">
            <input type="checkbox" id="friend-${friend.id}" value="${friend.id}" onchange="updateSelectedFriends()">
            <label for="friend-${friend.id}">${friend.username}</label>
        </div>
    `).join('');
}

function updateSelectedFriends() {
    selectedFriends = Array.from(document.querySelectorAll('#friendsChecklist input[type="checkbox"]:checked'))
        .map(cb => parseInt(cb.value));
}

function showAddFriend() {
    showModal('addFriendModal');
}

async function addFriend() {
    const username = document.getElementById('friendUsernameInput').value;
    
    if (!username) {
        alert('Please enter a username');
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/friends`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ friend_username: username })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            alert('Friend added!');
            closeModal('addFriendModal');
            document.getElementById('friendUsernameInput').value = '';
            loadFriends();
        } else {
            alert('Error: ' + (data.detail || 'Failed to add friend'));
        }
    } catch (error) {
        alert('Error: ' + error.message);
    }
}

// Payment Requests
let paymentRequests = [];

async function loadPaymentRequests() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/payment-requests`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        const data = await response.json();
        
        if (data.success) {
            paymentRequests = data.payment_requests;
            displayPaymentRequests();
        }
    } catch (error) {
        console.error('Error loading payment requests:', error);
    }
}

function displayPaymentRequests() {
    const container = document.getElementById('paymentRequestsList');
    
    if (paymentRequests.length === 0) {
        container.innerHTML = '<div class="text-center py-16"><div class="text-6xl mb-4">💰</div><h3 class="text-lg font-semibold text-slate-900 mb-2">No payment requests yet</h3><p class="text-sm text-slate-500">Payment requests you send will appear here</p></div>';
        return;
    }
    
    container.innerHTML = paymentRequests.map(request => {
        const statusClass = request.status === 'completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700';
        const statusText = request.status === 'completed' ? 'All Paid' : `${request.paid_count}/${request.total_count} Paid`;
        
        return `
            <div class="bg-white rounded-ryt-lg p-5 shadow-md">
                <div class="flex items-center justify-between mb-4">
                    <h4 class="text-base font-semibold text-slate-900">${request.restaurant_name}</h4>
                    <span class="px-3 py-1 rounded-full text-xs font-medium ${statusClass}">${statusText}</span>
                </div>
                <div class="flex items-center justify-between">
                    <div>
                        <div class="text-sm text-slate-500 mb-1">
                            ${request.participants.map(p => p.username).join(', ')}
                        </div>
                        <div class="text-xs text-slate-400">
                            ${new Date(request.created_at).toLocaleDateString()}
                        </div>
                    </div>
                    <div class="text-xl font-bold bg-gradient-to-r from-ryt-blue to-ryt-purple bg-clip-text text-transparent">RM ${request.total_requested.toFixed(2)}</div>
                </div>
            </div>
        `;
    }).join('');
}

function showPaymentRequests() {
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    document.getElementById('paymentRequestsTab').classList.add('active');
    loadPaymentRequests();
}

// Receipts Map View
let receiptMap = null;
let receiptMapMarker = null;

function initReceiptMap() {
    if (!currentReceipt) return;
    
    const mapElement = document.getElementById('receiptMap');
    if (!mapElement) return;
    
    // Check if Leaflet is available
    if (typeof L === 'undefined') {
        mapElement.innerHTML = `
            <div style="padding: 40px; text-align: center; color: var(--text-light); border-radius: 20px; background: white; box-shadow: var(--shadow);">
                <div style="font-size: 48px; margin-bottom: 16px;">🗺️</div>
                <h3 style="margin: 0 0 8px 0; color: var(--text);">Map Loading...</h3>
                <p style="margin: 0; font-size: 14px;">Please wait while the map loads.</p>
            </div>
        `;
        return;
    }
    
    // Clear existing map
    if (receiptMap) {
        receiptMap.remove();
        receiptMap = null;
        receiptMapMarker = null;
    }
    
    const lat = currentReceipt.location_lat ? parseFloat(currentReceipt.location_lat) : null;
    const lng = currentReceipt.location_lng ? parseFloat(currentReceipt.location_lng) : null;
    
    if (!lat || !lng || isNaN(lat) || isNaN(lng)) {
        mapElement.innerHTML = `
            <div style="padding: 40px; text-align: center; color: var(--text-light); border-radius: 20px; background: white; box-shadow: var(--shadow);">
                <div style="font-size: 48px; margin-bottom: 16px;">📍</div>
                <h3 style="margin: 0 0 8px 0; color: var(--text); font-size: 18px;">Location Not Available</h3>
                <p style="margin: 0; font-size: 14px;">Could not determine location from receipt.</p>
            </div>
        `;
        return;
    }
    
    // Initialize map
    receiptMap = L.map(mapElement, {
        zoomControl: true,
        scrollWheelZoom: true
    }).setView([lat, lng], 15);
    
    // Add OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19
    }).addTo(receiptMap);
    
    // Create custom receipt icon
    const receiptIcon = L.divIcon({
        className: 'receipt-marker',
        html: `
            <div style="
                width: 48px;
                height: 48px;
                background: linear-gradient(135deg, #2563eb 0%, #7c3aed 100%);
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                box-shadow: 0 4px 16px rgba(37, 99, 235, 0.4);
                border: 3px solid white;
                font-size: 24px;
            ">🧾</div>
        `,
        iconSize: [48, 48],
        iconAnchor: [24, 24],
        popupAnchor: [0, -24]
    });
    
    // Add marker
    receiptMapMarker = L.marker([lat, lng], { icon: receiptIcon })
        .addTo(receiptMap);
    
    // Create popup content
    const popupContent = `
        <div style="padding: 12px; min-width: 200px;">
            <h4 style="margin: 0 0 8px 0; font-size: 16px; font-weight: 600; color: #0f172a;">${currentReceipt.merchant_name || 'Unknown'}</h4>
            <p style="margin: 0 0 4px 0; font-size: 12px; color: #64748b;">${currentReceipt.location_address || 'No address'}</p>
            <p style="margin: 8px 0 0 0; font-size: 16px; font-weight: 700; background: linear-gradient(135deg, #2563eb 0%, #7c3aed 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;">RM ${currentReceipt.total ? currentReceipt.total.toFixed(2) : '0.00'}</p>
            ${currentReceipt.date ? `<p style="margin: 4px 0 0 0; font-size: 11px; color: #94a3b8;">${new Date(currentReceipt.date).toLocaleDateString()}</p>` : ''}
        </div>
    `;
    
    receiptMapMarker.bindPopup(popupContent).openPopup();
}

async function geocodeAddress(address) {
    // Simplified - in production, use Google Maps Geocoding API
    return { lat: 0, lng: 0 };
}

// Modals
function showModal(modalId) {
    document.getElementById(modalId).classList.add('active');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

// Utility functions
function showNotifications() {
    alert('Notifications feature coming soon!');
}

function showReceiptDetails(id) {
    showReceiptSplitPage(id);
}

function showTransactions() {
    showTab('home');
}

function showSettings() {
    alert('Settings feature coming soon!');
}

// Receipt Split Page Functions
async function showReceiptSplitPage(receiptId) {
    try {
        // Get full receipt details
        const response = await fetch(`${API_BASE_URL}/api/receipts/${receiptId}`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        const data = await response.json();
        
        if (data.success) {
            currentReceipt = data.receipt;
            displayReceiptSplitPage();
            // Show the receipt split tab
            document.querySelectorAll('.tab-content').forEach(tab => {
                tab.classList.remove('active');
            });
            document.getElementById('receiptSplitTab').classList.add('active');
        }
    } catch (error) {
        console.error('Error loading receipt:', error);
        // Fallback: use receipt from list
        const receipt = receipts.find(r => r.id === receiptId);
        if (receipt) {
            currentReceipt = receipt;
            displayReceiptSplitPage();
            // Show the receipt split tab
            document.querySelectorAll('.tab-content').forEach(tab => {
                tab.classList.remove('active');
            });
            document.getElementById('receiptSplitTab').classList.add('active');
        }
    }
}

function displayReceiptSplitPage() {
    if (!currentReceipt) return;
    
    // Display receipt summary
    document.getElementById('receiptMerchantName').textContent = currentReceipt.merchant_name || 'Unknown Merchant';
    document.getElementById('receiptDate').textContent = `${currentReceipt.date || ''} ${currentReceipt.time || ''}`;
    
    const subtotal = currentReceipt.subtotal || (currentReceipt.total - (currentReceipt.tax || 0));
    const tax = currentReceipt.tax || 0;
    const total = currentReceipt.total;
    const taxPercent = subtotal > 0 ? ((tax / subtotal) * 100).toFixed(1) : 0;
    
    document.getElementById('receiptSubtotal').textContent = `$${subtotal.toFixed(2)}`;
    document.getElementById('receiptTax').textContent = `$${tax.toFixed(2)}`;
    document.getElementById('receiptTaxPercent').textContent = `(${taxPercent}%)`;
    document.getElementById('receiptTotal').textContent = `$${total.toFixed(2)}`;
    
    // Display location map if address exists
    const mapContainer = document.getElementById('receiptMapContainer');
    const addressElement = document.getElementById('receiptAddress');
    
    if (currentReceipt.location_address || (currentReceipt.location_lat && currentReceipt.location_lng)) {
        mapContainer.style.display = 'block';
        if (currentReceipt.location_address) {
            addressElement.textContent = currentReceipt.location_address;
        } else {
            addressElement.textContent = 'Location available';
        }
        // Initialize map after a short delay to ensure element is visible
        setTimeout(() => {
            initReceiptMap();
        }, 200);
    } else {
        mapContainer.style.display = 'none';
    }
    
    // Display items with assignment
    displayItemsForAssignment();
    
    // Initialize item assignments
    itemAssignments = {};
    if (currentReceipt.items) {
        currentReceipt.items.forEach((item, index) => {
            itemAssignments[index] = [];
        });
    }
}

function displayItemsForAssignment() {
    const container = document.getElementById('itemsAssignmentList');
    
    if (!currentReceipt.items || currentReceipt.items.length === 0) {
        container.innerHTML = '<div class="text-center py-8 text-slate-500">No items found in receipt</div>';
        return;
    }
    
    container.innerHTML = currentReceipt.items.map((item, index) => {
        const quantity = item.quantity || 1;
        const price = item.price || (item.total || 0);
        const total = item.total || price;
        const assignedFriends = itemAssignments[index] || [];
        
        return `
            <div class="bg-white rounded-ryt-lg p-5 shadow-md">
                <div class="flex items-start justify-between mb-4">
                    <div class="flex-1">
                        <h4 class="text-base font-semibold text-slate-900 mb-1">${item.name || 'Unknown Item'}</h4>
                        ${quantity > 1 ? `<span class="text-xs text-slate-500">Qty: ${quantity}</span>` : ''}
                    </div>
                    <div>
                        <span class="text-lg font-bold bg-gradient-to-r from-ryt-blue to-ryt-purple bg-clip-text text-transparent">RM ${total.toFixed(2)}</span>
                    </div>
                </div>
                <div>
                    <p class="text-sm text-slate-500 mb-3" data-i18n="assignFriends">Assign friends to this item:</p>
                    <div class="flex flex-wrap gap-2">
                        ${friends.map(friend => {
                            const isAssigned = assignedFriends.includes(friend.id);
                            return `
                                <button class="px-4 py-2 rounded-ryt text-sm font-medium transition-all active:scale-95 ${isAssigned ? 'bg-gradient-to-r from-ryt-blue to-ryt-purple text-white shadow-md' : 'bg-slate-100 text-slate-700 border-2 border-slate-200'}" 
                                        onclick="toggleFriendAssignment(${index}, ${friend.id})">
                                    ${friend.username}
                                    ${isAssigned ? '<span class="ml-2 text-xs" onclick="event.stopPropagation(); toggleFriendAssignment(' + index + ', ' + friend.id + ')">×</span>' : ''}
                                </button>
                            `;
                        }).join('')}
                        ${friends.length === 0 ? '<p class="text-sm text-slate-500">Add friends first to split bills</p>' : ''}
                    </div>
                </div>
            </div>
        `;
    }).join('');
    
    updateSplitSummary();
}

function toggleFriendAssignment(itemIndex, friendId) {
    if (!itemAssignments[itemIndex]) {
        itemAssignments[itemIndex] = [];
    }
    
    const index = itemAssignments[itemIndex].indexOf(friendId);
    if (index > -1) {
        itemAssignments[itemIndex].splice(index, 1);
    } else {
        itemAssignments[itemIndex].push(friendId);
    }
    
    displayItemsForAssignment();
}

function updateSplitSummary() {
    if (!currentReceipt || !currentReceipt.items) return;
    
    // Calculate amounts per person
    const personAmounts = {};
    personAmounts[currentUser.id] = { name: currentUser.username, amount: 0, items: [] };
    
    currentReceipt.items.forEach((item, index) => {
        const assigned = itemAssignments[index] || [];
        const itemPrice = item.total || item.price || 0;
        
        if (assigned.length === 0) {
            // No one assigned, owner pays
            personAmounts[currentUser.id].amount += itemPrice;
            personAmounts[currentUser.id].items.push(item.name);
        } else {
            // Split among assigned people (including owner if in list)
            const allAssigned = assigned.includes(currentUser.id) ? assigned : [...assigned, currentUser.id];
            const perPerson = itemPrice / allAssigned.length;
            
            allAssigned.forEach(friendId => {
                if (!personAmounts[friendId]) {
                    const friend = friends.find(f => f.id === friendId);
                    personAmounts[friendId] = {
                        name: friend ? friend.username : 'Unknown',
                        amount: 0,
                        items: []
                    };
                }
                personAmounts[friendId].amount += perPerson;
                personAmounts[friendId].items.push(item.name);
            });
        }
    });
    
    // Display summary
    const summaryContainer = document.getElementById('splitSummaryList');
    const summaryCard = document.getElementById('splitSummary');
    
    const summaryHTML = Object.values(personAmounts)
        .filter(p => p.amount > 0)
        .map(person => `
            <div class="bg-slate-50 rounded-ryt p-4 flex items-center justify-between">
                <div>
                    <div class="font-semibold text-slate-900">${person.name}</div>
                    <div class="text-xs text-slate-500 mt-1">${person.items.join(', ')}</div>
                </div>
                <div class="text-xl font-bold bg-gradient-to-r from-ryt-blue to-ryt-purple bg-clip-text text-transparent">RM ${person.amount.toFixed(2)}</div>
            </div>
        `).join('');
    
    summaryContainer.innerHTML = summaryHTML;
    summaryCard.style.display = Object.keys(personAmounts).length > 0 ? 'block' : 'none';
}

async function requestPayments() {
    if (!currentReceipt) return;
    
    // Create bill split data
    const items = currentReceipt.items.map((item, index) => {
        const assigned = itemAssignments[index] || [];
        const allAssigned = assigned.includes(currentUser.id) ? assigned : [...assigned, currentUser.id];
        
        return {
            name: item.name,
            price: item.total || item.price || 0,
            shared_by: allAssigned
        };
    });
    
    const allParticipants = new Set();
    Object.values(itemAssignments).forEach(assigned => {
        assigned.forEach(id => allParticipants.add(id));
    });
    
    try {
        const response = await fetch(`${API_BASE_URL}/api/bill-split`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                restaurant_name: currentReceipt.merchant_name || 'Restaurant',
                location_address: currentReceipt.location_address || '',
                location_lat: currentReceipt.location_lat || 0,
                location_lng: currentReceipt.location_lng || 0,
                items: items,
                participants: Array.from(allParticipants).filter(id => id !== currentUser.id)
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            // Send payment requests
            const requestsSent = await sendPaymentRequests(data.bill_split.id, data.bill_split.participants);
            if (requestsSent) {
                alert(getTranslation('paymentRequestsSent'));
            } else {
                alert('Bill split created, but there was an issue sending payment requests.');
            }
            goBackToReceipts();
            loadReceipts();
        } else {
            alert('Error: ' + (data.detail || 'Failed to create bill split'));
        }
    } catch (error) {
        alert('Error: ' + error.message);
    }
}

async function sendPaymentRequests(billSplitId, participants) {
    try {
        const response = await fetch(`${API_BASE_URL}/api/bill-split/${billSplitId}/request-payment`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            }
        });
        
        const data = await response.json();
        
        if (response.ok) {
            console.log('Payment requests sent:', data);
            return true;
        } else {
            console.error('Error sending payment requests:', data);
            return false;
        }
    } catch (error) {
        console.error('Error sending payment requests:', error);
        return false;
    }
}

function goBackToReceipts() {
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    document.getElementById('receiptsTab').classList.add('active');
    currentReceipt = null;
    itemAssignments = {};
    loadReceipts();
}

// Multi-language Support
const translations = {
    en: {
        myReceipts: 'My Receipts',
        splitBill: 'Split Bill',
        merchant: 'Merchant',
        date: 'Date',
        subtotal: 'Subtotal',
        tax: 'Tax',
        total: 'Total',
        assignItems: 'Assign Items to Friends',
        assignFriends: 'Assign friends to this item:',
        splitSummary: 'Split Summary',
        requestPayment: 'Request Payment',
        paymentRequestsSent: 'Payment requests sent successfully!',
        location: 'Location',
        home: 'Home',
        receipts: 'Receipts',
        friends: 'Friends',
        profile: 'Profile',
        paymentRequests: 'Payment Requests',
        requests: 'Requests',
        allTransactions: 'All Transactions',
        settings: 'Settings',
        logout: 'Logout'
    },
    zh: {
        myReceipts: '我的收据',
        splitBill: '分摊账单',
        merchant: '商家',
        date: '日期',
        subtotal: '小计',
        tax: '税费',
        total: '总计',
        assignItems: '将项目分配给朋友',
        assignFriends: '将朋友分配给此项目：',
        splitSummary: '分摊摘要',
        requestPayment: '请求付款',
        paymentRequestsSent: '付款请求已成功发送！',
        list: '列表',
        map: '地图',
        home: '首页',
        receipts: '收据',
        friends: '朋友',
        profile: '个人资料',
        paymentRequests: '付款请求',
        requests: '请求',
        allTransactions: '所有交易',
        settings: '设置',
        logout: '登出'
    },
    ms: {
        myReceipts: 'Resit Saya',
        splitBill: 'Bahagi Bil',
        merchant: 'Peniaga',
        date: 'Tarikh',
        subtotal: 'Jumlah Kecil',
        tax: 'Cukai',
        total: 'Jumlah',
        assignItems: 'Tugaskan Item kepada Rakan',
        assignFriends: 'Tugaskan rakan kepada item ini:',
        splitSummary: 'Ringkasan Bahagian',
        requestPayment: 'Minta Bayaran',
        paymentRequestsSent: 'Permintaan bayaran berjaya dihantar!',
        list: 'Senarai',
        map: 'Peta',
        home: 'Utama',
        receipts: 'Resit',
        friends: 'Rakan',
        profile: 'Profil',
        paymentRequests: 'Permintaan Bayaran',
        requests: 'Permintaan',
        allTransactions: 'Semua Transaksi',
        settings: 'Tetapan',
        logout: 'Log Keluar'
    }
};

function setLanguage(lang) {
    currentLanguage = lang;
    document.querySelectorAll('.lang-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    updateTranslations();
}

function updateTranslations() {
    document.querySelectorAll('[data-i18n]').forEach(element => {
        const key = element.getAttribute('data-i18n');
        if (translations[currentLanguage] && translations[currentLanguage][key]) {
            element.textContent = translations[currentLanguage][key];
        }
    });
}

function getTranslation(key) {
    return translations[currentLanguage] && translations[currentLanguage][key] 
        ? translations[currentLanguage][key] 
        : translations.en[key] || key;
}
