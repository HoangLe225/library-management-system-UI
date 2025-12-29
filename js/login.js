document.addEventListener('DOMContentLoaded', () => {
    // Lấy các phần tử DOM cần thiết
    const loginForm = document.getElementById('login-form');
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const messageElement = document.getElementById('message');

    const API_BASE_URL = 'http://localhost:8080/api/v1';
    const loginUrl = `${API_BASE_URL}/auth/login`;

    // --- HÀM HỖ TRỢ: Lấy chi tiết người dùng sau khi xác thực ---
    // async function fetchUserDetails(authString) {
    //     const response = await fetch(`${API_BASE_URL}/users/user-details`, {
    //         method: 'GET',
    //         headers: {
    //             'Authorization': `Basic ${authString}` // Sử dụng Token đã tạo để lấy chi tiết
    //         }
    //     });

    //     if (response.ok) {
    //         return await response.json(); // Trả về { id, username, roles, ... }
    //     } else {
    //         throw new Error("Không thể tải thông tin người dùng chi tiết.");
    //     }
    // }

    // --- HÀM HỖ TRỢ: Lấy chi tiết người dùng bằng JWT ---
    async function fetchUserDetailsUsingJwt(jwtToken) {
        const response = await fetch(`${API_BASE_URL}/users/user-details`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${jwtToken}`
            }
        });

        if (response.ok) {
            return await response.json();
        } else {
            throw new Error("Không thể tải thông tin người dùng chi tiết.");
        }
    }

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault(); // Ngăn chặn form submit và reload trang

        const username = usernameInput.value;
        const password = passwordInput.value;

        // Xóa thông báo cũ
        messageElement.textContent = '';
        messageElement.className = 'message';

        // 1. Gửi yêu cầu Đăng nhập (Basic Auth)
        try {
            // Gửi yêu cầu POST với JSON body
            const response = await fetch(loginUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    // Nếu bạn có vấn đề về CORS, có thể cần thêm:
                    // 'Access-Control-Allow-Origin': 'http://your-frontend-domain.com'
                },
                body: JSON.stringify({ username, password }),
            });

            // Xử lý phản hồi dựa trên Status Code (response.ok là true nếu status code 200-299)
            if (response.ok) {
                // Tạo chuỗi Basic Auth Token (cần thiết cho các request tiếp theo)
                // const authString = btoa(username + ':' + password);

                // LƯU TRỮ VÀO LOCAL STORAGE
                // localStorage.setItem('basicAuthToken', authString);

                // Lấy chuỗi jwt token trả về
                const data = await response.json();
                
                const jwtToken = data.token;

                // Lưu token vào localStorage
                localStorage.setItem('jwtToken', jwtToken);

                try {
                    // 2. GỌI API THỨ HAI ĐỂ LẤY CHI TIẾT USER (ID, ROLES)
                    // const userData = await fetchUserDetails(authString);

                    // Gọi API bằng jwt token nhận được
                    const userData = await fetchUserDetailsUsingJwt(jwtToken);

                    // LƯU TRỰC TIẾP DỮ LIỆU USER ĐỂ HOME-LAYOUT.JS CÓ THÔNG TIN
                    localStorage.setItem('currentUser', JSON.stringify({
                        username: userData.username,
                        fullName: userData.fullName,
                        email: userData.email,
                        phone: userData.phone,
                        roles: userData.roles || []
                    }));


                    messageElement.textContent = 'Đăng nhập thành công!';
                    messageElement.classList.add('success');

                    // 3. LOGIC CHUYỂN HƯỚNG MỚI: CHUYỂN TẤT CẢ VỀ home.html
                    const redirectUrl = '/html/home.html'; // Chỉ chuyển hướng về home.html

                    setTimeout(() => {
                        window.location.href = redirectUrl;
                    }, 1000);

                } catch (error) {
                    console.error('Lỗi lấy chi tiết User:', error);
                    messageElement.textContent = 'Đăng nhập thành công nhưng không lấy được thông tin chi tiết. Vui lòng liên hệ quản trị.';
                    messageElement.classList.add('error');
                }

            } else {
                // Đăng nhập thất bại (Status 401 Unauthorized) hoặc lỗi khác
                const data = await response.json().catch(() => ({})); // Đảm bảo không bị lỗi nếu body rỗng
                if (response.status === 401 || response.status === 403) {
                    messageElement.textContent = data.message || 'Tên đăng nhập hoặc mật khẩu không hợp lệ.';
                } else {
                    messageElement.textContent = `Lỗi ${response.status}: ${data.message || 'Có lỗi xảy ra trên máy chủ.'}`;
                }
                messageElement.classList.add('error');
            }

        } catch (error) {
            // Lỗi kết nối mạng, lỗi parse JSON, v.v.
            console.error('Lỗi khi kết nối với API:', error);
            messageElement.textContent = 'Không thể kết nối với máy chủ. Vui lòng kiểm tra mạng.';
            messageElement.classList.add('error');
        }
    });
});