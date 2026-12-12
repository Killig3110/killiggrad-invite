# 7. Tự review và tự merge PR

Workflow `.github/workflows/tu-review-merge.yml` chạy trên mỗi PR vào `main`: build, nhờ Claude review, và (chỉ khi chủ repo bật) tự merge. Merge vào `main` là Vercel deploy thẳng lên thiệp thật, nên có nhiều chốt chặn.

## Luồng
1. **Lọc PR** (`chuan-bi`). Bỏ qua nếu PR: còn là nháp, đến từ fork, không do chủ repo mở, có nhãn `giu-lai`, hoặc sửa thư mục `.github/` (sửa quy trình tự động thì luôn merge tay).
2. **Kiểm tra** (`kiem-tra`). Build bản gộp thử PR vào `main` hiện tại: `npm ci`, `npm run lint` (tsc), `npm run build`. Job này không có secret, token chỉ đọc.
3. **Review** (`review`). Claude Code đọc diff (chỉ có công cụ đọc, không chạy lệnh) theo `.github/tu-review/prompt.md`, trả kết luận theo `.github/tu-review/schema.json`, rồi bình luận lên PR. Có vấn đề `nghiem_trong` hoặc kết luận `chan` thì dừng.
4. **Merge** (`merge`), chỉ khi biến `TU_MERGE` = `bat`. Chờ preview Vercel của commit đó build thành công, kiểm tra lại PR không có commit mới, không bị gắn `giu-lai`, `main` không đổi từ lúc build (đổi thì tự chạy lại từ đầu), rồi merge kiểu merge commit. Sau khi merge, các PR mở khác được chạy lại trên `main` mới. Mỗi lần chỉ merge một PR.

Workflow dùng `pull_request_target`, nên luôn chạy bản trên `main`: PR không tự sửa được quy trình kiểm tra của chính nó. Thay đổi workflow chỉ có hiệu lực sau khi merge vào `main`.

## Cài đặt (chủ repo tự làm)
1. **Khoá Claude**, một trong hai, ở GitHub > repo > Settings > Secrets and variables > Actions > New repository secret:
   - `CLAUDE_CODE_OAUTH_TOKEN`: chạy `claude setup-token` trên máy đã cài Claude Code, dùng gói Claude đang có (Pro trở lên), không tính tiền API riêng.
   - hoặc `ANTHROPIC_API_KEY`: khoá từ Claude Console, tính tiền theo lượt dùng.
   Không có khoá thì workflow vẫn build, bình luận rằng chưa review được, và không merge.
2. **Bật tự merge**: cùng trang đó, tab Variables > New repository variable, tên `TU_MERGE`, giá trị `bat`. Xoá biến hoặc đổi giá trị khác là tắt ngay, không cần sửa code.

GitHub Free cho repo private có 2.000 phút Actions mỗi tháng; mỗi lần chạy mất khoảng 5 đến 10 phút (gồm chờ Vercel).

Vercel Hobby giới hạn 100 lần deploy mỗi ngày. Workflow này không push commit nào và không tự redeploy: build chạy trên Actions, chạy lại khi `main` đổi cũng chỉ build trên Actions. Mỗi PR merge tốn đúng một lần deploy production, như merge tay.

## Cách dùng hằng ngày
- Mở PR ở dạng **nháp** khi còn đang làm, bấm Ready for review khi xong. Chỉ PR đã sẵn sàng mới được merge.
- Muốn giữ một PR lại: gắn nhãn `giu-lai`. Gỡ nhãn thì workflow chạy lại.
- Chạy lại thủ công: tab Actions > Tự review và merge > Run workflow, nhập số PR.
- Review chặn mà bạn thấy ổn: merge tay như trước.
