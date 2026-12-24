/* KolabKu UI language: menus in each country's own language.
   Picks: saved choice > chosen country > phone language > English.
   Translates exact text and placeholders; watches for new text too. */
(function () {
  var LANG_OF = { MY: "ms", ID: "id", PH: "fil", TH: "th", VN: "vi", BR: "pt" };
  var NAME = { en: "EN", ms: "BM", id: "ID", fil: "FIL", th: "ไทย", vi: "VI", pt: "PT", ta: "தமிழ்" };
  var PRICE_EG = { MY: "RM39", ID: "Rp99.000", PH: "₱399", TH: "฿299", VN: "199.000₫", BR: "R$79" };

  // [en, ms, id, fil, th, vi, pt]
  var T = [
    ["Log in", "Log masuk", "Masuk", "Mag-log in", "เข้าสู่ระบบ", "Đăng nhập", "Entrar"],
    ["Wrong or expired code. Try again.", "Kod salah atau tamat tempoh. Cuba lagi.", "Kode salah atau kedaluwarsa. Coba lagi.", "Mali o expired ang code. Subukan ulit.", "รหัสผิดหรือหมดอายุ ลองใหม่", "Mã sai hoặc đã hết hạn. Thử lại.", "Código errado ou expirado. Tente de novo."],
    ["Please type the code from the email.", "Sila taip kod dari emel.", "Tolong ketik kode dari email.", "Pakilagay ang code mula sa email.", "กรุณาพิมพ์รหัสจากอีเมล", "Vui lòng nhập mã trong email.", "Digite o código do e-mail."],
    ["Or type the code from the email here:", "Atau taip kod dari emel di sini:", "Atau ketik kode dari email di sini:", "O i-type dito ang code mula sa email:", "หรือพิมพ์รหัสจากอีเมลที่นี่:", "Hoặc nhập mã trong email vào đây:", "Ou digite aqui o código do e-mail:"],
    ["Quickest here: log in with WhatsApp.", "Paling cepat di sini: log masuk dengan WhatsApp.", "Paling cepat di sini: masuk pakai WhatsApp.", "Pinakamabilis dito: mag-log in gamit ang WhatsApp.", "เร็วที่สุดตรงนี้: เข้าสู่ระบบด้วย WhatsApp", "Nhanh nhất ở đây: đăng nhập bằng WhatsApp.", "Mais rápido aqui: entre com o WhatsApp."],
    ["Google login works in Chrome/Safari.", "Log masuk Google hanya berfungsi di Chrome/Safari.", "Login Google cuma bisa di Chrome/Safari.", "Gumagana lang ang Google login sa Chrome/Safari.", "เข้าสู่ระบบด้วย Google ได้เฉพาะใน Chrome/Safari", "Đăng nhập Google chỉ dùng được trên Chrome/Safari.", "O login com Google só funciona no Chrome/Safari."],
    ["Link copied. Tap ••• at the top, then Open in browser (Safari).", "Pautan disalin. Tekan ••• di atas, kemudian Buka dalam pelayar (Safari).", "Link disalin. Ketuk ••• di atas, lalu Buka di browser (Safari).", "Nakopya ang link. I-tap ang ••• sa itaas, tapos Open in browser (Safari).", "คัดลอกลิงก์แล้ว แตะ ••• ด้านบน แล้วเลือกเปิดในเบราว์เซอร์ (Safari)", "Đã sao chép link. Bấm ••• ở trên, rồi Mở bằng trình duyệt (Safari).", "Link copiado. Toque em ••• no topo e depois Abrir no navegador (Safari)."],
    ["Check your email and tap the login link. Check Spam too.", "Semak emel anda dan tekan pautan log masuk. Semak Spam juga.", "Cek email kamu dan ketuk link login. Cek folder Spam juga.", "Tingnan ang email mo at i-tap ang login link. Tingnan din ang Spam.", "เช็กอีเมลแล้วแตะลิงก์เข้าสู่ระบบ ดูในโฟลเดอร์สแปมด้วย", "Kiểm tra email và bấm vào link đăng nhập. Xem cả mục Spam.", "Veja seu e-mail e toque no link de login. Confira o Spam também."],
    ["Could not send. Try again in a minute, or use WhatsApp.", "Tak dapat hantar. Cuba lagi seminit lagi, atau guna WhatsApp.", "Gagal kirim. Coba lagi semenit lagi, atau pakai WhatsApp.", "Hindi naipadala. Subukan ulit pagkalipas ng isang minuto, o gamitin ang WhatsApp.", "ส่งไม่สำเร็จ ลองใหม่ในอีกสักครู่ หรือใช้ WhatsApp", "Không gửi được. Thử lại sau một phút hoặc dùng WhatsApp.", "Não foi possível enviar. Tente de novo em um minuto ou use o WhatsApp."],
    ["Sending…", "Menghantar…", "Mengirim…", "Ipinapadala…", "กำลังส่ง…", "Đang gửi…", "Enviando…"],
    ["Please type a valid email.", "Sila taip emel yang betul.", "Tolong ketik email yang benar.", "Pakilagay ang tamang email.", "กรุณาพิมพ์อีเมลให้ถูกต้อง", "Vui lòng nhập email hợp lệ.", "Digite um e-mail válido."],
    ["Email me a login link", "Hantar pautan log masuk ke emel saya", "Kirim link login ke email saya", "I-email ako ng login link", "ส่งลิงก์เข้าสู่ระบบทางอีเมล", "Gửi link đăng nhập vào email", "Enviar link de login por e-mail"],
    ["Your email", "Emel anda", "Email kamu", "Email mo", "อีเมลของคุณ", "Email của bạn", "Seu e-mail"],
    ["or use your email", "atau guna emel anda", "atau pakai email kamu", "o gamitin ang email mo", "หรือใช้อีเมลของคุณ", "hoặc dùng email của bạn", "ou use seu e-mail"],
    ["Open in Chrome / Safari", "Buka dalam Chrome / Safari", "Buka di Chrome / Safari", "Buksan sa Chrome / Safari", "เปิดใน Chrome / Safari", "Mở bằng Chrome / Safari", "Abrir no Chrome / Safari"],
    ["Making slang voice…", "Sedang buat suara slanga…", "Lagi bikin suara gaul…", "Ginagawa ang boses na may slang…", "กำลังทำเสียงสแลง…", "Đang tạo giọng lồng tiếng lóng…", "Criando a dublagem com gíria…"],
    ["Checking timing…", "Sedang semak masa…", "Lagi cek waktu…", "Sinusuri ang timing…", "กำลังตรวจจังหวะเวลา…", "Đang kiểm tra thời gian…", "Conferindo o timing…"],
    ["Working…", "Sedang proses…", "Sedang diproses…", "Pinoproseso…", "กำลังดำเนินการ…", "Đang xử lý…", "Processando…"],
    ["Make my video speak another language", "Buat video saya bercakap bahasa lain", "Buat videoku bicara bahasa lain", "Gawing ibang wika ang boses ng video ko", "ทำให้วิดีโอของฉันพูดภาษาอื่น", "Cho video của tôi nói ngôn ngữ khác", "Fazer meu vídeo falar outro idioma"],
    ["Upload a product photo, get a selling video", "Upload gambar produk, dapat video jualan", "Upload foto produk, dapat video jualan", "Mag-upload ng litrato ng produkto, makakuha ng video na pambenta", "อัปโหลดรูปสินค้า รับคลิปขายของ", "Tải ảnh sản phẩm lên, nhận video bán hàng", "Envie uma foto do produto e receba um vídeo de venda"],
    ["Turn a photo into a talking video", "Tukar gambar jadi video bercakap", "Ubah foto jadi video bicara", "Gawing nagsasalitang video ang litrato", "เปลี่ยนรูปเป็นวิดีโอที่พูดได้", "Biến ảnh thành video biết nói", "Transformar uma foto em vídeo falado"],
    ["Continue with LINE", "Teruskan dengan LINE", "Lanjutkan dengan LINE", "Magpatuloy gamit ang LINE", "ดำเนินการต่อด้วย LINE", "Tiếp tục với LINE", "Continuar com LINE"],
    ["Tip: add music when you post. In TikTok tap Add sound. Business accounts must pick from Commercial Sounds.", "Tip: tambah muzik semasa anda siarkan. Dalam TikTok tekan Tambah bunyi. Akaun perniagaan mesti pilih daripada Commercial Sounds.", "Tips: tambahkan musik saat kamu posting. Di TikTok ketuk Tambah suara. Akun bisnis harus memilih dari Commercial Sounds.", "Tip: magdagdag ng musika kapag nag-post ka. Sa TikTok, i-tap ang Add sound. Ang business account ay dapat pumili mula sa Commercial Sounds.", "เคล็ดลับ: ใส่เพลงตอนโพสต์ ใน TikTok แตะ เพิ่มเสียง บัญชีธุรกิจต้องเลือกจาก Commercial Sounds", "Mẹo: thêm nhạc khi đăng. Trong TikTok chạm Thêm âm thanh. Tài khoản doanh nghiệp phải chọn từ Commercial Sounds.", "Dica: adicione música ao postar. No TikTok, toque em Adicionar som. Contas comerciais precisam escolher em Commercial Sounds."],
    ["Welcome", "Selamat datang", "Selamat datang", "Maligayang pagdating", "ยินดีต้อนรับ", "Chào mừng", "Bem-vindo"],
    ["Welcome, Jodifun!", "Selamat datang, Jodifun!", "Selamat datang, Jodifun!", "Maligayang pagdating, Jodifun!", "ยินดีต้อนรับ Jodifun!", "Chào mừng Jodifun!", "Bem-vindo, Jodifun!"],
    ["Send this code to us on WhatsApp. You'll be logged in here automatically.", "Hantar kod ini kepada kami di WhatsApp. Anda akan log masuk di sini secara automatik.", "Kirim kode ini ke kami lewat WhatsApp. Kamu akan otomatis masuk di sini.", "Ipadala ang code na ito sa amin sa WhatsApp. Awtomatiko kang mala-log in dito.", "ส่งรหัสนี้ให้เราทาง WhatsApp แล้วคุณจะเข้าสู่ระบบที่นี่อัตโนมัติ", "Gửi mã này cho chúng tôi qua WhatsApp. Bạn sẽ tự động đăng nhập tại đây.", "Envie este código para nós no WhatsApp. Você entra aqui automaticamente."],
    ["Open WhatsApp & send", "Buka WhatsApp & hantar", "Buka WhatsApp & kirim", "Buksan ang WhatsApp at ipadala", "เปิด WhatsApp แล้วส่ง", "Mở WhatsApp & gửi", "Abrir WhatsApp e enviar"],
    ["Waiting for your message…", "Menunggu mesej anda…", "Menunggu pesanmu…", "Hinihintay ang mensahe mo…", "กำลังรอข้อความของคุณ…", "Đang chờ tin nhắn của bạn…", "Aguardando sua mensagem…"],
    ["1 video → 7 countries.", "1 video → 7 negara.", "1 video → 7 negara.", "1 video → 7 bansa.", "1 วิดีโอ → 7 ประเทศ", "1 video → 7 quốc gia.", "1 vídeo → 7 países."],
    ["Record once, sell everywhere.", "Rakam sekali, jual di mana-mana.", "Rekam sekali, jualan di mana-mana.", "Isang record, benta kahit saan.", "ถ่ายครั้งเดียว ขายได้ทุกที่", "Quay một lần, bán khắp nơi.", "Grave uma vez, venda em todo lugar."],
    ["Made from 1 product photo with KolabKu", "Dibuat daripada 1 gambar produk dengan KolabKu", "Dibuat dari 1 foto produk pakai KolabKu", "Gawa mula sa 1 litrato ng produkto gamit ang KolabKu", "สร้างจากรูปสินค้า 1 รูปด้วย KolabKu", "Làm từ 1 ảnh sản phẩm với KolabKu", "Feito com 1 foto do produto no KolabKu"],
    ["Tap for sound", "Tekan untuk bunyi", "Ketuk untuk suara", "I-tap para sa tunog", "แตะเพื่อเปิดเสียง", "Chạm để bật tiếng", "Toque para ouvir"],
    ["From", "Dari", "Mulai", "Mula", "เริ่ม", "Chỉ từ", "A partir de"],
    ["a month =", "sebulan =", "sebulan =", "kada buwan =", "ต่อเดือน =", "mỗi tháng =", "por mês ="],
    ["videos · First 3 videos free", "video · 3 video pertama percuma", "video · 3 video pertama gratis", "na video · Libre ang unang 3 video", "คลิป · 3 คลิปแรกฟรี", "video · 3 video đầu miễn phí", "vídeos · Os 3 primeiros vídeos são grátis"],
    ["/month · start free", "/bulan · mula percuma", "/bulan · mulai gratis", "/buwan · simulan nang libre", "/เดือน · เริ่มใช้ฟรี", "/tháng · bắt đầu miễn phí", "/mês · comece grátis"],
    ["More tools", "Alat lain", "Fitur lain", "Iba pang tools", "เครื่องมืออื่นๆ", "Công cụ khác", "Mais ferramentas"],
    ["Your short video,", "Video pendek anda,", "Video pendekmu,", "Ang short video mo,", "วิดีโอสั้นของคุณ", "Video ngắn của bạn,", "Seu vídeo curto,"],
    ["in local slang.", "dalam slanga tempatan.", "pakai bahasa gaul lokal.", "sa lokal na salitang kalye.", "ในภาษาบ้านๆ ท้องถิ่น", "bằng tiếng lóng địa phương.", "na gíria local."],
    ["For TikTok · Instagram Reels · Facebook Reels · YouTube Shorts", "Untuk TikTok · Instagram Reels · Facebook Reels · YouTube Shorts", "Untuk TikTok · Instagram Reels · Facebook Reels · YouTube Shorts", "Para sa TikTok · Instagram Reels · Facebook Reels · YouTube Shorts", "สำหรับ TikTok · Instagram Reels · Facebook Reels · YouTube Shorts", "Cho TikTok · Instagram Reels · Facebook Reels · YouTube Shorts", "Para TikTok · Instagram Reels · Facebook Reels · YouTube Shorts"],
    ["Upload a video. In about a minute you get an honest AI check, subtitles in real street slang, a tighter edited copy and a slang AI voice. Or snap a product photo and get a talking selling video.",
     "Muat naik video. Dalam seminit anda dapat semakan AI yang jujur, sari kata slanga jalanan, salinan yang lebih padat dan suara AI slanga. Atau ambil gambar produk dan dapatkan video jualan yang bercakap.",
     "Unggah video. Dalam sekitar satu menit kamu dapat cek AI yang jujur, subtitle bahasa gaul asli, versi editan yang lebih rapat, dan suara AI gaul. Atau foto produkmu dan dapatkan video jualan yang bisa ngomong.",
     "Mag-upload ng video. Sa loob ng isang minuto, may tapat na AI check ka, subtitles sa tunay na salitang kalye, mas siksik na edit at slang na AI voice. O kunan ng litrato ang produkto at makakuha ng nagsasalitang selling video.",
     "อัปโหลดวิดีโอ ภายในประมาณหนึ่งนาที คุณจะได้ผลตรวจจาก AI แบบตรงไปตรงมา ซับไตเติลภาษาบ้านๆ คลิปที่ตัดกระชับขึ้น และเสียง AI ภาษาวัยรุ่น หรือถ่ายรูปสินค้า แล้วรับวิดีโอขายของที่มีคนพูดให้",
     "Tải video lên. Khoảng một phút là có ngay đánh giá AI thật lòng, phụ đề bằng tiếng lóng đời thường, bản cắt gọn hơn và giọng AI kiểu lóng. Hoặc chụp ảnh sản phẩm để có video bán hàng biết nói.",
     "Envie um vídeo. Em cerca de um minuto você recebe uma análise sincera da IA, legendas na gíria de verdade, uma versão mais enxuta e uma voz de IA com gíria. Ou tire uma foto do produto e ganhe um vídeo de vendas falado."],
    ["AI check", "Semakan AI", "Cek AI", "AI check", "ตรวจด้วย AI", "AI chấm điểm", "Análise da IA"],
    ["Score, hook, what to fix", "Markah, ayat pembuka, apa nak dibaiki", "Skor, hook, apa yang perlu diperbaiki", "Score, hook, ano ang aayusin", "คะแนน, ฮุก, จุดที่ต้องแก้", "Điểm, hook, chỗ cần sửa", "Nota, gancho, o que corrigir"],
    ["Try free ›", "Cuba percuma ›", "Coba gratis ›", "Subukan nang libre ›", "ลองฟรี ›", "Dùng thử miễn phí ›", "Teste grátis ›"],
    ["Ban check", "Semakan larangan", "Cek kata terlarang", "Ban check", "ตรวจคำต้องห้าม", "Kiểm tra từ cấm", "Risco de banimento"],
    ["Words that get TikTok Shop videos flagged", "Perkataan yang buat video TikTok Shop kena flag", "Kata-kata yang bikin video TikTok Shop kena flag", "Mga salitang nagpapa-flag sa TikTok Shop videos", "คำที่ทำให้วิดีโอ TikTok Shop โดนแบน", "Những từ khiến video TikTok Shop bị gắn cờ", "Palavras que fazem vídeos do TikTok Shop serem barrados"],
    ["Slang subtitles", "Sari kata slanga", "Subtitle gaul", "Slang subtitles", "ซับภาษาบ้านๆ", "Phụ đề tiếng lóng", "Legendas com gíria"],
    ["KL · Jakarta · Taglish · Thai · Viet · Brasil", "KL · Jakarta · Taglish · Thai · Viet · Brasil", "KL · Jakarta · Taglish · Thai · Viet · Brasil", "KL · Jakarta · Taglish · Thai · Viet · Brasil", "KL · Jakarta · Taglish · ไทย · Viet · Brasil", "KL · Jakarta · Taglish · Thai · Việt · Brasil", "KL · Jakarta · Taglish · Thai · Viet · Brasil"],
    ["Edited copy", "Salinan disunting", "Versi editan", "Edited copy", "คลิปตัดใหม่", "Bản đã cắt", "Versão editada"],
    ["Cuts dead air, adds hook & CTA", "Buang senyap, tambah ayat pembuka & ajakan beli", "Potong jeda kosong, tambah hook & CTA", "Tinatanggal ang patay na hangin, nagdadagdag ng hook at CTA", "ตัดช่วงเงียบ เพิ่มฮุกและ CTA", "Cắt khoảng lặng, thêm hook & CTA", "Corta silêncios, adiciona gancho e CTA"],
    ["Slang voice", "Suara slanga", "Suara gaul", "Slang voice", "เสียงภาษาบ้านๆ", "Giọng lóng", "Voz com gíria"],
    ["Dub into another country", "Alih suara ke negara lain", "Dubbing ke negara lain", "I-dub para sa ibang bansa", "พากย์เป็นภาษาประเทศอื่น", "Lồng tiếng sang nước khác", "Dublar para outro país"],
    ["Photo → video", "Gambar → video", "Foto → video", "Photo → video", "รูป → วิดีโอ", "Ảnh → video", "Foto → vídeo"],
    ["A presenter sells your product", "Pengacara jual produk anda", "Presenter jualan produkmu", "May presenter na magbebenta ng produkto mo", "พรีเซนเตอร์ช่วยขายสินค้าให้", "Người dẫn bán sản phẩm giúp bạn", "Um apresentador vende seu produto"],
    ["Link → script", "Pautan → skrip", "Link → naskah", "Link → script", "ลิงก์ → สคริปต์", "Link → kịch bản", "Link → roteiro"],
    ["Paste a product link", "Tampal pautan produk", "Tempel link produk", "I-paste ang link ng produkto", "วางลิงก์สินค้า", "Dán link sản phẩm", "Cole o link do produto"],
    ["Trends", "Trend", "Tren", "Trends", "เทรนด์", "Xu hướng", "Tendências"],
    ["Grants", "Geran", "Hibah & Pinjaman", "Grants", "ทุน & สินเชื่อ", "Tài trợ", "Subsídios"],
    ["This week's sounds & hashtags", "Lagu & hashtag minggu ini", "Sound & hashtag minggu ini", "Sounds at hashtags ngayong linggo", "เพลงและแฮชแท็กสัปดาห์นี้", "Âm thanh & hashtag tuần này", "Sons e hashtags da semana"],
    ["Start free", "Mula percuma", "Mulai gratis", "Magsimula nang libre", "เริ่มใช้ฟรี", "Bắt đầu miễn phí", "Comece grátis"],
    ["Free: AI checks, subtitles, edited copies, scripts, trends, replies and planner. New accounts also get 3 slang voice dubs and 1 AI photo-video free.",
     "Percuma: semakan AI, sari kata, salinan disunting, skrip, trend, balasan dan perancang. Akaun baru juga dapat 3 alih suara slanga dan 1 video gambar AI percuma.",
     "Gratis: cek AI, subtitle, versi editan, naskah, tren, balasan komentar, dan perencana. Akun baru juga dapat 3 dubbing suara gaul dan 1 video foto AI gratis.",
     "Libre: AI check, subtitles, edited copy, scripts, trends, replies at planner. May libreng 3 slang voice dub at 1 AI photo-video ang bagong account.",
     "ฟรี: ตรวจด้วย AI, ซับไตเติล, คลิปตัดใหม่, สคริปต์, เทรนด์, ตอบคอมเมนต์ และวางแผนโพสต์ บัญชีใหม่ยังได้พากย์เสียงฟรี 3 ครั้ง และวิดีโอจากรูปด้วย AI ฟรี 1 คลิป",
     "Miễn phí: AI chấm điểm, phụ đề, bản cắt, kịch bản, xu hướng, trả lời bình luận và lịch đăng. Tài khoản mới còn được tặng 3 lần lồng tiếng lóng và 1 video AI từ ảnh.",
     "Grátis: análises da IA, legendas, versões editadas, roteiros, tendências, respostas e planejador. Contas novas também ganham 3 dublagens com gíria e 1 vídeo de foto com IA."],
    ["Continue with WhatsApp", "Teruskan dengan WhatsApp", "Lanjut dengan WhatsApp", "Magpatuloy gamit ang WhatsApp", "เข้าสู่ระบบด้วย WhatsApp", "Tiếp tục với WhatsApp", "Continuar com WhatsApp"],
    ["Continue with Facebook", "Teruskan dengan Facebook", "Lanjut dengan Facebook", "Magpatuloy gamit ang Facebook", "เข้าสู่ระบบด้วย Facebook", "Tiếp tục với Facebook", "Continuar com Facebook"],
    ["Continue with Google", "Teruskan dengan Google", "Lanjut dengan Google", "Magpatuloy gamit ang Google", "เข้าสู่ระบบด้วย Google", "Tiếp tục với Google", "Continuar com Google"],
    ["Privacy", "Privasi", "Privasi", "Privacy", "ความเป็นส่วนตัว", "Quyền riêng tư", "Privacidade"],
    ["Terms", "Terma", "Ketentuan", "Terms", "ข้อกำหนด", "Điều khoản", "Termos"],
    ["AI can make mistakes. Check every video before you post. Label AI-made videos as AI-generated on TikTok.",
     "AI boleh silap. Semak setiap video sebelum hantar. Labelkan video buatan AI sebagai AI-generated di TikTok.",
     "AI bisa salah. Cek setiap video sebelum posting. Beri label AI-generated untuk video buatan AI di TikTok.",
     "Puwedeng magkamali ang AI. Tingnan muna ang bawat video bago i-post. Lagyan ng label na AI-generated ang mga videong gawa ng AI sa TikTok.",
     "AI อาจผิดพลาดได้ ตรวจทุกวิดีโอก่อนโพสต์ และติดป้าย AI-generated ให้วิดีโอที่ทำด้วย AI บน TikTok",
     "AI có thể sai. Hãy xem lại mọi video trước khi đăng. Gắn nhãn AI-generated cho video làm bằng AI trên TikTok.",
     "A IA pode errar. Confira cada vídeo antes de postar. Marque vídeos feitos com IA como gerados por IA no TikTok."],
    ["Target country", "Negara sasaran", "Negara tujuan", "Target na bansa", "ประเทศเป้าหมาย", "Quốc gia mục tiêu", "País de destino"],
    ["Upload your short video", "Muat naik video pendek anda", "Unggah video pendekmu", "I-upload ang short video mo", "อัปโหลดวิดีโอสั้นของคุณ", "Tải video ngắn của bạn lên", "Envie seu vídeo curto"],
    ["MP4 or MOV, up to 60 seconds. Your video stays private.", "MP4 atau MOV, sehingga 60 saat. Video anda kekal peribadi.", "MP4 atau MOV, maksimal 60 detik. Videomu tetap privat.", "MP4 o MOV, hanggang 60 segundo. Pribado ang video mo.", "MP4 หรือ MOV ยาวไม่เกิน 60 วินาที วิดีโอของคุณเป็นส่วนตัว", "MP4 hoặc MOV, tối đa 60 giây. Video của bạn được giữ riêng tư.", "MP4 ou MOV, até 60 segundos. Seu vídeo continua privado."],
    ["Tap to choose a video", "Tekan untuk pilih video", "Ketuk untuk pilih video", "I-tap para pumili ng video", "แตะเพื่อเลือกวิดีโอ", "Chạm để chọn video", "Toque para escolher um vídeo"],
    ["or drop it here", "atau letak di sini", "atau taruh di sini", "o i-drop dito", "หรือลากมาวางที่นี่", "hoặc thả vào đây", "ou solte aqui"],
    ["AI check", "Semakan AI", "Cek AI", "AI check", "ผลตรวจ AI", "AI chấm điểm", "Análise da IA"],
    ["Hook (first 3 seconds):", "Ayat pembuka (3 saat pertama):", "Kalimat pembuka (3 detik pertama):", "Hook (unang 3 segundo):", "ฮุก (3 วินาทีแรก):", "Hook (3 giây đầu):", "Gancho (3 primeiros segundos):"],
    ["What works", "Apa yang berkesan", "Yang sudah bagus", "Ano ang maganda", "จุดที่ดีแล้ว", "Điểm tốt", "O que está bom"],
    ["Fix these", "Baiki yang ini", "Perbaiki ini", "Ayusin ang mga ito", "แก้จุดเหล่านี้", "Sửa những điểm này", "Corrija isto"],
    ["Make your new video", "Buat video baru anda", "Buat video barumu", "Gawin ang bago mong video", "ทำวิดีโอใหม่ของคุณ", "Tạo video mới", "Faça seu novo vídeo"],
    ["Post to", "Hantar ke", "Posting ke", "I-post sa", "โพสต์ไปที่", "Đăng lên", "Postar em"],
    ["Edited copy (cut dead air, hook title, CTA end)", "Salinan disunting (buang senyap, tajuk pembuka, ajakan beli di hujung)", "Versi editan (potong jeda, judul hook, CTA di akhir)", "Edited copy (tanggal ang patay na hangin, hook title, CTA sa dulo)", "คลิปตัดใหม่ (ตัดช่วงเงียบ ใส่หัวข้อฮุก ปิดท้ายด้วย CTA)", "Bản đã cắt (bỏ khoảng lặng, tiêu đề hook, CTA cuối)", "Versão editada (sem silêncios, título-gancho, CTA no fim)"],
    ["Slang subtitles", "Sari kata slanga", "Subtitle gaul", "Slang subtitles", "ซับภาษาบ้านๆ", "Phụ đề tiếng lóng", "Legendas com gíria"],
    ["Replace voice with slang AI voice", "Tukar suara dengan suara AI slanga", "Ganti suara dengan suara AI gaul", "Palitan ang boses ng slang AI voice", "เปลี่ยนเสียงเป็นเสียง AI ภาษาบ้านๆ", "Thay giọng bằng giọng AI kiểu lóng", "Trocar a voz por voz de IA com gíria"],
    ["Female voice", "Suara perempuan", "Suara perempuan", "Boses babae", "เสียงผู้หญิง", "Giọng nữ", "Voz feminina"],
    ["Male voice", "Suara lelaki", "Suara laki-laki", "Boses lalaki", "เสียงผู้ชาย", "Giọng nam", "Voz masculina"],
    ["Preview", "Pratonton", "Pratinjau", "Preview", "ดูตัวอย่าง", "Xem trước", "Pré-visualizar"],
    ["Make video", "Buat video", "Buat video", "Gawin ang video", "สร้างวิดีโอ", "Tạo video", "Criar vídeo"],
    ["Keep this screen open while it makes the video (about as long as the video).", "Biarkan skrin ini terbuka semasa video dibuat (lebih kurang sepanjang video).", "Biarkan layar ini terbuka selama video dibuat (kira-kira selama durasi video).", "Huwag isara ang screen na ito habang ginagawa ang video (halos kasinghaba ng video).", "เปิดหน้านี้ค้างไว้ระหว่างสร้างวิดีโอ (ใช้เวลาประมาณความยาววิดีโอ)", "Giữ màn hình này mở trong lúc tạo video (khoảng bằng độ dài video).", "Mantenha esta tela aberta enquanto o vídeo é criado (mais ou menos a duração do vídeo)."],
    ["Caption & subtitles", "Kapsyen & sari kata", "Caption & subtitle", "Caption at subtitles", "แคปชันและซับไตเติล", "Caption & phụ đề", "Legenda e legendas do vídeo"],
    ["Download subtitle file (.srt)", "Muat turun fail sari kata (.srt)", "Unduh file subtitle (.srt)", "I-download ang subtitle file (.srt)", "ดาวน์โหลดไฟล์ซับ (.srt)", "Tải file phụ đề (.srt)", "Baixar arquivo de legenda (.srt)"],
    ["Subtitle lines", "Baris sari kata", "Baris subtitle", "Mga linya ng subtitle", "บรรทัดซับไตเติล", "Các dòng phụ đề", "Linhas da legenda"],
    ["Check another video", "Semak video lain", "Cek video lain", "I-check ang ibang video", "ตรวจวิดีโออื่น", "Chấm video khác", "Analisar outro vídeo"],
    ["Photo edit", "Sunting gambar", "Edit foto", "Photo edit", "แต่งรูป", "Chỉnh ảnh", "Edição de foto"],
    ["Make your product photo look professional: clean studio shot, lifestyle scene or bold colour background.", "Buat gambar produk nampak profesional: gaya studio bersih, suasana gaya hidup atau latar warna terang.", "Bikin foto produk terlihat profesional: foto studio bersih, suasana lifestyle, atau latar warna mencolok.", "Gawing propesyonal ang product photo mo: malinis na studio shot, lifestyle scene o matingkad na kulay na background.", "ทำให้รูปสินค้าดูโปร: แบบสตูดิโอสะอาดตา ฉากไลฟ์สไตล์ หรือพื้นหลังสีสด", "Làm ảnh sản phẩm trông chuyên nghiệp: nền studio sạch, bối cảnh đời thường hoặc nền màu nổi bật.", "Deixe a foto do produto profissional: estúdio limpo, cena lifestyle ou fundo de cor forte."],
    ["Tap to add a product photo", "Tekan untuk tambah gambar produk", "Ketuk untuk tambah foto produk", "I-tap para magdagdag ng product photo", "แตะเพื่อเพิ่มรูปสินค้า", "Chạm để thêm ảnh sản phẩm", "Toque para adicionar a foto do produto"],
    ["Any phone photo is fine", "Gambar telefon pun boleh", "Foto dari HP pun boleh", "Okay lang ang kahit anong phone photo", "ใช้รูปจากมือถือได้เลย", "Ảnh chụp điện thoại là được", "Qualquer foto de celular serve"],
    ["Style", "Gaya", "Gaya", "Style", "สไตล์", "Phong cách", "Estilo"],
    ["Studio", "Studio", "Studio", "Studio", "สตูดิโอ", "Studio", "Estúdio"],
    ["Lifestyle", "Gaya hidup", "Lifestyle", "Lifestyle", "ไลฟ์สไตล์", "Đời thường", "Lifestyle"],
    ["Colour", "Warna", "Warna", "Kulay", "สีสด", "Màu sắc", "Cor"],
    ["Anything special? (optional)", "Ada permintaan khas? (pilihan)", "Ada permintaan khusus? (opsional)", "May espesyal na gusto? (opsyonal)", "มีอะไรพิเศษไหม? (ไม่บังคับ)", "Yêu cầu đặc biệt? (không bắt buộc)", "Algo especial? (opcional)"],
    ["Edit photo (1 credit)", "Sunting gambar (1 kredit)", "Edit foto (1 kredit)", "I-edit ang photo (1 credit)", "แต่งรูป (1 เครดิต)", "Chỉnh ảnh (1 lượt)", "Editar foto (1 crédito)"],
    ["Photo → selling video", "Gambar → video jualan", "Foto → video jualan", "Photo → selling video", "รูป → วิดีโอขายของ", "Ảnh → video bán hàng", "Foto → vídeo de vendas"],
    ["Snap your product. AI makes an 8-second vertical video with a presenter speaking local slang. Great for affiliate posts.", "Tangkap gambar produk. AI buat video menegak 8 saat dengan pengacara bercakap slanga tempatan. Sesuai untuk post affiliate.", "Foto produkmu. AI membuat video vertikal 8 detik dengan presenter yang ngomong pakai bahasa gaul lokal. Cocok untuk posting affiliate.", "Kunan ang produkto mo. Gagawa ang AI ng 8-segundong vertical video na may presenter na nagsasalita ng lokal na slang. Swak sa affiliate posts.", "ถ่ายรูปสินค้า AI จะทำวิดีโอแนวตั้ง 8 วินาที มีพรีเซนเตอร์พูดภาษาบ้านๆ เหมาะกับโพสต์แอฟฟิลิเอต", "Chụp sản phẩm. AI tạo video dọc 8 giây với người dẫn nói tiếng lóng địa phương. Hợp cho bài affiliate.", "Fotografe seu produto. A IA cria um vídeo vertical de 8 segundos com um apresentador falando a gíria local. Ótimo para posts de afiliado."],
    ["Clear photo, product in the middle", "Gambar jelas, produk di tengah", "Foto jelas, produk di tengah", "Malinaw na photo, nasa gitna ang produkto", "รูปชัด สินค้าอยู่ตรงกลาง", "Ảnh rõ, sản phẩm ở giữa", "Foto nítida, produto no centro"],
    ["Product name", "Nama produk", "Nama produk", "Pangalan ng produkto", "ชื่อสินค้า", "Tên sản phẩm", "Nome do produto"],
    ["Anything to mention? (optional)", "Ada apa-apa nak sebut? (pilihan)", "Ada yang mau disebut? (opsional)", "May gustong banggitin? (opsyonal)", "มีอะไรอยากให้พูดถึงไหม? (ไม่บังคับ)", "Muốn nhắc gì thêm? (không bắt buộc)", "Algo para mencionar? (opcional)"],
    ["Add a product photo first.", "Tambah gambar produk dahulu.", "Tambahkan foto produk dulu.", "Magdagdag muna ng larawan ng produkto.", "เพิ่มรูปสินค้าก่อน", "Hãy thêm ảnh sản phẩm trước.", "Adicione primeiro uma foto do produto."],
    ["Starting…", "Sedang mula…", "Memulai…", "Sinisimulan…", "กำลังเริ่ม…", "Đang bắt đầu…", "Começando…"],
    ["Editing photo… (about 20 seconds)", "Sedang sunting gambar… (lebih kurang 20 saat)", "Mengedit foto… (sekitar 20 detik)", "Ine-edit ang larawan… (mga 20 segundo)", "กำลังแต่งรูป… (ประมาณ 20 วินาที)", "Đang sửa ảnh… (khoảng 20 giây)", "Editando a foto… (cerca de 20 segundos)"],
    ["No photo edit credits. WhatsApp 016-441 3310 to get some.", "Tiada kredit sunting gambar. WhatsApp 016-441 3310 untuk dapatkan.", "Kredit edit foto habis. WhatsApp 016-441 3310 untuk menambah.", "Walang credit sa pag-edit ng larawan. Mag-WhatsApp sa 016-441 3310.", "เครดิตแต่งรูปหมดแล้ว WhatsApp 016-441 3310 เพื่อเติม", "Hết lượt sửa ảnh. WhatsApp 016-441 3310 để mua thêm.", "Sem créditos de edição de foto. WhatsApp 016-441 3310 para obter."],
    ["No AI video credits left. WhatsApp 016-441 3310 to top up.", "Kredit video AI sudah habis. WhatsApp 016-441 3310 untuk tambah nilai.", "Kredit video AI habis. WhatsApp 016-441 3310 untuk isi ulang.", "Ubos na ang AI video credit. Mag-WhatsApp sa 016-441 3310 para mag-top up.", "เครดิตวิดีโอ AI หมดแล้ว WhatsApp 016-441 3310 เพื่อเติม", "Hết lượt video AI. WhatsApp 016-441 3310 để nạp thêm.", "Sem créditos de vídeo IA. WhatsApp 016-441 3310 para recarregar."],
    ["No voice dub credits left. WhatsApp 016-441 3310 to top up.", "Kredit alih suara sudah habis. WhatsApp 016-441 3310 untuk tambah nilai.", "Kredit dubbing habis. WhatsApp 016-441 3310 untuk isi ulang.", "Ubos na ang voice dub credit. Mag-WhatsApp sa 016-441 3310 para mag-top up.", "เครดิตพากย์เสียงหมดแล้ว WhatsApp 016-441 3310 เพื่อเติม", "Hết lượt lồng tiếng. WhatsApp 016-441 3310 để nạp thêm.", "Sem créditos de dublagem. WhatsApp 016-441 3310 para recarregar."],
    ["No premium voice credits left. WhatsApp 016-441 3310 to top up.", "Kredit suara premium sudah habis. WhatsApp 016-441 3310 untuk tambah nilai.", "Kredit suara premium habis. WhatsApp 016-441 3310 untuk isi ulang.", "Ubos na ang premium voice credit. Mag-WhatsApp sa 016-441 3310 para mag-top up.", "เครดิตเสียงพรีเมียมหมดแล้ว WhatsApp 016-441 3310 เพื่อเติม", "Hết lượt giọng cao cấp. WhatsApp 016-441 3310 để nạp thêm.", "Sem créditos de voz premium. WhatsApp 016-441 3310 para recarregar."],
    ["Presenter holds it", "Pengacara pegang produk", "Presenter pegang produk", "Hawak ng presenter", "พรีเซนเตอร์ถือสินค้า", "Người dẫn cầm sản phẩm", "Apresentador segura"],
    ["Product showcase", "Paparan produk", "Pamer produk", "Product showcase", "โชว์สินค้า", "Trưng bày sản phẩm", "Vitrine do produto"],
    ["Make my video (1 credit)", "Buat video saya (1 kredit)", "Buat videoku (1 kredit)", "Gawin ang video ko (1 credit)", "สร้างวิดีโอให้ฉัน (1 เครดิต)", "Tạo video cho tôi (1 lượt)", "Criar meu vídeo (1 crédito)"],
    ["Product link → script", "Pautan produk → skrip", "Link produk → naskah", "Product link → script", "ลิงก์สินค้า → สคริปต์", "Link sản phẩm → kịch bản", "Link do produto → roteiro"],
    ["Product link", "Pautan produk", "Link produk", "Link ng produkto", "ลิงก์สินค้า", "Link sản phẩm", "Link do produto"],
    ["Or describe it", "Atau terangkan", "Atau jelaskan", "O ilarawan ito", "หรือบรรยายสินค้า", "Hoặc mô tả sản phẩm", "Ou descreva"],
    ["Write scripts", "Tulis skrip", "Tulis naskah", "Gumawa ng scripts", "เขียนสคริปต์", "Viết kịch bản", "Escrever roteiros"],
    ["Trend finder", "Pencari trend", "Pencari tren", "Trend finder", "ค้นหาเทรนด์", "Tìm xu hướng", "Buscador de tendências"],
    ["Sounds, hashtags and formats trending this week in your country, searched live.", "Lagu, hashtag dan format yang trending minggu ini di negara anda, dicari secara langsung.", "Sound, hashtag, dan format yang lagi tren minggu ini di negaramu, dicari langsung.", "Mga sounds, hashtags at format na trending ngayong linggo sa bansa mo, hinanap nang live.", "เพลง แฮชแท็ก และรูปแบบคลิปที่กำลังฮิตสัปดาห์นี้ในประเทศคุณ ค้นหาแบบสด", "Âm thanh, hashtag và định dạng đang hot tuần này ở nước bạn, tìm trực tiếp.", "Sons, hashtags e formatos em alta nesta semana no seu país, pesquisados ao vivo."],
    ["Your niche (optional)", "Jenis produk anda (pilihan)", "Jenis produk kamu (opsional)", "Uri ng produkto mo (opsyonal)", "หมวดของคุณ (ไม่บังคับ)", "Ngách của bạn (không bắt buộc)", "Seu nicho (opcional)"],
    ["Find trends", "Cari trend", "Cari tren", "Hanapin ang trends", "ค้นหาเทรนด์", "Tìm xu hướng", "Buscar tendências"],
    ["Cover maker", "Gambar depan video", "Gambar sampul video", "Cover maker", "ทำหน้าปก", "Tạo ảnh bìa", "Criador de capa"],
    ["A scroll-stopping cover from your video or a photo.", "Kulit video yang buat orang berhenti scroll, dari video atau gambar anda.", "Cover yang bikin orang berhenti scroll, dari video atau fotomu.", "Cover na papahintuin ang pag-scroll, mula sa video o photo mo.", "หน้าปกที่ทำให้คนหยุดเลื่อน จากวิดีโอหรือรูปของคุณ", "Ảnh bìa khiến người xem dừng lướt, từ video hoặc ảnh của bạn.", "Uma capa que faz parar de rolar, a partir do seu vídeo ou de uma foto."],
    ["Use my video", "Guna video saya", "Pakai videoku", "Gamitin ang video ko", "ใช้วิดีโอของฉัน", "Dùng video của tôi", "Usar meu vídeo"],
    ["Use a photo", "Guna gambar", "Pakai foto", "Gumamit ng photo", "ใช้รูป", "Dùng ảnh", "Usar uma foto"],
    ["Cover title", "Tajuk kulit", "Judul cover", "Title ng cover", "หัวข้อบนปก", "Tiêu đề ảnh bìa", "Título da capa"],
    ["Make cover", "Buat kulit", "Buat cover", "Gawin ang cover", "สร้างหน้าปก", "Tạo ảnh bìa", "Criar capa"],
    ["Comment replies", "Balas komen", "Balas komentar", "Comment replies", "ตอบคอมเมนต์", "Trả lời bình luận", "Respostas aos comentários"],
    ["Paste comments from your video (one per line). Get friendly replies in slang.", "Tampal komen dari video anda (satu baris satu). Dapatkan balasan mesra dalam slanga.", "Tempel komentar dari videomu (satu per baris). Dapatkan balasan ramah pakai bahasa gaul.", "I-paste ang mga comment mula sa video mo (isa bawat linya). Makakuha ng friendly na sagot sa slang.", "วางคอมเมนต์จากวิดีโอ (บรรทัดละหนึ่งอัน) รับคำตอบเป็นกันเองแบบภาษาบ้านๆ", "Dán bình luận từ video (mỗi dòng một cái). Nhận câu trả lời thân thiện bằng tiếng lóng.", "Cole os comentários do vídeo (um por linha). Receba respostas simpáticas na gíria."],
    ["Product (optional)", "Produk (pilihan)", "Produk (opsional)", "Produkto (opsyonal)", "สินค้า (ไม่บังคับ)", "Sản phẩm (không bắt buộc)", "Produto (opcional)"],
    ["Comments", "Komen", "Komentar", "Mga comment", "คอมเมนต์", "Bình luận", "Comentários"],
    ["Write replies", "Tulis balasan", "Tulis balasan", "Gumawa ng replies", "เขียนคำตอบ", "Viết câu trả lời", "Escrever respostas"],
    ["Post planner", "Perancang post", "Perencana posting", "Post planner", "วางแผนโพสต์", "Lịch đăng bài", "Planejador de posts"],
    ["A 7-day posting plan with the best times for your country.", "Pelan post 7 hari dengan masa terbaik untuk negara anda.", "Rencana posting 7 hari dengan jam terbaik untuk negaramu.", "7-araw na posting plan na may pinakamagandang oras para sa bansa mo.", "แผนโพสต์ 7 วัน พร้อมเวลาที่ดีที่สุดสำหรับประเทศคุณ", "Kế hoạch đăng 7 ngày với khung giờ tốt nhất cho nước bạn.", "Um plano de 7 dias com os melhores horários para o seu país."],
    ["Niche", "Jenis produk", "Jenis produk", "Uri ng produkto", "หมวด", "Ngách", "Nicho"],
    ["Posts per day", "Post sehari", "Posting per hari", "Posts bawat araw", "โพสต์ต่อวัน", "Số bài mỗi ngày", "Posts por dia"],
    ["Plan my week", "Rancang minggu saya", "Rencanakan mingguku", "I-plano ang linggo ko", "วางแผนสัปดาห์ของฉัน", "Lên lịch tuần của tôi", "Planejar minha semana"],
    ["Account", "Akaun", "Akun", "Account", "บัญชี", "Tài khoản", "Conta"],
    ["Log out", "Log keluar", "Keluar", "Mag-log out", "ออกจากระบบ", "Đăng xuất", "Sair"],
    ["Video", "Video", "Video", "Video", "วิดีโอ", "Video", "Vídeo"],
    ["Photo", "Gambar", "Foto", "Photo", "รูป", "Ảnh", "Foto"],
    ["Script", "Skrip", "Naskah", "Script", "สคริปต์", "Kịch bản", "Roteiro"],
    ["Trends", "Trend", "Tren", "Trends", "เทรนด์", "Xu hướng", "Tendências"],
    ["More", "Lagi", "Lainnya", "Iba pa", "เพิ่มเติม", "Thêm", "Mais"],
    ["Paste a TikTok Shop, Shopee, Lazada or Mercado Livre link (or describe the product). Get 3 ready 15-second scripts with hooks.",
     "Tampal pautan TikTok Shop, Shopee atau Lazada (atau terangkan produk). Dapatkan 3 skrip 15 saat siap dengan hook.",
     "Tempel link TikTok Shop, Shopee, atau Lazada (atau jelaskan produknya). Dapatkan 3 naskah 15 detik lengkap dengan hook.",
     "I-paste ang link ng TikTok Shop, Shopee o Lazada (o ilarawan ang produkto). Makakuha ng 3 handang 15-segundong script na may hook.",
     "วางลิงก์ TikTok Shop, Shopee หรือ Lazada (หรือบรรยายสินค้า) รับสคริปต์ 15 วินาทีพร้อมฮุก 3 แบบ",
     "Dán link TikTok Shop, Shopee hoặc Lazada (hoặc mô tả sản phẩm). Nhận 3 kịch bản 15 giây có sẵn hook.",
     "Cole um link do TikTok Shop, Shopee ou Mercado Livre (ou descreva o produto). Receba 3 roteiros prontos de 15 segundos com gancho."],
    ["e.g. water drops and ice, lemon slices, gym in the back", "cth. titisan air dan ais, hirisan lemon, latar gim", "mis. tetesan air dan es, irisan lemon, latar gym", "hal. patak ng tubig at yelo, hiwa ng lemon, gym sa likod", "เช่น หยดน้ำและน้ำแข็ง มะนาวฝาน ฉากหลังเป็นยิม", "vd. giọt nước và đá, lát chanh, nền phòng gym", "ex.: gotas de água e gelo, rodelas de limão, academia ao fundo"],
    ["e.g. Matte lipstick, shade Chilli Red", "cth. Gincu matte, warna Chilli Red", "mis. Lipstik matte, warna Chilli Red", "hal. Matte lipstick, shade Chilli Red", "เช่น ลิปแมตต์ สี Chilli Red", "vd. Son lì, màu Chilli Red", "ex.: Batom matte, cor Chilli Red"],
    ["e.g. long-lasting, 3 shades, free gift", "cth. tahan lama, 3 warna, hadiah percuma", "mis. tahan lama, 3 warna, gratis hadiah", "hal. long-lasting, 3 shades, may libreng regalo", "เช่น ติดทนนาน มี 3 สี มีของแถม", "vd. lâu trôi, 3 màu, có quà tặng", "ex.: longa duração, 3 cores, brinde"],
    ["e.g. skincare, kitchen, baju raya", "cth. penjagaan kulit, dapur, baju raya", "mis. skincare, dapur, baju lebaran", "hal. skincare, kusina, damit", "เช่น สกินแคร์ ของใช้ในครัว เสื้อผ้า", "vd. skincare, đồ bếp, quần áo", "ex.: skincare, cozinha, moda"],
    ["e.g. Murah gila weh!", "cth. Murah gila weh!", "mis. Murah banget sumpah!", "hal. Sobrang mura, grabe!", "เช่น ถูกมากแม่!", "vd. Rẻ quá trời luôn!", "ex.: Barato demais, gente!"],
    ["e.g. home & kitchen affiliate", "cth. barang rumah & dapur", "mis. affiliate rumah & dapur", "hal. home & kitchen affiliate", "เช่น แอฟฟิลิเอตของใช้ในบ้าน", "vd. affiliate đồ gia dụng", "ex.: afiliado de casa e cozinha"],
    ["Premium voice (ElevenLabs) — uses 1 premium credit", "Suara premium (ElevenLabs) — guna 1 kredit premium", "Suara premium (ElevenLabs) — pakai 1 kredit premium", "Premium voice (ElevenLabs) — gagamit ng 1 premium credit", "เสียงพรีเมียม (ElevenLabs) — ใช้ 1 เครดิตพรีเมียม", "Giọng cao cấp (ElevenLabs) — dùng 1 tín dụng cao cấp", "Voz premium (ElevenLabs) — usa 1 crédito premium"],
    ["Premium voice busy — used standard voice, your premium credit was returned.", "Suara premium sibuk — guna suara biasa, kredit premium anda telah dipulangkan.", "Suara premium lagi sibuk — pakai suara standar, kredit premiummu sudah dikembalikan.", "Busy ang premium voice — standard voice ang ginamit, ibinalik ang premium credit mo.", "เสียงพรีเมียมไม่ว่าง — ใช้เสียงมาตรฐานแทน คืนเครดิตพรีเมียมให้แล้ว", "Giọng cao cấp đang bận — đã dùng giọng thường, tín dụng cao cấp đã được hoàn lại.", "Voz premium ocupada — usamos a voz padrão e devolvemos seu crédito premium."],
    ["Download your video within 5 hours — we delete it after that for your privacy.", "Muat turun video anda dalam masa 5 jam — kami padam selepas itu untuk privasi anda.", "Unduh videomu dalam 5 jam — setelah itu kami hapus demi privasimu.", "I-download ang video mo sa loob ng 5 oras — buburahin namin ito pagkatapos para sa privacy mo.", "ดาวน์โหลดวิดีโอภายใน 5 ชั่วโมง — หลังจากนั้นเราจะลบทิ้งเพื่อความเป็นส่วนตัวของคุณ", "Tải video trong vòng 5 giờ — sau đó chúng tôi sẽ xóa để bảo vệ quyền riêng tư của bạn.", "Baixe seu vídeo em até 5 horas — depois disso apagamos para proteger sua privacidade."],
    ["We keep only your script text to improve results. Your videos and photos are deleted after download, or within 5 hours.", "Kami simpan teks skrip sahaja untuk tambah baik hasil. Video dan gambar anda dipadam selepas dimuat turun, atau dalam masa 5 jam.", "Kami hanya menyimpan teks skrip untuk meningkatkan hasil. Video dan fotomu dihapus setelah diunduh, atau dalam 5 jam.", "Script text lang ang itinatago namin para gumanda ang resulta. Binubura ang mga video at litrato mo pagkatapos i-download, o sa loob ng 5 oras.", "เราเก็บเฉพาะข้อความสคริปต์เพื่อปรับปรุงผลลัพธ์ วิดีโอและรูปของคุณจะถูกลบหลังดาวน์โหลด หรือภายใน 5 ชั่วโมง", "Chúng tôi chỉ giữ văn bản kịch bản để cải thiện kết quả. Video và ảnh của bạn sẽ bị xóa sau khi tải xuống, hoặc trong vòng 5 giờ.", "Guardamos só o texto do roteiro para melhorar os resultados. Seus vídeos e fotos são apagados após o download, ou em até 5 horas."],
    ["Download link (works on any phone, 5 hours)", "Pautan muat turun (boleh guna di mana-mana telefon, 5 jam)", "Link unduhan (bisa di HP apa saja, 5 jam)", "Download link (gumagana sa kahit anong phone, 5 oras)", "ลิงก์ดาวน์โหลด (ใช้ได้ทุกมือถือ 5 ชั่วโมง)", "Link tải (dùng được trên mọi điện thoại, 5 giờ)", "Link de download (funciona em qualquer celular, 5 horas)"],
    ["Saved. We deleted the server copy for your privacy.", "Disimpan. Kami telah padam salinan di pelayan untuk privasi anda.", "Tersimpan. Salinan di server sudah kami hapus demi privasimu.", "Na-save. Binura namin ang kopya sa server para sa privacy mo.", "บันทึกแล้ว เราลบสำเนาบนเซิร์ฟเวอร์เพื่อความเป็นส่วนตัวของคุณ", "Đã lưu. Chúng tôi đã xóa bản trên máy chủ để bảo vệ quyền riêng tư của bạn.", "Salvo. Apagamos a cópia do servidor para proteger sua privacidade."],
    ["Home", "Utama", "Beranda", "Home", "หน้าแรก", "Trang chủ", "Início"],
    ["Examples", "Contoh", "Contoh", "Halimbawa", "ตัวอย่าง", "Ví dụ", "Exemplos"],
    ["Recent", "Terbaru", "Terbaru", "Kamakailan", "ล่าสุด", "Gần đây", "Recentes"],
    ["Make a slang video", "Buat video slang", "Bikin video slang", "Gumawa ng slang video", "ทำวิดีโอสแลง", "Làm video tiếng lóng", "Fazer vídeo com gíria"],
    ["Use my last video", "Guna video terakhir", "Pakai video terakhir", "Gamitin ang huling video", "ใช้วิดีโอล่าสุด", "Dùng video gần nhất", "Usar meu último vídeo"],
    ["Example videos", "Contoh video", "Contoh video", "Mga halimbawang video", "วิดีโอตัวอย่าง", "Video mẫu", "Vídeos de exemplo"],
    ["See all", "Lihat semua", "Lihat semua", "Tingnan lahat", "ดูทั้งหมด", "Xem tất cả", "Ver todos"],
    ["Tools", "Alat", "Alat", "Mga tool", "เครื่องมือ", "Công cụ", "Ferramentas"],
    ["What do you want to make?", "Nak buat apa?", "Mau bikin apa?", "Ano ang gagawin mo?", "อยากทำอะไร?", "Bạn muốn làm gì?", "O que você quer fazer?"],
    ["Made with KolabKu, one per country.", "Dibuat dengan KolabKu, satu untuk setiap negara.", "Dibuat dengan KolabKu, satu per negara.", "Gawa sa KolabKu, isa bawat bansa.", "ทำด้วย KolabKu ประเทศละหนึ่งคลิป", "Làm bằng KolabKu, mỗi nước một video.", "Feito com KolabKu, um por país."],
    ["Your last video stays on this phone for 5 hours.", "Video terakhir anda disimpan dalam telefon ini selama 5 jam.", "Video terakhirmu disimpan di HP ini selama 5 jam.", "Nasa phone na ito ang huli mong video nang 5 oras.", "วิดีโอล่าสุดของคุณเก็บไว้ในเครื่องนี้ 5 ชั่วโมง", "Video gần nhất được lưu trên máy này 5 giờ.", "Seu último vídeo fica neste celular por 5 horas."],
    ["No videos yet.", "Belum ada video.", "Belum ada video.", "Wala pang video.", "ยังไม่มีวิดีโอ", "Chưa có video.", "Ainda não há vídeos."],
    ["Last video", "Video terakhir", "Video terakhir", "Huling video", "วิดีโอล่าสุด", "Video gần nhất", "Último vídeo"],
    ["Close", "Tutup", "Tutup", "Isara", "ปิด", "Đóng", "Fechar"],
    ["Slang video", "Video slang", "Video slang", "Slang video", "วิดีโอสแลง", "Video tiếng lóng", "Vídeo com gíria"],
    ["Upload a video, pick a country", "Muat naik video, pilih negara", "Muat naik video, pilih negara", "Mag-upload ng video, pumili ng bansa", "อัปโหลดวิดีโอ เลือกประเทศ", "Tải video lên, chọn quốc gia", "Envie um vídeo, escolha o país"],
    ["From one product photo", "Dari satu gambar produk", "Dari satu foto produk", "Mula sa isang product photo", "จากรูปสินค้ารูปเดียว", "Từ một ảnh sản phẩm", "A partir de uma foto do produto"],
    ["Make product photos look neat", "Gambar produk jadi kemas", "Foto produk jadi rapi", "Gawing malinis ang product photo", "ทำรูปสินค้าให้ดูดี", "Ảnh sản phẩm gọn đẹp", "Fotos do produto bem feitas"],
    ["Shorter video", "Potong pendek", "Potong pendek", "Paikliin ang video", "ตัดให้สั้น", "Cắt ngắn", "Vídeo mais curto"],
    ["Keeps the best part", "Simpan bahagian terbaik", "Simpan bagian terbaik", "Itinatabi ang pinakamagandang parte", "เก็บช่วงที่ดีที่สุด", "Giữ đoạn hay nhất", "Mantém a melhor parte"],
    ["A cover that stops the scroll", "Gambar depan yang menarik", "Cover yang bikin berhenti scroll", "Cover na nagpapatigil sa scroll", "ปกที่ทำให้หยุดเลื่อน", "Ảnh bìa thu hút", "Capa que para o scroll"],
    ["Step", "Langkah", "Langkah", "Hakbang", "ขั้นตอนที่", "Bước", "Etapa"],
    ["of 3", "daripada 3", "dari 3", "sa 3", "จาก 3", "trên 3", "de 3"],
    ["Next", "Seterusnya", "Lanjut", "Susunod", "ถัดไป", "Tiếp", "Próximo"],
    ["selected", "dipilih", "dipilih", "napili", "เลือกแล้ว", "đã chọn", "selecionados"],
    ["Subtitles and edited copy are free.", "Sari kata dan versi suntingan percuma.", "Subtitle dan versi editan gratis.", "Libre ang subtitles at edited copy.", "ซับไตเติลและฉบับตัดต่อใช้ฟรี", "Phụ đề và bản chỉnh sửa miễn phí.", "Legendas e versão editada são grátis."],
    ["Uses 1 voice dub.", "Guna 1 alih suara.", "Pakai 1 dubbing suara.", "Gagamit ng 1 voice dub.", "ใช้พากย์เสียง 1 ครั้ง", "Dùng 1 lượt lồng tiếng.", "Usa 1 dublagem."],
    ["Uses 1 voice dub + 1 premium credit.", "Guna 1 alih suara + 1 kredit premium.", "Pakai 1 dubbing suara + 1 kredit premium.", "Gagamit ng 1 voice dub + 1 premium credit.", "ใช้พากย์เสียง 1 ครั้ง + เครดิตพรีเมียม 1", "Dùng 1 lượt lồng tiếng + 1 tín dụng cao cấp.", "Usa 1 dublagem + 1 crédito premium."],
    ["App language", "Bahasa app", "Bahasa aplikasi", "Wika ng app", "ภาษาแอป", "Ngôn ngữ ứng dụng", "Idioma do app"],
    ["Original video", "Video asal", "Video asli", "Orihinal na video", "วิดีโอต้นฉบับ", "Video gốc", "Vídeo original"],
    ["New video", "Video baru", "Video baru", "Bagong video", "วิดีโอใหม่", "Video mới", "Vídeo novo"],
    ["Help", "Bantuan", "Bantuan", "Tulong", "ช่วยเหลือ", "Trợ giúp", "Ajuda"],
    ["Need help?", "Perlukan bantuan?", "Butuh bantuan?", "Kailangan ng tulong?", "ต้องการความช่วยเหลือ?", "Cần giúp đỡ?", "Precisa de ajuda?"],
    ["Quick answers. Still stuck? Ask Susila.", "Jawapan ringkas. Masih buntu? Tanya Susila.", "Jawaban singkat. Masih bingung? Tanya Susila.", "Mabilis na sagot. Hirap pa rin? Tanungin si Susila.", "คำตอบสั้นๆ ยังติดอยู่? ถาม Susila", "Trả lời nhanh. Vẫn chưa được? Hỏi Susila.", "Respostas rápidas. Ainda com dúvida? Pergunte à Susila."],
    ["How do I make a slang video?", "Macam mana nak buat video slang?", "Bagaimana cara membuat video slang?", "Paano gumawa ng slang video?", "ทำวิดีโอสแลงยังไง?", "Làm video tiếng lóng thế nào?", "Como faço um vídeo com gíria?"],
    ["Tap +, choose Slang video, upload your video (MP4 or MOV, up to 60 seconds), pick the country, then tap Make video.", "Tekan +, pilih Video slang, muat naik video anda (MP4 atau MOV, sehingga 60 saat), pilih negara, kemudian tekan Buat video.", "Ketuk +, pilih Video slang, unggah video kamu (MP4 atau MOV, maksimal 60 detik), pilih negara, lalu ketuk Buat video.", "I-tap ang +, piliin ang Slang video, i-upload ang video (MP4 o MOV, hanggang 60 segundo), piliin ang bansa, saka i-tap ang Gumawa ng video.", "แตะ + เลือกวิดีโอสแลง อัปโหลดวิดีโอ (MP4 หรือ MOV ไม่เกิน 60 วินาที) เลือกประเทศ แล้วแตะสร้างวิดีโอ", "Chạm +, chọn Video tiếng lóng, tải video lên (MP4 hoặc MOV, tối đa 60 giây), chọn quốc gia, rồi chạm Tạo video.", "Toque em +, escolha Vídeo com gíria, envie seu vídeo (MP4 ou MOV, até 60 segundos), escolha o país e toque em Criar vídeo."],
    ["What uses a credit?", "Apa yang guna kredit?", "Apa yang memakai kredit?", "Ano ang gumagamit ng credit?", "อะไรใช้เครดิต?", "Cái gì dùng tín dụng?", "O que usa crédito?"],
    ["A slang AI voice uses 1 voice dub. Subtitles and the edited copy are free. Your balance is in Account.", "Suara AI slang guna 1 alih suara. Sari kata dan versi suntingan percuma. Baki anda ada di Akaun.", "Suara AI slang memakai 1 dubbing suara. Subtitle dan versi editan gratis. Saldo kamu ada di Akun.", "Ang slang AI voice ay gumagamit ng 1 voice dub. Libre ang subtitles at edited copy. Nasa Account ang balanse mo.", "เสียง AI สแลงใช้พากย์เสียง 1 ครั้ง ซับไตเติลและฉบับตัดต่อฟรี ดูยอดคงเหลือได้ที่บัญชี", "Giọng AI tiếng lóng dùng 1 lượt lồng tiếng. Phụ đề và bản chỉnh sửa miễn phí. Số dư ở mục Tài khoản.", "A voz de IA com gíria usa 1 dublagem. Legendas e a versão editada são grátis. Seu saldo está em Conta."],
    ["My video won't upload or make", "Video tak boleh dimuat naik atau dibuat", "Video tidak bisa diunggah atau dibuat", "Ayaw ma-upload o magawa ang video", "อัปโหลดหรือสร้างวิดีโอไม่ได้", "Video không tải lên hoặc không tạo được", "Meu vídeo não envia ou não é criado"],
    ["Use the original video from your phone gallery (MP4 or MOV, under 60 seconds), not one downloaded from TikTok. Keep the screen open while it makes the video.", "Guna video asal dari galeri telefon (MP4 atau MOV, bawah 60 saat), bukan yang dimuat turun dari TikTok. Biarkan skrin terbuka semasa video dibuat.", "Pakai video asli dari galeri HP (MP4 atau MOV, di bawah 60 detik), bukan yang diunduh dari TikTok. Biarkan layar tetap terbuka saat video dibuat.", "Gamitin ang orihinal na video mula sa gallery (MP4 o MOV, wala pang 60 segundo), hindi ang na-download mula sa TikTok. Panatilihing bukas ang screen habang ginagawa ang video.", "ใช้วิดีโอต้นฉบับจากแกลเลอรี (MP4 หรือ MOV ไม่เกิน 60 วินาที) ไม่ใช่ที่ดาวน์โหลดจาก TikTok และเปิดหน้าจอไว้ระหว่างสร้างวิดีโอ", "Dùng video gốc trong thư viện điện thoại (MP4 hoặc MOV, dưới 60 giây), không dùng video tải từ TikTok. Giữ màn hình mở khi đang tạo video.", "Use o vídeo original da galeria (MP4 ou MOV, menos de 60 segundos), não um baixado do TikTok. Mantenha a tela aberta enquanto o vídeo é criado."],
    ["How do I save my video?", "Macam mana nak simpan video?", "Bagaimana menyimpan video?", "Paano i-save ang video?", "บันทึกวิดีโอยังไง?", "Lưu video thế nào?", "Como salvo meu vídeo?"],
    ["When it is ready, tap Save to phone / share, or Download video.", "Bila siap, tekan Simpan ke telefon / kongsi, atau Muat turun video.", "Setelah jadi, ketuk Simpan ke HP / bagikan, atau Unduh video.", "Kapag handa na, i-tap ang I-save sa phone / ibahagi, o I-download ang video.", "เมื่อเสร็จแล้ว แตะบันทึกลงโทรศัพท์ / แชร์ หรือดาวน์โหลดวิดีโอ", "Khi xong, chạm Lưu vào điện thoại / chia sẻ, hoặc Tải video.", "Quando estiver pronto, toque em Salvar no celular / compartilhar, ou Baixar vídeo."],
    ["How do I change the language?", "Macam mana nak tukar bahasa?", "Bagaimana mengganti bahasa?", "Paano palitan ang wika?", "เปลี่ยนภาษายังไง?", "Đổi ngôn ngữ thế nào?", "Como mudo o idioma?"],
    ["Go to Account, then App language.", "Pergi ke Akaun, kemudian Bahasa app.", "Buka Akun, lalu Bahasa aplikasi.", "Pumunta sa Account, saka Wika ng app.", "ไปที่บัญชี แล้วเลือกภาษาแอป", "Vào Tài khoản, rồi Ngôn ngữ ứng dụng.", "Vá em Conta e depois Idioma do app."],
    ["Ask Susila AI on WhatsApp", "Tanya Susila AI di WhatsApp", "Tanya Susila AI di WhatsApp", "Tanungin si Susila AI sa WhatsApp", "ถาม Susila AI ทาง WhatsApp", "Hỏi Susila AI trên WhatsApp", "Pergunte à Susila AI no WhatsApp"],
    ["Susila is our AI assistant. It replies in your language. 016-441 3310", "Susila ialah pembantu AI kami. Ia balas dalam bahasa anda. 016-441 3310", "Susila adalah asisten AI kami. Ia membalas dalam bahasamu. 016-441 3310", "Si Susila ang aming AI assistant. Sumasagot siya sa wika mo. 016-441 3310", "Susila คือผู้ช่วย AI ของเรา ตอบเป็นภาษาของคุณ 016-441 3310", "Susila là trợ lý AI của chúng tôi, trả lời bằng ngôn ngữ của bạn. 016-441 3310", "Susila é nossa assistente de IA. Ela responde no seu idioma. 016-441 3310"],,
    ["Change photo", "Tukar gambar", "Ganti foto", "Palitan ang litrato", "เปลี่ยนรูป", "Đổi ảnh", "Trocar foto"],
    ["Edit and make again", "Edit dan buat semula", "Edit dan buat lagi", "I-edit at gawin ulit", "แก้ไขแล้วทำใหม่", "Sửa và làm lại", "Editar e fazer de novo"],
    ["Change the text or style, then tap Make my video. Same photo, 1 credit.", "Tukar ayat atau gaya, kemudian tekan Buat video saya. Gambar sama, 1 kredit.", "Ganti teks atau gaya, lalu ketuk Buat videoku. Foto sama, 1 kredit.", "Palitan ang text o style, tapos pindutin ang Gawin ang video ko. Parehong litrato, 1 credit.", "เปลี่ยนข้อความหรือสไตล์ แล้วแตะ สร้างวิดีโอให้ฉัน รูปเดิม 1 เครดิต", "Đổi chữ hoặc kiểu, rồi bấm Tạo video cho tôi. Cùng ảnh, 1 lượt.", "Mude o texto ou o estilo e toque em Criar meu vídeo. Mesma foto, 1 crédito."],
    ["What is KolabKu? See prices and how it works ›", "Apa itu KolabKu? Tengok harga dan cara guna ›", "Apa itu KolabKu? Lihat harga dan cara pakai ›", "Ano ang KolabKu? Tingnan ang presyo at paano gamitin ›", "KolabKu คืออะไร? ดูราคาและวิธีใช้ ›", "KolabKu là gì? Xem giá và cách dùng ›", "O que é o KolabKu? Veja preços e como funciona ›"],
    ["This is taking too long. Please try again.", "Ini ambil masa terlalu lama. Sila cuba lagi.", "Ini terlalu lama. Silakan coba lagi.", "Masyadong matagal. Pakisubukan ulit.", "ใช้เวลานานเกินไป กรุณาลองอีกครั้ง", "Mất quá nhiều thời gian. Vui lòng thử lại.", "Está demorando muito. Tente de novo."],
    ["Check and make video", "Semak dan buat video", "Cek dan buat video", "Suriin at gawin ang video", "ตรวจและสร้างวิดีโอ", "Kiểm tra và tạo video", "Revisar e criar vídeo"],
    ["None", "Tiada", "Tidak ada", "Wala", "ไม่มี", "Không có", "Nenhuma"],
    ["Getting started…", "Sedang bermula…", "Memulai…", "Nagsisimula…", "กำลังเริ่ม…", "Đang bắt đầu…", "Começando…"],
    ["Putting your video together…", "Menyusun video anda…", "Menyusun videomu…", "Binubuo ang video mo…", "กำลังประกอบวิดีโอ…", "Đang ghép video của bạn…", "Montando seu vídeo…"],
    ["Adding the finishing touches…", "Menambah sentuhan akhir…", "Menambahkan sentuhan akhir…", "Inaayos ang mga huling detalye…", "กำลังเก็บรายละเอียด…", "Đang hoàn thiện…", "Dando os toques finais…"],
    ["Keep this screen open and don't tap other buttons until it's done.", "Biarkan skrin ini terbuka dan jangan tekan butang lain sehingga siap.", "Biarkan layar ini terbuka dan jangan ketuk tombol lain sampai selesai.", "Huwag isara ang screen at huwag pindutin ang ibang button hanggang matapos.", "เปิดหน้าจอนี้ไว้ และอย่ากดปุ่มอื่นจนกว่าจะเสร็จ", "Giữ màn hình này mở và đừng bấm nút khác cho đến khi xong.", "Mantenha esta tela aberta e não toque em outros botões até terminar."],
    ["Keep this screen open until it's done.", "Biarkan skrin ini terbuka sampai siap.", "Biarkan layar ini terbuka sampai selesai.", "Huwag isara ang screen hanggang matapos.", "เปิดหน้าจอนี้ไว้จนเสร็จ", "Giữ màn hình này mở đến khi xong.", "Mantenha esta tela aberta até terminar."],,
    ["All sizes", "Semua saiz", "Semua ukuran", "Lahat ng laki", "ทุกขนาด", "Mọi kích thước", "Todos os tamanhos"],
    ["Make square (1:1) and wide (16:9) copies for Instagram, Facebook and YouTube.", "Buat salinan segi empat (1:1) dan lebar (16:9) untuk Instagram, Facebook dan YouTube.", "Buat salinan persegi (1:1) dan lebar (16:9) untuk Instagram, Facebook, dan YouTube.", "Gumawa ng square (1:1) at wide (16:9) na kopya para sa Instagram, Facebook at YouTube.", "ทำสำเนาแบบสี่เหลี่ยม (1:1) และแนวนอน (16:9) สำหรับ Instagram, Facebook และ YouTube", "Tạo bản vuông (1:1) và ngang (16:9) cho Instagram, Facebook và YouTube.", "Crie cópias quadradas (1:1) e largas (16:9) para Instagram, Facebook e YouTube."],
    ["Make all sizes", "Buat semua saiz", "Buat semua ukuran", "Gawin lahat ng laki", "ทำทุกขนาด", "Tạo mọi kích thước", "Criar todos os tamanhos"],
    ["Making sizes…", "Sedang buat saiz…", "Sedang membuat ukuran…", "Ginagawa ang mga laki…", "กำลังทำขนาดต่างๆ…", "Đang tạo kích thước…", "Criando tamanhos…"],
    ["Portrait 9:16", "Menegak 9:16", "Tegak 9:16", "Patayo 9:16", "แนวตั้ง 9:16", "Dọc 9:16", "Vertical 9:16"],
    ["Square 1:1", "Segi empat 1:1", "Persegi 1:1", "Square 1:1", "สี่เหลี่ยม 1:1", "Vuông 1:1", "Quadrado 1:1"],
    ["Wide 16:9", "Lebar 16:9", "Lebar 16:9", "Pahiga 16:9", "แนวนอน 16:9", "Ngang 16:9", "Horizontal 16:9"],
    ["Download all", "Muat turun semua", "Unduh semua", "I-download lahat", "ดาวน์โหลดทั้งหมด", "Tải tất cả", "Baixar todos"],
    ["Could not make the other sizes on this phone. Try Chrome or Safari.", "Tidak dapat buat saiz lain pada telefon ini. Cuba Chrome atau Safari.", "Tidak bisa membuat ukuran lain di HP ini. Coba Chrome atau Safari.", "Hindi magawa ang ibang laki sa phone na ito. Subukan ang Chrome o Safari.", "ทำขนาดอื่นบนโทรศัพท์นี้ไม่ได้ ลองใช้ Chrome หรือ Safari", "Không thể tạo kích thước khác trên điện thoại này. Hãy thử Chrome hoặc Safari.", "Não foi possível criar outros tamanhos neste celular. Tente o Chrome ou o Safari."]
  ];
  T.push(["🇲🇾 🇮🇩 🇵🇭 🇹🇭 🇻🇳 🇧🇷 🇮🇳 · 7 countries","🇲🇾 🇮🇩 🇵🇭 🇹🇭 🇻🇳 🇧🇷 🇮🇳 · 7 negara","🇲🇾 🇮🇩 🇵🇭 🇹🇭 🇻🇳 🇧🇷 🇮🇳 · 7 negara","🇲🇾 🇮🇩 🇵🇭 🇹🇭 🇻🇳 🇧🇷 🇮🇳 · 7 bansa","🇲🇾 🇮🇩 🇵🇭 🇹🇭 🇻🇳 🇧🇷 🇮🇳 · 7 ประเทศ","🇲🇾 🇮🇩 🇵🇭 🇹🇭 🇻🇳 🇧🇷 🇮🇳 · 7 quốc gia","🇲🇾 🇮🇩 🇵🇭 🇹🇭 🇻🇳 🇧🇷 🇮🇳 · 7 países"]);
  T.push(["Upload your video", "Muat naik video anda", "Unggah videomu", "I-upload ang video mo", "อัปโหลดวิดีโอของคุณ", "Tải video của bạn lên", "Envie seu vídeo"]);
  T.push(["Pick the country", "Pilih negara", "Pilih negara", "Piliin ang bansa", "เลือกประเทศ", "Chọn quốc gia", "Escolha o país"]);
  T.push(["Make video", "Buat video", "Buat video", "Gawin ang video", "สร้างวิดีโอ", "Tạo video", "Criar vídeo"]);
  T.push(["The AI voice and subtitles will speak this country's slang.", "Suara AI dan sari kata akan guna slanga negara ini.", "Suara AI dan subtitle akan pakai bahasa gaul negara ini.", "Ang AI voice at subtitles ay gagamit ng slang ng bansang ito.", "เสียง AI และซับไตเติลจะใช้ภาษาบ้านๆ ของประเทศนี้", "Giọng AI và phụ đề sẽ dùng tiếng lóng của nước này.", "A voz de IA e as legendas vão usar a gíria deste país."]);
  T.push(["Upload your video first (step 1).", "Muat naik video anda dahulu (langkah 1).", "Unggah videomu dulu (langkah 1).", "I-upload muna ang video mo (hakbang 1).", "อัปโหลดวิดีโอก่อน (ขั้นที่ 1)", "Hãy tải video lên trước (bước 1).", "Envie seu vídeo primeiro (passo 1)."]);
  T.push(["Video uploaded", "Video sudah dimuat naik", "Video sudah terunggah", "Na-upload na ang video", "อัปโหลดวิดีโอแล้ว", "Đã tải video lên", "Vídeo enviado"]);
  T.push(["More options", "Pilihan lain", "Opsi lainnya", "Iba pang opsyon", "ตัวเลือกเพิ่มเติม", "Tùy chọn khác", "Mais opções"]);
  T.push(["Tap the picture to watch it first.", "Tekan gambar untuk tonton dahulu.", "Ketuk gambar untuk menonton dulu.", "I-tap ang larawan para mapanood muna.", "แตะที่ภาพเพื่อดูก่อน", "Chạm vào hình để xem trước.", "Toque na imagem para assistir primeiro."]);
  T.push(["↺ Use my last video", "↺ Guna video terakhir saya", "↺ Pakai video terakhirku", "↺ Gamitin ang huli kong video", "↺ ใช้วิดีโอล่าสุดของฉัน", "↺ Dùng video gần nhất của tôi", "↺ Usar meu último vídeo"]);
  T.push(["Tap a video to watch it full screen.", "Tekan video untuk tonton skrin penuh.", "Ketuk video untuk menonton layar penuh.", "I-tap ang video para mapanood nang full screen.", "แตะวิดีโอเพื่อดูแบบเต็มจอ", "Chạm vào video để xem toàn màn hình.", "Toque em um vídeo para ver em tela cheia."]);
  T.push(["Original video", "Video asal", "Video asli", "Orihinal na video", "วิดีโอต้นฉบับ", "Video gốc", "Vídeo original"]);
  T.push(["New video", "Video baru", "Video baru", "Bagong video", "วิดีโอใหม่", "Video mới", "Vídeo novo"]);
  T.push(["Your last video has expired. Please upload it again.", "Video terakhir anda sudah tamat tempoh. Sila muat naik semula.", "Video terakhirmu sudah kedaluwarsa. Silakan unggah lagi.", "Expired na ang huli mong video. I-upload ulit.", "วิดีโอล่าสุดหมดอายุแล้ว กรุณาอัปโหลดใหม่", "Video gần nhất đã hết hạn. Vui lòng tải lên lại.", "Seu último vídeo expirou. Envie de novo."]);
  T.push(["Could not open your last video. Please upload it again.", "Tidak dapat buka video terakhir anda. Sila muat naik semula.", "Tidak bisa membuka video terakhirmu. Silakan unggah lagi.", "Hindi mabuksan ang huli mong video. I-upload ulit.", "เปิดวิดีโอล่าสุดไม่ได้ กรุณาอัปโหลดใหม่", "Không mở được video gần nhất. Vui lòng tải lên lại.", "Não foi possível abrir seu último vídeo. Envie de novo."]);
  // app Video tab: waiting state, result, more options, background for wide video (8 Dec)
  T.push(["This video has a TikTok/app logo on it. For a clean result, upload the original video from your phone gallery (not one downloaded from TikTok).", "Video ini ada logo TikTok/aplikasi. Untuk hasil yang bersih, muat naik video asal dari galeri telefon anda (bukan yang dimuat turun dari TikTok).", "Video ini ada logo TikTok/aplikasi. Biar hasilnya bersih, unggah video asli dari galeri HP-mu (bukan yang diunduh dari TikTok).", "May logo ng TikTok/app ang video na ito. Para malinis ang resulta, i-upload ang orihinal na video mula sa gallery ng phone mo (hindi yung na-download mula sa TikTok).", "วิดีโอนี้มีโลโก้ TikTok/แอปติดอยู่ เพื่อผลลัพธ์ที่สะอาด ให้อัปโหลดวิดีโอต้นฉบับจากแกลเลอรีในโทรศัพท์ (ไม่ใช่คลิปที่ดาวน์โหลดจาก TikTok)", "Video này có logo TikTok/ứng dụng. Để có kết quả sạch, hãy tải lên video gốc từ thư viện điện thoại (không phải video tải về từ TikTok).", "Este vídeo tem a logo do TikTok/app. Para um resultado limpo, envie o vídeo original da galeria do celular (não um baixado do TikTok)."]);
  T.push(["Show them as speech bubbles beside the speaker", "Tunjuk sebagai belon cakap di sebelah orang yang bercakap", "Tampilkan sebagai balon kata di samping pembicara", "Ipakita bilang speech bubble sa tabi ng nagsasalita", "แสดงเป็นบอลลูนคำพูดข้างคนพูด", "Hiện thành bong bóng thoại cạnh người nói", "Mostrar como balões de fala ao lado de quem fala"]);
  T.push(["Video length (AI keeps the best parts)", "Panjang video (AI simpan bahagian terbaik)", "Durasi video (AI simpan bagian terbaik)", "Haba ng video (itatabi ng AI ang pinakamagandang parte)", "ความยาววิดีโอ (AI เก็บช่วงที่ดีที่สุดไว้)", "Độ dài video (AI giữ lại đoạn hay nhất)", "Duração do vídeo (a IA mantém as melhores partes)"]);
  T.push(["Full", "Penuh", "Penuh", "Buo", "เต็ม", "Đầy đủ", "Completo"]);
  T.push(["left", "lagi", "lagi", "natitira", "ครั้งที่เหลือ", "còn lại", "restantes"]);
  T.push(["Uploading your video…", "Sedang muat naik video anda…", "Mengunggah videomu…", "Ina-upload ang video mo…", "กำลังอัปโหลดวิดีโอ…", "Đang tải video lên…", "Enviando seu vídeo…"]);
  T.push(["AI is watching your video… (about 1 minute)", "AI sedang tonton video anda… (lebih kurang 1 minit)", "AI sedang menonton videomu… (sekitar 1 menit)", "Pinapanood ng AI ang video mo… (mga 1 minuto)", "AI กำลังดูวิดีโอของคุณ… (ประมาณ 1 นาที)", "AI đang xem video của bạn… (khoảng 1 phút)", "A IA está assistindo seu vídeo… (cerca de 1 minuto)"]);
  T.push(["Converting your video so it works on any phone…", "Sedang tukar format video supaya boleh main di mana-mana telefon…", "Mengonversi videomu supaya bisa diputar di HP apa pun…", "Kino-convert ang video mo para gumana sa kahit anong phone…", "กำลังแปลงวิดีโอให้เล่นได้ทุกโทรศัพท์…", "Đang chuyển đổi video để chạy được trên mọi điện thoại…", "Convertendo seu vídeo para funcionar em qualquer celular…"]);
  T.push(["Done", "Siap", "Selesai", "Tapos na", "เสร็จแล้ว", "Xong", "Pronto"]);
  T.push(["Videos under 30 seconds finish faster", "Video bawah 30 saat siap lebih cepat", "Video di bawah 30 detik lebih cepat selesai", "Mas mabilis matapos ang video na wala pang 30 segundo", "วิดีโอที่สั้นกว่า 30 วินาทีจะเสร็จเร็วกว่า", "Video dưới 30 giây xử lý nhanh hơn", "Vídeos com menos de 30 segundos ficam prontos mais rápido"]);
  T.push(["Portrait video works best for TikTok", "Video menegak paling sesuai untuk TikTok", "Video vertikal paling cocok untuk TikTok", "Pinakabagay sa TikTok ang patayong video", "วิดีโอแนวตั้งเหมาะกับ TikTok ที่สุด", "Video dọc hợp với TikTok nhất", "Vídeo vertical funciona melhor no TikTok"]);
  T.push(["A strong first 3 seconds keeps people watching", "3 saat pertama yang kuat buat orang terus tonton", "3 detik pertama yang kuat bikin orang terus nonton", "Malakas na unang 3 segundo, mas maraming manonood hanggang dulo", "3 วินาทีแรกที่ปังทำให้คนดูต่อ", "3 giây đầu cuốn hút sẽ giữ chân người xem", "Um começo forte nos 3 primeiros segundos prende a atenção"]);
  T.push(["Clear voice gives better subtitles", "Suara yang jelas beri sari kata lebih tepat", "Suara yang jelas bikin subtitle lebih akurat", "Mas malinaw na boses, mas magandang subtitles", "เสียงชัดได้ซับที่แม่นกว่า", "Giọng rõ thì phụ đề chuẩn hơn", "Voz clara gera legendas melhores"]);
  T.push(["After this you can switch to another country's slang", "Lepas ini anda boleh tukar ke slanga negara lain", "Setelah ini kamu bisa ganti ke bahasa gaul negara lain", "Pagkatapos nito, puwede kang lumipat sa slang ng ibang bansa", "หลังจากนี้เปลี่ยนเป็นภาษาบ้านๆ ของประเทศอื่นได้", "Sau đó bạn có thể đổi sang tiếng lóng nước khác", "Depois você pode trocar para a gíria de outro país"]);
  T.push(["Download video", "Muat turun video", "Unduh video", "I-download ang video", "ดาวน์โหลดวิดีโอ", "Tải video về", "Baixar vídeo"]);
  T.push(["Save to phone / share", "Simpan ke telefon / kongsi", "Simpan ke HP / bagikan", "I-save sa phone / i-share", "บันทึกลงเครื่อง / แชร์", "Lưu vào máy / chia sẻ", "Salvar no celular / compartilhar"]);
  T.push(["Making a backup download link…", "Sedang buat pautan muat turun simpanan…", "Membuat link unduhan cadangan…", "Gumagawa ng backup na download link…", "กำลังสร้างลิงก์ดาวน์โหลดสำรอง…", "Đang tạo link tải dự phòng…", "Criando um link de download reserva…"]);
  T.push(["Posting AI voice or AI edits? Turn on the \"AI-generated\" label.", "Pos video dengan suara AI atau suntingan AI? Hidupkan label \"AI-generated\".", "Posting suara AI atau editan AI? Nyalakan label \"AI-generated\".", "Magpo-post ng AI voice o AI edit? I-on ang label na \"AI-generated\".", "โพสต์เสียง AI หรือคลิปที่ AI ตัดต่อ? เปิดป้าย \"AI-generated\" ด้วย", "Đăng video có giọng AI hoặc chỉnh sửa bằng AI? Hãy bật nhãn \"AI-generated\".", "Vai postar voz de IA ou edição com IA? Ative o selo \"AI-generated\"."]);
  T.push(["Want your own cloned voice?", "Nak klon suara anda sendiri?", "Mau kloning suaramu sendiri?", "Gusto mo ng sarili mong cloned voice?", "อยากได้เสียงโคลนของตัวเองไหม?", "Muốn có giọng nhân bản của chính bạn?", "Quer clonar a sua própria voz?"]);
  T.push(["Try ElevenLabs →", "Cuba ElevenLabs →", "Coba ElevenLabs →", "Subukan ang ElevenLabs →", "ลองใช้ ElevenLabs →", "Dùng thử ElevenLabs →", "Experimente o ElevenLabs →"]);
  T.push(["Saved as WebM. For MP4, use Chrome on Android or Safari on iPhone.", "Disimpan sebagai WebM. Untuk MP4, guna Chrome di Android atau Safari di iPhone.", "Tersimpan sebagai WebM. Untuk MP4, pakai Chrome di Android atau Safari di iPhone.", "Na-save bilang WebM. Para sa MP4, gamitin ang Chrome sa Android o Safari sa iPhone.", "บันทึกเป็น WebM ถ้าต้องการ MP4 ใช้ Chrome บน Android หรือ Safari บน iPhone", "Đã lưu dạng WebM. Muốn MP4, dùng Chrome trên Android hoặc Safari trên iPhone.", "Salvo em WebM. Para MP4, use o Chrome no Android ou o Safari no iPhone."]);
  T.push(["iPhone: tap Save to phone, then Save Video to put it in Photos.", "iPhone: tekan Simpan ke telefon, kemudian Simpan Video untuk masukkan ke Foto.", "iPhone: ketuk Simpan ke HP, lalu Simpan Video agar masuk ke Foto.", "iPhone: i-tap ang I-save sa phone, tapos Save Video para mapunta sa Photos.", "iPhone: แตะ บันทึกลงเครื่อง แล้วแตะ บันทึกวิดีโอ เพื่อเก็บไว้ในแอปรูปภาพ", "iPhone: chạm Lưu vào máy, rồi Lưu video để cất vào Ảnh.", "iPhone: toque em Salvar no celular e depois em Salvar Vídeo para guardar no app Fotos."]);
  T.push(["Timing check:", "Semakan masa:", "Cek timing:", "Check ng timing:", "ตรวจจังหวะ:", "Kiểm tra thời gian:", "Checagem de tempo:"]);
  T.push(["voice lines fit the speaker", "baris suara ngam dengan orang bercakap", "baris suara pas dengan pembicara", "linya ng boses ang tugma sa nagsasalita", "ประโยคเสียงพอดีกับคนพูด", "câu thoại khớp với người nói", "falas cabem no tempo de quem fala"]);
  T.push(["matched to the actor's lips", "diselaraskan dengan bibir pelakon", "disesuaikan dengan gerak bibir pemeran", "tinugma sa labi ng aktor", "ตรงกับปากของนักแสดง", "khớp khẩu hình diễn viên", "sincronizadas com os lábios do ator"]);
  T.push(["shortened to fit", "dipendekkan supaya muat", "dipendekkan agar pas", "pinaikli para magkasya", "ย่อให้พอดี", "rút gọn cho vừa", "encurtadas para caber"]);
  T.push(["Try this hook:", "Cuba hook ini:", "Coba hook ini:", "Subukan ang hook na ito:", "ลองฮุกนี้:", "Thử hook này:", "Teste este gancho:"]);
  T.push(["No risky words found.", "Tiada perkataan berisiko.", "Tidak ada kata berisiko.", "Walang delikadong salita.", "ไม่พบคำเสี่ยง", "Không có từ rủi ro.", "Nenhuma palavra de risco encontrada."]);
  T.push(["Ban risks found", "Risiko larangan dijumpai", "Ditemukan kata berisiko", "May nakitang ban risk", "พบคำเสี่ยงโดนแบน", "Phát hiện rủi ro bị cấm", "Riscos de banimento encontrados"]);
  T.push(["Say instead:", "Cakap begini:", "Ganti dengan:", "Sabihin na lang:", "พูดแบบนี้แทน:", "Nói thế này:", "Diga assim:"]);
  T.push(["Copy", "Salin", "Salin", "Kopyahin", "คัดลอก", "Sao chép", "Copiar"]);
  T.push(["Copied", "Disalin", "Disalin", "Nakopya", "คัดลอกแล้ว", "Đã sao chép", "Copiado"]);
  T.push(["Use the Download button instead.", "Guna butang Muat turun.", "Pakai tombol Unduh saja.", "Gamitin na lang ang Download button.", "ใช้ปุ่มดาวน์โหลดแทน", "Hãy dùng nút Tải về.", "Use o botão Baixar."]);
  T.push(["Video is longer than 60 seconds. Please trim it first.", "Video lebih panjang daripada 60 saat. Sila potong dahulu.", "Video lebih dari 60 detik. Potong dulu ya.", "Lampas 60 segundo ang video. I-trim muna.", "วิดีโอยาวเกิน 60 วินาที กรุณาตัดให้สั้นก่อน", "Video dài hơn 60 giây. Hãy cắt ngắn trước.", "O vídeo tem mais de 60 segundos. Corte antes."]);
  T.push(["The voice engine is busy. Please tap Make video again in a minute.", "Enjin suara sibuk. Sila tekan Buat video sekali lagi dalam seminit.", "Mesin suara sedang sibuk. Ketuk Buat video lagi dalam semenit.", "Busy ang voice engine. I-tap ulit ang Gawin ang video pagkalipas ng isang minuto.", "ระบบเสียงไม่ว่าง กรุณากด สร้างวิดีโอ อีกครั้งในอีกหนึ่งนาที", "Hệ thống giọng đang bận. Vui lòng bấm Tạo video lại sau một phút.", "O motor de voz está ocupado. Toque em Criar vídeo de novo em um minuto."]);
  T.push(["Background for wide video", "Latar untuk video melintang", "Latar untuk video horizontal", "Background para sa pahigang video", "พื้นหลังสำหรับวิดีโอแนวนอน", "Nền cho video ngang", "Fundo para vídeo horizontal"]);
  T.push(["Blurred", "Kabur", "Blur", "Malabo", "เบลอ", "Làm mờ", "Desfocado"]);
  T.push(["Black", "Hitam", "Hitam", "Itim", "ดำ", "Đen", "Preto"]);
  T.push(["White", "Putih", "Putih", "Puti", "ขาว", "Trắng", "Branco"]);
  T.push(["Pink", "Merah jambu", "Pink", "Pink", "ชมพู", "Hồng", "Rosa"]);
  T.push(["Caption & hashtags", "Caption & hashtag", "Caption & hashtag", "Caption at hashtag", "แคปชันและแฮชแท็ก", "Caption & hashtag", "Legenda e hashtags"]);
  T.push(["Save / share", "Simpan / Kongsi", "Simpan / Bagikan", "I-save / I-share", "บันทึก / แชร์", "Lưu / Chia sẻ", "Salvar / Enviar"]);
  T.push(["Make again", "Buat lagi", "Buat lagi", "Gumawa ulit", "ทำอีกครั้ง", "Làm lại", "Fazer de novo"]);
  T.push(["Other country", "Negara lain", "Negara lain", "Ibang bansa", "ประเทศอื่น", "Nước khác", "Outro país"]);
  T.push(["Video", "Video", "Video", "Video", "วิดีโอ", "Video", "Vídeo"]);
  T.push(["Make it a video", "Jadikan video", "Jadikan video", "Gawing video", "ทำเป็นวิดีโอ", "Biến thành video", "Transformar em vídeo"]);
  T.push(["Photo added. Add the product name, then tap Make my video.", "Gambar dah dimasukkan. Tulis nama produk, kemudian tekan Buat video saya.", "Foto sudah masuk. Tulis nama produk, lalu ketuk Buat videoku.", "Nadagdag na ang photo. Ilagay ang pangalan ng produkto, tapos i-tap ang Gawin ang video ko.", "ใส่รูปแล้ว ใส่ชื่อสินค้า แล้วแตะ สร้างวิดีโอให้ฉัน", "Đã thêm ảnh. Nhập tên sản phẩm rồi bấm Tạo video cho tôi.", "Foto adicionada. Escreva o nome do produto e toque em Criar meu vídeo."]);
  T.push(["Could not load the photo. Download it, then add it in Photo to video.", "Gambar tak dapat dimuat. Muat turun dulu, kemudian masukkan dalam Gambar jadi video.", "Foto gagal dimuat. Unduh dulu, lalu tambahkan di Foto jadi video.", "Hindi ma-load ang photo. I-download muna, tapos idagdag sa Photo to video.", "โหลดรูปไม่ได้ ดาวน์โหลดก่อน แล้วเพิ่มในรูปเป็นวิดีโอ", "Không tải được ảnh. Hãy tải về rồi thêm vào Ảnh thành video.", "Não foi possível carregar a foto. Baixe-a e adicione em Foto para vídeo."]);
  T.push(["Download photo", "Muat turun gambar", "Unduh foto", "I-download ang photo", "ดาวน์โหลดรูป", "Tải ảnh về", "Baixar foto"]);
  T.push(["Choose a video first", "Pilih video dulu", "Pilih video dulu", "Pumili muna ng video", "เลือกวิดีโอก่อน", "Chọn video trước", "Escolha um vídeo primeiro"]);
  T.push(["You can stay on this page. Please don't close the app.", "Boleh tunggu di sini. Jangan tutup app.", "Tunggu di sini saja. Jangan tutup aplikasinya.", "Pwede kang maghintay dito. Huwag isara ang app.", "รออยู่ที่หน้านี้ได้เลย อย่าปิดแอป", "Bạn cứ ở trang này. Đừng đóng ứng dụng.", "Pode esperar nesta página. Não feche o app."]);
  T.push(["Sending your photo…", "Menghantar gambar anda…", "Mengirim foto kamu…", "Ipinapadala ang litrato mo…", "กำลังส่งรูปของคุณ…", "Đang gửi ảnh của bạn…", "Enviando sua foto…"]);
  T.push(["AI is cleaning up the background…", "AI sedang kemaskan latar…", "AI sedang merapikan latar…", "Inaayos ng AI ang background…", "AI กำลังจัดพื้นหลัง…", "AI đang làm gọn nền ảnh…", "A IA está limpando o fundo…"]);
  T.push(["Adding light and colour…", "Menambah cahaya dan warna…", "Menambah cahaya dan warna…", "Nagdadagdag ng ilaw at kulay…", "กำลังเพิ่มแสงและสี…", "Đang thêm ánh sáng và màu…", "Ajustando luz e cor…"]);
  T.push(["Almost done…", "Hampir siap…", "Hampir selesai…", "Malapit nang matapos…", "ใกล้เสร็จแล้ว…", "Sắp xong rồi…", "Quase pronto…"]);
  T.push(["AI is writing what the presenter will say…", "AI sedang tulis ayat pengacara…", "AI sedang menulis kalimat presenter…", "Isinusulat ng AI ang sasabihin ng presenter…", "AI กำลังเขียนบทให้พิธีกร…", "AI đang viết lời cho người dẫn…", "A IA está escrevendo a fala do apresentador…"]);
  T.push(["Getting the video ready…", "Menyediakan video…", "Menyiapkan video…", "Inihahanda ang video…", "กำลังเตรียมวิดีโอ…", "Đang chuẩn bị video…", "Preparando o vídeo…"]);
  T.push(["The presenter is reading the lines…", "Pengacara sedang baca skrip…", "Presenter sedang membaca naskah…", "Binabasa ng presenter ang script…", "พิธีกรกำลังอ่านบท…", "Người dẫn đang đọc kịch bản…", "O apresentador está lendo o texto…"]);
  T.push(["Recording the video…", "Merakam video…", "Merekam video…", "Nire-record ang video…", "กำลังบันทึกวิดีโอ…", "Đang quay video…", "Gravando o vídeo…"]);
  T.push(["Adding the voice…", "Menambah suara…", "Menambah suara…", "Idinadagdag ang boses…", "กำลังใส่เสียง…", "Đang thêm giọng nói…", "Adicionando a voz…"]);
  T.push(["Making your video… usually 1–3 minutes. You can use other tools meanwhile.", "Sedang buat video anda… biasanya 1–3 minit. Anda boleh guna alat lain dahulu.", "Sedang membuat video kamu… biasanya 1–3 menit. Kamu bisa pakai alat lain dulu.", "Ginagawa ang video mo… karaniwang 1–3 minuto. Pwede kang gumamit ng ibang tool habang naghihintay.", "กำลังทำวิดีโอ… ปกติ 1–3 นาที ระหว่างนี้ใช้เครื่องมืออื่นได้", "Đang làm video… thường 1–3 phút. Bạn có thể dùng công cụ khác trong lúc chờ.", "Fazendo seu vídeo… normalmente 1–3 minutos. Você pode usar outras ferramentas enquanto isso."]);
  T.push(["Presenter will say:", "Pengacara akan sebut:", "Presenter akan bilang:", "Sasabihin ng presenter:", "พิธีกรจะพูดว่า:", "Người dẫn sẽ nói:", "O apresentador vai dizer:"]);
  T.push(["Name the things you want to see in the photo. The AI follows objects better than ideas.", "Sebut benda yang nak nampak dalam gambar. AI lebih ikut benda daripada idea.", "Sebut benda yang mau terlihat di foto. AI lebih ikut benda daripada ide.", "Banggitin ang mga bagay na gusto mong makita sa litrato. Mas sinusunod ng AI ang mga bagay kaysa ideya.", "บอกสิ่งที่อยากให้เห็นในรูป AI ทำตามสิ่งของได้ดีกว่าไอเดีย", "Nêu những thứ bạn muốn thấy trong ảnh. AI làm theo đồ vật tốt hơn ý tưởng.", "Diga as coisas que você quer ver na foto. A IA segue objetos melhor do que ideias."]);
  T.push(["Your last video, edited photos and photo videos stay on this phone for 5 hours.", "Video terakhir, gambar yang diedit dan video gambar anda disimpan dalam telefon ini selama 5 jam.", "Video terakhir, foto yang diedit dan video foto kamu disimpan di HP ini selama 5 jam.", "Nasa phone na ito ang huli mong video, mga na-edit na photo at photo video sa loob ng 5 oras.", "วิดีโอล่าสุด รูปที่แก้แล้ว และวิดีโอจากรูปของคุณ เก็บไว้ในโทรศัพท์นี้ 5 ชั่วโมง", "Video gần nhất, ảnh đã chỉnh và video từ ảnh được lưu trên điện thoại này trong 5 giờ.", "Seu último vídeo, fotos editadas e vídeos de foto ficam neste celular por 5 horas."]);
  T.push(["Edited photo", "Gambar diedit", "Foto diedit", "Na-edit na photo", "รูปที่แก้แล้ว", "Ảnh đã chỉnh", "Foto editada"]);
  T.push(["Photo video", "Video gambar", "Video foto", "Photo video", "วิดีโอจากรูป", "Video từ ảnh", "Vídeo de foto"]);
  T.push(["Gone at", "Dipadam pada", "Dihapus pukul", "Mawawala sa", "จะหายเวลา", "Xóa lúc", "Some às"]);
  T.push(["Tell us what you want", "Beritahu apa yang awak nak", "Bilang maumu apa", "Sabihin kung ano ang gusto mo", "บอกเราว่าอยากได้แบบไหน", "Cho chúng tôi biết bạn muốn gì", "Diga o que você quer"]);
  T.push(["Tap the mic and speak in any language. Up to 60 seconds.", "Tekan mikrofon dan cakap dalam apa-apa bahasa. Maksimum 60 saat.", "Ketuk mikrofon dan bicara dalam bahasa apa saja. Maksimal 60 detik.", "I-tap ang mic at magsalita sa kahit anong wika. Hanggang 60 segundo.", "แตะไมค์แล้วพูดภาษาอะไรก็ได้ ไม่เกิน 60 วินาที", "Chạm vào mic và nói bằng bất kỳ ngôn ngữ nào. Tối đa 60 giây.", "Toque no microfone e fale em qualquer idioma. Até 60 segundos."]);
  T.push(["Example: \"30 seconds, female voice\"", "Contoh: \"30 saat, suara perempuan\"", "Contoh: \"30 detik, suara perempuan\"", "Halimbawa: \"30 segundo, boses babae\"", "ตัวอย่าง: \"30 วินาที เสียงผู้หญิง\"", "Ví dụ: \"30 giây, giọng nữ\"", "Exemplo: \"30 segundos, voz feminina\""]);
  T.push(["or type", "atau taip", "atau ketik", "o i-type", "หรือพิมพ์", "hoặc gõ", "ou digite"]);
  T.push(["Use this", "Guna ini", "Pakai ini", "Gamitin ito", "ใช้อันนี้", "Dùng cái này", "Usar isto"]);
  T.push(["Your video plan", "Pelan video anda", "Rencana video kamu", "Plano ng video mo", "แผนวิดีโอของคุณ", "Kế hoạch video của bạn", "Plano do seu vídeo"]);
  T.push(["Length", "Panjang", "Durasi", "Haba", "ความยาว", "Độ dài", "Duração"]);
  T.push(["Couldn't catch the length or voice. Try: \"30 seconds, male voice\".", "Tak dapat tangkap panjang atau suara. Cuba: \"30 saat, suara lelaki\".", "Durasi atau suara belum tertangkap. Coba: \"30 detik, suara laki-laki\".", "Hindi nakuha ang haba o boses. Subukan: \"30 segundo, boses lalaki\".", "ยังจับความยาวหรือเสียงไม่ได้ ลองพูดว่า \"30 วินาที เสียงผู้ชาย\"", "Chưa nghe rõ độ dài hoặc giọng. Thử: \"30 giây, giọng nam\".", "Não entendi a duração ou a voz. Tente: \"30 segundos, voz masculina\"."]);
  T.push(["Listening… tap again to stop", "Sedang dengar… tekan lagi untuk berhenti", "Mendengarkan… ketuk lagi untuk berhenti", "Nakikinig… i-tap ulit para huminto", "กำลังฟัง… แตะอีกครั้งเพื่อหยุด", "Đang nghe… chạm lần nữa để dừng", "Ouvindo… toque de novo para parar"]);
  T.push(["Voice input doesn't work in this browser. Type it instead.", "Input suara tak jalan dalam browser ini. Taip sahaja.", "Input suara tidak jalan di browser ini. Ketik saja.", "Hindi gumagana ang voice input sa browser na ito. I-type na lang.", "เบราว์เซอร์นี้ใช้เสียงพิมพ์ไม่ได้ พิมพ์แทนนะ", "Trình duyệt này không hỗ trợ nhập giọng nói. Hãy gõ thay.", "A entrada por voz não funciona neste navegador. Digite."]);
  /* new video layout with Susila.ai (Dec 2026) */
  T.push(["Show Susila.ai", "Tunjuk Susila.ai", "Tampilkan Susila.ai", "Ipakita si Susila.ai", "แสดง Susila.ai", "Hiện Susila.ai", "Mostrar Susila.ai"]);
  T.push(["Hide Susila.ai", "Sorok Susila.ai", "Sembunyikan Susila.ai", "Itago si Susila.ai", "ซ่อน Susila.ai", "Ẩn Susila.ai", "Ocultar Susila.ai"]);
  T.push(["Hi! I watched your video. Here is what I found 👇", "Hai! Saya dah tengok video anda. Ini yang saya jumpa 👇", "Hai! Aku sudah nonton videomu. Ini yang aku temukan 👇", "Hi! Napanood ko na ang video mo. Ito ang nakita ko 👇", "สวัสดีค่ะ! ดูวิดีโอของคุณแล้วนะ นี่คือสิ่งที่เจอ 👇", "Chào bạn! Mình đã xem video của bạn rồi. Đây là nhận xét của mình 👇", "Oi! Assisti ao seu vídeo. Veja o que eu achei 👇"]);
  T.push(["Overall score", "Skor keseluruhan", "Skor keseluruhan", "Kabuuang score", "คะแนนรวม", "Điểm tổng", "Nota geral"]);
  T.push(["Hook (first 3 s)", "Ayat pembuka (3 saat pertama)", "Kalimat pembuka (3 detik pertama)", "Hook (unang 3 segundo)", "ฮุก (3 วินาทีแรก)", "Hook (3 giây đầu)", "Gancho (3 primeiros segundos)"]);
  T.push(["What to fix", "Apa yang perlu dibaiki", "Yang perlu diperbaiki", "Ano ang dapat ayusin", "สิ่งที่ควรแก้", "Cần sửa", "O que melhorar"]);
  T.push(["Tap a tile to open the details.", "Tekan satu kotak untuk lihat butiran.", "Ketuk kotak untuk melihat detail.", "I-tap ang isang kahon para makita ang detalye.", "แตะกล่องเพื่อดูรายละเอียด", "Chạm vào một ô để xem chi tiết.", "Toque em um card para ver os detalhes."]);
  T.push(["Best time to post", "Masa terbaik untuk siar", "Waktu terbaik untuk posting", "Pinakamagandang oras mag-post", "เวลาโพสต์ที่ดีที่สุด", "Giờ đăng tốt nhất", "Melhor horário para postar"]);
  T.push(["🇲🇾 Malaysia", "🇲🇾 Malaysia", "🇲🇾 Malaysia", "🇲🇾 Malaysia", "🇲🇾 มาเลเซีย", "🇲🇾 Malaysia", "🇲🇾 Malásia"]);
  T.push(["🇮🇩 Indonesia", "🇮🇩 Indonesia", "🇮🇩 Indonesia", "🇮🇩 Indonesia", "🇮🇩 อินโดนีเซีย", "🇮🇩 Indonesia", "🇮🇩 Indonésia"]);
  T.push(["🇵🇭 Philippines", "🇵🇭 Filipina", "🇵🇭 Filipina", "🇵🇭 Pilipinas", "🇵🇭 ฟิลิปปินส์", "🇵🇭 Philippines", "🇵🇭 Filipinas"]);
  T.push(["🇹🇭 🇻🇳 🇧🇷 +3 more", "🇹🇭 🇻🇳 🇧🇷 +3 lagi", "🇹🇭 🇻🇳 🇧🇷 +3 lagi", "🇹🇭 🇻🇳 🇧🇷 +3 pa", "🇹🇭 🇻🇳 🇧🇷 +อีก 3", "🇹🇭 🇻🇳 🇧🇷 +3 nước nữa", "🇹🇭 🇻🇳 🇧🇷 +3 países"]);
  T.push(["8–10 pm", "8–10 malam", "20.00–22.00", "8–10 ng gabi", "20:00–22:00 น.", "20h–22h", "20h–22h"]);
  T.push(["7–9 pm", "7–9 malam", "19.00–21.00", "7–9 ng gabi", "19:00–21:00 น.", "19h–21h", "19h–21h"]);
  T.push(["Example times, local time. Normal plan: 3 countries · Pro: all 6.", "Contoh masa, ikut waktu tempatan. Pelan biasa: 3 negara · Pro: semua 6.", "Contoh waktu, waktu setempat. Paket biasa: 3 negara · Pro: semua 6.", "Halimbawang oras lang, ayon sa lokal na oras. Normal na plan: 3 bansa · Pro: lahat ng 6.", "ตัวอย่างเวลา (เวลาท้องถิ่น) แพ็กเกจปกติ: 3 ประเทศ · Pro: ครบ 6 ประเทศ", "Giờ tham khảo, theo giờ địa phương. Gói thường: 3 nước · Pro: đủ 6 nước.", "Exemplos de horário, no horário local. Plano normal: 3 países · Pro: todos os 6."]);
  T.push(["Watching your video now. Meanwhile, here is when to post 🕒", "Saya sedang tengok video anda. Sementara itu, ini masa sesuai untuk siar 🕒", "Aku sedang nonton videomu. Sambil menunggu, ini waktu yang pas untuk posting 🕒", "Pinapanood ko na ang video mo. Habang naghihintay, ito ang magandang oras mag-post 🕒", "กำลังดูวิดีโอของคุณอยู่ ระหว่างนี้ดูเวลาที่ควรโพสต์ได้เลย 🕒", "Mình đang xem video của bạn. Trong lúc chờ, đây là giờ nên đăng 🕒", "Estou assistindo ao seu vídeo. Enquanto isso, veja quando postar 🕒"]);
  T.push(["4 quick steps and your video is ready!", "4 langkah cepat dan video anda siap!", "4 langkah cepat dan videomu siap!", "4 mabilis na hakbang at handa na ang video mo!", "อีก 4 ขั้นตอนง่ายๆ วิดีโอของคุณก็พร้อม!", "Chỉ 4 bước nhanh là video của bạn sẵn sàng!", "4 passos rápidos e seu vídeo fica pronto!"]);
  T.push(["Subtitles (check first)", "Sari kata (semak dulu)", "Subtitle (cek dulu)", "Subtitles (i-check muna)", "ซับไตเติล (ตรวจก่อน)", "Phụ đề (kiểm tra trước)", "Legendas (confira primeiro)"]);
  T.push(["Check the lines before you make the video. (Editing a line: coming soon.)", "Semak ayat-ayat ini sebelum buat video. (Edit ayat: akan datang.)", "Cek kalimatnya sebelum membuat video. (Edit kalimat: segera hadir.)", "I-check ang mga linya bago gawin ang video. (Pag-edit ng linya: malapit na.)", "ตรวจข้อความก่อนทำวิดีโอ (แก้ไขข้อความ: เร็วๆ นี้)", "Kiểm tra từng dòng phụ đề trước khi làm video. (Sửa dòng: sắp ra mắt.)", "Confira as frases antes de fazer o vídeo. (Editar frase: em breve.)"]);
  T.push(["Voice for each person", "Suara untuk setiap orang", "Suara untuk tiap orang", "Boses para sa bawat tao", "เสียงของแต่ละคน", "Giọng cho từng người", "Voz para cada pessoa"]);
  T.push(["Female", "Perempuan", "Perempuan", "Babae", "ผู้หญิง", "Nữ", "Feminina"]);
  T.push(["Male", "Lelaki", "Laki-laki", "Lalaki", "ผู้ชาย", "Nam", "Masculina"]);
  T.push(["One voice for everyone in the video for now.", "Buat masa ini, satu suara untuk semua orang dalam video.", "Untuk sekarang, satu suara untuk semua orang di video.", "Sa ngayon, iisang boses para sa lahat sa video.", "ตอนนี้ใช้เสียงเดียวสำหรับทุกคนในวิดีโอ", "Hiện tại, cả video dùng chung một giọng.", "Por enquanto, uma voz para todos no vídeo."]);
  T.push(["90 s videos come with the Pro plan.", "Video 90 saat ada dalam pelan Pro.", "Video 90 detik tersedia di paket Pro.", "Kasama sa Pro plan ang mga 90 segundong video.", "วิดีโอ 90 วินาทีมีในแพ็กเกจ Pro", "Video 90 giây có trong gói Pro.", "Vídeos de 90 s vêm no plano Pro."]);
  T.push(["Post to (tick all you want)", "Hantar ke (tanda semua yang anda mahu)", "Posting ke (centang semua yang kamu mau)", "I-post sa (i-tick lahat ng gusto mo)", "โพสต์ไปที่ (เลือกได้หลายที่)", "Đăng lên (chọn bao nhiêu nơi cũng được)", "Postar em (marque todos que quiser)"]);
  T.push(["Caption, subtitle file and voice note", "Kapsyen, fail sari kata dan nota suara", "Caption, file subtitle, dan pesan suara", "Caption, subtitle file at voice note", "แคปชัน ไฟล์ซับไตเติล และข้อความเสียง", "Caption, tệp phụ đề và ghi chú giọng nói", "Legenda do post, arquivo de legendas e áudio"]);
  T.push(["Making your video now. Meanwhile, here is when to post 🕒", "Video anda sedang dibuat. Sementara itu, ini masa sesuai untuk siar 🕒", "Videomu sedang dibuat. Sambil menunggu, ini waktu yang pas untuk posting 🕒", "Ginagawa na ang video mo. Habang naghihintay, ito ang magandang oras mag-post 🕒", "กำลังทำวิดีโอของคุณ ระหว่างนี้ดูเวลาที่ควรโพสต์ได้เลย 🕒", "Đang làm video của bạn. Trong lúc chờ, đây là giờ nên đăng 🕒", "Fazendo seu vídeo agora. Enquanto isso, veja quando postar 🕒"]);
  T.push(["Making your video…", "Sedang buat video anda…", "Sedang membuat videomu…", "Ginagawa ang video mo…", "กำลังทำวิดีโอ…", "Đang làm video…", "Fazendo seu vídeo…"]);
  T.push(["Keep this screen open. It takes about as long as the video.", "Biarkan skrin ini terbuka. Ia ambil masa lebih kurang sepanjang video.", "Biarkan layar ini tetap terbuka. Lamanya kira-kira sepanjang video.", "Huwag isara ang screen na ito. Halos kasinghaba ng video ang tagal nito.", "เปิดหน้าจอนี้ไว้ ใช้เวลาประมาณความยาวของวิดีโอ", "Giữ màn hình này mở. Thời gian chờ khoảng bằng độ dài video.", "Mantenha esta tela aberta. Leva mais ou menos o tempo do vídeo."]);
  T.push(["💡 Susila.ai’s tip while you wait: the first 3 seconds decide if people keep watching. Start with your strongest line.", "💡 Tip Susila.ai sementara menunggu: 3 saat pertama menentukan sama ada orang terus menonton. Mulakan dengan ayat paling kuat anda.", "💡 Tips Susila.ai sambil menunggu: 3 detik pertama menentukan orang lanjut nonton atau tidak. Mulai dengan kalimat terkuatmu.", "💡 Tip ni Susila.ai habang naghihintay: ang unang 3 segundo ang magpapasya kung manonood pa ang tao. Simulan sa pinakamalakas mong linya.", "💡 เคล็ดลับจาก Susila.ai ระหว่างรอ: 3 วินาทีแรกตัดสินว่าคนจะดูต่อไหม เริ่มด้วยประโยคที่เด็ดที่สุดของคุณ", "💡 Mẹo của Susila.ai trong lúc chờ: 3 giây đầu quyết định người xem có xem tiếp không. Hãy mở đầu bằng câu mạnh nhất.", "💡 Dica da Susila.ai enquanto espera: os 3 primeiros segundos decidem se as pessoas continuam assistindo. Comece com sua frase mais forte."]);
  T.push(["15 s", "15 saat", "15 detik", "15 segundo", "15 วินาที", "15 giây", "15 s"]);
  T.push(["30 s", "30 saat", "30 detik", "30 segundo", "30 วินาที", "30 giây", "30 s"]);
  T.push(["60 s", "60 saat", "60 detik", "60 segundo", "60 วินาที", "60 giây", "60 s"]);
  T.push(["90 s · Pro 🔒", "90 saat · Pro 🔒", "90 detik · Pro 🔒", "90 segundo · Pro 🔒", "90 วินาที · Pro 🔒", "90 giây · Pro 🔒", "90 s · Pro 🔒"]);
  T.push(["Caption and end text are made for TikTok (the last one you ticked).", "Kapsyen dan teks penutup dibuat untuk TikTok (yang terakhir anda tanda).", "Caption dan teks penutup dibuat untuk TikTok (yang terakhir kamu centang).", "Ang caption at end text ay ginawa para sa TikTok (ang huli mong tinick).", "แคปชันและข้อความท้ายคลิปทำมาสำหรับ TikTok (อันที่คุณเลือกล่าสุด)", "Caption và chữ cuối video được làm cho TikTok (nền tảng bạn chọn cuối cùng).", "A legenda do post e o texto final são feitos para TikTok (o último que você marcou)."]);
  T.push(["Caption and end text are made for IG Reels (the last one you ticked).", "Kapsyen dan teks penutup dibuat untuk IG Reels (yang terakhir anda tanda).", "Caption dan teks penutup dibuat untuk IG Reels (yang terakhir kamu centang).", "Ang caption at end text ay ginawa para sa IG Reels (ang huli mong tinick).", "แคปชันและข้อความท้ายคลิปทำมาสำหรับ IG Reels (อันที่คุณเลือกล่าสุด)", "Caption và chữ cuối video được làm cho IG Reels (nền tảng bạn chọn cuối cùng).", "A legenda do post e o texto final são feitos para IG Reels (o último que você marcou)."]);
  T.push(["Caption and end text are made for FB Reels (the last one you ticked).", "Kapsyen dan teks penutup dibuat untuk FB Reels (yang terakhir anda tanda).", "Caption dan teks penutup dibuat untuk FB Reels (yang terakhir kamu centang).", "Ang caption at end text ay ginawa para sa FB Reels (ang huli mong tinick).", "แคปชันและข้อความท้ายคลิปทำมาสำหรับ FB Reels (อันที่คุณเลือกล่าสุด)", "Caption và chữ cuối video được làm cho FB Reels (nền tảng bạn chọn cuối cùng).", "A legenda do post e o texto final são feitos para FB Reels (o último que você marcou)."]);
  T.push(["Caption and end text are made for YT Shorts (the last one you ticked).", "Kapsyen dan teks penutup dibuat untuk YT Shorts (yang terakhir anda tanda).", "Caption dan teks penutup dibuat untuk YT Shorts (yang terakhir kamu centang).", "Ang caption at end text ay ginawa para sa YT Shorts (ang huli mong tinick).", "แคปชันและข้อความท้ายคลิปทำมาสำหรับ YT Shorts (อันที่คุณเลือกล่าสุด)", "Caption và chữ cuối video được làm cho YT Shorts (nền tảng bạn chọn cuối cùng).", "A legenda do post e o texto final são feitos para YT Shorts (o último que você marcou)."]);
  T.push(["One video for all ticked platforms. Each platform gets its own caption below.", "Satu video untuk semua platform yang ditanda. Setiap platform dapat kapsyen sendiri di bawah.", "Satu video untuk semua platform yang dicentang. Tiap platform dapat caption sendiri di bawah.", "Isang video para sa lahat ng tinick na platform. May sariling caption ang bawat platform sa ibaba.", "วิดีโอเดียวสำหรับทุกแพลตฟอร์มที่เลือก แต่ละแพลตฟอร์มมีแคปชันของตัวเองด้านล่าง", "Một video cho tất cả nền tảng đã chọn. Mỗi nền tảng có caption riêng bên dưới.", "Um vídeo para todas as plataformas marcadas. Cada plataforma ganha sua própria legenda abaixo."]);
  // Google Play policy items on app-test: privacy, terms, delete account, AI report, upload rights (17 Dec)
  T.push(["Privacy Policy", "Dasar Privasi", "Kebijakan Privasi", "Patakaran sa Privacy", "นโยบายความเป็นส่วนตัว", "Chính sách quyền riêng tư", "Política de Privacidade"]);
  T.push(["Terms of Use", "Terma Penggunaan", "Ketentuan Penggunaan", "Mga Tuntunin ng Paggamit", "ข้อกำหนดการใช้งาน", "Điều khoản sử dụng", "Termos de Uso"]);
  T.push(["Delete my account", "Padam akaun saya", "Hapus akun saya", "Burahin ang account ko", "ลบบัญชีของฉัน", "Xóa tài khoản của tôi", "Excluir minha conta"]);
  T.push(["What we delete", "Apa yang kami padam", "Yang kami hapus", "Ano ang buburahin namin", "สิ่งที่เราลบ", "Những gì chúng tôi xóa", "O que apagamos"]);
  T.push(["Your KolabKu login and profile", "Log masuk dan profil KolabKu anda", "Login dan profil KolabKu kamu", "Ang KolabKu login at profile mo", "การเข้าสู่ระบบและโปรไฟล์ KolabKu ของคุณ", "Thông tin đăng nhập và hồ sơ KolabKu của bạn", "Seu login e perfil no KolabKu"]);
  T.push(["Your credits and saved settings", "Kredit dan tetapan yang disimpan", "Kredit dan pengaturan tersimpan", "Ang credits at naka-save na settings mo", "เครดิตและการตั้งค่าที่บันทึกไว้", "Tín dụng và cài đặt đã lưu", "Seus créditos e configurações salvas"]);
  T.push(["The script text we kept from your videos", "Teks skrip yang kami simpan dari video anda", "Teks naskah yang kami simpan dari videomu", "Ang script text na itinabi namin mula sa mga video mo", "ข้อความสคริปต์ที่เราเก็บจากวิดีโอของคุณ", "Văn bản kịch bản chúng tôi giữ từ video của bạn", "O texto de roteiro que guardamos dos seus vídeos"]);
  T.push(["What we keep", "Apa yang kami simpan", "Yang kami simpan", "Ano ang itatabi namin", "สิ่งที่เราเก็บไว้", "Những gì chúng tôi giữ lại", "O que guardamos"]);
  T.push(["Payment records, because the law asks us to keep them (up to 7 years)", "Rekod bayaran, kerana undang-undang minta kami simpan (sehingga 7 tahun)", "Catatan pembayaran, karena hukum meminta kami menyimpannya (hingga 7 tahun)", "Mga record ng bayad, dahil hinihingi ito ng batas (hanggang 7 taon)", "บันทึกการชำระเงิน เพราะกฎหมายกำหนดให้เก็บไว้ (สูงสุด 7 ปี)", "Hồ sơ thanh toán, vì luật yêu cầu chúng tôi lưu giữ (tối đa 7 năm)", "Registros de pagamento, porque a lei exige que os guardemos (até 7 anos)"]);
  T.push(["Your videos and photos are already deleted after download, or within 5 hours.", "Video dan gambar anda sudah dipadam selepas dimuat turun, atau dalam masa 5 jam.", "Video dan foto kamu sudah dihapus setelah diunduh, atau dalam 5 jam.", "Nabubura na ang mga video at photo mo pagka-download, o sa loob ng 5 oras.", "วิดีโอและรูปของคุณถูกลบแล้วหลังดาวน์โหลด หรือภายใน 5 ชั่วโมง", "Video và ảnh của bạn đã được xóa sau khi tải về, hoặc trong vòng 5 giờ.", "Seus vídeos e fotos já são apagados após o download, ou em até 5 horas."]);
  T.push(["Tap the button to send us your request by email. We delete your account within 30 days and tell you when it is done.", "Tekan butang untuk hantar permintaan anda melalui e-mel. Kami padam akaun anda dalam masa 30 hari dan beritahu anda bila siap.", "Ketuk tombol untuk mengirim permintaanmu lewat email. Kami hapus akunmu dalam 30 hari dan memberi tahu saat selesai.", "I-tap ang button para ipadala ang request mo sa email. Buburahin namin ang account mo sa loob ng 30 araw at sasabihan ka kapag tapos na.", "แตะปุ่มเพื่อส่งคำขอทางอีเมล เราจะลบบัญชีของคุณภายใน 30 วันและแจ้งให้ทราบเมื่อเสร็จ", "Chạm nút để gửi yêu cầu qua email. Chúng tôi xóa tài khoản trong vòng 30 ngày và báo cho bạn khi xong.", "Toque no botão para enviar seu pedido por e-mail. Excluímos sua conta em até 30 dias e avisamos quando terminar."]);
  T.push(["Send delete request", "Hantar permintaan padam", "Kirim permintaan hapus", "Ipadala ang request na burahin", "ส่งคำขอลบ", "Gửi yêu cầu xóa", "Enviar pedido de exclusão"]);
  T.push(["Cancel", "Batal", "Batal", "Kanselahin", "ยกเลิก", "Hủy", "Cancelar"]);
  T.push(["How account deletion works", "Cara pemadaman akaun berfungsi", "Cara penghapusan akun", "Paano gumagana ang pagbura ng account", "การลบบัญชีทำงานอย่างไร", "Cách xóa tài khoản", "Como funciona a exclusão da conta"]);
  T.push(["Thank you. We will email you when your account is deleted.", "Terima kasih. Kami akan e-mel anda bila akaun anda dipadam.", "Terima kasih. Kami akan mengirim email saat akunmu sudah dihapus.", "Salamat. I-e-email ka namin kapag nabura na ang account mo.", "ขอบคุณ เราจะส่งอีเมลแจ้งเมื่อลบบัญชีของคุณแล้ว", "Cảm ơn bạn. Chúng tôi sẽ email cho bạn khi tài khoản đã được xóa.", "Obrigado. Vamos te avisar por e-mail quando sua conta for excluída."]);
  T.push(["AI-generated", "Dijana AI", "Dibuat AI", "Gawa ng AI", "สร้างโดย AI", "Do AI tạo", "Gerado por IA"]);
  T.push(["Report this AI output", "Laporkan hasil AI ini", "Laporkan hasil AI ini", "I-report ang AI output na ito", "รายงานผลลัพธ์ AI นี้", "Báo cáo kết quả AI này", "Denunciar este resultado da IA"]);
  T.push(["Thank you. We will check this result.", "Terima kasih. Kami akan semak hasil ini.", "Terima kasih. Kami akan memeriksa hasil ini.", "Salamat. Susuriin namin ang resultang ito.", "ขอบคุณ เราจะตรวจสอบผลลัพธ์นี้", "Cảm ơn bạn. Chúng tôi sẽ kiểm tra kết quả này.", "Obrigado. Vamos verificar este resultado."]);
  T.push(["I own this video or have the right to use it.", "Video ini milik saya atau saya ada hak untuk menggunakannya.", "Video ini milik saya atau saya punya hak untuk memakainya.", "Akin ang video na ito o may karapatan akong gamitin ito.", "วิดีโอนี้เป็นของฉัน หรือฉันมีสิทธิ์ใช้งาน", "Video này là của tôi hoặc tôi có quyền sử dụng.", "Este vídeo é meu ou tenho o direito de usá-lo."]);
  T.push(["I own this photo or have the right to use it.", "Gambar ini milik saya atau saya ada hak untuk menggunakannya.", "Foto ini milik saya atau saya punya hak untuk memakainya.", "Akin ang photo na ito o may karapatan akong gamitin ito.", "รูปนี้เป็นของฉัน หรือฉันมีสิทธิ์ใช้งาน", "Ảnh này là của tôi hoặc tôi có quyền sử dụng.", "Esta foto é minha ou tenho o direito de usá-la."]);
  T.push(["Tick the box first: you own it or have the right to use it.", "Tanda kotak dahulu: ia milik anda atau anda ada hak untuk menggunakannya.", "Centang kotaknya dulu: milikmu atau kamu punya hak memakainya.", "I-tick muna ang box: sa iyo ito o may karapatan kang gamitin ito.", "ติ๊กช่องก่อน: เป็นของคุณหรือคุณมีสิทธิ์ใช้งาน", "Hãy đánh dấu ô trước: của bạn hoặc bạn có quyền sử dụng.", "Marque a caixa primeiro: é seu ou você tem o direito de usar."]);
  /* product / affiliate link + photo page Susila.ai (Dec 2026) */
  T.push(["Your product / affiliate link (optional)", "Pautan produk / affiliate anda (pilihan)", "Link produk / afiliasi kamu (opsional)", "Link ng produkto / affiliate mo (opsyonal)", "ลิงก์สินค้า / ลิงก์แอฟฟิลิเอตของคุณ (ไม่บังคับ)", "Link sản phẩm / tiếp thị liên kết của bạn (không bắt buộc)", "Link do seu produto / afiliado (opcional)"]);
  T.push(["Shopee, Lazada, TikTok Shop, Mercado Livre, or any link", "Shopee, Lazada, TikTok Shop, Mercado Livre, atau apa-apa pautan", "Shopee, Lazada, TikTok Shop, Mercado Livre, atau link apa saja", "Shopee, Lazada, TikTok Shop, Mercado Livre, o kahit anong link", "Shopee, Lazada, TikTok Shop, Mercado Livre หรือลิงก์ใดก็ได้", "Shopee, Lazada, TikTok Shop, Mercado Livre hoặc bất kỳ link nào", "Shopee, Lazada, TikTok Shop, Mercado Livre ou qualquer link"]);
  T.push(["TikTok hides links in captions — add your product in TikTok Shop when posting.", "TikTok sorok pautan dalam kapsyen — tambah produk anda di TikTok Shop semasa posting.", "TikTok menyembunyikan link di caption — tambahkan produkmu di TikTok Shop saat posting.", "Itinatago ng TikTok ang mga link sa caption — idagdag ang produkto mo sa TikTok Shop kapag nagpo-post.", "TikTok ซ่อนลิงก์ในแคปชัน — เพิ่มสินค้าของคุณใน TikTok Shop ตอนโพสต์", "TikTok ẩn link trong caption — hãy gắn sản phẩm của bạn qua TikTok Shop khi đăng.", "O TikTok esconde links na legenda — adicione seu produto no TikTok Shop ao postar."]);
  T.push(["Please enter a valid link (starting with https://).", "Sila masukkan pautan yang sah (bermula dengan https://).", "Masukkan link yang valid (diawali https://).", "Maglagay ng tamang link (nagsisimula sa https://).", "โปรดใส่ลิงก์ที่ถูกต้อง (ขึ้นต้นด้วย https://)", "Vui lòng nhập link hợp lệ (bắt đầu bằng https://).", "Digite um link válido (começando com https://)."]);
  T.push(["Clear link", "Padam pautan", "Hapus link", "Burahin ang link", "ล้างลิงก์", "Xóa link", "Apagar link"]);
  T.push(["Snap your product → pick style → get your selling video", "Ambil gambar produk → pilih gaya → dapatkan video jualan anda", "Foto produkmu → pilih gaya → dapatkan video jualanmu", "Kunan ang produkto mo → pumili ng style → makuha ang selling video mo", "ถ่ายรูปสินค้า → เลือกสไตล์ → รับวิดีโอขายของคุณ", "Chụp sản phẩm → chọn kiểu → nhận video bán hàng", "Fotografe seu produto → escolha o estilo → receba seu vídeo de vendas"]);
  T.push(["Making your selling video now…", "Sedang buat video jualan anda…", "Lagi bikin video jualanmu…", "Ginagawa na ang selling video mo…", "กำลังทำวิดีโอขายของคุณ…", "Đang tạo video bán hàng của bạn…", "Criando seu vídeo de vendas agora…"]);
  T.push(["Here's your video! Copy the caption with your link 👇", "Ini video anda! Salin kapsyen bersama pautan anda 👇", "Ini videomu! Salin caption beserta link-mu 👇", "Heto na ang video mo! Kopyahin ang caption kasama ang link mo 👇", "วิดีโอของคุณมาแล้ว! คัดลอกแคปชันพร้อมลิงก์ของคุณ 👇", "Video của bạn đây! Sao chép caption kèm link của bạn 👇", "Aqui está seu vídeo! Copie a legenda com o seu link 👇"]);
  T.push(["Here's your video! Save it and post it 👇", "Ini video anda! Simpan dan terus posting 👇", "Ini videomu! Simpan lalu posting 👇", "Heto na ang video mo! I-save at i-post 👇", "วิดีโอของคุณมาแล้ว! บันทึกแล้วโพสต์ได้เลย 👇", "Video của bạn đây! Lưu lại và đăng ngay 👇", "Aqui está seu vídeo! Salve e poste 👇"]);
  T.push(["Caption", "Kapsyen", "Caption", "Caption", "แคปชัน", "Caption", "Legenda"]);
  T.push(["Here's your video! Save it, then copy a caption below 👇", "Ini video anda! Simpan dulu, kemudian salin kapsyen di bawah 👇", "Ini videomu! Simpan dulu, lalu salin caption di bawah 👇", "Heto ang video mo! I-save mo muna, tapos kopyahin ang caption sa ibaba 👇", "นี่คือวิดีโอของคุณ! บันทึกไว้ก่อน แล้วคัดลอกแคปชันด้านล่าง 👇", "Video của bạn đây! Lưu lại trước, rồi sao chép caption bên dưới 👇", "Aqui está seu vídeo! Salve primeiro e depois copie uma legenda abaixo 👇"]);
  T.push(["Usually 1–3 minutes.", "Biasanya 1–3 minit.", "Biasanya 1–3 menit.", "Karaniwang 1–3 minuto.", "ปกติใช้เวลา 1–3 นาที", "Thường mất 1–3 phút.", "Normalmente 1–3 minutos."]);
  T.push(["About 2 minutes left.", "Lebih kurang 2 minit lagi.", "Sekitar 2 menit lagi.", "Mga 2 minuto pa.", "อีกประมาณ 2 นาที", "Còn khoảng 2 phút.", "Faltam cerca de 2 minutos."]);
  T.push(["About 1 minute left.", "Lebih kurang 1 minit lagi.", "Sekitar 1 menit lagi.", "Mga 1 minuto pa.", "อีกประมาณ 1 นาที", "Còn khoảng 1 phút.", "Falta cerca de 1 minuto."]);
  T.push(["Less than a minute left.", "Kurang dari seminit lagi.", "Kurang dari semenit lagi.", "Wala nang isang minuto.", "อีกไม่ถึง 1 นาที", "Còn chưa đến 1 phút.", "Falta menos de um minuto."]);
  T.push(["💡 Susila.ai’s tip while you wait:", "💡 Tip Susila.ai sementara menunggu:", "💡 Tips Susila.ai sambil menunggu:", "💡 Tip ni Susila.ai habang naghihintay:", "💡 เคล็ดลับจาก Susila.ai ระหว่างรอ:", "💡 Mẹo của Susila.ai trong lúc chờ:", "💡 Dica da Susila.ai enquanto espera:"]);
  T.push(["Post at the best time below. More people see your video.", "Siar pada masa terbaik di bawah. Lebih ramai orang nampak video anda.", "Posting di waktu terbaik di bawah. Lebih banyak orang lihat videomu.", "Mag-post sa pinakamagandang oras sa ibaba. Mas maraming makakakita ng video mo.", "โพสต์ในเวลาที่ดีที่สุดด้านล่าง คนจะเห็นวิดีโอของคุณมากขึ้น", "Đăng vào giờ tốt nhất bên dưới. Nhiều người sẽ thấy video hơn.", "Poste no melhor horário abaixo. Mais pessoas vão ver seu vídeo."]);
  T.push(["Each platform card shows where your link goes: bio, comments or description.", "Setiap kad platform tunjuk di mana letak link anda: bio, komen atau description.", "Setiap kartu platform menunjukkan tempat link-mu: bio, komentar atau deskripsi.", "Ipinapakita ng bawat platform card kung saan ilalagay ang link mo: bio, comments o description.", "การ์ดแต่ละแพลตฟอร์มบอกว่าจะวางลิงก์ที่ไหน: ไบโอ คอมเมนต์ หรือคำอธิบาย", "Mỗi thẻ nền tảng cho biết đặt link ở đâu: bio, bình luận hay mô tả.", "Cada cartão de plataforma mostra onde vai seu link: bio, comentários ou descrição."]);
  T.push(["Reply to the first comments fast. It helps more people see your video.", "Balas komen pertama dengan cepat. Ini bantu lebih ramai orang nampak video anda.", "Balas komentar pertama dengan cepat. Ini bantu lebih banyak orang lihat videomu.", "Sagutin agad ang mga unang comment. Nakakatulong ito para mas maraming makakita ng video mo.", "ตอบคอมเมนต์แรกๆ ให้ไว ช่วยให้คนเห็นวิดีโอมากขึ้น", "Trả lời nhanh những bình luận đầu tiên. Nó giúp nhiều người thấy video hơn.", "Responda rápido aos primeiros comentários. Isso ajuda mais pessoas a ver seu vídeo."]);
  T.push(["Show the product price in your caption. People buy faster.", "Tulis harga produk dalam kapsyen. Orang beli lebih cepat.", "Tulis harga produk di caption. Orang beli lebih cepat.", "Ilagay ang presyo ng produkto sa caption. Mas mabilis bumili ang tao.", "ใส่ราคาสินค้าในแคปชัน คนจะซื้อเร็วขึ้น", "Ghi giá sản phẩm trong caption. Mọi người mua nhanh hơn.", "Mostre o preço do produto na legenda. As pessoas compram mais rápido."]);
  T.push(["Post the same video on every ticked platform. Each one gets its own caption.", "Siar video yang sama di setiap platform yang ditanda. Setiap satu ada kapsyen sendiri.", "Posting video yang sama di setiap platform yang dicentang. Masing-masing punya caption sendiri.", "I-post ang parehong video sa bawat naka-tick na platform. May sariling caption ang bawat isa.", "โพสต์วิดีโอเดียวกันในทุกแพลตฟอร์มที่ติ๊กไว้ แต่ละที่มีแคปชันของตัวเอง", "Đăng cùng một video lên mọi nền tảng đã chọn. Mỗi nơi có caption riêng.", "Poste o mesmo vídeo em cada plataforma marcada. Cada uma tem sua própria legenda."]);
  T.push(["On TikTok, add your product in TikTok Shop when you post.", "Di TikTok, masukkan produk anda dalam TikTok Shop semasa siar.", "Di TikTok, tambahkan produkmu di TikTok Shop saat posting.", "Sa TikTok, idagdag ang produkto mo sa TikTok Shop pag nag-post ka.", "ใน TikTok ให้เพิ่มสินค้าใน TikTok Shop ตอนโพสต์", "Trên TikTok, thêm sản phẩm vào TikTok Shop khi đăng.", "No TikTok, adicione seu produto no TikTok Shop ao postar."]);
  /* Tamil (column 8) comes from i18n-ta.js: English text -> Tamil. Anything missing stays English. */
  (function () { var TA = window.KK_TA || {}; T.forEach(function (row) { if (TA[row[0]]) row[7] = TA[row[0]]; }); })();
  var IDX = { ms: 1, id: 2, fil: 3, th: 4, vi: 5, pt: 6, ta: 7 };
  var COMMENTS = {
    ms: "berapa harga?\nada warna lain tak?\ndah order, lambat sampai ",
    id: "harganya berapa kak?\nada warna lain gak?\nudah order, lama banget sampainya ",
    fil: "magkano po?\nmay ibang kulay ba?\nnag-order na ko, ang tagal dumating ",
    th: "ราคาเท่าไหร่คะ?\nมีสีอื่นไหม?\nสั่งแล้ว ของมาช้ามาก ",
    vi: "giá bao nhiêu vậy shop?\ncó màu khác không?\nđặt rồi mà giao lâu quá ",
    pt: "quanto custa?\ntem outras cores?\njá comprei e não chegou ainda "
  };

  var map = {}, rev = {};
  function build(lang) {
    map = {}; rev = {};
    var i = IDX[lang];
    T.forEach(function (row) { rev[row[0]] = row[0]; for (var k = 1; k < row.length; k++) rev[row[k]] = row[0]; if (i) map[row[0]] = row[i]; });
  }

  // ad links can carry the country: ?c=TH
  (function () { try { var q = new URLSearchParams(location.search).get("c"); q = q && q.toUpperCase(); if (q === "TN") { localStorage.setItem("kk-lang", "ta"); } else if (LANG_OF[q]) { localStorage.setItem("kk-country", q); localStorage.removeItem("kk-lang"); } } catch (e) {} })();
  function country() { var c = localStorage.getItem("kk-country"); return LANG_OF[c] ? c : null; }
  function pickLang() {
    var s = localStorage.getItem("kk-lang"); if (s && (s === "en" || IDX[s])) return s;
    try { var hm = localStorage.getItem("kk-mylang"); if (hm && IDX[hm] && document.getElementById("cv")) return hm; } catch (e) {}
    var c = country(); if (c) return LANG_OF[c];
    var n = (navigator.language || "en").toLowerCase();
    if (/^(ms|zsm)/.test(n)) return "ms"; if (/^(id|in)\b/.test(n)) return "id"; if (/^(fil|tl)/.test(n)) return "fil";
    if (/^th/.test(n)) return "th"; if (/^vi/.test(n)) return "vi"; if (/^pt/.test(n)) return "pt"; if (/^ta/.test(n)) return "ta"; return "en";
  }

  var LANG = "en", busy = false;
  function tr(s) { var base = rev[s] || s; return LANG === "en" ? base : (map[base] || null); }
  function doNode(n) {
    if (n.nodeType === 3) {
      var raw = n.nodeValue, t = raw.replace(/\s+/g, " ").trim(); if (!t) return;
      var x = tr(t); if (x && x !== t) n.nodeValue = raw.replace(raw.trim(), x);
      return;
    }
    if (n.nodeType !== 1 || /^(SCRIPT|STYLE|SVG|CANVAS)$/.test(n.nodeName)) return;
    if (n.hasAttribute && n.hasAttribute("aria-label") && n.id !== "kkLang") { var al = tr(n.getAttribute("aria-label")); if (al) n.setAttribute("aria-label", al); }
    if (n.hasAttribute && n.hasAttribute("placeholder")) {
      var p = n.getAttribute("placeholder");
      if (n.id === "sInfo") { /* set by priceEg */ }
      else if (n.id === "rCom") { n.setAttribute("placeholder", LANG === "en" ? "berapa harga?\nada warna lain tak?\ndah order, lambat sampai " : COMMENTS[LANG]); }
      else { var y = tr(p); if (y) n.setAttribute("placeholder", y); }
    }
    for (var c = n.firstChild; c; c = c.nextSibling) doNode(c);
  }
  // example price follows the chosen country
  function priceEg() {
    var c = localStorage.getItem("kk-country") || "MY", pr = PRICE_EG[c] || "RM39";
    var w = { en: "e.g. Portable blender 380ml, USB-C, ", ms: "cth. Pengisar mudah alih 380ml, USB-C, ", id: "mis. Blender portabel 380ml, USB-C, ", fil: "hal. Portable blender 380ml, USB-C, ", th: "เช่น เครื่องปั่นพกพา 380ml USB-C ", vi: "vd. Máy xay cầm tay 380ml, USB-C, ", pt: "ex.: Mini liquidificador 380ml, USB-C, " };
    var el = document.getElementById("sInfo"); if (el) el.setAttribute("placeholder", (w[LANG] || w.en) + pr);
  }

  // landing: price + demo video follow the visitor's country
  var LITE = { MY: "RM9.50", ID: "Rp32.000", PH: "₱131", TH: "฿77", VN: "59.000₫", BR: "R$13,10" };
  var C_OF = { ms: "MY", id: "ID", fil: "PH", th: "TH", vi: "VN", pt: "BR", en: "MY" };
  function landing() {
    var c = country() || C_OF[LANG] || "MY";
    var p = document.getElementById("lpPrice"); if (p) { p.textContent = LITE[c] || LITE.MY; var bs = p.parentNode.querySelectorAll("b"); if (bs[1]) bs[1].textContent = "20"; } /* Lite price per country = 20 videos (owner asked 10 Dec, same as /kolabku/ landing) */
    var v = document.getElementById("lpVid");
    if (v && !v.closest(".hide")) {
      var want = "/kolabku/demo/" + c + ".mp4";
      if (v.getAttribute("src") !== want) { v.setAttribute("src", want); try { v.load(); v.play().catch(function () {}); } catch (e) {} }
      if (!v._kk) { v._kk = 1; var tog = function () { v.muted = !v.muted; if (!v.muted) { v.currentTime = 0; v.play().catch(function () {}); } };
        v.addEventListener("click", tog); var s = document.getElementById("lpSnd"); if (s) { s.style.cursor = "pointer"; s.addEventListener("click", tog); } }
    }
  }

  function apply(lang) {
    LANG = lang; build(lang); busy = true;
    try { if (lang !== "en" && IDX[lang] && (!document.getElementById("cv") || !localStorage.getItem("kk-mylang"))) localStorage.setItem("kk-mylang", lang); } catch (e) {}
    document.documentElement.lang = lang === "fil" ? "fil" : lang;
    doNode(document.body); priceEg(); landing(); busy = false;
    var b = document.getElementById("kkLang");
    if (b) { var c = country() || "MY", local = LANG_OF[c]; b.textContent = NAME[LANG] || "BM"; b.title = FULL[LANG] || FULL.ms; b.setAttribute("aria-label", b.title); var ls = document.getElementById("kkLangSheet"); if (ls) markLang(ls); }
  }

  /* language picker sheet (like the mockup): 7 languages, the current one ticked */
  var FULL = { ms: "Bahasa Melayu", en: "English", id: "Bahasa Indonesia", fil: "Filipino", th: "ไทย", vi: "Tiếng Việt", pt: "Português", ta: "தமிழ்" };
  var ORDER = ["ms", "en", "id", "fil", "th", "vi", "pt", "ta"];
  function markLang(box) { [].forEach.call(box.querySelectorAll("[data-l]"), function (o) { var on = o.getAttribute("data-l") === LANG; o.className = "kl" + (on ? " on" : ""); o.setAttribute("aria-checked", on ? "true" : "false"); }); }
  function openLangSheet() {
    var box = document.getElementById("kkLangSheet");
    if (!box) {
      var st = document.createElement("style");
      st.textContent = "#kkLangSheet{position:fixed;inset:0;z-index:60}#kkLangSheet .kbg{position:absolute;inset:0;background:rgba(31,27,36,.35)}" +
        "#kkLangSheet .kcard{position:absolute;left:0;right:0;bottom:0;max-width:560px;margin:0 auto;background:var(--bg,#FAF7F4);border-radius:22px 22px 0 0;padding:16px 16px calc(18px + env(safe-area-inset-bottom));max-height:86vh;overflow-y:auto}" +
        "#kkLangSheet .khd{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}#kkLangSheet .khd b{font-size:19px;color:var(--ink,#1F1B24)}" +
        "#kkLangSheet .kx{width:40px;height:40px;border-radius:12px;background:var(--card,#fff);border:1px solid var(--line,#ECE6E1);display:grid;place-items:center;cursor:pointer;padding:0}" +
        "#kkLangSheet .kx svg{width:22px;height:22px;fill:none;stroke:var(--ink,#1F1B24);stroke-width:2;stroke-linecap:round}" +
        "#kkLangSheet .kl{display:flex;align-items:center;width:100%;text-align:left;background:var(--card,#fff);border:1px solid var(--line,#ECE6E1);border-radius:14px;padding:14px 16px;margin-top:8px;font:500 16px 'Plus Jakarta Sans',system-ui,sans-serif;color:var(--ink,#1F1B24);cursor:pointer}" +
        "#kkLangSheet .kl:after{content:'';margin-left:auto;width:18px;height:18px;border-radius:50%;border:2px solid var(--line,#ECE6E1);box-sizing:border-box;flex:none}" +
        "#kkLangSheet .kl.on{border-color:var(--pink,#E0335F)}#kkLangSheet .kl.on:after{border:6px solid var(--pink,#E0335F)}";
      document.head.appendChild(st);
      box = document.createElement("div"); box.id = "kkLangSheet"; box.className = "hide"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true");
      box.innerHTML = '<div class="kbg" data-kx="1"></div><div class="kcard" role="radiogroup"><div class="khd"><b>App language</b><button type="button" class="kx" data-kx="1" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>' +
        ORDER.map(function (l) { return '<button type="button" role="radio" class="kl" data-l="' + l + '">' + FULL[l] + "</button>"; }).join("") + "</div>";
      document.body.appendChild(box);
      box.addEventListener("click", function (e) {
        var t = e.target.closest ? e.target : e.target.parentNode;
        if (t.closest("[data-kx]")) { box.classList.add("hide"); return; }
        var o = t.closest("[data-l]"); if (!o) return;
        var l = o.getAttribute("data-l"); localStorage.setItem("kk-lang", l); box.classList.add("hide"); apply(l);
      });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") box.classList.add("hide"); });
      doNode(box);
    }
    markLang(box); box.classList.remove("hide");
  }

  function addToggle() {
    if (document.getElementById("kkLang")) return;
    var b = document.createElement("button"); b.id = "kkLang"; b.type = "button";
    b.setAttribute("style", "position:fixed;top:10px;right:10px;z-index:50;background:#1d1a26;color:#fff;border:1px solid #3a3547;border-radius:999px;padding:6px 12px;font:600 13px system-ui;cursor:pointer");
    b.onclick = openLangSheet;
    var hd = document.querySelector("header.top");
    if (hd) { b.style.position = "static"; b.style.marginLeft = "8px"; b.style.flexShrink = "0";
      var w = document.getElementById("who"), box = document.createElement("div");
      box.setAttribute("style", "display:flex;align-items:center;gap:6px;min-width:0;margin-left:auto");
      if (w) { w.style.minWidth = "0"; w.style.overflow = "hidden"; w.style.textOverflow = "ellipsis"; w.style.whiteSpace = "nowrap"; w.style.maxWidth = "45vw"; hd.insertBefore(box, w); box.appendChild(w); } else hd.appendChild(box);
      box.appendChild(b);
    } else document.body.appendChild(b);
  }

  function start() {
    addToggle(); apply(pickLang());
    new MutationObserver(function (ms) {
      if (busy || LANG === "en") return; busy = true;
      ms.forEach(function (m) { m.addedNodes.forEach(doNode); if (m.type === "characterData") doNode(m.target); });
      busy = false;
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
    // follow the country pills: menus switch with the country unless the seller picked a language
    document.addEventListener("click", function (e) {
      var p = e.target.closest && e.target.closest("#cPills .pill"); if (!p) return;
      setTimeout(function () {
        var c = p.getAttribute("data-c"); if (!LANG_OF[c]) return;
        // 8 Dec: inside the app the country pill is the AUDIENCE (voice/slang), not the seller's language,
        // so menus stay in the seller's own language. Only the landing page (no seller language yet) follows the pill.
        if (document.getElementById("cPills") && document.getElementById("cv")) return;
        var saved = localStorage.getItem("kk-lang");
        if (!saved || saved !== "en") { localStorage.removeItem("kk-lang"); apply(LANG_OF[c]); } else apply("en");
      }, 0);
    }, true);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
