/**
 * Bản xem thử: web chưa nối API (chưa có BACKEND_URL) thì hiện bộ nội dung minh hoạ trong thư mục này, kèm dải báo ở đầu trang
 * và không cho máy tìm kiếm lưu. Có BACKEND_URL là tự tắt, hiện dữ liệu thật.
 * Ép bật khi đã có API: DEMO_CONTENT=1. Ép tắt: DEMO_CONTENT=0.
 */
export const demoMode = () => (process.env.DEMO_CONTENT ? process.env.DEMO_CONTENT === "1" : !process.env.BACKEND_URL);
