document.addEventListener('DOMContentLoaded', () => {
    const statusMessage = document.getElementById('status-message');
    const authString = localStorage.getItem('basicAuthToken');
    
    // --- LẤY THÔNG TIN CẦN THIẾT (SÁCH & USER) ---
    const API_URL = 'http://localhost:8080';
    
    // Các phần tử Navbar
    const navBooks = document.getElementById('nav-books');
    const navYourBooks = document.getElementById('nav-your-books');
    const availableBooksSection = document.getElementById('available-books-section');
    const yourBooksSection = document.getElementById('your-books-section');
    const usernameDisplay = document.getElementById('username-display');
    
    // Các phần tử Profile/Modal
    const profileButton = document.getElementById('profile-button');
    const profileModal = document.getElementById('profile-modal'); 
    const updateForm = document.getElementById('profile-update-form');
    const closeButton = document.querySelector('.close-button');
    const logoutButton = document.getElementById('logout-button');

    if (!authString) {
        statusMessage.textContent = 'Lỗi: Vui lòng đăng nhập lại.';
        statusMessage.classList.add('error');
        window.location.href = '/login.html'; 
        return;
    }
    
    // --- 0. HÀM CHUYỂN ĐỔI TAB NỘI DUNG ---
    function setActiveSection(activeId) {
        // Ẩn tất cả
        availableBooksSection.style.display = 'none';
        yourBooksSection.style.display = 'none';

        // Đặt lại trạng thái active
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });
        
        // Hiển thị phần được chọn và tải data
        if (activeId === 'books') {
            availableBooksSection.style.display = 'block';
            navBooks.classList.add('active');
            fetchLibraryBooks(); 
        } else if (activeId === 'your-books') {
            yourBooksSection.style.display = 'block';
            navYourBooks.classList.add('active');
            fetchUserLoans(); 
        }
    }

    // --- 1. HÀM TẢI DỮ LIỆU CHUNG (GIỮ NGUYÊN) ---
    async function fetchData(url, method = 'GET', body = null) {
        try {
            const response = await fetch(url, {
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Basic ${authString}`
                },
                body: body ? JSON.stringify(body) : null
            });
            // Nếu unauthorized, chuyển hướng về login
            if (response.status === 401 || response.status === 403) {
                alert('Phiên làm việc hết hạn. Vui lòng đăng nhập lại.');
                localStorage.clear();
                window.location.href = '/login.html';
                return;
            }
            return response;
        } catch (error) {
            console.error('Lỗi kết nối API:', error);
            statusMessage.textContent = 'Không thể kết nối với máy chủ.';
            statusMessage.classList.add('error');
            throw error; 
        }
    }

    // --- 2. TẢI DANH SÁCH SÁCH THƯ VIỆN (GIỮ NGUYÊN) ---
    async function fetchLibraryBooks() {
        const container = document.getElementById('library-books-container');
        container.innerHTML = '<p>Đang tải danh sách sách...</p>';
        
        const response = await fetchData(`${API_URL}/books`); 

        if (response.ok) {
            const books = await response.json();
            renderLibraryBooks(books);
        } else {
            container.innerHTML = `<p class="error">Lỗi: Không thể tải sách (${response.status}).</p>`;
        }
    }
    
    // --- 3. HIỂN THỊ DANH SÁCH SÁCH THƯ VIỆN (GIỮ NGUYÊN) ---
    function renderLibraryBooks(books) {
        const container = document.getElementById('library-books-container');
        // ... (Logic render table sách)
        
        // Đảm bảo logic render và gán sự kiện vẫn hoạt động
        if (!books || books.length === 0) {
            container.innerHTML = '<p>Thư viện hiện không có sách nào.</p>';
            return;
        }

        let html = '<table><thead><tr><th>ISBN</th><th>Tên Sách</th><th>Tác Giả</th><th>Năm</th><th>Có Sẵn</th><th>Tổng</th><th>Hành Động</th></tr></thead><tbody>';

        books.forEach(book => {
            const isAvailable = book.availableCopies > 0;
            const actionButton = isAvailable 
                ? `<button class="action-btn borrow-btn" data-id="${book.id}" data-title="${book.title}">Mượn</button>` 
                : `<button class="action-btn" disabled>Hết Sách</button>`;
            
            html += `<tr>
                <td>${book.isbn}</td>
                <td>${book.title}</td>
                <td>${book.author}</td>
                <td>${book.year}</td>
                <td><strong>${book.availableCopies}</strong></td>
                <td>${book.totalCopies}</td>
                <td>${actionButton}</td>
            </tr>`;
        });

        html += '</tbody></table>';
        container.innerHTML = html;
        
        document.querySelectorAll('.borrow-btn').forEach(button => {
            button.addEventListener('click', handleBorrow);
        });
    }

    // --- 4. TẢI VÀ HIỂN THỊ LOANS (GIỮ NGUYÊN) ---
    async function fetchUserLoans() {
        const activeContainer = document.getElementById('active-loans-container');
        const returnedContainer = document.getElementById('returned-loans-container');
        
        activeContainer.innerHTML = '<p>Đang tải...</p>';
        returnedContainer.innerHTML = '<p>Đang tải...</p>';

        const response = await fetchData(`${API_URL}/loans/history`); 

        if (response.ok) {
            const loans = await response.json();
            
            const activeLoans = loans.filter(loan => loan.status === 'LOANED');
            const returnedLoans = loans.filter(loan => loan.status !== 'LOANED');

            renderActiveLoans(activeLoans);
            renderReturnedLoans(returnedLoans);
            
        } else {
            const data = await response.json().catch(() => ({}));
            const message = data.message || `Lỗi: Không thể tải lịch sử mượn (${response.status}).`;
            activeContainer.innerHTML = `<p class="error">${message}</p>`;
            returnedContainer.innerHTML = `<p class="error">${message}</p>`;
        }
    }
    
    // --- 5. HIỂN THỊ SÁCH ĐANG MƯỢN/QUÁ HẠN (GIỮ NGUYÊN) ---
    function renderActiveLoans(loans) {
        const container = document.getElementById('active-loans-container');
        // ... (Logic render active loans và gán sự kiện)
        if (!loans || loans.length === 0) {
            container.innerHTML = '<p>Bạn hiện không có sách nào đang mượn.</p>';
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
        container.innerHTML = html;
        
        document.querySelectorAll('.return-btn').forEach(button => {
            button.addEventListener('click', handleReturn);
        });
    }

    // --- 6. HIỂN THỊ SÁCH ĐÃ TRẢ (GIỮ NGUYÊN) ---
    function renderReturnedLoans(loans) {
        const container = document.getElementById('returned-loans-container');
        // ... (Logic render returned loans)
        if (!loans || loans.length === 0) {
            container.innerHTML = '<p>Không có lịch sử trả sách.</p>';
            return;
        }
        
        let html = '<table><thead><tr><th>Tên Sách</th><th>Ngày Mượn</th><th>Ngày Trả</th><th>Trạng Thái</th></tr></thead><tbody>';
        
        loans.slice(0, 5).forEach(loan => {
            html += `<tr>
                <td>${loan.bookTitle}</td>
                <td>${new Date(loan.loanDate).toLocaleDateString()}</td>
                <td>${loan.returnDate ? new Date(loan.returnDate).toLocaleDateString() : 'N/A'}</td>
                <td>${loan.status}</td>
            </tr>`;
        });
        
        html += '</tbody></table>';
        container.innerHTML = html;
    }
    
    // --- 7. HÀM XỬ LÝ MƯỢN SÁCH (GIỮ NGUYÊN) ---
    async function handleBorrow(event) {
        // ... (Logic borrow)
        const bookId = event.target.dataset.id;
        const bookTitle = event.target.dataset.title;
        
        const durationDays = 7; 
        
        if (!confirm(`Bạn có muốn mượn sách "${bookTitle}" trong ${durationDays} ngày?`)) return;

        statusMessage.textContent = 'Đang tiến hành mượn sách...';
        statusMessage.className = 'message';

        const response = await fetchData(`${API_URL}/loans/borrow`, 'POST', {
            bookId: bookId,
            durationDays: durationDays
        });
        
        const data = await response.json();

        if (response.ok) {
            statusMessage.textContent = data.message || `Mượn sách "${bookTitle}" thành công!`;
            statusMessage.classList.add('success');
            await fetchLibraryBooks();
            await fetchUserLoans();
            hideStatusMessage(); // Thêm ẩn thông báo
        } else {
            statusMessage.textContent = data.message || 'Mượn sách thất bại.';
            statusMessage.classList.add('error');
            hideStatusMessage(); // Thêm ẩn thông báo
        }
    }

    // --- 8. HÀM XỬ LÝ TRẢ SÁCH (GIỮ NGUYÊN) ---
    async function handleReturn(event) {
        // ... (Logic return)
        const loanId = event.target.dataset.id;
        
        if (!confirm('Bạn có chắc chắn muốn trả sách này không?')) return;

        statusMessage.textContent = 'Đang tiến hành trả sách...';
        statusMessage.className = 'message';

        const response = await fetchData(`${API_URL}/loans/return/${loanId}`, 'PUT');
        
        const data = await response.json();

        if (response.ok) {
            statusMessage.textContent = data.message || 'Trả sách thành công!';
            statusMessage.classList.add('success');
            await fetchLibraryBooks();
            await fetchUserLoans();
            hideStatusMessage(); // Thêm ẩn thông báo
        } else {
            statusMessage.textContent = data.message || 'Trả sách thất bại.';
            statusMessage.classList.add('error');
            hideStatusMessage(); // Thêm ẩn thông báo
        }
    }

    // --- HÀM 9: HIỂN THỊ THÔNG TIN USER VÀ MỞ MODAL (GIỮ NGUYÊN) ---
    async function showProfileDetails() {
        const response = await fetchData(`${API_URL}/users/user-details`); 

        if (response.ok) {
            const user = await response.json();
            
            document.getElementById('profile-username').value = user.username;
            document.getElementById('profile-fullname').value = user.fullName || '';
            document.getElementById('profile-email').value = user.email || '';
            document.getElementById('profile-phone').value = user.phone || '';
            
            profileModal.style.display = 'block';
        } else {
            alert('Lỗi: Không thể tải thông tin cá nhân. Vui lòng đăng nhập lại.');
        }
    }

    // --- HÀM ĐÓNG MODAL (GIỮ NGUYÊN) ---
    function closeModal() {
        profileModal.style.display = 'none';
    }

    // --- HÀM 10: XỬ LÝ CẬP NHẬT THÔNG TIN (GIỮ NGUYÊN) ---
    async function handleProfileUpdate(event) {
        event.preventDefault();

        const updateData = {
            username: document.getElementById('profile-username').value,
            fullName: document.getElementById('profile-fullname').value,
            email: document.getElementById('profile-email').value,
            phone: document.getElementById('profile-phone').value,
        };
        
        statusMessage.textContent = 'Đang cập nhật thông tin...';
        statusMessage.className = 'message';
        
        const response = await fetchData(`${API_URL}/users/user-details`, 'PUT', updateData);
        const data = await response.json();

        if (response.ok) {
            statusMessage.textContent = 'Cập nhật thông tin thành công!';
            statusMessage.classList.add('success');
            
            // Cập nhật lại tên hiển thị trên navbar nếu tên thay đổi
            if (updateData.fullName) {
                usernameDisplay.textContent = updateData.fullName;
            } else {
                 // Nếu không có fullName, dùng lại username
                 usernameDisplay.textContent = updateData.username;
            }

            closeModal();
            hideStatusMessage();
        } else {
            statusMessage.textContent = data.message || 'Cập nhật thất bại.';
            statusMessage.classList.add('error');
            hideStatusMessage();
        }
    }

    // --- HÀM TIỆN ÍCH: TỰ ĐỘNG ẨN THÔNG BÁO (GIỮ NGUYÊN) ---
    function hideStatusMessage() {
        setTimeout(() => {
            statusMessage.textContent = '';
            statusMessage.className = 'message';
        }, 1000); 
    }

    // --- HÀM TẢI THÔNG TIN USER BAN ĐẦU ---
    async function loadInitialUser() {
        const response = await fetchData(`${API_URL}/users/user-details`);
        if (response.ok) {
            const user = await response.json();
            // Hiển thị Full Name nếu có, nếu không thì dùng Username
            usernameDisplay.textContent = user.fullName || user.username;
        } else {
            usernameDisplay.textContent = 'Người dùng';
        }
    }

    // --- GẮN SỰ KIỆN ---
    profileButton.addEventListener('click', showProfileDetails);
    updateForm.addEventListener('submit', handleProfileUpdate);
    closeButton.addEventListener('click', closeModal);
    window.addEventListener('click', (event) => {
        if (event.target == profileModal) {
            closeModal();
        }
    });
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && profileModal.style.display === 'block') {
            closeModal();
        }
    });
    
    // Sự kiện cho Navbar
    navBooks.addEventListener('click', (e) => {
        e.preventDefault();
        setActiveSection('books');
    });

    navYourBooks.addEventListener('click', (e) => {
        e.preventDefault();
        setActiveSection('your-books');
    });
    
    // XỬ LÝ ĐĂNG XUẤT (GIỮ NGUYÊN)
    logoutButton.addEventListener('click', () => {
        localStorage.removeItem('basicAuthToken');
        localStorage.removeItem('userRoles');
        localStorage.removeItem('userId');
        alert('Bạn đã đăng xuất.');
        window.location.href = '/login.html';
    });

    // --- KHỞI CHẠY KHI TẢI TRANG ---
    // 1. Tải thông tin User
    loadInitialUser(); 
    // 2. Kích hoạt mục mặc định (Sách Có Sẵn)
    setActiveSection('books');
});