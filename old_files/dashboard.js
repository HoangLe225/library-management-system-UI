document.addEventListener('DOMContentLoaded', () => {
    // --- KHAI BÁO CÁC BIẾN CẦN THIẾT ---
    const navDashboard = document.getElementById('nav-dashboard');
    const navBooks = document.getElementById('nav-books');
    const dashboardSection = document.getElementById('dashboard-section');
    const booksSection = document.getElementById('books-section');
    const usernameDisplay = document.getElementById('username-display');

    const tableContainer = document.getElementById('user-table-container');
    const statusMessage = document.getElementById('status-message');
    const libraryBooksContainer = document.getElementById('library-books-container');

    const logoutButton = document.getElementById('logout-button');
    const profileButton = document.getElementById('profile-button');
    const profileModal = document.getElementById('profile-modal');
    const updateForm = document.getElementById('profile-update-form');
    const closeButton = document.querySelector('.close-button');


    const apiUrl = 'http://localhost:8080/users';
    const apiBookUrl = 'http://localhost:8080/books';
    const authString = localStorage.getItem('basicAuthToken');

    if (!authString) {
        statusMessage.textContent = 'Lỗi: Không tìm thấy thông tin xác thực. Vui lòng đăng nhập lại.';
        statusMessage.classList.add('error');
        window.location.href = '/login.html';
        return;
    }

    // --- HÀM TIỆN ÍCH: TỰ ĐỘNG ẨN THÔNG BÁO ---
    function hideStatusMessage() {
        setTimeout(() => {
            statusMessage.textContent = '';
            statusMessage.className = '';
        }, 1000);
    }

    // --- HÀM 1: TẢI DỮ LIỆU CHUNG ---
    async function fetchData(url, method = 'GET', body = null) {
        // ... (Logic fetchData giữ nguyên)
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
                statusMessage.textContent = 'Truy cập bị từ chối. Bạn không có quyền quản trị.';
                statusMessage.classList.add('error');
                tableContainer.innerHTML = '';
            }
            return response;
        } catch (error) {
            console.error('Lỗi kết nối API:', error);
            statusMessage.textContent = 'Không thể kết nối với máy chủ.';
            statusMessage.classList.add('error');
            throw error;
        }
    }

    // --- HÀM 2: CHUYỂN ĐỔI TAB NỘI DUNG ---
    function setActiveSection(activeId) {
        // Xóa thông báo cũ khi chuyển tab
        statusMessage.textContent = '';
        statusMessage.className = '';

        dashboardSection.style.display = 'none';
        booksSection.style.display = 'none';

        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });

        if (activeId === 'dashboard') {
            dashboardSection.style.display = 'block';
            navDashboard.classList.add('active');
            fetchUsers();
        } else if (activeId === 'books') {
            booksSection.style.display = 'block';
            navBooks.classList.add('active');
            fetchLibraryBooks();
        }
    }

    // --- HÀM 3: TẢI DANH SÁCH NGƯỜI DÙNG ---
    async function fetchUsers() {
        // 🎯 Chỉ hiển thị thông báo tải trong vùng nội dung (không dùng statusMessage chung)
        tableContainer.innerHTML = '<p id="loading-message">Đang tải dữ liệu người dùng...</p>';

        try {
            const response = await fetchData(apiUrl, 'GET');

            if (response.ok) {
                const users = await response.json();
                renderUsers(users);

            } else {
                tableContainer.innerHTML = `<p class="error">Lỗi ${response.status}: Không thể tải dữ liệu người dùng.</p>`;
            }

        } catch (error) {
            // Xử lý lỗi đã được handle trong fetchData
        }
    }

    // --- HÀM 4: HIỂN THỊ DANH SÁCH NGƯỜI DÙNG ---
    function renderUsers(users) {
        if (!users || users.length === 0) {
            tableContainer.innerHTML = '<p>Không tìm thấy người dùng nào.</p>';
            // Vẫn cho phép thêm mới ngay cả khi không có dữ liệu
        }

        // 1. Thêm nút "Thêm mới"
        const headerHtml = `
            <div style="margin-bottom: 15px; text-align: right;">
                <button id="add-user-btn" style="background-color: #007bff; color: white; padding: 10px 15px; border: none; border-radius: 5px; cursor: pointer;">+ Thêm Người Dùng Mới</button>
            </div>
        `;

        let tableHtml = '<table><thead><tr><th>ID</th><th>Username</th><th>Password</th><th>Roles</th><th>Họ và Tên</th><th>Phone</th><th>Actions</th></tr></thead><tbody>';

        users.forEach(user => {
            const displayRoles = user.roles ? user.roles.map(r => r.replace('ROLE_', '')).join(', ') : 'N/A';

            tableHtml += `<tr>
                        <td>${user.id}</td>
                        <td>${user.username}</td>
                        <td>${user.password || 'N/A'}</td> 
                        <td>${displayRoles}</td>
                        <td>${user.fullName || 'N/A'}</td>
                        <td>${user.phone || 'N/A'}</td>
                        <td>
                            <button class="edit-btn" data-id="${user.id}">Edit</button>
                            <button class="delete-btn" data-id="${user.id}">Delete</button>
                        </td>
                    </tr>`;
        });

        tableHtml += '</tbody></table>';
        tableContainer.innerHTML = headerHtml + tableHtml; // Chèn header và table

        statusMessage.textContent = `Tải thành công ${users.length} người dùng.`;
        statusMessage.classList.add('success');
        hideStatusMessage();

        // GÁN SỰ KIỆN
        document.querySelectorAll('.edit-btn').forEach(button => {
            button.addEventListener('click', handleEdit);
        });
        document.querySelectorAll('.delete-btn').forEach(button => {
            button.addEventListener('click', handleDelete);
        });
        // GÁN SỰ KIỆN THÊM MỚI
        document.getElementById('add-user-btn').addEventListener('click', handleAddUser);
    }
    // --- Hàm Xử lý EDIT (Chuyển hướng) ---
    function handleEdit(event) {
        const userId = event.target.dataset.id;
        // 🎯 Chuyển hướng đến trang /edit-user với ID người dùng
        window.location.href = `/edit-user.html?id=${userId}`;
    }
    // --- Hàm Xử lý XÓA ---
    async function handleDelete(event) {
        if (!confirm('Bạn có chắc chắn muốn xóa người dùng này không?')) return;

        const userId = event.target.dataset.id;
        const deleteUrl = `${apiUrl}/${userId}`;
        const authString = localStorage.getItem('basicAuthToken');

        try {
            const response = await fetch(deleteUrl, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Basic ${authString}`
                }
            });

            if (response.ok) {
                alert('Người dùng đã được xóa thành công!');
                fetchUsers(); // Tải lại bảng
            } else {
                alert('Lỗi xóa người dùng. Vui lòng kiểm tra console.');
            }
        } catch (error) {
            console.error('Lỗi khi xóa:', error);
        }
    }
    // --- HÀM MỚI: XỬ LÝ THÊM NGƯỜI DÙNG ---
    function handleAddUser() {
        window.location.href = '/add-user.html'; // Chuyển hướng đến trang thêm người dùng
    }

    // --- HÀM 5: TẢI DANH SÁCH SÁCH THƯ VIỆN ---
    async function fetchLibraryBooks() {
        // 🎯 Chỉ hiển thị thông báo tải trong vùng nội dung
        libraryBooksContainer.innerHTML = '<p>Đang tải danh sách sách...</p>';

        const response = await fetchData(apiBookUrl, 'GET');

        if (response.ok) {
            const books = await response.json();
            renderLibraryBooks(books);
        } else {
            libraryBooksContainer.innerHTML = `<p class="error">Lỗi: Không thể tải sách (${response.status}).</p>`;
        }
    }

    // --- HÀM 6: HIỂN THỊ DANH SÁCH SÁCH THƯ VIỆN ---
    function renderLibraryBooks(books) {
        if (!books || books.length === 0) {
            libraryBooksContainer.innerHTML = '<p>Thư viện hiện không có sách nào.</p>';
            // Vẫn cho phép thêm mới ngay cả khi không có dữ liệu
        }
        
        // 1. Thêm nút "Thêm mới"
        const headerHtml = `
            <div style="margin-bottom: 15px; text-align: right;">
                <button id="add-book-btn" style="background-color: #007bff; color: white; padding: 10px 15px; border: none; border-radius: 5px; cursor: pointer;">+ Thêm Sách Mới</button>
            </div>
        `;

        let tableHtml = '<table><thead><tr><th>ISBN</th><th>Tên Sách</th><th>Tác Giả</th><th>Năm</th><th>Có Sẵn</th><th>Tổng</th><th>Actions</th></tr></thead><tbody>';

        books.forEach(book => {
            const actions = `
                <button class="action-btn edit-book-btn" data-id="${book.id}">Edit</button>
                <button class="action-btn delete-book-btn" data-id="${book.id}">Delete</button>
            `;
            
            tableHtml += `<tr>
                <td>${book.isbn}</td>
                <td>${book.title}</td>
                <td>${book.author}</td>
                <td>${book.year}</td>
                <td><strong>${book.availableCopies}</strong></td>
                <td>${book.totalCopies}</td>
                <td>${actions}</td>
            </tr>`;
        });

        tableHtml += '</tbody></table>';
        libraryBooksContainer.innerHTML = headerHtml + tableHtml; // Chèn header và table
        
        statusMessage.textContent = `Tải thành công ${books.length} đầu sách.`;
        statusMessage.classList.add('success');
        hideStatusMessage();

        // GÁN SỰ KIỆN CẬP NHẬT
        document.querySelectorAll('.edit-book-btn').forEach(button => {
            button.addEventListener('click', handleEditBook);
        });
        // GÁN SỰ KIỆN XÓA
        document.querySelectorAll('.delete-book-btn').forEach(button => {
            button.addEventListener('click', handleDeleteBook);
        });
        // GÁN SỰ KIỆN THÊM MỚI
        document.getElementById('add-book-btn').addEventListener('click', handleAddBook);
    }
    // --- XỬ LÝ CHUYỂN TRANG CẬP NHẬT SÁCH ---
    function handleEditBook(event) {
        const bookId = event.target.dataset.id;
        window.location.href = `/edit-book.html?id=${bookId}`;
    }
    // --- XỬ LÝ XÓA SÁCH ---
    async function handleDeleteBook(event) {
        if (!confirm('Bạn có chắc chắn muốn xóa cuốn sách này không? Thao tác này là vĩnh viễn.')) return;

        const bookId = event.target.dataset.id;
        const deleteUrl = `${apiBookUrl}/${bookId}`;

        try {
            const response = await fetchData(deleteUrl, 'DELETE'); // Sử dụng fetchData để tận dụng Authorization

            if (response.ok) {
                alert('Sách đã được xóa thành công!');
                fetchLibraryBooks(); // Tải lại bảng sách
            } else if (response.status === 403) {
                alert('Lỗi: Bạn không có quyền xóa sách. Cần quyền ADMIN.');
            } else if (response.status === 404) {
                alert('Lỗi: Không tìm thấy sách để xóa.');
            } else {
                alert('Lỗi xóa sách. Vui lòng kiểm tra console.');
            }
        } catch (error) {
            console.error('Lỗi khi xóa sách:', error);
        }
    }
    // --- XỬ LÝ THÊM SÁCH ---
    function handleAddBook() {
        window.location.href = '/add-book.html'; // Chuyển hướng đến trang thêm sách
    }

    // --- HÀM 7: HIỂN THỊ THÔNG TIN USER VÀ MỞ MODAL (PROFILE) ---
    async function showProfileDetails() {
        const response = await fetchData('http://localhost:8080/users/user-details');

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

    // --- HÀM 8: ĐÓNG MODAL (PROFILE) ---
    function closeModal() {
        profileModal.style.display = 'none';
    }

    // --- HÀM 9: XỬ LÝ CẬP NHẬT THÔNG TIN (PROFILE) ---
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

        const response = await fetchData('http://localhost:8080/users/user-details', 'PUT', updateData);
        const data = await response.json();

        if (response.ok) {
            statusMessage.textContent = 'Cập nhật thông tin thành công!';
            statusMessage.classList.add('success');

            usernameDisplay.textContent = updateData.fullName || updateData.username;

            closeModal();
            hideStatusMessage();
        } else {
            statusMessage.textContent = data.message || 'Cập nhật thất bại.';
            statusMessage.classList.add('error');
            hideStatusMessage();
        }
    }

    // --- HÀM TẢI THÔNG TIN USER BAN ĐẦU ---
    async function loadInitialUser() {
        const response = await fetchData('http://localhost:8080/users/user-details');
        if (response.ok) {
            const user = await response.json();
            usernameDisplay.textContent = user.fullName || user.username;
        } else {
            usernameDisplay.textContent = 'Admin';
        }
    }

    // --- GẮN SỰ KIỆN ---
    navDashboard.addEventListener('click', (e) => {
        e.preventDefault();
        setActiveSection('dashboard');
    });

    navBooks.addEventListener('click', (e) => {
        e.preventDefault();
        setActiveSection('books');
    });

    // Sự kiện cho Profile Modal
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

    // Xử lý Đăng Xuất (Giữ nguyên)
    logoutButton.addEventListener('click', () => {
        localStorage.removeItem('basicAuthToken');
        localStorage.removeItem('userRoles');
        alert('Bạn đã đăng xuất.');
        window.location.href = '/login.html';
    });

    // --- KHỞI CHẠY ---
    loadInitialUser();
    setActiveSection('dashboard'); // Mặc định mở tab Dashboard
});