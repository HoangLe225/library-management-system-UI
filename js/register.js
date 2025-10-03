document.addEventListener('DOMContentLoaded', () => {
    const registerForm = document.getElementById('register-form');
    const messageElement = document.getElementById('message');

    // Lấy tất cả các input fields mới
    const usernameInput = document.getElementById('reg-username');
    const passwordInput = document.getElementById('reg-password');
    const fullNameInput = document.getElementById('reg-fullName');
    const emailInput = document.getElementById('reg-email');
    const phoneInput = document.getElementById('reg-phone');

    const apiUrl = 'http://localhost:8080/api/v1/auth/register';

    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault(); 
        
        // 1. Thu thập dữ liệu từ form
        const username = usernameInput.value;
        const password = passwordInput.value;
        const fullName = fullNameInput.value;
        const email = emailInput.value;
        const phone = phoneInput.value;
        const roles = ['MEMBER'];

        // Reset thông báo
        messageElement.textContent = '';
        messageElement.className = 'message';

        try {
            // 2. Gửi yêu cầu POST với JSON body chứa tất cả các trường
            const response = await fetch(apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                // Tạo JSON body với tất cả các trường mới
                body: JSON.stringify({ 
                    username, 
                    password, 
                    fullName,
                    email,
                    phone,
                    roles
                }), 
            });

            const data = await response.json(); 

            // 3. Xử lý phản hồi
            if (response.ok) {
                messageElement.textContent = data.message || 'Tài khoản đã được tạo thành công!';
                messageElement.classList.add('success');
                
                // Chuyển hướng đến trang đăng nhập sau khi đăng ký thành công
                setTimeout(() => {
                     // Dùng đường dẫn sạch /login nếu đã cấu hình WebConfig
                     window.location.href = '/html/login.html'; 
                }, 1500);

            } else {
                // Xử lý lỗi 409 Conflict hoặc lỗi khác
                messageElement.textContent = data.message || 'Đăng ký thất bại. Username có thể đã tồn tại.';
                messageElement.classList.add('error');
            }

        } catch (error) {
            console.error('Lỗi khi kết nối với API:', error);
            messageElement.textContent = 'Không thể kết nối với máy chủ. Vui lòng thử lại.';
            messageElement.classList.add('error');
        }
    });
});