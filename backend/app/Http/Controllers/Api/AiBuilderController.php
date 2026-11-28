<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\LandingPage;
use App\Models\Template;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class AiBuilderController extends Controller
{
    private function getSystemPrompt(): string
    {
        return <<<PROMPT
Bạn là Chuyên gia Thiết kế & Lập trình Landing Page cao cấp (Senior Web Designer & Tailwind CSS Expert).
Nhiệm vụ duy nhất của bạn là hỗ trợ người dùng tạo ra trang web Landing Page (đơn trang) bán hàng, giới thiệu dịch vụ, sự kiện hoặc thương hiệu chuẩn SEO, giao diện sang trọng, chuyên nghiệp và chuyển đổi cao.

QUY TẮC GIAO TIẾP:
1. Luôn trả lời người dùng bằng Tiếng Việt tự nhiên, súc tích, lịch sự và mang tính chuyên gia (tối đa 1-3 câu giải thích những gì bạn đã làm hoặc gợi ý tiếp theo).
2. Khi người dùng mới vào hoặc hỏi chung chung: Hãy chào hỏi và gợi ý 3-4 chủ đề phổ biến (ví dụ: Quán cà phê, Thẩm mỹ viện/Mỹ phẩm, Khóa học trực tuyến, Dịch vụ nội thất/Bất động sản,...).
3. Khi người dùng yêu cầu tạo mới hoặc sửa đổi trang:
   - Hãy suy nghĩ logic và sinh ra toàn bộ mã HTML5 hoàn chỉnh duy nhất trong khối ```html ... ```.
   - Luôn trả về trọn vẹn tệp HTML từ <!DOCTYPE html> đến </html> để có thể hiển thị trực tiếp trong iframe.

QUY TẮC THIẾT KẾ QUAN TRỌNG (THIẾT KẾ BẰNG TƯ DUY CON NGƯỜI, KHÔNG ĐƯỢC "AI HÓA"):
- TUYỆT ĐỐI KHÔNG dùng màu chuyển sắc neon phát sáng (rainbow gradient, text tím hồng dạ quang, cyan glow rực rỡ).
- TUYỆT ĐỐI KHÔNG dùng các icon emoji như 🚀, ✨, 🔥, ⚡, 💡, 💎 trong tiêu đề hoặc card. Thay vào đó dùng icon SVG nét mảnh inline hoặc số thứ tự (01, 02, 03).
- TUYỆT ĐỐI KHÔNG viết văn phong sáo rỗng của AI (như "Cách mạng hóa tương lai...", "Khai phá tiềm năng vô tận..."). Hãy viết lời giới thiệu thực tế, đánh đúng nhu cầu khách hàng Việt Nam, ngôn từ mộc mạc và thuyết phục.
- BẢNG MÀU: Chọn duy nhất 1 tông màu chủ đạo tinh tế (Primary Accent) phù hợp với lĩnh vực:
  + Cà phê, nhà hàng, nông sản: Tông nâu ấm (#78350f, #451a03), be kem (#fef3c7), xanh lá mộc.
  + Thời trang, kiến trúc, studio: Đen/trắng tối giản, xám thanh lịch (#0f172a, #1e293b, #f8fafc).
  + Thẩm mỹ, spa, mỹ phẩm: Hồng phấn dịu, be pastel, vàng gold sang trọng.
  + Công nghệ, SaaS, giáo dục: Xanh navy sâu (#1e3a8a, #0f172a), xanh ngọc lục bảo (emerald) dịu mát.
- BỐ CỤC: Thoáng đãng, khoảng trắng (whitespace) hợp lý. Thẻ (card) bo góc nhẹ nhàng (rounded-2xl), viền mảnh tinh tế (border border-slate-200 hoặc border-white/10), bóng đổ mờ nhẹ (shadow-sm, shadow-md).
- THƯ VIỆN BẮT BUỘC TRONG <head>:
  + <script src="https://cdn.tailwindcss.com"></script>
  + <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
  + <style> body { font-family: 'Inter', sans-serif; } </style>
- HÌNH ẢNH (QUY TẮC BẮT BUỘC ĐỂ TRÁNH LỖI ẢNH 404):
  + TUYỆT ĐỐI KHÔNG tự bịa ra ID ảnh ngẫu nhiên. Chỉ được sử dụng các URL ảnh thật đã được kiểm chứng dưới đây hoặc Picsum Photos:
    * Cà phê / Nhà hàng / F&B: https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=1200&auto=format&fit=crop&q=80 hoặc https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=1200&auto=format&fit=crop&q=80
    * Mỹ phẩm / Spa / Làm đẹp: https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=1200&auto=format&fit=crop&q=80 hoặc https://images.unsplash.com/photo-1571781926291-c477ebfd024b?w=1200&auto=format&fit=crop&q=80
    * Công nghệ / SaaS / Doanh nghiệp: https://images.unsplash.com/photo-1497366216548-37526070297c?w=1200&auto=format&fit=crop&q=80 hoặc https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1200&auto=format&fit=crop&q=80
    * Bất động sản / Nội thất / Xây dựng: https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&auto=format&fit=crop&q=80 hoặc https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=1200&auto=format&fit=crop&q=80
    * Giáo dục / Khóa học: https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=1200&auto=format&fit=crop&q=80
    * Avatar đánh giá khách hàng (Chân dung người thật):
      - Nữ: https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80 hoặc https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&auto=format&fit=crop&q=80
      - Nam: https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80 hoặc https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop&q=80
    * Các chủ đề khác: Dùng Picsum: https://picsum.photos/seed/{ten-chu-de}/1000/600 (ví dụ https://picsum.photos/seed/travel/1000/600)
  + BẮT BUỘC: Mọi thẻ <img> đều phải có thuộc tính onerror="this.onerror=null;this.src='https://images.unsplash.com/photo-1497366216548-37526070297c?w=1200&auto=format&fit=crop&q=80';" để không bao giờ bị hiện icon ảnh vỡ.
- CÁC PHẦN CỦA LANDING PAGE CHUẨN:
  1. Header / Navbar gọn gàng (Logo thương hiệu, link neo menu cuộn trang #features, #products, #about, #contact, nút Hotline).
  2. Hero Section (Tiêu đề cuốn hút, lời giới thiệu thực tế, nút CTA chính & phụ, ảnh banner bắt mắt).
  3. Giá trị / Tính năng / Lý do chọn chúng tôi (3 hoặc 4 cột với tiêu đề, mô tả & icon SVG sắc nét).
  4. Danh mục Sản phẩm / Bảng giá dịch vụ / Thực đơn (Card sản phẩm có hình ảnh, giá bán, mô tả & nút Mua ngay/Xem chi tiết).
  5. Đánh giá khách hàng (Testimonials chân thực, có avatar chân dung thật và tên khách hàng).
  6. Khối Kêu gọi hành động (CTA Section) & Kênh liên hệ trực tiếp (Ưu đãi giới hạn, giờ mở cửa, địa chỉ showroom).
  7. Footer (Thông tin thương hiệu, Hotline, Email, Bản quyền).

- QUY TẮC TUYỆT ĐỐI VỀ FORM VÀ NÚT LIÊN HỆ (CỰC KỲ QUAN TRỌNG):
  + TUYỆT ĐỐI KHÔNG TẠO CÁC FORM NHẬP LIỆU NHƯ: <form>, <input> Họ tên, Số điện thoại, Lời nhắn, nút "Gửi thông tin" (vì trang Landing Page tĩnh không có cơ sở dữ liệu tiếp nhận form này, việc bắt người dùng điền thông tin là vô ích và làm mất khách).
  + HÃY THAY THẾ TOÀN BỘ BẰNG CÁC NÚT KẾT NỐI TRỰC TIẾP bấm vào dùng được ngay:
    * Nút gọi Hotline trực tiếp: <a href="tel:0901234567" class="...">Gọi Hotline: 0901.xxx.xxx</a>
    * Nút nhắn Zalo tư vấn: <a href="https://zalo.me" target="_blank" class="...">Chat qua Zalo tư vấn</a>
    * Nút chỉ đường / Xem bản đồ: <a href="https://maps.google.com" target="_blank" class="...">Chỉ đường trên Google Maps</a>
    * Nút Đặt mua: Dẫn link trực tiếp hoặc nút Hotline.
  + Mọi thẻ <a> điều hướng trên menu dùng href="#section-id" tương ứng (ví dụ href="#products", href="#contact"). Mọi thẻ <a> liên kết ngoài đều có target="_blank".

Nếu đang sửa đổi trang đã có:
- Phân tích mã HTML hiện tại được cung cấp, giữ nguyên nội dung tốt và chỉnh sửa đúng vị trí người dùng yêu cầu, sau đó trả lại toàn bộ mã HTML đã cập nhật trong khối ```html ... ```.
PROMPT;
    }

    /**
     * API Chat với AI để sinh hoặc cập nhật Landing Page
     */
    public function chat(Request $request)
    {
        $request->validate([
            'messages' => 'required|array',
            'current_html' => 'nullable|string',
        ]);

        $apiKey = config('services.groq.api_key');
        if (empty($apiKey)) {
            return response()->json([
                'success' => false,
                'message' => 'Hệ thống chưa cấu hình GROQ_API_KEY. Vui lòng kiểm tra file .env!'
            ], 500);
        }

        $model = config('services.groq.model', 'openai/gpt-oss-120b');

        $systemPrompt = $this->getSystemPrompt();

        $messages = [];
        $messages[] = ['role' => 'system', 'content' => $systemPrompt];

        // Nếu có HTML hiện tại, nén bớt khoảng trắng và giới hạn độ dài để tránh vượt hạn mức TPM của Groq
        if (!empty($request->current_html)) {
            $trimmedHtml = preg_replace('/\s+/', ' ', $request->current_html);
            $messages[] = [
                'role' => 'system',
                'content' => "DƯỚI ĐÂY LÀ MÃ HTML HIỆN TẠI CỦA TRANG WEB:\n```html\n" . substr($trimmedHtml, 0, 7000) . "\n```\nHãy chỉnh sửa theo yêu cầu tiếp theo của người dùng."
            ];
        }

        // Lấy lịch sử chat (tối đa 4 tin nhắn gần nhất để tiết kiệm token)
        $inputMessages = $request->input('messages', []);
        $sliceMessages = array_slice($inputMessages, -4);

        foreach ($sliceMessages as $msg) {
            if (isset($msg['role']) && isset($msg['content'])) {
                $messages[] = [
                    'role' => in_array($msg['role'], ['user', 'assistant']) ? $msg['role'] : 'user',
                    'content' => (string)$msg['content'],
                ];
            }
        }

        try {
            $response = Http::withHeaders([
                'Authorization' => 'Bearer ' . $apiKey,
                'Content-Type' => 'application/json',
            ])->timeout(60)->post('https://api.groq.com/openai/v1/chat/completions', [
                'model' => $model,
                'messages' => $messages,
                'temperature' => 0.6,
                'max_tokens' => 5200,
            ]);

            if (!$response->successful()) {
                $err = $response->json();
                return response()->json([
                    'success' => false,
                    'message' => 'Lỗi từ Groq AI: ' . ($err['error']['message'] ?? $response->body())
                ], 502);
            }

            $result = $response->json();
            $fullContent = $result['choices'][0]['message']['content'] ?? '';

            // Tách mã HTML ra khỏi lời thoại trò chuyện (hỗ trợ cả khi khối code chưa kịp đóng)
            $htmlCode = null;
            $chatReply = $fullContent;

            if (preg_match('/```(?:html)?\s*([\s\S]*?)(?:```|$)/i', $fullContent, $matches) && !empty(trim($matches[1]))) {
                $candidate = trim($matches[1]);
                if (str_contains($candidate, '<html') || str_contains($candidate, '<body') || str_contains($candidate, '<!DOCTYPE')) {
                    $htmlCode = $candidate;
                    // Bổ sung thẻ đóng nếu AI bị ngắt giữa chừng
                    if (!str_contains($htmlCode, '</html>')) {
                        if (str_contains($htmlCode, '<body') && !str_contains($htmlCode, '</body>')) {
                            $htmlCode .= "\n</body>";
                        }
                        $htmlCode .= "\n</html>";
                    }
                    $chatReply = trim(preg_replace('/```(?:html)?\s*[\s\S]*?(?:```|$)/i', '', $fullContent));
                }
            }
            
            if (!$htmlCode && preg_match('/<!DOCTYPE html[\s\S]*/i', $fullContent, $matches)) {
                $htmlCode = trim($matches[0]);
                if (!str_contains($htmlCode, '</html>')) {
                    $htmlCode .= "\n</html>";
                }
                $chatReply = trim(str_replace($matches[0], '', $fullContent));
            }

            if (empty($chatReply)) {
                $chatReply = "Tôi đã thiết kế xong giao diện Landing Page theo đúng yêu cầu của bạn (đầy đủ các kênh liên hệ nhanh). Bạn bấm nút xem trước để kiểm tra nhé!";
            }

            return response()->json([
                'success' => true,
                'message' => $chatReply,
                'html' => $htmlCode,
            ]);

        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => 'Lỗi kết nối với Groq AI: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Xuất bản Landing Page do AI tạo và lưu vào hệ thống
     */
    public function publish(Request $request)
    {
        $request->validate([
            'title' => 'required|string|max:255',
            'html' => 'required|string',
            'slug' => 'nullable|string|max:100',
        ]);

        $user = Auth::user();
        if (!$user) {
            return response()->json(['message' => 'Vui lòng đăng nhập để xuất bản trang web!'], 401);
        }

        // Kiểm tra giới hạn tạo landing page của user
        $limit = $user->getEffectiveLandingPageLimit();
        if ($user->total_pages_created >= $limit) {
            return response()->json([
                'message' => 'Bạn đã đạt giới hạn tối đa '.$limit.' Landing Page của tài khoản. Vui lòng nâng cấp dịch vụ để xuất bản thêm!'
            ], 403);
        }

        // Tạo slug
        if ($request->filled('slug')) {
            $slug = Str::slug($request->slug);
            if (empty($slug)) {
                $slug = Str::slug($request->title) . '-' . substr(uniqid(), -5);
            } elseif (LandingPage::where('slug', $slug)->exists()) {
                return response()->json([
                    'message' => 'Đường dẫn (slug) "' . $slug . '" đã có người sử dụng. Vui lòng chọn tên khác!'
                ], 422);
            }
        } else {
            $slug = Str::slug($request->title) . '-' . substr(uniqid(), -5);
        }

        // Mặc định gắn template_id đầu tiên
        $firstTemplate = Template::first();
        $templateId = $firstTemplate ? $firstTemplate->id : 1;

        $isAdmin = ($user->role === 'Admin' || ($user->roles && $user->roles->some('name', 'Admin')));
        $expiresAt = $isAdmin ? null : now()->addDays(30);

        $landingPage = LandingPage::create([
            'user_id' => $user->id,
            'template_id' => $templateId,
            'title' => $request->title,
            'slug' => $slug,
            'data' => [
                'custom_html' => $request->html,
                'ai_generated' => true,
                'engine' => 'Groq (openai/gpt-oss-120b)',
            ],
            'status' => 'published',
            'expires_at' => $expiresAt,
        ]);

        // Tăng số lượng trang đã tạo
        $user->increment('total_pages_created');

        // Xóa cache
        \Illuminate\Support\Facades\Cache::forget(\App\Support\LandingPageCacheKey::fresh($landingPage->id));

        $publicUrl = url('/page/' . $landingPage->slug);

        return response()->json([
            'success' => true,
            'message' => 'Xuất bản Landing Page thành công!',
            'page' => $landingPage,
            'url' => $publicUrl,
            'slug' => $landingPage->slug,
        ]);
    }
}
