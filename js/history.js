// history.js (Module 2 - Lịch sử Mượn)

// Lấy thông tin user từ Local Storage
const authString = localStorage.getItem('basicAuthToken');
const API_URL = 'http://localhost:8080/api/v1';

// --------------------------------------------------------
// --- HÀM HỖ TRỢ: Giao tiếp với DOM ---
// --------------------------------------------------------

// Lấy các phần tử DOM cục bộ cho module này.
function getModuleElements() {
    return {
        activeContainer: document.getElementById('active-loans-container'),
        returnedContainer: document.getElementById('returned-loans-container'),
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

async function handleReturn(event) {
    const { statusMessage } = getModuleElements();
    const loanId = event.target.dataset.id;
    
    if (!confirm('Bạn có chắc chắn muốn trả sách này không?')) return;

    if (statusMessage) {
        statusMessage.textContent = 'Đang tiến hành trả sách...';
        statusMessage.className = 'message';
    }

    const response = await fetchData(`${API_URL}/loans/${loanId}/return`, 'PUT', {
        status: "RETURNED",
        returnDate: null
    });
    
    if (response) {
        const data = await response.json().catch(() => ({}));

        if (response.ok) {
            if (statusMessage) {
                statusMessage.textContent = data.message || 'Trả sách thành công!';
                statusMessage.classList.add('success');
            }
            await fetchUserLoans();
            hideStatusMessage();
        } else if (statusMessage) {
            statusMessage.textContent = data.message || 'Trả sách thất bại.';
            statusMessage.classList.add('error');
            hideStatusMessage();
        }
    }
}

// --------------------------------------------------------
// --- LOGIC TẢI VÀ HIỂN THỊ ---
// --------------------------------------------------------

// --- HIỂN THỊ SÁCH ĐANG MƯỢN/QUÁ HẠN ---
function renderActiveLoans(loans) {
    const { activeContainer } = getModuleElements();
    if (!activeContainer) return;

    if (!loans || loans.length === 0) {
        activeContainer.innerHTML = '<p>Bạn hiện không có sách nào đang mượn.</p>';
        return;
    }
    
    const now = new Date();
    
    let html = '<table><thead><tr><th>Tên Sách</th><th>Ngày Mượn</th><th>Ngày Hết Hạn</th><th>Trạng Thái</th><th>Hành Động</th></tr></thead><tbody>';
    
    loans.forEach(loan => {
        const dueDate = new Date(loan.dueDate);
        const isOverdue = dueDate < now;
        const statusText = isOverdue ? '⚠️ OVERDUE' : 'LOANED';
        const rowClass = isOverdue ? 'overdue-row' : '';

        html += `<tr class="${rowClass}">
            <td>${loan.bookTitle}</td>
            <td>${new Date(loan.loanDate).toLocaleDateString()}</td>
            <td>${dueDate.toLocaleDateString()}</td>
            <td>${statusText}</td>
            <td>
                <button class="action-btn return-btn" data-id="${loan.id}">Trả Sách</button>
            </td>
        </tr>`;
    });
    
    html += '</tbody></table>';
    activeContainer.innerHTML = html;
    
    document.querySelectorAll('.return-btn').forEach(button => {
        button.addEventListener('click', handleReturn);
    });
}

// --- HIỂN THỊ SÁCH ĐÃ TRẢ ---
function renderReturnedLoans(loans) {
    const { returnedContainer } = getModuleElements();
    if (!returnedContainer) return;
    
    if (!loans || loans.length === 0) {
        returnedContainer.innerHTML = '<p>Không có lịch sử trả sách.</p>';
        return;
    }
    
    let html = '<table><thead><tr><th>Tên Sách</th><th>Ngày Mượn</th><th>Ngày Trả</th><th>Trạng Thái</th></tr></thead><tbody>';
    
    // Chỉ hiển thị 5 lịch sử gần nhất (hoặc tùy theo ý định của bạn)
    loans.slice(0, 5).forEach(loan => {
        html += `<tr>
            <td>${loan.bookTitle}</td>
            <td>${new Date(loan.loanDate).toLocaleDateString()}</td>
            <td>${loan.returnDate ? new Date(loan.returnDate).toLocaleDateString() : 'N/A'}</td>
            <td>${loan.status}</td>
        </tr>`;
    });
    
    html += '</tbody></table>';
    returnedContainer.innerHTML = html;
}

// --- TẢI VÀ HIỂN THỊ LOANS ---
async function fetchUserLoans() {
    const { activeContainer, returnedContainer } = getModuleElements();
    
    if (!activeContainer || !returnedContainer) return;

    activeContainer.innerHTML = '<p>Đang tải...</p>';
    returnedContainer.innerHTML = '<p>Đang tải...</p>';

    const response = await fetchData(`${API_URL}/loans/history`); 

    if (response && response.ok) {
        const loans = await response.json();
        
        // Sắp xếp ngược để sách mới mượn/trả nằm trên cùng
        loans.sort((a, b) => new Date(b.loanDate) - new Date(a.loanDate));

        const activeLoans = loans.filter(loan => loan.status === 'LOANED');
        const returnedLoans = loans.filter(loan => loan.status !== 'LOANED');

        renderActiveLoans(activeLoans);
        renderReturnedLoans(returnedLoans);
        
    } else if (response) {
        const data = await response.json().catch(() => ({}));
        const message = data.message || `Lỗi: Không thể tải lịch sử mượn (${response.status}).`;
        activeContainer.innerHTML = `<p class="error">${message}</p>`;
        returnedContainer.innerHTML = `<p class="error">${message}</p>`;
    }
}

// --------------------------------------------------------
// --- HÀM KHỞI TẠO CHÍNH (EXPORT) ---
// --------------------------------------------------------

/**
 * Hàm khởi tạo chính của History Module.
 * Phải được gọi bởi home-layout.js sau khi history.html được chèn vào DOM.
 */
export function initializeHistory() {
    console.log("History Module: Đã khởi tạo.");
    fetchUserLoans();
}