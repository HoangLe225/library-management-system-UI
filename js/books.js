// books.js (Module 1 - Quản lý Sách)

// Lấy thông tin user từ Local Storage
const currentUser = JSON.parse(localStorage.getItem('currentUser') || '{}');
const authString = localStorage.getItem('basicAuthToken');
const userRoles = currentUser.roles || [];
const isAdmin = userRoles.includes('ROLE_ADMIN');

const API_BASE_URL = 'http://localhost:8080/api/v1';
const apiBookUrl = `${API_BASE_URL}/books`;

// --------------------------------------------------------
// --- HÀM HỖ TRỢ: Giao tiếp với DOM (Phải được gọi sau khi HTML được chèn) ---
// --------------------------------------------------------

function getModuleElements() {
    return {
        libraryBooksContainer: document.getElementById('library-books-container'),
        bookActions: document.getElementById('book-actions'),
        statusMessage: document.getElementById('status-message')
    };
}

// --- HÀM TẢI DỮ LIỆU CHUNG (Định nghĩa lại tại đây) ---
async function fetchData(url, method = 'GET', body = null) {
    const { statusMessage } = getModuleElements();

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

// --- HÀM TIỆN ÍCH: TỰ ĐỘNG ẨN THÔNG BÁO ---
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
// --- LOGIC XỬ LÝ HÀNH ĐỘNG ---
// --------------------------------------------------------

function handleEditBook(event) {
    const bookId = event.target.dataset.id;
    window.location.href = `/html/edit-book.html?id=${bookId}`;
}

async function handleDeleteBook(event) {
    if (!confirm('Bạn có chắc chắn muốn xóa cuốn sách này không? Thao tác này là vĩnh viễn.')) return;

    const { statusMessage } = getModuleElements();
    const bookId = event.target.dataset.id;
    const deleteUrl = `${apiBookUrl}/${bookId}`;

    try {
        const response = await fetchData(deleteUrl, 'DELETE');
        
        if (response && response.ok) {
            if (statusMessage) {
                statusMessage.textContent = 'Sách đã được xóa thành công!';
                statusMessage.classList.add('success');
            }
            fetchLibraryBooks();
            hideStatusMessage();
        } else if (response) {
            const data = await response.json().catch(() => ({}));
            if (statusMessage) {
                statusMessage.textContent = data.message || `Lỗi ${response.status} khi xóa sách.`;
                statusMessage.classList.add('error');
            }
            hideStatusMessage();
        }
    } catch (error) {
        console.error('Lỗi khi xóa sách:', error);
    }
}

async function handleBorrow(event) {
    const { statusMessage } = getModuleElements();
    const bookId = event.target.dataset.id;
    const bookTitle = event.target.dataset.title;
    const durationDays = 7; 
    
    if (!confirm(`Bạn có muốn mượn sách "${bookTitle}" trong ${durationDays} ngày?`)) return;

    if (statusMessage) {
        statusMessage.textContent = 'Đang tiến hành mượn sách...';
        statusMessage.className = 'message';
    }

    // API mượn sách
    const response = await fetchData(`${API_BASE_URL}/loans`, 'POST', {
        bookId: bookId,
        durationDays: durationDays
    });
    
    if (response) {
        const data = await response.json().catch(() => ({}));
        
        if (response.ok) {
            if (statusMessage) {
                statusMessage.textContent = data.message || `Mượn sách "${bookTitle}" thành công!`;
                statusMessage.classList.add('success');
            }
            await fetchLibraryBooks();
            hideStatusMessage(); 
        } else if (statusMessage) {
            statusMessage.textContent = data.message || 'Mượn sách thất bại.';
            statusMessage.classList.add('error');
            hideStatusMessage();
        }
    }
}


// --------------------------------------------------------
// --- LOGIC TẢI VÀ HIỂN THỊ ---
// --------------------------------------------------------

// --- HIỂN THỊ DANH SÁCH SÁCH THƯ VIỆN (XỬ LÝ ROLE) ---
function renderLibraryBooks(books) {
    const { libraryBooksContainer } = getModuleElements();
    if (!libraryBooksContainer) return;

    if (!books || books.length === 0) {
        libraryBooksContainer.innerHTML = '<p>Thư viện hiện không có sách nào.</p>';
        return;
    }

    let html = '<table><thead><tr><th>ISBN</th><th>Tên Sách</th><th>Tác Giả</th><th>Năm</th><th>Có Sẵn</th><th>Tổng</th><th>Hành Động</th></tr></thead><tbody>';

    books.forEach(book => {
        let actions = '';
        
        if (isAdmin) {
            // ADMIN: Edit/Delete
            actions = `
                <button class="action-btn edit-book-btn" data-id="${book.id}">Edit</button>
                <button class="action-btn delete-book-btn" data-id="${book.id}">Delete</button>
            `;
        } else {
            // MEMBER: Mượn
            const isAvailable = book.availableCopies > 0;
            actions = isAvailable 
                ? `<button class="action-btn borrow-btn" data-id="${book.id}" data-title="${book.title}">Mượn</button>` 
                : `<button class="action-btn" disabled>Hết Sách</button>`;
        }
        
        html += `<tr>
            <td>${book.isbn}</td>
            <td>${book.title}</td>
            <td>${book.author}</td>
            <td>${book.year}</td>
            <td><strong>${book.availableCopies}</strong></td>
            <td>${book.totalCopies}</td>
            <td>${actions}</td>
        </tr>`;
    });

    html += '</tbody></table>';
    libraryBooksContainer.innerHTML = html;
    
    // GÁN SỰ KIỆN DỰA TRÊN ROLE
    if (isAdmin) {
        document.querySelectorAll('.edit-book-btn').forEach(button => {
            button.addEventListener('click', handleEditBook);
        });
        document.querySelectorAll('.delete-book-btn').forEach(button => {
            button.addEventListener('click', handleDeleteBook);
        });
    } else {
        document.querySelectorAll('.borrow-btn').forEach(button => {
            button.addEventListener('click', handleBorrow);
        });
    }
}

// --- TẢI DANH SÁCH SÁCH THƯ VIỆN ---
async function fetchLibraryBooks() {
    const { libraryBooksContainer } = getModuleElements();
    if (!libraryBooksContainer) return;
    
    libraryBooksContainer.innerHTML = '<p>Đang tải danh sách sách...</p>';
    
    const response = await fetchData(apiBookUrl); 

    if (response && response.ok) {
        const books = await response.json();
        renderLibraryBooks(books);
    } else if (response) {
        libraryBooksContainer.innerHTML = `<p class="error">Lỗi: Không thể tải sách (${response.status}).</p>`;
    }
}

// --------------------------------------------------------
// --- HÀM KHỞI TẠO CHÍNH (EXPORT) ---
// --------------------------------------------------------

/**
 * Hàm khởi tạo chính của Books Module.
 * Phải được gọi bởi home-layout.js sau khi books.html được chèn vào DOM.
 */
export function initializeBooks() {
    console.log("Books Module: Đã khởi tạo.");
    const { bookActions } = getModuleElements();

    // 1. Nếu là ADMIN, thêm nút Thêm mới
    if (isAdmin && bookActions) {
        bookActions.innerHTML = `
            <button id="add-book-btn" style="background-color: #007bff; color: white; padding: 10px 15px; border: none; border-radius: 5px; cursor: pointer;">+ Thêm Sách Mới</button>
        `;
        document.getElementById('add-book-btn').addEventListener('click', () => {
            window.location.href = '/html/add-book.html';
        });
    }
    
    // 2. Tải danh sách sách
    fetchLibraryBooks();
}