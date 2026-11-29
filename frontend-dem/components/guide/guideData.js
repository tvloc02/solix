// Dữ liệu tài liệu Hướng dẫn sử dụng Hệ thống DEM (Digital Evidence Management)

export const GUIDE_SECTIONS = [
    {
        id: 'tong-quan',
        title: 'TỔNG QUAN HỆ THỐNG',
        items: [
            {
                id: '10-buoc-su-dung-dem',
                title: '10 bước sử dụng DEM',
                badge: 'Nổi bật',
                summary: 'Quy trình chuẩn 10 bước để triển khai và sử dụng hệ thống Quản lý minh chứng và Báo cáo Tự đánh giá (DEM) cho Nhà trường và các Đơn vị.',
                updatedAt: '14/09/2026',
                category: 'TỔNG QUAN HỆ THỐNG',
                subsections: [
                    {
                        id: 'buoc-1-dang-nhap',
                        title: '1. Đăng nhập và Khởi tạo phiên làm việc',
                        role: 'Tất cả người dùng (Admin, Manager, Evaluator, Reporter)',
                        account: 'Email tổ chức CMC University (@cmc.edu.vn) hoặc tài khoản quản trị (admin)',
                        path: 'Trang đăng nhập DEM → Đăng nhập bằng Microsoft hoặc Tài khoản CSDL',
                        operation: 'Truy cập cổng DEM, chọn phương thức đăng nhập SSO qua Azure AD Microsoft hoặc nhập tên đăng nhập/mật khẩu quản trị được cấp.',
                        steps: [
                            'Truy cập vào địa chỉ hệ thống DEM trên trình duyệt.',
                            'Để đăng nhập SSO: Nhấn nút "Đăng nhập bằng Microsoft" và chọn tài khoản email CMC University (@cmc.edu.vn).',
                            'Để đăng nhập Quản trị: Nhập tên đăng nhập "admin" và mật khẩu quản trị "Cmc@2026", sau đó nhấn "Đăng nhập".',
                            'Sau khi đăng nhập thành công, hệ thống sẽ tự động chuyển hướng tới Bảng điều khiển (Dashboard) tương ứng với vai trò của bạn.'
                        ],
                        tip: 'Nên ghi nhớ mật khẩu hoặc sử dụng trình duyệt hỗ trợ SSO để đăng nhập nhanh chóng trong các lần sau.',
                        image: {
                            title: 'Giao diện Đăng nhập hệ thống DEM (Hỗ trợ SSO Microsoft & CSDL)',
                            caption: '1. Form nhập email/tên đăng nhập và mật khẩu | 2. Nút đăng nhập SSO Microsoft CMC University',
                            url: '/images/LoginVer3.png',
                            highlights: [
                                { label: '1. Chọn tài khoản / nhập mật khẩu', color: 'red' },
                                { label: '2. Đăng nhập bằng Microsoft SSO', color: 'blue' }
                            ]
                        },
                        video: {
                            title: 'Video hướng dẫn Bước 1: Đăng nhập và kích hoạt tài khoản DEM',
                            duration: '02:45',
                            url: 'https://www.youtube.com',
                            embedUrl: '',
                            placeholderText: 'Video demo quy trình đăng nhập SSO Microsoft và đăng nhập tài khoản Quản trị hệ thống DEM'
                        }
                    },
                    {
                        id: 'buoc-2-chu-ky-danh-gia',
                        title: '2. Khai báo Chu kỳ & Giai đoạn đánh giá',
                        role: 'Quản trị viên hệ thống (Admin) / Cán bộ Quản lý (Manager)',
                        account: 'Tài khoản admin hoặc Manager',
                        path: 'Trang chủ → Chu kỳ đánh giá → Danh sách chu kỳ → Thêm chu kỳ mới',
                        operation: 'Thiết lập năm học / chu kỳ kiểm định chất lượng cơ sở giáo dục hoặc chương trình đào tạo, kèm các giai đoạn đánh giá cụ thể.',
                        steps: [
                            'Tại thanh điều hướng bên trái, chọn "Chu kỳ đánh giá".',
                            'Nhấn nút "+ Thêm chu kỳ mới" ở góc trên bên phải trang.',
                            'Nhập tên chu kỳ (Ví dụ: Chu kỳ kiểm định CTĐT 2024 - 2029), chọn khoảng thời gian bắt đầu và kết thúc.',
                            'Khai báo các giai đoạn phụ (Sub-cycles) tương ứng với từng mốc báo cáo giữa kỳ hoặc cuối kỳ.',
                            'Nhấn "Lưu cấu hình" để kích hoạt chu kỳ trên toàn hệ thống.'
                        ],
                        tip: 'Mỗi chuyên đề hoặc tiêu chuẩn có thể gắn với một hoặc nhiều chu kỳ đánh giá tương ứng.',
                        image: {
                            title: 'Thiết lập Chu kỳ và Giai đoạn đánh giá',
                            caption: '1. Nút thêm mới chu kỳ | 2. Bảng khai báo giai đoạn phụ | 3. Chọn thời gian hiệu lực | 4. Nút lưu cấu hình',
                            url: '/images/cmc_data.png',
                            highlights: [
                                { label: '1. Thêm chu kỳ mới', color: 'red' },
                                { label: '2. Phân kỳ đánh giá', color: 'green' }
                            ]
                        },
                        video: {
                            title: 'Video hướng dẫn Bước 2: Thiết lập chu kỳ và cấu trúc niên khóa',
                            duration: '03:15',
                            url: 'https://www.youtube.com',
                            placeholderText: 'Video minh họa thao tác tạo mới chu kỳ, phân chia giai đoạn và phân quyền niên khóa'
                        }
                    },
                    {
                        id: 'buoc-3-anh-chu-ky-mau',
                        title: '3. Khai báo (up) ảnh chữ ký mẫu lên DEM',
                        role: 'Admin nhà trường / Quản trị viên hệ thống',
                        account: 'Tài khoản admin',
                        path: 'Trang chủ → Cấu hình → Thông tin ký',
                        operation: 'Khai báo ảnh mẫu chữ ký (không dấu/có dấu) và con dấu của từng cán bộ/giảng viên phục vụ ký số và chứng thực hồ sơ minh chứng điện tử.',
                        steps: [
                            'Truy cập vào menu "Cấu hình hệ thống" → chọn "Thông tin ký".',
                            'Tại ô tìm kiếm: Gõ họ tên hoặc mã định danh của cán bộ cần gán ảnh chữ ký mẫu (Ví dụ: Nguyễn Ngọc Minh).',
                            'Tại cột "Ảnh chữ ký không có họ và tên": Nhấn nút "Cập nhật" (icon bút vẽ) để tải tệp ảnh chữ ký số 1 từ máy tính lên.',
                            'Tại cột "Ảnh chữ ký có họ và tên / cùng con dấu": Nhấn nút "Cập nhật" để tải tệp ảnh chữ ký số 2 tương ứng.',
                            'Kiểm tra phương thức ký CA (Viettel MySign, SmartCA hoặc USB Token) và số điện thoại liên kết.',
                            'Click vào nút "Lưu" (góc trên bên phải) để lưu toàn bộ ảnh chữ ký vào hồ sơ hệ thống.'
                        ],
                        tip: 'Ảnh chữ ký nên dùng định dạng PNG trong suốt (transparent background), độ phân giải sắc nét từ 300x150px trở lên để chữ ký khi in ra báo cáo rõ đẹp.',
                        image: {
                            title: 'Màn hình Khai báo và Tải lên Ảnh chữ ký mẫu (Theo chuẩn eDoc)',
                            caption: '1. Tìm người cần gán ảnh | 2. Click vào đây để tải ảnh số 1 | 3. Click vào đây để tải ảnh số 2 | 4. Click vào đây để "Lưu" ảnh vào hệ thống',
                            url: '/images/backgroundVer5.png',
                            mockupType: 'signature_table',
                            highlights: [
                                { label: '1. Tìm người cần gán ảnh', color: 'red' },
                                { label: '2. Tải ảnh số 1', color: 'red' },
                                { label: '3. Tải ảnh số 2', color: 'red' },
                                { label: '4. Click "Lưu"', color: 'red' }
                            ]
                        },
                        video: {
                            title: 'Video hướng dẫn Bước 3: Cắt ảnh chữ ký trong suốt và tải lên hệ thống DEM',
                            duration: '04:10',
                            url: 'https://www.youtube.com',
                            placeholderText: 'Video hướng dẫn cách scan chữ ký, tách nền trong suốt và thao tác cập nhật chữ ký điện tử'
                        }
                    },
                    {
                        id: 'buoc-4-khai-bao-minh-chung',
                        title: '4. Khai báo (up) minh chứng và đính kèm tiêu chí',
                        role: 'Kiểm định viên / Thành viên nhóm chuyên trách (Reporter)',
                        account: 'Tài khoản Reporter hoặc Evaluator',
                        path: 'Trang chủ → Quản lý minh chứng → Thêm mới minh chứng',
                        operation: 'Khai báo thông tin chi tiết của minh chứng (Mã MC, Tên MC, Số hiệu/Ngày ban hành, Nơi ban hành) và tải lên các tệp tài liệu PDF/Word.',
                        steps: [
                            'Tại menu bên trái, truy cập vào "Quản lý minh chứng" (Evidence Management).',
                            'Nhấn nút "+ Thêm minh chứng" trên thanh công cụ tiêu đề.',
                            'Nhập thông tin bắt buộc: Tên minh chứng, Mã số minh chứng theo chuẩn (Ví dụ: [H1-1.01-01]), Cơ quan ban hành, Ngày ký.',
                            'Kéo thả tệp tài liệu (PDF, Word, Excel, Scan ảnh) vào vùng tải lên.',
                            'Chọn Tiêu chuẩn và Tiêu chí liên kết (có thể gắn 1 minh chứng vào nhiều tiêu chí khác nhau).',
                            'Nhấn nút "Lưu và Phê duyệt" hoặc "Lưu nháp".'
                        ],
                        tip: 'Hệ thống DEM hỗ trợ OCR tự động đọc trích xuất nội dung văn bản trong file PDF và ảnh scan để tìm kiếm toàn văn.',
                        image: {
                            title: 'Màn hình Khai báo Minh chứng và Upload tệp tài liệu',
                            caption: '1. Nhập mã và tên minh chứng | 2. Tải tệp đính kèm | 3. Chọn tiêu chí liên kết | 4. Lưu minh chứng',
                            url: '/images/cmc_data.png',
                            highlights: [
                                { label: '1. Mã & Tên minh chứng', color: 'blue' },
                                { label: '2. Tải tệp đính kèm', color: 'green' },
                                { label: '3. Gán tiêu chuẩn/tiêu chí', color: 'orange' }
                            ]
                        },
                        video: {
                            title: 'Video hướng dẫn Bước 4: Tải lên và đánh mã minh chứng tự động',
                            duration: '05:20',
                            url: 'https://www.youtube.com',
                            placeholderText: 'Video chi tiết các quy tắc mã hóa minh chứng, tải nhiều tệp cùng lúc và phân loại tài liệu'
                        }
                    },
                    {
                        id: 'buoc-5-cay-minh-chung',
                        title: '5. Quản lý cây minh chứng (Evidence Tree) & Tìm kiếm thông minh',
                        role: 'Kiểm định viên / Quản lý / Ban Giám hiệu',
                        account: 'Tất cả các tài khoản',
                        path: 'Trang chủ → Cây minh chứng (Evidence Tree)',
                        operation: 'Theo dõi trực quan cây phân cấp Minh chứng theo từng Tiêu chuẩn - Tiêu chí - Mốc thời gian, kiểm tra độ phủ minh chứng.',
                        steps: [
                            'Chọn "Cây minh chứng" trên menu điều hướng.',
                            'Mở rộng từng nút Tiêu chuẩn để xem danh sách các Tiêu chí con và số lượng minh chứng đã thu thập.',
                            'Nhấp vào từng minh chứng để xem trước (preview) tài liệu trực tiếp không cần tải về máy.',
                            'Sử dụng bộ lọc theo Trạng thái (Đã duyệt, Chờ duyệt, Thiếu minh chứng) để rà soát tiến độ.'
                        ],
                        tip: 'Có thể xuất thống kê cây minh chứng ra bảng Excel để phục vụ họp Hội đồng Tự đánh giá.',
                        image: {
                            title: 'Sơ đồ Cây minh chứng trực quan theo Tiêu chuẩn và Tiêu chí',
                            caption: 'Cây thư mục hiển thị số lượng minh chứng thu thập, tỷ lệ hoàn thành và tính trạng phê duyệt',
                            url: '/images/backgroundVer5.png',
                            highlights: [
                                { label: 'Cây phân cấp Tiêu chuẩn - Tiêu chí', color: 'blue' },
                                { label: 'Trình xem trước tài liệu PDF', color: 'purple' }
                            ]
                        },
                        video: {
                            title: 'Video hướng dẫn Bước 5: Thao tác trên Cây minh chứng và trích xuất số liệu',
                            duration: '03:45',
                            url: 'https://www.youtube.com',
                            placeholderText: 'Video hướng dẫn điều hướng cây thư mục, tìm kiếm nhanh và kiểm tra liên kết chéo'
                        }
                    },
                    {
                        id: 'buoc-6-viet-bao-cao',
                        title: '6. Viết báo cáo Tiêu chí và Báo cáo Tiêu chuẩn',
                        role: 'Thành viên nhóm chuyên trách / Cán bộ viết báo cáo (Reporter)',
                        account: 'Tài khoản Reporter hoặc Manager',
                        path: 'Trang chủ → Báo cáo → Báo cáo tiêu chí / Báo cáo tiêu chuẩn',
                        operation: 'Thực hiện soạn thảo nội dung tự đánh giá theo 4 phần quy định: Mô tả hiện trạng, Điểm mạnh, Điểm tồn tại và Kế hoạch cải tiến chất lượng.',
                        steps: [
                            'Vào menu "Báo cáo" → chọn loại báo cáo cần soạn thảo (Báo cáo tiêu chí hoặc Báo cáo tiêu chuẩn).',
                            'Chọn Tiêu chuẩn và Tiêu chí được phân công phụ trách.',
                            'Sử dụng trình soạn thảo Rich-Text để viết nội dung: Mô tả hiện trạng, phân tích dẫn chứng.',
                            'Chèn trích dẫn minh chứng: Đặt con trỏ tại vị trí cần chèn, nhấn nút "Chèn minh chứng" và chọn mã MC tương ứng (ví dụ: [H1-1.01-01]).',
                            'Nhấn "Lưu nháp" hoặc "Gửi duyệt" cho Trưởng nhóm chuyên trách.'
                        ],
                        tip: 'Sử dụng nút "Trợ lý AI" để nhận gợi ý phân tích điểm mạnh, điểm tồn tại dựa trên các minh chứng đã nạp vào hệ thống.',
                        image: {
                            title: 'Trình soạn thảo Báo cáo Tiêu chí tích hợp trích dẫn minh chứng',
                            caption: '1. Form soạn thảo 4 mục chuẩn | 2. Trình trích dẫn mã minh chứng | 3. Trợ lý AI gợi ý nội dung',
                            url: '/images/cmc_data.png',
                            highlights: [
                                { label: '1. Nội dung báo cáo', color: 'blue' },
                                { label: '2. Mã trích dẫn minh chứng', color: 'green' }
                            ]
                        },
                        video: {
                            title: 'Video hướng dẫn Bước 6: Soạn thảo báo cáo tự đánh giá và liên kết minh chứng',
                            duration: '06:15',
                            url: 'https://www.youtube.com',
                            placeholderText: 'Video hướng dẫn cách viết báo cáo theo mẫu chuẩn của Bộ GD&ĐT và AUN-QA'
                        }
                    },
                    {
                        id: 'buoc-7-ai-tro-ly',
                        title: '7. Tận dụng Trợ lý AI phân tích và tóm tắt minh chứng',
                        role: 'Cán bộ quản lý, Kiểm định viên, Người viết báo cáo',
                        account: 'Tất cả các tài khoản',
                        path: 'Trang chủ → Trợ lý AI (Chatbot AI)',
                        operation: 'Hỏi đáp với AI về dữ liệu minh chứng đã tải lên, tóm tắt tài liệu văn bản dài, gợi ý hoàn thiện điểm tồn tại và kế hoạch hành động.',
                        steps: [
                            'Nhấp vào biểu tượng "Trợ lý AI" trên thanh menu bên trái hoặc nút AI tại trang chi tiết tiêu chí.',
                            'Nhập câu hỏi hoặc yêu cầu (Ví dụ: "Hãy tóm tắt các minh chứng liên quan đến chuẩn đầu ra CTĐT năm 2024").',
                            'AI sẽ tự động tra cứu trong kho vector database của DEM và đưa ra câu trả lời kèm trích dẫn nguồn văn bản.',
                            'Có thể sao chép nhanh câu trả lời của AI vào bài báo cáo của bạn.'
                        ],
                        tip: 'AI được huấn luyện chuyên sâu theo chuẩn kiểm định MOET, AUN-QA và ABET nên các phân tích rất bám sát tiêu chí.',
                        image: {
                            title: 'Giao diện Trợ lý AI hỗ trợ phân tích kiểm định chất lượng',
                            caption: 'Hộp thoại tương tác thông minh với kho dữ liệu minh chứng trường đại học',
                            url: '/images/LoginVer3.png',
                            highlights: [
                                { label: 'Khung hội thoại AI', color: 'purple' },
                                { label: 'Trích dẫn nguồn minh chứng gốc', color: 'blue' }
                            ]
                        },
                        video: {
                            title: 'Video hướng dẫn Bước 7: Khai thác sức mạnh AI trong việc viết báo cáo kiểm định',
                            duration: '04:50',
                            url: 'https://www.youtube.com',
                            placeholderText: 'Video minh họa các câu lệnh prompt mẫu hiệu quả nhất khi làm việc với AI'
                        }
                    },
                    {
                        id: 'buoc-8-phe-duyet-bao-cao',
                        title: '8. Phê duyệt & Đánh giá nội bộ',
                        role: 'Cán bộ Quản lý (Manager) / Trưởng ban Thư ký',
                        account: 'Tài khoản Manager hoặc Admin',
                        path: 'Trang chủ → Báo cáo → Danh sách báo cáo cần duyệt',
                        operation: 'Rà soát tính đầy đủ của báo cáo, đối chiếu minh chứng, cho ý kiến nhận xét và phê duyệt hoặc yêu cầu chỉnh sửa lại.',
                        steps: [
                            'Vào danh mục báo cáo chờ duyệt.',
                            'Đọc nội dung và kiểm tra tính hợp lệ của các liên kết minh chứng đính kèm.',
                            'Nhập ý kiến đánh giá, nhận xét chi tiết cho từng mục.',
                            'Chọn trạng thái: "Phê duyệt" (Approved) hoặc "Yêu cầu chỉnh sửa" (Needs Revision).'
                        ],
                        tip: 'Hệ thống sẽ gửi thông báo tức thời (In-App và Email) đến người phụ trách khi báo cáo có nhận xét mới.',
                        image: {
                            title: 'Màn hình Thẩm định và Phê duyệt Báo cáo',
                            caption: 'Giao diện nhận xét hai chiều giữa Ban Thư ký và Nhóm Chuyên trách',
                            url: '/images/backgroundVer5.png',
                            highlights: [
                                { label: 'Khung nhận xét góp ý', color: 'orange' },
                                { label: 'Nút phê duyệt / trả lại', color: 'red' }
                            ]
                        },
                        video: {
                            title: 'Video hướng dẫn Bước 8: Quy trình kiểm tra, thẩm định và duyệt báo cáo',
                            duration: '03:30',
                            url: 'https://www.youtube.com',
                            placeholderText: 'Video hướng dẫn quy trình phê duyệt nhiều cấp độ và quản lý phiên bản'
                        }
                    },
                    {
                        id: 'buoc-9-tong-hop-xuat-bao-cao',
                        title: '9. Tổng hợp Báo cáo TĐG tổng thể và Xuất tài liệu (Word/PDF)',
                        role: 'Cán bộ Quản lý / Thư ký Hội đồng',
                        account: 'Tài khoản Manager hoặc Admin',
                        path: 'Trang chủ → Báo cáo → Báo cáo TĐG → Xuất báo cáo',
                        operation: 'Hệ thống tự động gom toàn bộ báo cáo các tiêu chí và tiêu chuẩn thành cuốn Báo cáo Tự đánh giá hoàn chỉnh và xuất ra định dạng Word/PDF kèm mục lục và phụ lục minh chứng.',
                        steps: [
                            'Chọn mục "Báo cáo TĐG tổng thể".',
                            'Kiểm tra bảng tổng hợp điểm số, mức độ đạt được của toàn bộ các tiêu chí.',
                            'Nhấn nút "Xuất file" trên thanh tiêu đề trang.',
                            'Chọn định dạng xuất: Microsoft Word (.docx), PDF (.pdf) hoặc Bảng kê minh chứng Excel (.xlsx).',
                            'Tải file về máy để ký số hoặc in ấn đóng quyển nộp cho Đoàn đánh giá ngoài.'
                        ],
                        tip: 'File Word xuất ra đã được định dạng chuẩn font Time New Roman, căn lề 3-2-2-2, bảng biểu và mục lục tự động đúng chuẩn Bộ Giáo dục.',
                        image: {
                            title: 'Xuất Báo cáo Tự đánh giá và Bảng danh mục minh chứng',
                            caption: '1. Nút Export Word | 2. Nút Export Excel | 3. Tùy chọn chèn phụ lục ảnh chữ ký mẫu',
                            url: '/images/cmc_data.png',
                            highlights: [
                                { label: 'Xuất báo cáo DOCX chuẩn Bộ', color: 'blue' },
                                { label: 'Bảng kê phụ lục minh chứng XLSX', color: 'green' }
                            ]
                        },
                        video: {
                            title: 'Video hướng dẫn Bước 9: Xuất báo cáo hoàn chỉnh và đóng gói hồ sơ minh chứng',
                            duration: '04:15',
                            url: 'https://www.youtube.com',
                            placeholderText: 'Video hướng dẫn tùy chỉnh template mẫu in ấn và xuất trọn gói hồ sơ số hóa'
                        }
                    },
                    {
                        id: 'buoc-10-luu-tru-ban-giao',
                        title: '10. Lưu trữ, Sao lưu dữ liệu & Phục vụ Đánh giá ngoài',
                        role: 'Quản trị viên hệ thống (Admin)',
                        account: 'Tài khoản admin',
                        path: 'Trang chủ → Cấu hình hệ thống → Lịch sử hoạt động / Sao lưu',
                        operation: 'Đóng băng dữ liệu đợt đánh giá, tạo tài khoản người xem (Viewer/Đoàn chuyên gia ĐGN) để kiểm tra minh chứng trực tuyến.',
                        steps: [
                            'Sau khi hoàn tất đợt TĐG, Admin tiến hành khóa chu kỳ để tránh các thay đổi ngoài ý muốn.',
                            'Tạo tài khoản với vai trò "Đoàn đánh giá ngoài" (External Evaluator) hoặc "Viewer" với quyền chỉ xem.',
                            'Cung cấp tài khoản cho Đoàn chuyên gia kiểm định để truy cập tra cứu minh chứng số hóa nhanh chóng.',
                            'Thực hiện sao lưu cơ sở dữ liệu và lưu trữ an toàn trên máy chủ đám mây.'
                        ],
                        tip: 'Tài khoản Đoàn đánh giá ngoài được cấp quyền truy cập nhanh qua mã QR hoặc đường link định danh an toàn.',
                        image: {
                            title: 'Quản lý Đợt đánh giá và Cấp quyền cho Đoàn Đánh giá ngoài',
                            caption: 'Cấu hình phân quyền truy cập an toàn và sao lưu toàn vẹn dữ liệu hồ sơ',
                            url: '/images/backgroundVer5.png',
                            highlights: [
                                { label: 'Khóa chu kỳ kiểm định', color: 'red' },
                                { label: 'Cấp quyền Đoàn chuyên gia ĐGN', color: 'blue' }
                            ]
                        },
                        video: {
                            title: 'Video hướng dẫn Bước 10: Quy trình phục vụ đoàn đánh giá ngoài trực tuyến',
                            duration: '03:55',
                            url: 'https://www.youtube.com',
                            placeholderText: 'Video hướng dẫn bàn giao hồ sơ minh chứng và hỗ trợ đoàn chuyên gia tra cứu dữ liệu'
                        }
                    }
                ]
            },
            {
                id: 'danh-muc-chuc-nang',
                title: 'Danh mục tính năng chính trên DEM',
                summary: 'Bản đồ tổng thể các phân hệ và công cụ hỗ trợ công tác đảm bảo chất lượng và kiểm định giáo dục trên nền tảng số.',
                updatedAt: '14/09/2026',
                category: 'TỔNG QUAN HỆ THỐNG',
                subsections: [
                    {
                        id: 'danh-muc-cac-module',
                        title: '1. Các phân hệ nòng cốt của DEM',
                        role: 'Quản trị viên & Cán bộ chuyên trách',
                        account: 'Tất cả tài khoản',
                        path: 'Menu chính → Các phân hệ chức năng',
                        operation: 'Hệ thống DEM được xây dựng thành 6 khối module tích hợp chặt chẽ.',
                        steps: [
                            'Phân hệ Quản lý Minh chứng: Tải lên, phân loại, gắn thẻ mã hiệu, lưu trữ đám mây và OCR tìm kiếm văn bản.',
                            'Phân hệ Báo cáo Tự đánh giá: Soạn thảo báo cáo theo tiêu chuẩn, liên kết minh chứng động, gợi ý AI.',
                            'Phân hệ Quản lý Cấu trúc Đánh giá: Quản lý Chuyên đề, Chu kỳ, Tiêu chuẩn, Tiêu chí.',
                            'Phân hệ Giao việc & Phân công nhiệm vụ: Quản lý tiến độ thu thập minh chứng và viết báo cáo của các nhóm.',
                            'Phân hệ Trợ lý AI: Chatbot hỏi đáp kho dữ liệu minh chứng, tự động tóm tắt và kiểm tra độ tin cậy.',
                            'Phân hệ Quản trị Hệ thống: Quản lý người dùng, phân quyền chi tiết, cấu hình chữ ký số và nhật ký hoạt động.'
                        ],
                        tip: 'Các module được đồng bộ dữ liệu thời gian thực giúp lãnh đạo trường nắm bắt tiến độ từng phút.',
                        image: {
                            title: 'Kiến trúc chức năng tổng thể của Hệ thống DEM',
                            caption: 'Sơ đồ liên kết giữa CSDL Minh chứng, Trợ lý AI và Báo cáo Tự đánh giá',
                            url: '/images/cmc_data.png',
                            highlights: [
                                { label: '6 Khối phân hệ chức năng', color: 'blue' }
                            ]
                        },
                        video: {
                            title: 'Video giới thiệu tổng quan hệ thống DEM và các phân hệ',
                            duration: '05:00',
                            url: 'https://www.youtube.com',
                            placeholderText: 'Video giới thiệu toàn diện về giải pháp chuyển đổi số công tác kiểm định chất lượng giáo dục'
                        }
                    }
                ]
            }
        ]
    },
    {
        id: 'vai-tro',
        title: 'HDSD THEO VAI TRÒ NGƯỜI DÙNG',
        items: [
            {
                id: 'vai-tro-admin',
                title: 'Quản trị viên hệ thống (Admin)',
                summary: 'Hướng dẫn chi tiết dành riêng cho Quản trị viên hệ thống: Quản lý tài khoản, phân quyền, cấu hình chu kỳ và bảo mật.',
                updatedAt: '14/09/2026',
                category: 'HDSD THEO VAI TRÒ NGƯỜI DÙNG',
                subsections: [
                    {
                        id: 'admin-quan-ly-nguoi-dung',
                        title: '1. Quản lý người dùng và phân quyền',
                        role: 'Quản trị viên (admin)',
                        account: 'Tài khoản admin',
                        path: 'Trang chủ → Quản lý người dùng → Danh sách người dùng',
                        operation: 'Thêm mới tài khoản, phân quyền theo vai trò (Admin, Manager, Evaluator, Reporter) và gán phòng ban.',
                        steps: [
                            'Vào menu "Quản lý người dùng" → "Danh sách người dùng".',
                            'Nhấn nút "+ Thêm người dùng" hoặc import danh sách giảng viên/cán bộ từ file Excel.',
                            'Chọn vai trò phù hợp: Admin (Toàn quyền), Manager (Quản lý báo cáo), Reporter (Thành viên viết báo cáo, nạp minh chứng).',
                            'Kích hoạt trạng thái tài khoản và gửi thông tin đăng nhập cho người dùng.'
                        ],
                        tip: 'Người dùng có email @cmc.edu.vn có thể đăng nhập tức thì qua Microsoft SSO mà không cần tạo mật khẩu thủ công.',
                        image: {
                            title: 'Màn hình Quản lý Người dùng & Phân quyền',
                            caption: 'Danh sách tài khoản, trạng thái hoạt động và vai trò hệ thống',
                            url: '/images/backgroundVer5.png',
                            highlights: [
                                { label: 'Nút thêm người dùng', color: 'blue' },
                                { label: 'Phân quyền chi tiết theo vai trò', color: 'green' }
                            ]
                        },
                        video: {
                            title: 'Video hướng dẫn Quản trị viên: Quản lý tài khoản và phân quyền',
                            duration: '04:20',
                            url: 'https://www.youtube.com',
                            placeholderText: 'Video hướng dẫn thao tác import danh sách người dùng và cấu hình quyền hạn truy cập'
                        }
                    }
                ]
            },
            {
                id: 'vai-tro-manager',
                title: 'Cán bộ quản lý báo cáo (Manager)',
                summary: 'Hướng dẫn dành cho Cán bộ Quản lý, Thư ký Hội đồng: Phân công nhiệm vụ, theo dõi tiến độ và duyệt báo cáo.',
                updatedAt: '14/09/2026',
                category: 'HDSD THEO VAI TRÒ NGƯỜI DÙNG',
                subsections: [
                    {
                        id: 'manager-giao-viec',
                        title: '1. Phân công nhiệm vụ viết báo cáo & nạp minh chứng',
                        role: 'Cán bộ Quản lý (Manager)',
                        account: 'Tài khoản Manager hoặc Admin',
                        path: 'Trang chủ → Nhiệm vụ → Nhiệm vụ đã giao → Giao nhiệm vụ mới',
                        operation: 'Tạo công việc, chỉ định người thực hiện từng tiêu chí, đặt hạn chót (deadline) và theo dõi tỷ lệ hoàn thành.',
                        steps: [
                            'Truy cập mục "Nhiệm vụ" → "Nhiệm vụ đã giao".',
                            'Bấm nút "Tạo nhiệm vụ mới".',
                            'Chọn Tiêu chuẩn/Tiêu chí cần giao, chọn cán bộ phụ trách từ danh sách.',
                            'Đặt thời hạn hoàn thành và đính kèm hướng dẫn công việc.',
                            'Nhấn "Giao nhiệm vụ" để hệ thống tự động thông báo tới cán bộ.'
                        ],
                        tip: 'Hệ thống sẽ tự động gửi email nhắc nhở trước hạn chót 3 ngày và 1 ngày cho cán bộ chưa nộp bài.',
                        image: {
                            title: 'Màn hình Giao việc và Theo dõi Tiến độ Nhiệm vụ',
                            caption: 'Bảng Kanban và biểu đồ tiến độ hoàn thành các nhiệm vụ kiểm định',
                            url: '/images/cmc_data.png',
                            highlights: [
                                { label: 'Tạo nhiệm vụ', color: 'blue' },
                                { label: 'Theo dõi hạn chót và trạng thái', color: 'orange' }
                            ]
                        },
                        video: {
                            title: 'Video hướng dẫn Quản lý: Quy trình giao việc và quản lý tiến độ',
                            duration: '03:40',
                            url: 'https://www.youtube.com',
                            placeholderText: 'Video hướng dẫn phân công nhóm chuyên trách và giám sát tiến độ tự động'
                        }
                    }
                ]
            },
            {
                id: 'vai-tro-reporter',
                title: 'Kiểm định viên & Nhóm chuyên trách (Reporter)',
                summary: 'Hướng dẫn dành cho giảng viên, cán bộ trực tiếp thu thập minh chứng và viết báo cáo tự đánh giá.',
                updatedAt: '14/09/2026',
                category: 'HDSD THEO VAI TRÒ NGƯỜI DÙNG',
                subsections: [
                    {
                        id: 'reporter-thuc-hien-nhiem-vu',
                        title: '1. Tiếp nhận nhiệm vụ và nộp báo cáo',
                        role: 'Kiểm định viên / Thành viên nhóm chuyên trách (Reporter)',
                        account: 'Tài khoản Reporter hoặc Evaluator',
                        path: 'Trang chủ → Nhiệm vụ → Nhiệm vụ được giao',
                        operation: 'Kiểm tra danh sách công việc được giao, tải lên minh chứng và hoàn thành bài viết báo cáo tiêu chí.',
                        steps: [
                            'Mở mục "Nhiệm vụ được giao" để xem danh sách các tiêu chí bạn được phân công.',
                            'Nhấn vào nhiệm vụ cụ thể để xem yêu cầu và mốc thời gian.',
                            'Tiến hành khai báo minh chứng liên quan và soạn thảo nội dung báo cáo.',
                            'Nhấn nút "Nộp báo cáo" để chuyển sang trạng thái chờ Trưởng nhóm phê duyệt.'
                        ],
                        tip: 'Bạn có thể xem lại lịch sử nhận xét của người duyệt để chỉnh sửa kịp thời.',
                        image: {
                            title: 'Giao diện Tiếp nhận và Báo cáo Kết quả Nhiệm vụ',
                            caption: 'Danh sách việc cần làm, tệp minh chứng đính kèm và nút gửi phê duyệt',
                            url: '/images/backgroundVer5.png',
                            highlights: [
                                { label: 'Danh sách công việc', color: 'blue' },
                                { label: 'Nút gửi duyệt báo cáo', color: 'green' }
                            ]
                        },
                        video: {
                            title: 'Video hướng dẫn Nhóm chuyên trách: Hoàn thành nhiệm vụ được giao',
                            duration: '03:10',
                            url: 'https://www.youtube.com',
                            placeholderText: 'Video hướng dẫn tiếp nhận nhiệm vụ, cập nhật tiến độ và nộp bài đánh giá'
                        }
                    }
                ]
            }
        ]
    },
    {
        id: 'nghiep-vu-minh-chung',
        title: 'NGHIỆP VỤ MINH CHỨNG & TÀI LIỆU',
        items: [
            {
                id: 'khai-bao-anh-chu-ky',
                title: 'Khai báo ảnh chữ ký mẫu lên hệ thống',
                badge: 'Quan trọng',
                summary: 'Quy trình chi tiết quét (scan), định dạng và tải lên ảnh chữ ký số mẫu có dấu và không có dấu phục vụ ký số văn bản trên DEM (như mẫu eDoc).',
                updatedAt: '14/09/2026',
                category: 'NGHIỆP VỤ MINH CHỨNG & TÀI LIỆU',
                subsections: [
                    {
                        id: 'chi-tiet-anh-chu-ky',
                        title: '2. Khai báo (up) ảnh chữ ký mẫu lên eDoc / DEM',
                        role: 'Admin nhà trường / Quản trị viên hệ thống',
                        account: 'Tài khoản admin',
                        path: 'Trang chủ → Cấu hình → Thông tin ký',
                        operation: 'Làm theo hướng dẫn minh họa (ảnh đính kèm bên dưới nếu có) để gán ảnh chữ ký cho từng cán bộ.',
                        steps: [
                            'Bước 1: Tìm người cần gán ảnh (nhập tên tại ô tìm kiếm phía trên bảng danh sách cán bộ).',
                            'Bước 2: Click vào đây để tải ảnh số 1 lên hệ thống (Cột Ảnh chữ ký không có họ và tên).',
                            'Bước 3: Click vào đây để tải ảnh số 2 lên hệ thống (Cột Ảnh chữ ký có họ và tên / cùng con dấu).',
                            'Bước 4: Click vào đây để "Lưu" ảnh vào hệ thống DEM.'
                        ],
                        tip: 'Lưu ý kiểm tra thông tin số SIM CA / Serial USB Token để đảm bảo việc ký số văn bản diễn ra chính xác và hợp pháp.',
                        image: {
                            title: 'Màn hình Khai báo (up) ảnh chữ ký mẫu lên hệ thống (Theo mẫu Ảnh 4)',
                            caption: '1. Tìm người cần gán ảnh | 2. Click vào đây để tải ảnh số 1 | 3. Click vào đây để tải ảnh số 2 | 4. Click vào đây để "Lưu" ảnh vào eDoc/DEM',
                            url: '/images/backgroundVer5.png',
                            mockupType: 'signature_table',
                            highlights: [
                                { label: '1. Tìm người cần gán ảnh (Ô Search)', color: 'red' },
                                { label: '2. Tải ảnh số 1 (Nút Cập nhật 1)', color: 'red' },
                                { label: '3. Tải ảnh số 2 (Nút Cập nhật 2)', color: 'red' },
                                { label: '4. Click "Lưu" vào hệ thống', color: 'red' }
                            ]
                        },
                        video: {
                            title: 'Video hướng dẫn thao tác chi tiết: Khai báo ảnh chữ ký mẫu',
                            duration: '03:45',
                            url: 'https://www.youtube.com',
                            placeholderText: 'Video thực tế thao tác tải lên ảnh chữ ký mẫu số 1 và số 2 trên hệ thống'
                        }
                    }
                ]
            },
            {
                id: 'quy-trinh-so-hoa-mc',
                title: 'Quy trình số hóa và Đánh mã minh chứng',
                summary: 'Quy chuẩn đặt mã minh chứng theo tiêu chuẩn Bộ GD&ĐT, phân loại minh chứng dùng chung và lưu trữ an toàn.',
                updatedAt: '14/09/2026',
                category: 'NGHIỆP VỤ MINH CHỨNG & TÀI LIỆU',
                subsections: [
                    {
                        id: 'danh-ma-minh-chung',
                        title: '1. Quy tắc đặt mã hiệu minh chứng chuẩn',
                        role: 'Kiểm định viên / Ban Thư ký',
                        account: 'Tài khoản Reporter hoặc Manager',
                        path: 'Trang chủ → Quản lý minh chứng → Hướng dẫn mã hiệu',
                        operation: 'Mã minh chứng tuân thủ cấu trúc: [H{Hộp}-{Tiêu chuẩn}.{Tiêu chí}-{Thứ tự MC}].',
                        steps: [
                            'Ví dụ: [H1-1.01-01] là Minh chứng số 01 của Tiêu chí 1.1 thuộc Tiêu chuẩn 1, được đặt trong Hộp số 1.',
                            'Đối với minh chứng dùng chung cho nhiều tiêu chí: Giữ nguyên mã gốc và tạo liên kết tham chiếu (Reference link).',
                            'Tên file lưu trữ trên máy tính: [Ma_MC]_[Ten_rut_gon].pdf để hệ thống tự động nhận dạng mã khi upload hàng loạt.'
                        ],
                        tip: 'Tính năng "Auto-naming" của DEM sẽ tự động tạo mã minh chứng tiếp theo dựa trên tiêu chí bạn đang chọn.',
                        image: {
                            title: 'Cấu trúc mã hóa và lưu trữ Minh chứng chuẩn',
                            caption: 'Quy chuẩn gắn nhãn minh chứng khoa học và tiện lợi khi tra cứu',
                            url: '/images/cmc_data.png',
                            highlights: [
                                { label: 'Cấu trúc mã minh chứng [H...]', color: 'blue' }
                            ]
                        },
                        video: {
                            title: 'Video hướng dẫn: Quy chuẩn đánh mã và sắp xếp hộp minh chứng',
                            duration: '04:00',
                            url: 'https://www.youtube.com',
                            placeholderText: 'Video hướng dẫn chuẩn hóa mã minh chứng và quản lý hộp minh chứng vật lý song song'
                        }
                    }
                ]
            }
        ]
    },
    {
        id: 'faq',
        title: 'CÂU HỎI THƯỜNG GẶP (FAQ)',
        items: [
            {
                id: 'faq-sso-microsoft',
                title: 'Xử lý lỗi đăng nhập Microsoft SSO',
                summary: 'Cách xử lý khi đăng nhập Microsoft báo lỗi OAuthCallback, tài khoản chưa được phân quyền hoặc lỗi tổ chức.',
                updatedAt: '14/09/2026',
                category: 'CÂU HỎI THƯỜNG GẶP (FAQ)',
                subsections: [
                    {
                        id: 'faq-loi-sso',
                        title: '1. Lỗi tài khoản Microsoft không thuộc tổ chức CMC University',
                        role: 'Tất cả người dùng',
                        account: 'Tài khoản Microsoft cá nhân hoặc cơ quan khác',
                        path: 'Trang đăng nhập → Đăng nhập Microsoft',
                        operation: 'Hệ thống DEM chỉ cho phép đăng nhập qua tài khoản Microsoft thuộc tổ chức CMC University có đuôi @cmc.edu.vn hoặc @st.cmcu.edu.vn.',
                        steps: [
                            'Đảm bảo bạn đã đăng xuất các tài khoản Microsoft cá nhân (Hotmail, Outlook cá nhân) trên trình duyệt.',
                            'Bấm nút "Đăng nhập bằng Microsoft", chọn "Sử dụng một tài khoản khác".',
                            'Nhập chính xác email do CMC University cấp (dạng: tên.họ@cmc.edu.vn hoặc mãsinhviên@st.cmcu.edu.vn).',
                            'Xác thực mật khẩu và mã OTP Microsoft Authenticator của trường.',
                            'Nếu vẫn gặp lỗi, hãy liên hệ Quản trị viên hệ thống để kiểm tra xem email của bạn đã được kích hoạt trong CSDL chưa.'
                        ],
                        tip: 'Bạn có thể mở cửa sổ ẩn danh (Incognito Window) để đăng nhập nếu trình duyệt đang lưu phiên tài khoản cá nhân khác.',
                        image: {
                            title: 'Khắc phục lỗi đăng nhập SSO Microsoft',
                            caption: 'Thông báo lỗi khi dùng tài khoản ngoài tổ chức và cách chuyển đổi tài khoản',
                            url: '/images/LoginVer3.png',
                            highlights: [
                                { label: 'Thông báo lỗi SSO trên màn hình đăng nhập', color: 'red' }
                            ]
                        },
                        video: {
                            title: 'Video hướng dẫn: Đăng nhập Microsoft SSO trên tài khoản tổ chức CMC',
                            duration: '02:30',
                            url: 'https://www.youtube.com',
                            placeholderText: 'Video hướng dẫn khắc phục xung đột tài khoản Microsoft trên trình duyệt Chrome/Edge'
                        }
                    }
                ]
            },
            {
                id: 'faq-dinh-dang-file',
                title: 'Quy định định dạng và kích thước tệp minh chứng',
                summary: 'Các loại tệp tin được phép tải lên hệ thống DEM và cách nén tệp PDF dung lượng lớn.',
                updatedAt: '14/09/2026',
                category: 'CÂU HỎI THƯỜNG GẶP (FAQ)',
                subsections: [
                    {
                        id: 'faq-dinh-dang-mc',
                        title: '1. Định dạng file và giới hạn dung lượng',
                        role: 'Kiểm định viên / Nhóm chuyên trách',
                        account: 'Tất cả tài khoản',
                        path: 'Trang chủ → Quản lý minh chứng → Tải tệp',
                        operation: 'DEM hỗ trợ các định dạng: PDF (.pdf), Word (.docx), Excel (.xlsx), Ảnh (.png, .jpg), Tệp nén (.zip).',
                        steps: [
                            'Kích thước tối đa cho mỗi tệp là 100MB.',
                            'Khuyến khích chuyển đổi các file scan sang định dạng PDF có thể nhận dạng ký tự (Searchable PDF).',
                            'Đối với video hoặc tệp dung lượng lớn hơn 100MB: Nên tải lên OneDrive / Google Drive của trường và dán link truy cập vào phần mô tả minh chứng.'
                        ],
                        tip: 'Sử dụng công cụ iLovePDF hoặc Adobe Acrobat để nén file PDF xuống dưới 10MB trước khi tải lên để tốc độ xem trước nhanh nhất.',
                        image: {
                            title: 'Quy định định dạng tài liệu tải lên hệ thống',
                            caption: 'Bảng các định dạng được hỗ trợ và mức dung lượng khuyến nghị',
                            url: '/images/cmc_data.png',
                            highlights: [
                                { label: 'Giới hạn dung lượng 100MB', color: 'blue' }
                            ]
                        },
                        video: {
                            title: 'Video hướng dẫn: Nén file PDF và tạo liên kết đám mây cho minh chứng lớn',
                            duration: '03:00',
                            url: 'https://www.youtube.com',
                            placeholderText: 'Video hướng dẫn tối ưu dung lượng tệp tin và đảm bảo độ nét của tài liệu scan'
                        }
                    }
                ]
            }
        ]
    }
];
