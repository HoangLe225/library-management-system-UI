// users.js (Module 3 - Quản lý User)

// Lấy thông tin người dùng từ localStorage (đã được cập nhật trong login.js)
const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
const authString = localStorage.getItem('basicAuthToken');
const userRoles = currentUser.roles || [];

const API_BASE_URL = 'http://localhost:8080/api/v1';
const apiUrl = `${API_BASE_URL}/users`;

// --------------------------------------------------------
// --- HÀM HỖ TRỢ: Giao tiếp với DOM (Phải được gọi sau khi HTML được chèn) ---
// --------------------------------------------------------

// Lấy các phần tử DOM cục bộ cho module này.
// LƯU Ý: Những lệnh này chỉ hoạt động sau khi home-layout.js chèn users.html
function getModuleElements() {
    return {
        tableContainer: document.getElementById('user-table-container'),
        // status-message nằm ở home.html nên luôn tồn tại
        statusMessage: document.getElementById('status-message')
    };
}


// --- HÀM HỖ TRỢ: Fetch Data ---
async function fetchData(url, method = 'GET', body = null) {
    const { tableContainer, statusMessage } = getModuleElements();

    try {
        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Basic ${authString}`
            },
            body: body ? JSON.stringify(body) : null
        });

        if (response.status === 401 || response.status === 403) {
            if (tableContainer) {
                tableContainer.innerHTML = `<p class="error">Truy cập bị từ chối. Cần quyền ADMIN.</p>`;
            }
            // Chỉ xóa token và chuyển hướng nếu lỗi 401/403
            if (statusMessage) {
                statusMessage.textContent = 'Phiên làm việc hết hạn hoặc không có quyền.';
                statusMessage.classList.add('error');
            }
            localStorage.clear();
            window.location.href = '/html/login.html';
            return;
        }
        return response;
    } catch (error) {
        console.error('Lỗi kết nối API:', error);
        if (statusMessage) {
            statusMessage.textContent = 'Không thể kết nối với máy chủ.';
            statusMessage.classList.add('error');
        }
        throw error;
    }
}

function hideStatusMessage() {
    const { statusMessage } = getModuleElements();
    if (statusMessage) {
        setTimeout(() => {
            statusMessage.textContent = '';
            statusMessage.className = 'message';
        }, 1000);
    }
}

// --------------------------------------------------------
// --- LOGIC CHÍNH CỦA MODULE ---
// --------------------------------------------------------

// --- TẢI DANH SÁCH NGƯỜI DÙNG ---
async function fetchUsers() {
    const { tableContainer, statusMessage } = getModuleElements();
    if (!tableContainer) return;

    tableContainer.innerHTML = '<p>Đang tải dữ liệu người dùng...</p>';

    try {
        // API để Admin lấy danh sách users thường là /admin/users hoặc /users
        // Giả định API cũ vẫn hoạt động: http://localhost:8080/users
        const response = await fetchData(apiUrl, 'GET');

        if (response && response.ok) {
            const users = await response.json();
            renderUsers(users);
        } else if (response) {
            tableContainer.innerHTML = `<p class="error">Lỗi ${response.status}: Không thể tải dữ liệu người dùng.</p>`;
        }

    } catch (error) {
        // Lỗi đã được xử lý trong fetchData
    }
}

// --- HIỂN THỊ DANH SÁCH NGƯỜI DÙNG ---
function renderUsers(users) {
    const { tableContainer, statusMessage } = getModuleElements();
    if (!tableContainer) return;

    // 1. Thêm nút "Thêm mới"
    const headerHtml = `
        <div style="margin-bottom: 15px; text-align: right;">
            <button id="add-user-btn" style="background-color: #007bff; color: white; padding: 10px 15px; border: none; border-radius: 5px; cursor: pointer;">+ Thêm Người Dùng Mới</button>
        </div>
    `;

    let tableHtml = '<table><thead><tr><th>ID</th><th>Username</th><th>Roles</th><th>Họ và Tên</th><th>Phone</th><th>Actions</th></tr></thead><tbody>';

    users.forEach(user => {
        const displayRoles = user.roles ? user.roles.map(r => r.replace('ROLE_', '')).join(', ') : 'N/A';

        tableHtml += `<tr>
                        <td>${user.id}</td>
                        <td>${user.username}</td>
                        <td>${displayRoles}</td>
                        <td>${user.fullName || 'N/A'}</td>
                        <td>${user.phone || 'N/A'}</td>
                        <td>
                            <button class="action-btn edit-btn" data-id="${user.id}">Edit</button>
                            <button class="action-btn delete-btn" data-id="${user.id}">Delete</button>
                        </td>
                    </tr>`;
    });

    tableHtml += '</tbody></table>';
    tableContainer.innerHTML = headerHtml + tableHtml;

    if (statusMessage) {
        statusMessage.textContent = `Tải thành công ${users.length} người dùng.`;
        statusMessage.classList.add('success');
    }
    hideStatusMessage();

    // GÁN SỰ KIỆN LẮNG NGHE
    document.querySelectorAll('.edit-btn').forEach(button => {
        button.addEventListener('click', handleEdit);
    });
    document.querySelectorAll('.delete-btn').forEach(button => {
        button.addEventListener('click', handleDelete);
    });
    document.getElementById('add-user-btn').addEventListener('click', handleAddUser);
}

// --- Hàm Xử lý EDIT/DELETE/ADD ---
function handleEdit(event) {
    const userId = event.target.dataset.id;
    // Giả định bạn có trang /edit-user.html
    window.location.href = `/html/edit-user.html?id=${userId}`;
}

async function handleDelete(event) {
    if (!confirm('Bạn có chắc chắn muốn xóa người dùng này không?')) return;

    const { statusMessage } = getModuleElements();
    const userId = event.target.dataset.id;
    const deleteUrl = `${apiUrl}/${userId}`;

    try {
        const response = await fetchData(deleteUrl, 'DELETE');
        const data = await response.json().catch(() => ({}));
        
        if (response && response.ok) {
            if (statusMessage) {
                statusMessage.textContent = 'Người dùng đã được xóa thành công!';
                statusMessage.classList.add('success');
            }
            fetchUsers();
            hideStatusMessage();
        } else if (statusMessage) {
             statusMessage.textContent = data.message || `Lỗi ${response.status} khi xóa người dùng.`;
             statusMessage.classList.add('error');
             hideStatusMessage();
        }
    } catch (error) {
        console.error('Lỗi khi xóa:', error);
    }
}

function handleAddUser() {
    // Giả định bạn có trang /add-user.html
    window.location.href = '/html/add-user.html';
}

// --------------------------------------------------------
// --- HÀM KHỞI TẠO CHÍNH (EXPORT) ---
// --------------------------------------------------------

/**
 * Hàm khởi tạo chính của Users Module.
 * Phải được gọi bởi home-layout.js sau khi users.html được chèn vào DOM.
 */
export function initializeUsers() {
    console.log("Users Module: Đã khởi tạo.");
    const { tableContainer } = getModuleElements();

    // Kiểm tra quyền: Chỉ ADMIN mới được xem module này
    if (!userRoles.includes('ROLE_ADMIN')) { // Sử dụng ROLE_ADMIN (phải khớp với backend)
        if (tableContainer) {
            tableContainer.innerHTML = '<p class="error">Truy cập bị từ chối. Bạn không có quyền quản trị người dùng.</p>';
        }
        return;
    }
    
    // Nếu là ADMIN, tiến hành tải dữ liệu
    fetchUsers();
}