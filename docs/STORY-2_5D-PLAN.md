# Thiết kế truyện nhiều chủ đề và cảnh 2.5D

Ngày thảo luận: 2026-12-12, Asia/Bangkok.

Đây là đề xuất triển khai dựa trên yêu cầu mới của người dùng và phần C của đề. Tài liệu mô tả thiết kế và các bước kiểm chứng cần thực hiện; không phải báo cáo tính năng đã hoàn thành hay bằng chứng chất lượng AI. Bản đồ nghiệm thu chung: [REQUIREMENTS.md](REQUIREMENTS.md).

## 1. Hướng sản phẩm

Một con vật được cá nhân hóa từ ảnh có thể làm nhân vật chính của nhiều cuốn truyện. Mỗi cuốn có chủ đề, mục tiêu, trở ngại và cách giải quyết riêng. Không chỉ thay tiêu đề, tên hay đồ vật trong cùng một cốt truyện.

Mỗi cuốn mặc định có 8 trang, tương ứng 8 cảnh kể chuyện. Các cảnh diễn ra tại ít nhất 2 khu vực trong Khu vườn Đom Đóm; ưu tiên 2–3 khu vực có liên hệ tự nhiên. Chuyển góc nhìn hoặc hành động trong cùng khu vực vẫn tạo một cảnh mới. Không cần đổi địa điểm ở mọi trang để có cảm giác phiêu lưu.

Phong cách mong muốn mới là 2.5D: nhân vật có khối, bóng đổ và ánh sáng mềm, được dựng trong cảnh có lớp xa/gần. Giữ hình dáng, mảng màu và chất lông đặc trưng của ảnh. Các mô tả gouache 2D cũ là lịch sử mỹ thuật của dự án; chúng cần được đồng bộ trong đợt triển khai mới. 2.5D không tự chứng minh có hoạt ảnh hay mô hình 3D tương tác.

## 2. Chủ đề ban đầu

| Chủ đề | Trọng tâm | Ví dụ tình huống, chưa phải truyện AI đã tạo |
|---|---|---|
| Tử tế và sẻ chia | Nhận ra nhu cầu của bạn, cùng làm một điều nhỏ | Chuẩn bị góc đọc sách ấm cúng cho hai người bạn |
| Dũng cảm thử điều mới | Bắt đầu từng bước, được phép nhờ giúp đỡ | Lần đầu thử làm một món đồ trang trí khu vườn |
| Tò mò và khám phá | Quan sát/lắng nghe để tìm hiểu | Tìm nguồn một tiếng leng keng trong bãi hoa |
| Sáng tạo | Thử cách dùng vật liệu quen thuộc khác đi | Dùng lá rụng và dây leo làm một món quà |
| Kiên trì | Thử lại với một thay đổi có lý do | Cùng sửa chiếc diều nhỏ cứ bị xệ |

Chủ đề không bị gắn cứng với loài. Một chú chó có thể trải qua nhiều chủ đề, nhưng vẫn dùng đúng kỹ năng của loài theo cấu hình. Mỗi chủ đề cần có nhiều tình huống; lịch sử cuốn sách lưu tình huống đã dùng để giảm lặp lại. Chưa có cơ chế này trong code hiện tại.

Hợp tác là cách giải quyết xuyên suốt: cả hai kỹ năng phải có đóng góp thực tế. Câu chuyện thể hiện giá trị bằng hành động và cảm xúc, tránh kết thúc bằng một đoạn giảng đạo.

## 3. Mỗi cuốn có đúng hai nhân vật

- Một nhân vật chính từ ảnh của bé; giữ loài/màu đã nhận diện và tên bé đặt.
- Một nhân vật phụ thuộc dàn nhân vật đã cấu hình, được chọn vì kỹ năng bổ sung cho vấn đề của cuốn truyện.
- Giữ tên, slogan và kỹ năng cấu hình. Chế độ web dùng tên cá nhân hóa với tiền tố loài; chế độ nộp bài dùng tên chuẩn của đề.
- Người kể chuyện không trở thành nhân vật thứ ba. Không thêm đám đông, con vật biết nói khác hoặc đồ vật biết nói vào văn bản/hình minh họa.
- Việc chọn nhân vật phụ cần dựa trên chủ đề, vấn đề và kỹ năng; hiện code chọn bằng hash ảnh.

## 4. Giữ nét riêng và bỏ phụ kiện tự thêm

Ảnh gốc là nguồn ngoại hình của nhân vật chính. Hồ sơ nhận dạng cần ghi các đặc điểm quan sát được: màu và vị trí mảng lông, mõm, mũi, mắt, tai, dáng đầu, tỷ lệ cơ thể và phụ kiện thật nếu có. Phần không thấy rõ được ghi là chưa biết.

Không tự thêm nơ, khăn, vòng cổ, quần áo hoặc dấu hiệu trang trí cho nhân vật chính. Với ảnh chó hiện tại của người dùng, chiếc nơ phải được loại bỏ. Việc tự thêm phụ kiện không được bỏ qua chỉ vì phụ kiện nhỏ.

Tạo hình đầu tiên nên giữ góc nhìn gần ảnh gốc để dễ đối chiếu. Không ép ảnh cận mặt thành dáng chào toàn thân ngay khi những phần cơ thể cần thiết chưa được quan sát. Sau khi nhân vật được xác nhận ở bước xem hình/đặt tên, các cảnh tham chiếu cùng hình chuẩn đó.

Kiểm tra tách hai câu hỏi: có giữ nhận dạng không, và có đúng phong cách 2.5D không. Chuyển chất liệu vẽ không tự động là lỗi nhận dạng; sai màu mũi, mảng mặt, dáng tai hoặc thêm nơ vẫn là vấn đề. Không dùng một điểm tương đồng tùy ý để tuyên bố độ giống.

Nhân vật phụ có hình chuẩn cùng hệ ánh sáng/chất liệu/tỷ lệ. Khi sinh cảnh có cả hai, cần tham chiếu hình chuẩn của cả hai thay vì chỉ ảnh nhân vật chính. Lưu/caching hình nhân vật phụ theo phiên bản phong cách và nhận dạng; không trả phí tạo lại ở mọi trang.

## 5. Cấu trúc 8 trang

| Trang | Phần | Vai trò của cảnh |
|---|---|---|
| 1 | Beginning | Giới thiệu hai bạn, nhận dạng nhân vật chính và một mong muốn nhỏ |
| 2 | Beginning | Đặt mục tiêu, bắt đầu khám phá với lý do chuyển khu vực |
| 3 | Problem | Xuất hiện trở ngại rõ ràng, nhẹ nhàng và an toàn |
| 4 | Problem | Hai bạn tìm hiểu trở ngại, chuẩn bị cách làm |
| 5 | Solution | Một kỹ năng tạo ra manh mối hoặc thay đổi cụ thể |
| 6 | Solution | Kỹ năng còn lại cùng kỹ năng đầu tiên giải quyết vấn đề |
| 7 | Happy ending | Thấy kết quả của hành động, chuyển đến nơi đích nếu cần |
| 8 | Happy ending | Kết thúc ấm áp, cảm xúc gắn với chủ đề |

Slogan của mỗi nhân vật xuất hiện tự nhiên trong một đoạn thoại đúng speaker. Không cần lặp khẩu hiệu ở mọi trang. Hai kỹ năng có thể phối hợp trên nhiều trang; không bắt buộc mỗi nhân vật tự giải quyết toàn bộ vấn đề một mình.

Văn bản gốc bằng tiếng Anh cho tuổi 5–7. Tối đa 40 từ/trang, tính cả lời thoại; mục tiêu viết khoảng 22–30 từ để có dư địa sửa tên và câu chữ. Tuổi bé chỉ điều chỉnh từ vựng/độ đơn giản, không thay đổi các giới hạn của đề.

### Ví dụ storyboard: tìm chiếc chuông nhỏ

Đây là ví dụ thiết kế bằng tiếng Việt, không phải đầu ra LLM hay bằng chứng chấm điểm. Nhân vật chính là chó có kỹ năng lắng nghe định vị âm thanh; nhân vật phụ là Sóc Pip có kỹ năng thắt nút chắc.

| Trang | Khu vực | Hành động và nguyên nhân |
|---|---|---|
| 1 | Cổng Lá | Hai bạn muốn mang một chiếc chuông nhỏ đến góc đọc sách |
| 2 | Bãi Hoa | Đi tới Bãi Hoa vì nghe tiếng chuông phát ra từ hướng đó |
| 3 | Bãi Hoa | Phát hiện chuông bị kẹt dưới cành thấp, giữa đám lá rụng |
| 4 | Bãi Hoa | Tìm dây leo rụng, bàn cách lấy chuông mà không làm gãy cây |
| 5 | Bãi Hoa | Chó lắng nghe tiếng leng keng để chỉ đúng vị trí dưới lá |
| 6 | Bãi Hoa | Pip thắt vòng dây chắc; hai bạn kéo chuông ra bằng vòng đó |
| 7 | Cây Đèn | Mang chuông tới Cây Đèn vì ở đó có góc đọc sách; vòng dây giữ chuông chắc |
| 8 | Cây Đèn | Chuông khẽ reo, hai bạn vui vì đã cùng làm được việc |

Ví dụ có 8 cảnh nhưng chỉ 3 khu vực, với lý do cho cả hai lần chuyển địa điểm. Cảnh ở Bãi Hoa thay đổi hành động, bố cục và cảm xúc. Slogan được thêm vào lúc khích lệ/thực hiện hành động trong bản tiếng Anh, cùng giới hạn từ/trang.

## 6. Dữ liệu và hình của từng cảnh

Ngoài văn bản đọc độc lập từng trang, một scene plan cần lưu: page/scene ID, area ID, nhân vật xuất hiện, hành động, biểu cảm, đạo cụ liên quan, góc nhìn, lý do di chuyển, trạng thái đạo cụ trước/sau, mẫu nhận dạng tham chiếu và prompt minh họa.

Các trường này giúp tránh lỗi chuông đã được lấy ra nhưng trang sau lại bị kẹt, đạo cụ tự biến mất, màu lông đổi giữa cảnh hoặc nhân vật phụ đổi khuôn mặt.

Mỗi trang có prompt minh họa liên kết với nhận dạng Part B. Đây là lựa chọn hợp lệ cho bonus C trong đề. Tuy nhiên trải nghiệm 2.5D mà người dùng yêu cầu cần hình cảnh thực tế có hành động của hai nhân vật, không chỉ lặp chân dung nhân vật chính suốt cuốn sách.

Ảnh nhân vật Part B giữ nền đơn giản theo đề. Hình minh họa cảnh Part C có môi trường và đạo cụ; không dùng yêu cầu nền đơn giản để xóa bối cảnh câu chuyện.

Khi đọc, chuyển cảnh bám trang/lời kể, chuyển nhẹ và vẫn có dừng, phát lại, lùi/tiến thủ công. Chế độ giảm chuyển động dùng chuyển cảnh tĩnh. Không tạo thời gian từ giả để điều khiển hoạt ảnh.

## 7. Đối chiếu toàn bộ phần C

| Yêu cầu / điểm thưởng | Hiện trạng đã đọc từ code | Công việc cần hoàn thiện |
|---|---|---|
| LLM từ code, prompt có biến | Có provider và prompt outline/story/review/repair | Thêm chủ đề, mục tiêu, scene plan và hình chuẩn hai nhân vật vào dữ liệu điều khiển |
| Outline → write → refine | Đã có | Kiểm tra tính liền mạch/đa dạng của outline trước khi viết chi tiết |
| Hai nhân vật, tên/slogan/kỹ năng | Có metadata và validator | Chọn bạn phụ theo vấn đề; kiểm tra cả nhân vật vô tình xuất hiện trong hình |
| Ít nhất 2 khu vực, di chuyển có lý do | Có kiểm tra số area và move_reason, có critic đọc văn bản | Yêu cầu critic dẫn chứng câu thực sự thể hiện lý do, không chỉ tin metadata |
| Mỗi slogan do chính nhân vật nói | Có kiểm tra speaker và slogan | Đặt trong tình huống tự nhiên, tránh lặp công thức |
| Mỗi kỹ năng giải quyết vấn đề tại thời điểm cụ thể | Có đánh dấu skill và critic | Lưu trang/câu/hệ quả của hành động để đối chiếu; đánh dấu skill đơn thuần chưa đủ |
| Bốn phần, khoảng 8 trang, <=40 từ/trang | Schema/validator đang giữ 8 trang và đếm từ tiếng Anh | Giữ kiểm tra sau mọi lần sửa và sau chuẩn hóa tên |
| Loài/màu khớp Part A/B | Có metadata và reference review | Gắn nhận dạng vào mọi scene và so hình thực tế, cấm phụ kiện tự thêm |
| An toàn, phù hợp tuổi | Có danh sách từ cấm và semantic review | Rà cả hành động, hình ảnh, tình huống; tránh lời khuyên nguy hiểm hoặc bài học gây áp lực |
| JSON đọc từng trang, prompt trong repo | Có | Bổ sung scene plan và metadata chủ đề, giữ các ID qua bản dịch/audio |
| Verify/self-correct +4 | Có vòng sửa giới hạn và phiên bản trước/sau | Đối chiếu lỗi với trang/câu thật; dừng có lý do khi hết vòng; tránh trả phí lại cho phần không đổi |
| Minh họa từng trang +3 | Có prompt từng trang; web mặc định chưa sinh ảnh cảnh | Thêm hình cảnh 2.5D cho trải nghiệm đã yêu cầu; giữ prompt để tái tạo |
| Đánh giá hai truyện về chất lượng | Có mẫu và bằng chứng trước đây | Đọc thực tế hai truyện thuộc hai chủ đề khác nhau sau nâng cấp; test giả không thay thế bước này |

Những hàng có code chưa đồng nghĩa đã đạt điểm hay đã kiểm chứng chất lượng trên bộ ảnh mới. Đề chấm cả chất lượng dễ theo dõi, không chỉ số trường JSON.

## 8. Luồng và các đợt triển khai

Luồng đề xuất: landing tên/tuổi → ảnh → nhận dạng → nhân vật 2.5D giữ nét riêng → xem hình/đặt tên/chọn chủ đề → outline và chọn bạn phụ theo kỹ năng → truyện → kiểm tra/sửa → hình chuẩn bạn phụ và scene plans → hình cảnh → dịch/audio → đọc và lưu vào tủ sách.

1. Hoàn thiện nhận dạng/no-accessory và phong cách dùng chung; kiểm tra một cặp ảnh gốc/nhân vật và một cảnh có đủ hai bạn trước khi sinh hàng loạt cảnh.
2. Thêm chủ đề/tình huống, chọn bạn phụ có lý do, cấu trúc 8 scene và dẫn chứng kiểm tra truyện.
3. Thêm hình chuẩn hai nhân vật, tham chiếu cảnh, cache/checkpoints và chuyển cảnh trong reader.
4. Kiểm tra hai chủ đề với đầu ra thật và kiểm tra desktop/mobile; lưu hình, review, bản sửa, usage và giới hạn thực tế.

Không sinh toàn bộ thư viện chủ đề ngay khi mở web. Một yêu cầu tạo một cuốn; các cuốn khác giữ lại cùng nhân vật với chủ đề/tình huống khác. Ngân sách ứng dụng dùng ledger hiện có, trần ước tính $4 và phần dự phòng; chi phí nhà cung cấp là số chính thức. Bản thiết kế này chưa phát sinh lượt tạo ảnh/truyện mới.
