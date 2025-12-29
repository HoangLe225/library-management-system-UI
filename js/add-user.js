// TRONG add-user.js

document.addEventListener('DOMContentLoaded', async () => {
    const authString = localStorage.getItem('jwtToken');

    if (!authString) {
        document.getElementById('message').textContent = 'Lỗi: Không tìm thấy thông tin xác thực. Vui lòng đăng nhập lại.';
        document.getElementById('message').classList.add('error');
        return;
    }

    // Các URL API
    const userApiUrl = 'http://localhost:8080/api/v1/auth/register'; // URL POST không cần ID
    const rolesApiUrl = 'http://localhost:8080/api/v1/roles';

    // Biến trạng thái
    let availableRoles = []; 
    // Mặc định người dùng mới sẽ có role MEMBER
    let currentUserRoles = ['MEMBER']; 

    // --- 1. Hàm Tải Roles có sẵn ---
    async function fetchAvailableRoles() {
        try {
            const response = await fetch(rolesApiUrl, {
                headers: { 'Authorization': `Bearer ${authString}` }
            });
            if (response.ok) {
                // Giả sử API trả về các role không có prefix ROLE_
                const allRoles = await response.json(); 
                // Lọc bỏ role đã có mặc định để tránh trùng lặp trong select box
                availableRoles = allRoles;
            }
        } catch (e) {
            console.error('Không thể tải roles:', e);
            document.getElementById('message').textContent = 'Cảnh báo: Không thể tải danh sách roles. Chỉ sử dụng role mặc định.';
            document.getElementById('message').classList.add('error');
        }
    }

    // --- 2. Logic quản lý Role ---
    function renderRoleManagement() {
        const rolesDiv = document.getElementById('current-roles');
        rolesDiv.innerHTML = '<strong>Roles hiện tại:</strong> ';
        
        currentUserRoles.forEach(role => {
            const roleElement = document.createElement('span');
            // Cảnh báo: không cho phép xóa role USER mặc định (để tránh tạo user không có role)
            const removeButton = (role === 'MEMBER' && currentUserRoles.length === 1) 
                ? '' 
                : `<button data-role="${role}" class="remove-role-btn" type="button">X</button>`;

            roleElement.innerHTML = ` ${role} ${removeButton} `;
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

    // --- 3. Sự kiện Role (Add/Remove) ---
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
            // Ngăn không cho xóa role cuối cùng (giả định cần ít nhất 1 role)
            if (currentUserRoles.length > 1) { 
                currentUserRoles = currentUserRoles.filter(role => role !== roleToRemove);
                renderRoleManagement(); 
            } else {
                 alert('Người dùng phải có ít nhất một Role.');
            }
        }
    });

    // --- 4. Xử lý Submit Form (Gửi POST) ---
    document.getElementById('add-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const password = document.getElementById('add-password').value;
        const username = document.getElementById('add-username').value;
        
        // Kiểm tra cơ bản
        if (!username || !password) {
            document.getElementById('message').textContent = 'Lỗi: Tên đăng nhập và Mật khẩu là bắt buộc.';
            document.getElementById('message').classList.add('error');
            return;
        }

        // const newUserRoles = currentUserRoles.map(role => `ROLE_${role}`); // Thêm prefix ROLE_ nếu API yêu cầu

        const createData = {
            username: username,
            password: password,
            fullName: document.getElementById('add-fullName').value,
            email: document.getElementById('add-email').value,
            phone: document.getElementById('add-phone').value,
            roles: currentUserRoles // Gửi danh sách roles đã chọn
        };

        const messageElement = document.getElementById('message');
        messageElement.textContent = 'Đang thêm người dùng...';
        messageElement.className = 'message';

        try {
            const response = await fetch(userApiUrl, {
                method: 'POST', // Thay đổi từ PUT sang POST
                headers: {
                    'Authorization': `Bearer ${authString}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(createData)
            });

            const data = await response.json();

            if (response.ok || response.status === 201) { // 201 Created là mã thành công phổ biến cho POST
                messageElement.textContent = `Thêm người dùng '${username}' thành công!`;
                messageElement.classList.add('success');
                
                // Reset form
                document.getElementById('add-form').reset();
                currentUserRoles = ['MEMBER']; // Đặt lại roles mặc định
                renderRoleManagement();

                // Chuyển hướng về dashboard sau 1.5s
                setTimeout(() => {
                    window.location.href = '/html/home.html';
                }, 1500);
            } else {
                messageElement.textContent = data.details[0].message || 'Lỗi khi thêm người dùng. Tên đăng nhập có thể đã tồn tại.';
                messageElement.classList.add('error');
            }
        } catch (error) {
            messageElement.textContent = 'Lỗi kết nối mạng khi lưu.';
            messageElement.classList.add('error');
        }
    });

    // --- Chạy Logic Khởi tạo ---
    await fetchAvailableRoles();
    renderRoleManagement(); // Hiển thị roles mặc định và danh sách roles có sẵn
});