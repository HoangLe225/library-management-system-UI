document.addEventListener('DOMContentLoaded', () => {
    // --- KHỞI TẠO VÀ KIỂM TRA ---
    const authString = localStorage.getItem('jwtToken');

    if (!authString) {
        document.getElementById('message').textContent = 'Lỗi: Không tìm thấy thông tin xác thực. Vui lòng đăng nhập lại.';
        document.getElementById('message').classList.add('error');
        return;
    }

    const bookApiUrl = 'http://localhost:8080/api/v1/books'; // URL POST không cần ID
    
    // --- Xử lý Submit Form (Gửi POST) ---
    document.getElementById('add-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const messageElement = document.getElementById('message');
        
        const totalCopiesValue = document.getElementById('add-totalCopies').value;
        const newTotalCopies = parseInt(totalCopiesValue);
        
        // --- KIỂM TRA NGHIỆP VỤ (ĐƠN GIẢN) ---
        if (isNaN(newTotalCopies) || newTotalCopies <= 0) {
            messageElement.textContent = 'Lỗi: Tổng số bản sao phải là một số nguyên dương.';
            messageElement.className = 'message error';
            return;
        }

        const newBookData = {
            isbn: document.getElementById('add-isbn').value,
            title: document.getElementById('add-title').value,
            author: document.getElementById('add-author').value,
            year: document.getElementById('add-year').value ? parseInt(document.getElementById('add-year').value) : null,
            totalCopies: newTotalCopies,
            // Khi tạo mới, Available Copies luôn bằng Total Copies
            availableCopies: newTotalCopies 
        };

        messageElement.textContent = 'Đang thêm sách...';
        messageElement.className = 'message';

        try {
            const response = await fetch(bookApiUrl, {
                method: 'POST', // Thay đổi từ PUT sang POST
                headers: {
                    'Authorization': `Bearer ${authString}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(newBookData)
            });

            const data = await response.json();

            if (response.ok) {
                messageElement.textContent = `Thêm sách "${newBookData.title}" thành công!`;
                messageElement.classList.add('success');
                
                // Reset form sau khi thêm thành công
                document.getElementById('add-form').reset();
                document.getElementById('add-totalCopies').value = 1; // Đặt lại giá trị mặc định

                // Chuyển hướng về dashboard sau 1.5s
                setTimeout(() => {
                    window.location.href = '/html/home.html';
                }, 1500);
            } else {
                // Xử lý các lỗi từ Backend (ví dụ: ISBN trùng lặp, lỗi xác thực)
                messageElement.textContent = data.details[0].message || 'Lỗi khi thêm sách mới.';
                messageElement.classList.add('error');
            }
        } catch (error) {
            messageElement.textContent = 'Lỗi kết nối mạng khi lưu.';
            messageElement.classList.add('error');
        }
    });
});