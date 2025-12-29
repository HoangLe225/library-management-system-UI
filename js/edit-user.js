// TRONG edit-user.js

document.addEventListener('DOMContentLoaded', async () => {
    // Lấy ID từ URL Query Parameter
    const urlParams = new URLSearchParams(window.location.search);
    const userId = urlParams.get('id');
    const authString = localStorage.getItem('jwtToken');

    if (!userId || !authString) {
        document.getElementById('loading-status').textContent = 'Lỗi: Không tìm thấy ID người dùng hoặc thông tin xác thực.';
        return;
    }

    // Các URL API
    const userApiUrl = `http://localhost:8080/api/v1/users/${userId}`;
    const rolesApiUrl = 'http://localhost:8080/api/v1/roles';

    // Biến trạng thái
    let availableRoles = []; 
    let currentUserRoles = []; 

    // --- 1. Hàm Tải Roles có sẵn (tương tự Dashboard) ---
    async function fetchAvailableRoles() {
        try {
            const response = await fetch(rolesApiUrl, {
                headers: { 'Authorization': `Bearer ${authString}` }
            });
            if (response.ok) {
                availableRoles = await response.json();
            }
        } catch (e) {
            console.error('Không thể tải roles:', e);
        }
    }

    // --- 2. Hàm Tải User Chi tiết ---
    async function fetchUserData() {
        document.getElementById('loading-status').textContent = 'Đang tải dữ liệu...';
        try {
            const response = await fetch(userApiUrl, {
                headers: { 'Authorization': `Bearer ${authString}` }
            });

            if (response.ok) {
                const user = await response.json();
                
                // Điền dữ liệu vào form
                document.getElementById('edit-id').value = user.id;
                document.getElementById('edit-username').value = user.username;
                document.getElementById('user-display-name').textContent = user.username;
                document.getElementById('edit-password').value = user.password;
                document.getElementById('edit-fullName').value = user.fullName || '';
                document.getElementById('edit-email').value = user.email || '';
                document.getElementById('edit-phone').value = user.phone || '';

                // Cập nhật roles hiện tại
                currentUserRoles = user.roles.map(r => r.replace('ROLE_', ''));
                
                renderRoleManagement();
                document.getElementById('edit-form').style.display = 'block';
                document.getElementById('loading-status').style.display = 'none';

            } else if (response.status === 404) {
                 document.getElementById('loading-status').textContent = 'Lỗi: Không tìm thấy người dùng.';
            } else {
                 document.getElementById('loading-status').textContent = 'Lỗi truy cập dữ liệu.';
            }

        } catch (error) {
            document.getElementById('loading-status').textContent = 'Lỗi kết nối mạng.';
        }
    }

    // --- 3. Logic quản lý Role (Giống Dashboard) ---
    function renderRoleManagement() {
        // ... (Logic renderRoleManagement giống hệt dashboard.js)
        const rolesDiv = document.getElementById('current-roles');
        rolesDiv.innerHTML = '<strong>Roles hiện tại:</strong> ';
        
        currentUserRoles.forEach(role => {
            const roleElement = document.createElement('span');
            roleElement.innerHTML = ` ${role} <button data-role="${role}" class="remove-role-btn" type="button">X</button> `;
            rolesDiv.appendChild(roleElement);
        });

        const select = document.getElementById('add-role-select');
        select.innerHTML = '';
        availableRoles
            .filter(role => !currentUserRoles.includes(role)) 
            .forEach(role => {
                const option = document.createElement('option');
                option.value = role;
                option.textContent = role;
                select.appendChild(option);
            });
    }

    // --- 4. Sự kiện Role (Add/Remove) ---
    document.getElementById('add-role-btn').addEventListener('click', () => {
        const select = document.getElementById('add-role-select');
        const roleToAdd = select.value;
        if (roleToAdd && !currentUserRoles.includes(roleToAdd)) {
            currentUserRoles.push(roleToAdd);
            renderRoleManagement(); 
        }
    });

    document.getElementById('current-roles').addEventListener('click', (e) => {
        if (e.target.classList.contains('remove-role-btn')) {
            const roleToRemove = e.target.dataset.role;
            currentUserRoles = currentUserRoles.filter(role => role !== roleToRemove);
            renderRoleManagement(); 
        }
    });

    // --- 5. Xử lý Submit Form (Gửi PUT) ---
    document.getElementById('edit-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const password = document.getElementById('edit-password').value;

        const updateData = {
            password: password === "" ? null : password, // Gửi null nếu trống để backend bỏ qua
            fullName: document.getElementById('edit-fullName').value,
            email: document.getElementById('edit-email').value,
            phone: document.getElementById('edit-phone').value,
            roles: currentUserRoles // Gửi danh sách roles đã chỉnh sửa
        };

        const messageElement = document.getElementById('message');
        messageElement.textContent = 'Đang lưu...';
        messageElement.className = 'message';

        try {
            const response = await fetch(userApiUrl, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${authString}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(updateData)
            });

            const data = await response.json();

            if (response.ok) {
                messageElement.textContent = data.message || 'Cập nhật thành công!';
                messageElement.classList.add('success');
                // Chuyển hướng về dashboard sau 1.5s
                setTimeout(() => {
                    window.location.href = '/html/home.html';
                }, 1500);
            } else {
                messageElement.textContent = data.details[0].message || 'Lỗi khi cập nhật.';
                messageElement.classList.add('error');
            }
        } catch (error) {
            messageElement.textContent = 'Lỗi kết nối mạng khi lưu.';
            messageElement.classList.add('error');
        }
    });

    // --- Chạy Logic Khởi tạo ---
    await fetchAvailableRoles();
    await fetchUserData();
});