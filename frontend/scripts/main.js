import ApiService from "../services/api-service.js"; 

const itemList = document.getElementById("itemList"); 
const addItemBtn = document.getElementById("addItemBtn"); 
const modal = document.getElementById("itemModal"); 
const closeModalBtn = document.getElementById("closeModalBtn"); 
const itemForm = document.getElementById("itemForm"); 
const modalTitle = document.getElementById("modalTitle"); 
const emailModal = document.getElementById("emailModal"); 
const emailForm = document.getElementById("emailForm"); 
const emailNotificationBtn = document.getElementById("emailNotificationBtn"); 
const closeEmailModalBtn = document.getElementById("closeEmailModalBtn");
const toast = document.getElementById("toast");

// Profile Modal Elements
const userProfileBtn = document.getElementById("userProfileBtn");
const profileModal = document.getElementById("profileModal");
const closeProfileModalBtn = document.getElementById("closeProfileModalBtn");
const closeProfileIcon = document.querySelector(".close-profile-modal");
const profileForm = document.getElementById("profileForm");
const headerUserName = document.getElementById("headerUserName");
const profileAvatarImg = document.getElementById("profileAvatarImg");

let editItemName = null; 

// Load items when page loads 
document.addEventListener("DOMContentLoaded", () => { 
  loadUserProfile();
  loadItems(); 
  loadStats(); 
  loadCategories(); 
}); 

// --- User Profile Persistence ---
function loadUserProfile() {
  const profile = JSON.parse(localStorage.getItem("adminProfile")) || {
    name: "Admin User",
    email: "admin@homeinventory.com",
    role: "System Administrator"
  };

  document.getElementById("profileName").value = profile.name;
  document.getElementById("profileEmail").value = profile.email;
  document.getElementById("profileRole").value = profile.role;

  headerUserName.textContent = `Welcome, ${profile.name}`;
  profileAvatarImg.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.name)}&background=random&size=100`;
}

profileForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const profile = {
    name: document.getElementById("profileName").value.trim(),
    email: document.getElementById("profileEmail").value.trim(),
    role: document.getElementById("profileRole").value.trim(),
  };
  localStorage.setItem("adminProfile", JSON.stringify(profile));
  loadUserProfile();
  profileModal.style.display = "none";
  showToast("Profile updated successfully!", "success");
});

// Load statistics 
async function loadStats() { 
  try { 
    const items = await ApiService.get("/inventory/"); 
    const itemsData = items.data || []; 
    
    // Update total items 
    document.getElementById("totalItems").textContent = itemsData.length; 
    
    // Count high value items (status = 'high') 
    const highItems = itemsData.filter(item => item.item_status?.toLowerCase() === 'high'); 
    document.getElementById("highValueItems").textContent = highItems.length; 
    
    // Load users count 
    const users = await ApiService.get("/users/"); 
    document.getElementById("totalUsers").textContent = users.length || 0; 
    
  } catch (error) { 
    console.error("Error loading stats:", error); 
  } 
} 

// Load categories for filter 
async function loadCategories() { 
  try { 
    const categories = await ApiService.get("/categories/"); 
    const categoryFilter = document.getElementById("categoryFilter"); 
    
    if (categories && categories.length) { 
      categories.forEach(cat => { 
        const option = document.createElement("option"); 
        option.value = cat.cat_name; 
        option.textContent = cat.cat_name; 
        categoryFilter.appendChild(option); 
      }); 
    } 
  } catch (error) { 
    console.error("Error loading categories:", error); 
  } 
} 

// Listeners for filters
document.getElementById("categoryFilter").addEventListener("change", loadItems);
document.getElementById("statusFilter").addEventListener("change", loadItems);
document.getElementById("searchInput").addEventListener("input", debounce(loadItems, 300));

function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// Load inventory items with filters 
async function loadItems() { 
  try { 
    const response = await ApiService.get("/inventory/"); 
    const items = response.data || []; 
    
    // Apply filters 
    const categoryFilter = document.getElementById("categoryFilter").value; 
    const statusFilter = document.getElementById("statusFilter").value; 
    const searchTerm = document.getElementById("searchInput").value.toLowerCase(); 
    
    let filteredItems = items; 
    
    if (categoryFilter) { 
      filteredItems = filteredItems.filter(item => item.cat_name === categoryFilter); 
    } 
    
    if (statusFilter) { 
      filteredItems = filteredItems.filter(item => item.item_status?.toLowerCase() === statusFilter.toLowerCase()); 
    } 
    
    if (searchTerm) { 
      filteredItems = filteredItems.filter(item => 
        item.item_name.toLowerCase().includes(searchTerm) || 
        (item.comment && item.comment.toLowerCase().includes(searchTerm)) 
      ); 
    } 
    
    renderItems(filteredItems); 
  } catch (error) { 
    console.error("Error fetching items:", error); 
    itemList.innerHTML = `<p class="error-text">Failed to load items.</p>`; 
  } 
} 

// Render items 
function renderItems(items = []) { 
  if (!items.length) { 
    itemList.innerHTML = ` 
      <div class="empty-state"> 
        <i class="fa-solid fa-box-open"></i> 
        <p>No items found. Add your first item!</p> 
      </div> 
    `; 
    return; 
  } 

  itemList.innerHTML = items 
    .map( 
      (item) => {
        // Create a simple prompt using Pollinations AI for dynamic generation
        const imagePrompt = encodeURIComponent(item.item_name + " realistic high quality");
        const imageUrl = `https://image.pollinations.ai/prompt/${imagePrompt}?width=400&height=300`;
        
        return ` 
        <div class="item-card"> 
          <img src="${imageUrl}" alt="${escapeHtml(item.item_name)}" class="item-image" loading="lazy" onerror="this.src='https://placehold.co/400x300?text=${encodeURIComponent(item.item_name)}'"/>
          <div class="item-info"> 
            <h3>${escapeHtml(item.item_name)}</h3> 
            <div class="item-detail"> 
              <i class="fa-solid fa-tag"></i> 
              <span>${escapeHtml(item.cat_name)}</span> 
            </div> 
            <div class="item-detail"> 
              <i class="fa-solid fa-location-dot"></i> 
              <span>${escapeHtml(item.room_name || 'Not specified')}</span> 
            </div> 
            <div class="item-detail"> 
              <i class="fa-solid fa-user"></i> 
              <span>${escapeHtml(item.username || '—')}</span> 
            </div> 
            <div class="item-detail"> 
              <i class="fa-solid fa-comment"></i> 
              <span>${escapeHtml(item.comment || '—')}</span> 
            </div> 
            <span class="status-badge status-${item.item_status?.toLowerCase()}"> 
              ${getStatusIcon(item.item_status)} ${escapeHtml(item.item_status)} 
            </span> 
          </div> 
          <div class="item-actions"> 
            <button class="btn-delete" data-name="${escapeAttr(item.item_name)}"> 
              <i class="fa-solid fa-trash"></i> Delete 
            </button> 
          </div> 
        </div> 
      ` 
      }
    ) 
    .join(""); 

  // Add delete listeners 
  document.querySelectorAll(".btn-delete").forEach((btn) => { 
    btn.addEventListener("click", async (e) => { 
      const itemName = e.currentTarget.dataset.name; 
      const confirmed = await customConfirm(`Delete item "${itemName}"?`); 
      if (confirmed) { 
        await deleteItem(itemName); 
      } 
    }); 
  }); 
} 

function getStatusIcon(status) { 
  switch(status?.toLowerCase()) { 
    case 'high': return '🟢'; 
    case 'medium': return '🟡'; 
    case 'low': return '🔴'; 
    default: return '📦'; 
  } 
} 

// Add/Edit Item Modal
addItemBtn.addEventListener("click", () => openModal());
closeModalBtn.addEventListener("click", () => closeModal());
if (document.querySelector(".close-modal")) {
  document.querySelector(".close-modal").addEventListener("click", () => closeModal());
}

function openModal() {
  modal.style.display = "flex";
  modalTitle.innerHTML = '<i class="fa-solid fa-plus-circle"></i> Add New Item';
  itemForm.reset();
}

function closeModal() {
  modal.style.display = "none";
  editItemName = null;
}

// Save new item
itemForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const itemData = {
    item_name: document.getElementById("item_name").value.trim(),
    cat_name: document.getElementById("cat_name").value.trim(),
    room_name: document.getElementById("room_name").value.trim(),
    item_status: document.getElementById("item_status").value,
    comment: document.getElementById("comment").value.trim(),
    username: document.getElementById("username").value.trim(),
  };

  try {
    await ApiService.post("/inventory/", itemData);
    showToast("Item saved successfully!", "success");
    closeModal();
    loadItems();
    loadStats();
  } catch (error) {
    console.error("Error saving item:", error);
    showToast("Error saving item: " + error.message, "error");
  }
});

// Delete item
async function deleteItem(itemName) {
  try {
    await ApiService.delete(`/inventory/${encodeURIComponent(itemName)}`);
    showToast("Item deleted successfully!", "success");
    loadItems();
    loadStats();
  } catch (error) {
    console.error("Error deleting item:", error);
    showToast("Failed to delete item.", "error");
  }
}

// Email Modal
emailNotificationBtn.addEventListener("click", () => {
  emailModal.style.display = "flex";
  emailForm.reset();
});

closeEmailModalBtn.addEventListener("click", () => {
  emailModal.style.display = "none";
});

if (document.querySelector(".close-email-modal")) {
  document.querySelector(".close-email-modal").addEventListener("click", () => {
    emailModal.style.display = "none";
  });
}

// Profile Modal
userProfileBtn.addEventListener("click", () => {
  profileModal.style.display = "flex";
});

closeProfileModalBtn.addEventListener("click", () => {
  profileModal.style.display = "none";
});

if (closeProfileIcon) {
  closeProfileIcon.addEventListener("click", () => {
    profileModal.style.display = "none";
  });
}

emailForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("recipientEmail").value;
  const reportType = document.getElementById("reportType").value;
  const message = document.getElementById("emailMessage").value;
  
  await sendEmailReport(email, reportType, message);
});

// Click outside modal closes it
window.onclick = function (event) {
  if (event.target === modal) closeModal();
  if (event.target === emailModal) emailModal.style.display = "none";
  if (event.target === profileModal) profileModal.style.display = "none";
};

function generateReportHTML(reportData) {
  if (reportData.type === "Summary Statistics") {
    return `
      <ul>
        <li>Total Items: ${reportData.totalItems}</li>
        <li>High Value Items: ${reportData.highValueItems}</li>
        <li>Low Status Items: ${reportData.lowStatusItems}</li>
        <li>Categories: ${reportData.categories}</li>
      </ul>
    `;
  }
  
  if (!reportData.items || reportData.items.length === 0) {
    return `<p>No items to report.</p>`;
  }

  return `
    <table style="width: 100%; border-collapse: collapse;">
      <thead>
        <tr style="background: #f4f4f4;">
          <th style="padding: 8px; border: 1px solid #ddd;">Item Name</th>
          <th style="padding: 8px; border: 1px solid #ddd;">Category</th>
          <th style="padding: 8px; border: 1px solid #ddd;">Status</th>
        </tr>
      </thead>
      <tbody>
        ${reportData.items.map(item => `
          <tr>
            <td style="padding: 8px; border: 1px solid #ddd;">${escapeHtml(item.item_name)}</td>
            <td style="padding: 8px; border: 1px solid #ddd;">${escapeHtml(item.cat_name)}</td>
            <td style="padding: 8px; border: 1px solid #ddd;" class="status-${item.item_status?.toLowerCase()}">${escapeHtml(item.item_status)}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

// Email Notification Function 
async function sendEmailReport(email, reportType, message) { 
  try { 
    // First, gather the report data based on type 
    let reportData = {}; 
    let subject = "Home Inventory Report"; 
    
    switch(reportType) { 
      case 'full': 
        const allItems = await ApiService.get("/inventory/"); 
        reportData = { 
          type: "Full Inventory Report", 
          items: allItems.data || [], 
          totalCount: allItems.data?.length || 0, 
          generatedAt: new Date().toISOString() 
        }; 
        subject = "Complete Home Inventory Report"; 
        break; 
        
      case 'summary': 
        const items = await ApiService.get("/inventory/"); 
        const itemsData = items.data || []; 
        const highItems = itemsData.filter(i => i.item_status?.toLowerCase() === 'high'); 
        const lowItems = itemsData.filter(i => i.item_status?.toLowerCase() === 'low'); 
        
        reportData = { 
          type: "Summary Statistics", 
          totalItems: itemsData.length, 
          highValueItems: highItems.length, 
          lowStatusItems: lowItems.length, 
          categories: [...new Set(itemsData.map(i => i.cat_name))].length, 
          generatedAt: new Date().toISOString() 
        }; 
        subject = "Inventory Summary Report"; 
        break; 
        
      case 'low-stock': 
        const allInv = await ApiService.get("/inventory/"); 
        const lowStatus = (allInv.data || []).filter(i => i.item_status?.toLowerCase() === 'low'); 
        reportData = { 
          type: "Low Status Items", 
          items: lowStatus, 
          count: lowStatus.length, 
          generatedAt: new Date().toISOString() 
        }; 
        subject = "Low Status Items Report"; 
        break; 
        
      case 'recent': 
        const inventory = await ApiService.get("/inventory/"); 
        const recentItems = (inventory.data || []) 
          .sort((a, b) => new Date(b.last_updated_at) - new Date(a.last_updated_at)) 
          .slice(0, 10); 
        reportData = { 
          type: "Recently Updated Items", 
          items: recentItems, 
          generatedAt: new Date().toISOString() 
        }; 
        subject = "Recent Inventory Updates"; 
        break; 
    } 
    
    // Create email content 
    const emailContent = ` 
      <html> 
        <head> 
          <style> 
            body { font-family: Arial, sans-serif; line-height: 1.6; } 
            .container { max-width: 600px; margin: 0 auto; padding: 20px; } 
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; text-align: center; } 
            .content { padding: 20px; } 
            .item { border-bottom: 1px solid #eee; padding: 10px 0; } 
            .footer { background: #f4f4f4; padding: 10px; text-align: center; font-size: 12px; } 
            .status-high { color: #10b981; } 
            .status-low { color: #ef4444; } 
          </style> 
        </head> 
        <body> 
          <div class="container"> 
            <div class="header"> 
              <h2>🏠 Home Inventory Manager</h2> 
              <p>${reportData.type}</p> 
            </div> 
            <div class="content"> 
              ${message ? `<p><strong>Personal Note:</strong> ${message}</p><br/>` : ''} 
              ${generateReportHTML(reportData)} 
            </div>
            <div class="footer">
              <p>Generated at ${new Date(reportData.generatedAt).toLocaleString()}</p>
            </div>
          </div>
        </body>
      </html>
    `;

    console.log(`Sending email to: ${email}`);
    console.log(`Subject: ${subject}`);
    console.log(`Content:\n${emailContent}`);

    // Mock API call delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    emailModal.style.display = "none";
    showToast(`Report successfully sent to ${email}`, "success");
  } catch (error) {
    console.error("Error sending email:", error);
    showToast("Failed to send report. Try again later.", "error");
  }
}

// Show Toast
function showToast(message, type = "success") {
  toast.innerHTML = `<i class="fa-solid fa-${type === 'success' ? 'check-circle' : 'circle-exclamation'}"></i> ${message}`;
  toast.className = `toast show ${type}`;
  
  setTimeout(() => {
    toast.className = "toast";
  }, 3000);
}

// Safe HTML output
function escapeHtml(str = "") {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function escapeAttr(str = "") {
  return String(str).replaceAll('"', "&quot;");
}

// Custom confirmation popup (non-blocking)
function customConfirm(message) {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    overlay.className = "confirm-overlay";

    const box = document.createElement("div");
    box.className = "confirm-box";
    box.innerHTML = `
      <p>${message}</p>
      <div class="confirm-buttons">
        <button id="confirm-yes" class="btn btn-danger">Yes</button>
        <button id="confirm-no" class="btn btn-secondary">No</button>
      </div>
    `;

    // Add styles for confirm box if not already present
    Object.assign(overlay.style, {
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0,0,0,0.5)', display: 'flex',
      alignItems: 'center', justifyContent: 'center', zIndex: 9999
    });
    
    Object.assign(box.style, {
      background: 'white', padding: '2rem', borderRadius: '8px',
      textAlign: 'center', boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
    });

    overlay.appendChild(box);
    document.body.appendChild(overlay);

    const yes = box.querySelector("#confirm-yes");
    const no = box.querySelector("#confirm-no");

    yes.onclick = () => {
      document.body.removeChild(overlay);
      resolve(true);
    };
    no.onclick = () => {
      document.body.removeChild(overlay);
      resolve(false);
    };
  });
}