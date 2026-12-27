<div align="center">

<img src="../docs/leo/icon.png" alt="Biểu tượng Leo Reader" width="112" />

# Leo Reader

**Ứng dụng đọc EPUB và PDF cho điện thoại và tablet Android: gọn, giống sách giấy, đồng bộ qua Google Drive của chính bạn.**

[Tính năng](#tính-năng) · [Cài đặt](#cài-đặt) · [Đồng bộ](#đồng-bộ-qua-google-drive) · [Tự build](#tự-build) · [Giấy phép](#giấy-phép-và-ghi-công)

</div>

Leo Reader là bản sửa đổi cá nhân của [Readest](https://github.com/readest/readest). Readest có rất nhiều tùy chọn; Leo Reader giữ phần lõi đọc sách, bỏ bớt những thứ không dùng tới và làm lại giao diện.

*Leo Reader is a personal, simplified Android fork of Readest, in Vietnamese, with Google Drive sync.*

<table>
  <tr>
    <td><img src="../docs/leo/ke-sach.webp" alt="Kệ sách có thẻ Đọc tiếp và bìa sách có mép giấy" /></td>
    <td><img src="../docs/leo/trang-giay.webp" alt="Trang sách có gáy, mép giấy và một đoạn tô màu xanh" /></td>
    <td><img src="../docs/leo/cai-dat.webp" alt="Bảng cài đặt chủ đề, font, cỡ chữ và lề" /></td>
    <td><img src="../docs/leo/ghi-chu.webp" alt="Màn Ghi chú gom đoạn tô đậm theo từng cuốn" /></td>
    <td><img src="../docs/leo/pdf.webp" alt="Đọc PDF với dải ảnh thu nhỏ các trang" /></td>
  </tr>
  <tr align="center">
    <td>Kệ sách</td>
    <td>Trang giấy</td>
    <td>Cài đặt</td>
    <td>Ghi chú</td>
    <td>PDF</td>
  </tr>
</table>

<img src="../docs/leo/tablet-doc.webp" alt="Tablet xoay ngang hiện hai trang sách, có thanh công cụ tô đậm" />

## Tính năng

**Kệ sách**

- Thẻ "Đọc tiếp" mở lại đúng chỗ đang đọc.
- Lọc theo đang đọc, đã xong hoặc nhóm riêng; tìm theo tên sách và tác giả.
- Điện thoại xếp 2 cột, tablet nằm ngang xếp 5 cột.

**Đọc sách**

- Hiệu ứng sách giấy: gáy, bóng trang, mép giấy mỏng dần theo tiến độ, lật trang cong. Tắt được.
- 9 chủ đề màu, 15 font đi kèm hiển thị đúng dấu tiếng Việt, đặt được ảnh riêng làm nền.
- Tablet xoay ngang hiện hai trang.
- Chế độ e-ink đen trắng hoặc màu, tự tắt hiệu ứng.
- Đọc thành tiếng.

**PDF**

- Giữ mức zoom và vị trí ngang khi sang trang.
- Chạm đúp để phóng to 200% ngay chỗ chạm, chạm đúp lần nữa để về cả trang.
- Dải ảnh thu nhỏ để nhảy trang.

**Ghi chú**

- Gom đoạn tô đậm và ghi chú của mọi cuốn vào một màn, lọc theo màu, chạm để mở đúng chỗ trong sách.

**Những phần của Readest đã ẩn:** từ điển, sổ từ vựng, thống kê đọc, chia sẻ sách, khóa kéo ngang PDF và phần lớn tùy chọn nâng cao. Mã của chúng vẫn còn trong repo để gộp bản Readest mới dễ hơn.

## Cài đặt

Cần Android 8 trở lên. Hiện chưa có bản trên Google Play.

- `leo-reader-arm64`: hầu hết điện thoại và tablet.
- `leo-reader-armv7`: máy chạy hệ 32-bit, như Amazon Fire HD 10 (2019).

1. Đăng nhập GitHub, mở [danh sách bản build](https://github.com/ducanh09hy-pleo/readest/actions/workflows/android-apk.yml).
2. Chọn lần chạy mới nhất có dấu xanh, kéo xuống mục **Artifacts** và tải đúng bản cho máy của bạn.
3. Giải nén, mở file APK và cho phép cài từ nguồn này.

Bản mới cài đè lên bản cũ, sách và cài đặt được giữ nguyên. GitHub chỉ giữ file build trong một thời gian; nếu đã hết hạn thì cần chạy lại workflow.

## Đồng bộ qua Google Drive

Mở ⋯ → **Google Drive** ở kệ sách rồi đăng nhập trên từng máy.

| Đồng bộ | Để riêng từng máy |
| --- | --- |
| Sách, vị trí đọc, dấu trang, đoạn tô đậm, ghi chú | Cỡ chữ, lề |
| Chủ đề, font, độ đậm, giãn dòng, căn đều | Chế độ cuộn, hai trang |
| Kiểu lật trang, hiệu ứng sách giấy | E-ink, ảnh nền |

Nếu hai máy chỉnh giao diện khác nhau, lần chỉnh sau cùng được giữ. Giao diện không tự đổi khi bạn đang mở sách.

Ứng dụng chỉ xin quyền `drive.file`: nó thấy những file do chính nó tạo, không xem được phần còn lại trong Drive. Không cần tài khoản Readest, không quảng cáo, không theo dõi cách dùng. Xem [chính sách quyền riêng tư](https://ducanh09hy-pleo.github.io/readest/privacy.html).

## Tự build

**Bằng GitHub Actions:** đẩy mã lên nhánh `leo-reader`, hoặc chạy tay workflow [`android-apk.yml`](workflows/android-apk.yml). Mỗi lần mất khoảng 15–20 phút.

Để các bản sau cài đè được lên bản trước, đặt ba secret cho khóa ký: `ANDROID_KEY_BASE64`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. Không có khóa thì workflow dùng khóa thử tạm thời.

**Xem thử trên trình duyệt:**

```bash
git clone --recurse-submodules -b leo-reader https://github.com/ducanh09hy-pleo/readest.git
cd readest
pnpm install
pnpm --filter @readest/readest-app setup-vendors
cd apps/readest-app
NEXT_PUBLIC_LEO_MINIMAL=1 npx dotenv -e .env.web -- npx next dev
```

**Chạy kiểm thử của Leo Reader** (trong `apps/readest-app`):

```bash
npx dotenv -e .env -- npx vitest run src/__tests__/leo
```

Nếu bạn fork để dùng riêng, hãy tạo OAuth client Google của mình và thay mã client trong dự án.

## Cấu trúc mã

- `apps/readest-app/src/leo/`: gần như toàn bộ phần riêng của Leo Reader, gồm kệ sách, ghi chú, bảng cài đặt, trang giấy, zoom PDF và đồng bộ giao diện.
- `apps/readest-app/src/leo/minimal.ts`: cờ `LEO_MINIMAL`. Tắt cờ này thì phần lớn giao diện trở về như Readest gốc.
- `apps/readest-app/public/fonts/leo/`: 15 bộ font kèm giấy phép.
- `apps/readest-app/src/__tests__/leo/`: kiểm thử.

Nhánh `leo-reader` là nhánh chính của ứng dụng. Nhánh `main` giữ nguyên bản Readest gốc để gộp bản mới. README gốc của Readest vẫn nằm ở [`README.md`](../README.md).

## Giấy phép và ghi công

Leo Reader dùng giấy phép [GNU AGPL v3](../LICENSE), giống Readest, và được cung cấp không kèm bảo hành.

- [Readest](https://github.com/readest/readest) © Bilingify LLC là nền tảng của ứng dụng này. Bản sửa đổi bắt đầu từ tháng 12/2026; các thay đổi nằm trong lịch sử commit của nhánh `leo-reader`.
- [foliate-js](https://github.com/johnfactotum/foliate-js) lo việc hiển thị sách.
- Các font đi kèm có giấy phép riêng, xem [`OFL.txt`](../apps/readest-app/public/fonts/leo/OFL.txt).

Leo Reader không phải sản phẩm chính thức của Readest. Xin đừng gửi lỗi của Leo Reader cho nhóm Readest.
