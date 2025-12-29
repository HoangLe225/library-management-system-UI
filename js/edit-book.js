document.addEventListener('DOMContentLoaded', async () => {
    // --- KHỞI TẠO VÀ KIỂM TRA ---
    const urlParams = new URLSearchParams(window.location.search);
    const bookId = urlParams.get('id');
    const authString = localStorage.getItem('jwtToken');

    if (!bookId || !authString) {
        document.getElementById('loading-status').textContent = 'Lỗi: Không tìm thấy ID sách hoặc thông tin xác thực.';
        return;
    }

    const bookApiUrl = `http://localhost:8080/api/v1/books/${bookId}`;
    
    // Biến lưu trữ số lượng sách đang được mượn (được tính toán từ dữ liệu tải về)
    let loanedCopies = 0; 
    

    // --- 1. Hàm Tải Chi tiết Sách ---
    async function fetchBookData() {
        const loadingStatus = document.getElementById('loading-status');
        loadingStatus.textContent = 'Đang tải dữ liệu...';
        
        try {
            const response = await fetch(bookApiUrl, {
                headers: { 'Authorization': `Bearer ${authString}` }
            });

            if (response.ok) {
                const book = await response.json();
                
                // Tính toán số sách đang được mượn (để kiểm tra logic khi update)
                loanedCopies = book.totalCopies - book.availableCopies;

                // Điền dữ liệu vào form
                document.getElementById('edit-id').value = book.id;
                document.getElementById('book-display-title').textContent = book.title;
                
                document.getElementById('edit-isbn').value = book.isbn || '';
                document.getElementById('edit-title').value = book.title || '';
                document.getElementById('edit-author').value = book.author || '';
                document.getElementById('edit-year').value = book.year || '';
                
                document.getElementById('edit-totalCopies').value = book.totalCopies;
                document.getElementById('edit-availableCopies').value = book.availableCopies;

                document.getElementById('edit-form').style.display = 'block';
                loadingStatus.style.display = 'none';

            } else if (response.status === 404) {
                 loadingStatus.textContent = 'Lỗi: Không tìm thấy sách.';
            } else {
                 loadingStatus.textContent = 'Lỗi truy cập dữ liệu.';
            }

        } catch (error) {
            loadingStatus.textContent = 'Lỗi kết nối mạng.';
        }
    }


    // --- 2. Xử lý Submit Form (Gửi PUT) ---
    document.getElementById('edit-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const messageElement = document.getElementById('message');
        
        const newTotalCopies = parseInt(document.getElementById('edit-totalCopies').value);
        
        // --- KIỂM TRA NGHIỆP VỤ ---
        if (isNaN(newTotalCopies) || newTotalCopies < 0) {
            messageElement.textContent = 'Lỗi: Tổng số bản sao phải là một số không âm.';
            messageElement.className = 'message error';
            return;
        }

        // Kiểm tra logic: Tổng số lượng mới không được nhỏ hơn số lượng đang cho mượn
        if (newTotalCopies < loanedCopies) {
            messageElement.textContent = `Lỗi: Tổng số bản sao (${newTotalCopies}) không thể nhỏ hơn số sách đang mượn (${loanedCopies}).`;
            messageElement.className = 'message error';
            return;
        }

        const updateData = {
            // ID không cần thiết trong body nhưng giữ lại để đồng bộ với một số API style
            // id: bookId, 
            isbn: document.getElementById('edit-isbn').value,
            title: document.getElementById('edit-title').value,
            author: document.getElementById('edit-author').value,
            year: document.getElementById('edit-year').value ? parseInt(document.getElementById('edit-year').value) : null,
            totalCopies: newTotalCopies,
            // (Không cần gửi availableCopies, Backend sẽ tính toán dựa trên totalCopies và loanedCopies)
            // Tuy nhiên, gửi cả hai có thể giúp đồng bộ với một số backend đơn giản hơn.
            // availableCopies: newTotalCopies - loanedCopies 
        };

        messageElement.textContent = 'Đang lưu...';
        messageElement.className = 'message';

        try {
            const response = await fetch(bookApiUrl, {
                method: 'PUT',
                headers: {
                    'Authorization': `Bearer ${authString}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(updateData)
            });

            // Backend có thể trả về lỗi 400 nếu Total < Loaned
            if (response.status === 400) {
                 const errorData = await response.json();
                 messageElement.textContent = errorData.details[0].message || 'Lỗi nghiệp vụ khi cập nhật số lượng.';
                 messageElement.classList.add('error');
                 return;
            }

            const data = await response.json();

            if (response.ok) {
                messageElement.textContent = 'Cập nhật sách thành công!';
                messageElement.classList.add('success');
                
                // Cập nhật trường hiển thị Available Copies sau khi thành công
                document.getElementById('edit-availableCopies').value = updateData.availableCopies;
                
                // Chuyển hướng về dashboard sau 1.5s
                setTimeout(() => {
                    window.location.href = '/html/home.html';
                }, 1500);
            } else {
                messageElement.textContent = data.details[0].message || 'Lỗi khi cập nhật sách.';
                messageElement.classList.add('error');
            }
        } catch (error) {
            messageElement.textContent = 'Lỗi kết nối mạng khi lưu.';
            messageElement.classList.add('error');
        }
    });

    // --- KHỞI CHẠY ---
    await fetchBookData();
});