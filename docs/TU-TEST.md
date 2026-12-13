# Tự kiểm tra trên máy

Hướng dẫn này để bạn tự xem các thay đổi ngày 13/12/2026. Mọi bước dưới đây đều miễn phí, trừ mục 3.

## 1. Mở trang web

```powershell
npm run dev
```

Mở http://localhost:3000, bấm **Xem thử truyện mẫu**, rồi **Tủ sách của bé**.

## 2. Xem ba cuốn mới (miễn phí)

- **Mèo Nori và Thỏ Mimi lần theo dấu sáng lấp lánh**
- **Bộ Sưu Tập Đom Đóm của Chó Bobo và Vịt Lulu**
- **Ngôi Sao Nhỏ Trên Đồi Của Thỏ Mimi**

Những điều cần thấy:

- Nhân vật chính là bản 3D, đứng giữa phong cảnh cạnh bạn 3D thứ hai, không có khung.
- Dưới sân khấu ở trang 1 có dải **Ảnh của bé → Tranh vẽ 2.5D → Bạn 3D**. Với 3 cuốn này, tranh 2.5D là bản vẽ ngày 12/12. Bản 3D của chúng được vẽ từ ảnh gốc chứ không từ tranh 2.5D; sách tạo mới thì vẽ 3D từ tranh 2.5D.
- Bấm **Nghe truyện**: hai bạn tự nói theo lượt. Bạn nào đang nói thì sáng viền và có bong bóng với đúng câu đang đọc. Bạn kia đáp lại nếu trong trang không có câu của mình. Trang chỉ có lời người kể thì hai bạn tự trò chuyện. Bấm vào một bạn vẫn mở cuộc trò chuyện như trước.
- Bấm **Nghe truyện** thì chữ đang đọc được tô sáng.
- Đổi ngôn ngữ ở góc trên: có đủ 4 thứ tiếng, thứ tiếng nào cũng có giọng đọc.

## 3. Tạo một cuốn mới từ ảnh (tốn tiền)

Mỗi cuốn tốn khoảng **$1,25–1,75**: tranh 2.5D, chân dung 3D, dãy 4 động tác, truyện, bản dịch và các bước kiểm tra. Giọng đọc miễn phí.

1. Mở khóa API trả phí:

   ```powershell
   .venv\Scripts\python.exe -m firefly paid on
   ```

2. Tắt server đang chạy (Ctrl+C), rồi chạy lại ở chế độ tạo sách thật. Cách này dùng cấu hình web, model của ShopAIKey và key trong `.env`:

   ```powershell
   $env:FIREFLY_CONFIG = "config/web.json"; $env:FIREFLY_MODELS = "config/models/shopaikey.json"; npm run dev
   ```

3. Trên trang đầu, nhập tên bé, chọn tuổi và ảnh, bấm **Tạo bạn thú của bé**. Khoảng 1 phút sau tranh vẽ 2.5D hiện ra giữa ảnh gốc và chỗ của bản 3D, thêm khoảng 1 phút nữa thì bản 3D hiện ra. Đặt tên cho bạn thú, chọn chủ đề, rồi bấm tiếp tục.
4. Khi truyện và giọng đọc ở ngôn ngữ đang chọn trên trang đã xong, màn hình hiện **Truyện của bé đã sẵn sàng!** cùng nút **Đọc ngay**. Các thứ tiếng khác tiếp tục được làm ở nền. Sách đang mở sẽ tự có thêm các thứ tiếng đó khi xong.
5. Test xong thì khóa API lại. Muốn quay về chế độ xem mẫu thì chạy `Remove-Item Env:FIREFLY_CONFIG` trước khi chạy `npm run dev`.

   ```powershell
   .venv\Scripts\python.exe -m firefly paid off
   ```

## 4. Kiểm tra code

```powershell
.venv\Scripts\python.exe -m pytest -q
```

```powershell
npm run lint; npm test; npm run build
```

Nếu sách dừng lại, màn hình **Mình cùng thử lại nhé** sẽ ghi rõ lý do, ví dụ "Trang 5 có 41 từ, quá giới hạn 40 từ mỗi trang" hoặc "Đã chạm mức giới hạn chi phí". Khi chạm giới hạn chi phí thì bấm tiếp tục cũng không giúp được: phải chạy lại server với `FIREFLY_MAX_COST_USD` cao hơn.

Lưu ý: dịch vụ giọng đọc Edge miễn phí đôi khi từ chối liên tục trong vài phút. App sẽ tự chờ rồi thử lại. Nếu một cuốn vẫn dừng ở bước giọng đọc, bấm **Thử lại**: các bước đã xong được giữ lại và không tốn tiền lần nữa.
