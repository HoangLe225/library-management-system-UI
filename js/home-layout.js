// home-layout.js (File layout chính)

// ************************************************
// CÚ PHÁP PHẢI LÀ ES MODULE
// ************************************************
// Không cần DOMContentLoaded nếu home.html có type="module"
// Nếu home.html không có type="module", giữ DOMContentLoaded như cũ, nhưng import() sẽ vẫn hoạt động.

document.addEventListener('DOMContentLoaded', () => {
    // const authString = localStorage.getItem('basicAuthToken');
    const authString = localStorage.getItem('jwtToken');
    const currentUserStr = localStorage.getItem('currentUser');
    
    // 1. KIỂM TRA XÁC THỰC
    if (!authString || !currentUserStr) {
        window.location.href = '/html/login.html'; 
        return;
    }

    const currentUser = JSON.parse(currentUserStr);
    const isAdmin = currentUser.roles.includes('ROLE_ADMIN');

    // 2. LẤY CÁC PHẦN TỬ CHUNG
    const navList = document.getElementById('main-nav-list');
    const contentContainer = document.getElementById('module-content-container');
    const usernameDisplay = document.getElementById('username-display');
    const statusMessage = document.getElementById('status-message');
    const logoutButton = document.getElementById('logout-button');
    const profileButton = document.getElementById('profile-button');
    const profileModal = document.getElementById('profile-modal'); 
    const profileCloseBtn = profileModal.querySelector('.close-button');
    const profileUpdateForm = document.getElementById('profile-update-form');
    
    const API_URL = 'http://localhost:8080/api/v1';
    
    // --- HÀM 1: HÀM TẢI DỮ LIỆU CHUNG ---
    async function fetchData(url, method = 'GET', body = null) {
        statusMessage.textContent = '';
        statusMessage.className = 'message';
        
        try {
            const response = await fetch(url, {
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${authString}`
                },
                body: body ? JSON.stringify(body) : null
            });
            
            if (response.status === 401 || response.status === 403) {
                alert('Phiên làm việc hết hạn/Không có quyền. Vui lòng đăng nhập lại.');
                localStorage.clear();
                window.location.href = '/html/login.html';
                return;
            }
            return response;
        } catch (error) {
            console.error('Lỗi kết nối API:', error);
            statusMessage.textContent = 'Không thể kết nối với máy chủ. Vui lòng kiểm tra mạng.';
            statusMessage.classList.add('error');
            throw error; 
        }
    }

    // --- HÀM 2: TẢI NỘI DUNG MODULE CON (SỬ DỤNG import() ĐỘNG) ---
    async function loadModule(moduleName) {
        try {
            contentContainer.innerHTML = `<p>Đang tải module **${moduleName}**...</p>`;
            
            // 1. Tải HTML (AJAX)
            const htmlResponse = await fetch(`/html/${moduleName}.html`);
            if (!htmlResponse.ok) {
                contentContainer.innerHTML = `<p class="error">Lỗi: Không tìm thấy trang ${moduleName}.html</p>`;
                return;
            }
            contentContainer.innerHTML = await htmlResponse.text();
            
            // 2. Tải và chạy JS (Dynamic Import)
            // Tải file JS, sau đó gọi hàm initializeUsers() hoặc initializeBooks() đã được export
            const module = await import(`./${moduleName}.js`);
            
            // Kiểm tra và gọi hàm khởi tạo tương ứng
            const initializeFunction = module[`initialize${moduleName.charAt(0).toUpperCase() + moduleName.slice(1)}`];
            
            if (initializeFunction) {
                initializeFunction();
            } else {
                console.warn(`Module ${moduleName}.js không có hàm export initialize${moduleName.charAt(0).toUpperCase() + moduleName.slice(1)}.`);
            }

        } catch (error) {
            contentContainer.innerHTML = `<p class="error">Lỗi khi tải hoặc khởi tạo module ${moduleName}: ${error.message}</p>`;
            console.error(error);
        }
    }
    
    // --- HÀM 3: KHỞI TẠO NAVBAR VÀ TẢI MODULE MẶC ĐỊNH ---
    function setupNavigation(isAdmin) {
        navList.innerHTML = '';
        const navConfig = [];
        let defaultModule = 'books'; // Mặc định chung

        if (isAdmin) {
            // ADMIN
            navConfig.push({ name: '👥 Quản lý Người Dùng', file: 'users' });
            navConfig.push({ name: '📚 Quản lý Sách', file: 'books' }); 
            defaultModule = 'users'; // ADMIN vào Users trước
        } else {
            // MEMBER
            navConfig.push({ name: '📚 Thư viện Sách', file: 'books' });
            navConfig.push({ name: '📖 Lịch sử Mượn', file: 'history' });
            defaultModule = 'books'; // MEMBER vào Books trước
        }
        
        navConfig.forEach(item => {
            const li = document.createElement('li');
            li.innerHTML = `<a href="#" class="nav-item" data-module="${item.file}">${item.name}</a>`;
            
            const link = li.querySelector('a');
            link.addEventListener('click', (e) => {
                e.preventDefault();
                // Xóa active cũ
                document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
                
                // Gán active mới
                link.classList.add('active');
                loadModule(item.file);
            });
            navList.appendChild(li);
        });

        // Tải Module mặc định đầu tiên và gán active
        const defaultLink = navList.querySelector(`a[data-module="${defaultModule}"]`);
        if (defaultLink) {
            defaultLink.classList.add('active');
            loadModule(defaultModule);
        }
    }

    // --- HÀM 4: XỬ LÝ PROFILE MODAL ---
    
    // Hiển thị Modal
    profileButton.addEventListener('click', async (e) => {
        e.preventDefault();
        
        // Đặt thông tin hiện tại vào form
        document.getElementById('profile-username').value = currentUser.username;
        document.getElementById('profile-fullname').value = currentUser.fullName || '';
        document.getElementById('profile-email').value = currentUser.email || '';
        document.getElementById('profile-phone').value = currentUser.phone || '';
        
        profileModal.style.display = 'block';
    });

    // Đóng Modal
    profileCloseBtn.addEventListener('click', () => {
        profileModal.style.display = 'none';
    });
    
    window.addEventListener('click', (event) => {
        if (event.target == profileModal) {
            profileModal.style.display = 'none';
        }
    });

    // Xử lý Form Update
    profileUpdateForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const updateData = {
            fullName: document.getElementById('profile-fullname').value,
            email: document.getElementById('profile-email').value,
            phone: document.getElementById('profile-phone').value,
        };
        
        // API cho việc cập nhật user-details
        const response = await fetchData(`${API_URL}/users/user-details`, 'PUT', updateData);
        
        if (response && response.ok) {
            const updatedUser = await response.json();
            
            // Cập nhật Local Storage
            localStorage.setItem('currentUser', JSON.stringify({
                ...currentUser,
                fullName: updatedUser.fullName,
                email: updatedUser.email,
                phone: updatedUser.phone
            }));
            
            // Cập nhật hiển thị
            usernameDisplay.textContent = updatedUser.fullName || updatedUser.username;
            
            profileModal.style.display = 'none';
            statusMessage.textContent = 'Cập nhật thông tin thành công!';
            statusMessage.classList.add('success');
        } else if (response) {
            const errorData = await response.json().catch(() => ({}));
            statusMessage.textContent = errorData.message || 'Lỗi khi cập nhật thông tin.';
            statusMessage.classList.add('error');
        }
    });


    // --- HÀM 5: TẢI THÔNG TIN USER BAN ĐẦU ---
    function loadInitialUser() {
        usernameDisplay.textContent = currentUser.fullName || currentUser.username || (isAdmin ? 'Admin' : 'Member');
        // Nếu là Admin, đổi màu nút dropbtn cho dễ nhận biết (nếu có CSS)
        if (isAdmin) {
             const dropbtn = document.getElementById('profile-dropbtn');
             if (dropbtn) dropbtn.style.backgroundColor = '#dc3545'; // Màu đỏ cho Admin
        }
    }
    
    // --- KHỞI CHẠY CHÍNH ---
    loadInitialUser();
    setupNavigation(isAdmin);

    // Xử lý Đăng Xuất (Giữ nguyên)
    logoutButton.addEventListener('click', () => {
        localStorage.clear();
        alert('Bạn đã đăng xuất.');
        window.location.href = '/html/login.html';
    });
});