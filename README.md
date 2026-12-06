# Học liệu pháp luật điều dưỡng — bản tách dữ liệu JSON

## Cấu trúc

- `index.html`: khung trang và các vùng hiển thị.
- `css/styles.css`: CSS cấp trang. CSS của template tra cứu thuốc vẫn nằm trong template để giữ phạm vi Shadow DOM.
- `js/`: logic giao diện, điều hướng, tìm kiếm, tra cứu và ôn tập.
- `data/content.json`: dữ liệu sơ đồ tư duy, nội dung pháp luật, văn bản, điều khoản, chủ đề và bài giảng.
- `data/drugs.json`: dữ liệu tra cứu thuốc, tương kỵ đường truyền, tương tác thuốc, tình huống và câu hỏi ôn tập thuốc.
- `data/flashcards.json`: bộ câu hỏi, đáp án, giải thích, căn cứ và từ khóa của thẻ ôn thi.
- `data/vi.json`, `data/en.json`: gói ngôn ngữ giao diện hiện có.

## Phạm vi dữ liệu đã chuyển

Các tập dữ liệu gốc đã được chuyển khỏi các tệp JavaScript sang JSON, không chỉ lấy phần đang hiển thị:

- Sơ đồ và cây nội dung: toàn bộ đối tượng gốc `DATA`, gồm các nhánh con/ẩn.
- Luật: 121 điều trong `LAW`.
- Văn bản: 19 hồ sơ trong `DOCS`.
- Điều khoản/trích dẫn: 128 mục trong `PROV`.
- Chủ đề: 21 mục trong `TOPICS` và 4 nhóm trong `TGROUPS`.
- Tra cứu thuốc: 25 mục dịch truyền, 42 thuốc/nhóm thuốc, 12 quy tắc tương tác, 10 quy tắc tương kỵ và các bộ dữ liệu phụ trợ.
- Ôn thi: 106 thẻ câu hỏi cùng đáp án, giải thích, căn cứ và từ khóa.

Các tệp JavaScript hiện tải JSON bằng `fetch()` trước khi khởi tạo phần hiển thị tương ứng. Logic tìm kiếm, lọc, mở nhánh, tra cứu, đánh dấu thẻ đã thuộc và điều hướng được giữ lại trong JavaScript.

## Lưu ý quan trọng về dịch thuật

**Đã chuyển toàn bộ dữ liệu nguồn sang JSON, nhưng chưa dịch toàn bộ nội dung sang tiếng Anh.** Nội dung chuyên môn trong các JSON vẫn giữ nguyên tiếng Việt để tránh tự động dịch sai thuật ngữ pháp lý, tên văn bản, hoạt chất và cảnh báo thuốc. `data/en.json` hiện chỉ có 47 mục giao diện/thuật ngữ đã có sẵn; phần còn thiếu sẽ hiển thị nguyên văn tiếng Việt khi chọn English. `js/language.js` hiển thị thông báo này trong giao diện.

Để hoàn thành bản song ngữ thực sự, cần bổ sung trường tiếng Anh cho từng bản ghi (hoặc tạo các gói `*.en.json` tương ứng), dịch và rà soát thuật ngữ chuyên ngành. Không nên coi bản hiện tại là bản dịch tiếng Anh hoàn chỉnh hoặc dùng bản dịch chưa được thẩm định làm tài liệu chuyên môn.

## Cách chạy

Không mở trực tiếp bằng `file://`. Hãy chạy qua HTTP server hoặc triển khai lên GitHub Pages vì trình duyệt cần `fetch()` các tệp JSON. Ví dụ chạy tại thư mục dự án:

```bash
python -m http.server 8000
```

Sau đó mở `http://localhost:8000`.

## Phụ thuộc ngoài

D3.js vẫn được tải từ CDN như bản gốc; do đó dữ liệu nội dung đã lưu cục bộ nhưng website chưa hoàn toàn độc lập mạng.

## Kiểm tra đã thực hiện

- Kiểm tra cú pháp JavaScript bằng `node --check`.
- Phân tích tất cả JSON để xác nhận định dạng hợp lệ.
- Kiểm tra các đường dẫn CSS/JS cục bộ trong HTML.

Chưa thực hiện kiểm thử giao diện tự động trên trình duyệt ở bản này. Nên chạy thử trên máy tính và điện thoại trước khi thay thế website đang sử dụng.
