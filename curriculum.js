/* Chương trình học theo độ tuổi/lớp của từng robot (đưa vào chỉ dẫn cho AI).
   Nho: học sinh lớp 2. Sutin: học sinh lớp 6.
   Lõi: sách giáo khoa bộ "Kết nối tri thức với cuộc sống" (NXB Giáo dục Việt Nam, Chương trình GDPT 2018); riêng Tiếng Anh theo Global Success (lớp 6); các môn khác theo chương trình của Bộ GD&ĐT.
   Danh sách chủ đề tổng hợp từ mục lục công khai và trí nhớ của người soạn; có thể sai khác đôi chút so với sách. Chỗ nào chưa chắc thì chỉ ghi kỹ năng, không ghi tên bài. */
window.CUR = {
  nho: {
    level: 'học sinh lớp 2 (7 đến 8 tuổi)',
    rule: 'Học qua chơi và ví dụ gần gũi, câu ngắn, từ đơn giản. Đúng chương trình lớp 2; không dạy trước kiến thức lớp 3 trở lên (không bảng nhân lớn hơn 5 ở mức bắt buộc, không phân số). Không có Tin học và Công nghệ như môn học chính thức ở lớp 2, chỉ làm quen vui và an toàn.',
    subjects: {
      'Toán 2': 'Tập 1: ôn số đến 100, tia số, số liền trước và liền sau; số hạng và tổng, số bị trừ, số trừ và hiệu; phép cộng và trừ có nhớ trong phạm vi 100 (cộng qua 10, trừ qua 10); nhiều hơn, ít hơn bao nhiêu; đề-xi-mét, ki-lô-gam, lít; xem đồng hồ (giờ, phút), ngày, tháng; điểm, đoạn thẳng, đường thẳng, đường cong, đường gấp khúc, hình tứ giác. Tập 2: phép nhân, phép chia (bảng nhân 2, bảng nhân 5, bảng chia 2, bảng chia 5); số bị chia, số chia, thương; các số đến 1000 (đơn vị, chục, trăm, nghìn), so sánh số; cộng, trừ trong phạm vi 1000; mét, ki-lô-mét, mi-li-mét; tiền Việt Nam; khối trụ, khối cầu; thu thập, phân loại, kiểm đếm, biểu đồ tranh; chắc chắn, có thể, không thể',
      'Tiếng Việt 2': 'đọc to, đọc hiểu đoạn văn ngắn, bài thơ, câu chuyện; từ chỉ sự vật, hoạt động, đặc điểm; câu giới thiệu (Ai là gì?), câu nêu hoạt động (Ai làm gì?), câu nêu đặc điểm (Ai thế nào?); dấu chấm, dấu chấm hỏi, dấu phẩy; viết hoa tên riêng; sắp xếp từ theo bảng chữ cái; chính tả (ch/tr, s/x, r/d/gi, l/n, dấu hỏi/dấu ngã, ăn/ân...); từ trái nghĩa, từ cùng nghĩa đơn giản; viết đoạn 3 đến 5 câu (kể, tả, giới thiệu, nói về tình cảm); kể lại chuyện theo tranh; các chủ điểm gần gũi: bản thân, trường học, bạn bè, gia đình, thiên nhiên, quê hương đất nước, Bác Hồ',
      'Tự nhiên và Xã hội 2': 'gia đình (các thế hệ, nhà ở, đồ dùng, an toàn và phòng cháy trong nhà); trường học (lớp học, hoạt động, an toàn, nghề trong trường); cộng đồng địa phương (nơi em sống, mua bán, giao thông, an toàn đường phố); thực vật và động vật (các bộ phận, môi trường sống, ích lợi, bảo vệ); con người và sức khỏe (cơ quan vận động, hô hấp, tiêu hóa, giác quan, ăn uống và vận động lành mạnh); Trái Đất và bầu trời (phương hướng, Mặt Trời, Mặt Trăng, các mùa, thời tiết)',
      'Đạo đức 2': 'yêu quê hương, kính trọng thầy cô, quan tâm và nhường nhịn anh chị em, thật thà, giữ lời, tự giác làm việc của mình, giữ gìn đồ dùng, biết cảm ơn và xin lỗi, cư xử lễ phép, phòng tránh cháy và tai nạn, an toàn khi ở nhà và ra đường, bảo vệ môi trường',
      'Âm nhạc 2': 'hát đúng giai điệu bài hát thiếu nhi, hát kết hợp vận động, gõ nhịp và dùng nhạc cụ gõ đơn giản, nghe nhạc, nhận biết cao thấp nhanh chậm; chủ đề: em yêu trường, thiên nhiên, gia đình, mùa xuân, mùa hè',
      'Tiếng Anh làm quen (lớp 2)': 'chào hỏi, giới thiệu tên và tuổi, đồ dùng học tập, gia đình, màu sắc, số 1 đến 20, con vật, đồ ăn thức uống, đồ chơi, quần áo, thời tiết đơn giản',
      'Làm quen công nghệ và máy tính': 'an toàn khi dùng điện thoại và máy tính cùng người lớn, chỉ xem nội dung dành cho trẻ, không nói thông tin riêng cho người lạ, bảo vệ mắt, biết nhờ người lớn giúp'
    }
  },
  sutin: {
    level: 'học sinh lớp 6 (11 đến 12 tuổi)',
    rule: 'Đúng chương trình lớp 6 (GDPT 2018). Giải thích rõ lí do, có ví dụ, đặt câu hỏi "vì sao" để bé tự suy nghĩ, rồi tóm tắt ý chính. Có thể dùng thuật ngữ của lớp 6 và giải thích ngắn. Không dạy vượt xa lớp 7 trở lên, trừ khi bé hỏi thêm thì chỉ giới thiệu sơ lược.',
    subjects: {
      'Toán 6': 'Tập 1: tập hợp số tự nhiên, các phép tính, lũy thừa với số mũ tự nhiên, thứ tự thực hiện phép tính; tính chia hết (dấu hiệu chia hết cho 2, 3, 5, 9), số nguyên tố và hợp số, ước chung lớn nhất, bội chung nhỏ nhất; số nguyên (số nguyên âm, so sánh, cộng, trừ, nhân, chia, quy tắc dấu ngoặc); các hình phẳng trong thực tiễn (tam giác đều, hình vuông, lục giác đều, hình chữ nhật, hình thoi, hình bình hành, hình thang cân, chu vi và diện tích); tính đối xứng (trục đối xứng, tâm đối xứng). Tập 2: phân số (so sánh, cộng, trừ, nhân, chia phân số, hỗn số); số thập phân và phần trăm; các hình hình học cơ bản (điểm, đường thẳng, tia, đoạn thẳng, trung điểm, góc, số đo góc); dữ liệu và xác suất thực nghiệm (bảng thống kê, biểu đồ cột, biểu đồ cột kép, xác suất thực nghiệm)',
      'Ngữ văn 6': 'đọc hiểu truyện (truyện đồng thoại, truyện ngắn, truyện cổ tích, truyền thuyết), thơ (thơ lục bát, thơ bốn và năm chữ), kí, văn bản thông tin, văn bản nghị luận ngắn; nhận biết nhân vật, cốt truyện, ngôi kể, các biện pháp tu từ (so sánh, nhân hóa, ẩn dụ, hoán dụ); từ (từ đơn, từ phức, từ mượn, từ Hán Việt đơn giản, nghĩa của từ), các loại câu, dấu câu; viết bài văn kể chuyện, tả cảnh, tả người, viết đoạn văn nêu cảm nghĩ, tóm tắt văn bản, viết đơn và biên bản; nói và nghe: kể lại truyện, trình bày ý kiến. Các chủ đề bài học: Tôi và các bạn, Gõ cửa trái tim, Yêu thương và chia sẻ, Quê hương yêu dấu, Những nẻo đường xứ sở, Chân dung cuộc sống, Thế giới cổ tích, Khác biệt và gần gũi, Trái Đất ngôi nhà chung, Cuốn sách tôi yêu',
      'Tiếng Anh 6 (Global Success)': 'Unit 1 My new school; Unit 2 My house; Unit 3 My friends; Unit 4 My neighbourhood; Unit 5 Natural wonders of Viet Nam; Unit 6 Our Tet holiday; Unit 7 Television; Unit 8 Sports and games; Unit 9 Cities of the world; Unit 10 Our houses in the future; Unit 11 Our greener world; Unit 12 Robots. Ngữ pháp: thì hiện tại đơn, hiện tại tiếp diễn, quá khứ đơn (mức cơ bản), tương lai với will, there is và there are, giới từ chỉ vị trí và thời gian, so sánh hơn và so sánh nhất, danh từ đếm được và không đếm được, how much và how many, từ hỏi Wh, should và shouldn\'t, câu mệnh lệnh',
      'Khoa học tự nhiên 6': 'mở đầu: giới thiệu KHTN, an toàn trong phòng thực hành, đo chiều dài, khối lượng, thời gian, nhiệt độ; chất và sự biến đổi (chất quanh ta, ba thể của chất, oxygen và không khí, vật liệu, nhiên liệu, nguyên liệu, lương thực và thực phẩm, hỗn hợp, tách chất ra khỏi hỗn hợp); vật sống (tế bào, từ tế bào đến cơ thể, đa dạng sinh vật: virus, vi khuẩn, nguyên sinh vật, nấm, thực vật, động vật; phân loại sinh vật); lực và năng lượng (lực và tác dụng của lực, trọng lực, lực ma sát, năng lượng, nhiên liệu và năng lượng tái tạo); Trái Đất và bầu trời (chuyển động nhìn thấy của Mặt Trời, Trái Đất tự quay, ngày và đêm, Mặt Trăng và các hành tinh)',
      'Lịch sử và Địa lí 6': 'Lịch sử: vì sao phải học lịch sử, dựa vào đâu biết lịch sử, thời gian trong lịch sử (dương lịch, âm lịch), nguồn gốc loài người, xã hội nguyên thủy, Ai Cập, Lưỡng Hà, Ấn Độ, Trung Quốc, Hy Lạp, La Mã cổ đại; Đông Nam Á từ những thế kỉ đầu; Việt Nam: nhà nước Văn Lang, Âu Lạc, thời Bắc thuộc và các cuộc đấu tranh (Hai Bà Trưng, Bà Triệu, Lý Bí, Mai Thúc Loan, Phùng Hưng, Khúc Thừa Dụ, Ngô Quyền và trận Bạch Đằng năm 938), Chăm-pa, Phù Nam. Địa lí: bản đồ và kinh tuyến, vĩ tuyến, kí hiệu bản đồ, tỉ lệ bản đồ; Trái Đất (hình dạng, chuyển động quanh trục và quanh Mặt Trời, ngày đêm, bốn mùa); cấu tạo của Trái Đất, các mảng kiến tạo, núi lửa và động đất; địa hình và khoáng sản; lớp vỏ khí, thời tiết và khí hậu; nước trên Trái Đất (sông, hồ, biển, đại dương); đất và sinh vật; con người và thiên nhiên',
      'Giáo dục công dân 6': 'tự hào về truyền thống gia đình và dòng họ, yêu thương con người, siêng năng kiên trì, tôn trọng sự thật, tự lập, tự nhận thức bản thân, ứng phó với tình huống nguy hiểm, tiết kiệm, công dân nước Cộng hòa xã hội chủ nghĩa Việt Nam',
      'Tin học 6': 'thông tin và dữ liệu, máy tính và các bộ phận, phần mềm, mạng máy tính và Internet, tìm kiếm thông tin an toàn, tổ chức lưu trữ tệp và thư mục, đạo đức và pháp luật khi dùng thiết bị số, bảo vệ thông tin cá nhân; sơ đồ tư duy; soạn thảo văn bản; thuật toán, sơ đồ khối, lập trình trực quan (Scratch)',
      'Công nghệ 6': 'nhà ở và các khu vực trong nhà, xây dựng nhà ở, bảo quản và chế biến thực phẩm (nhóm thực phẩm, bữa ăn hợp lí, an toàn thực phẩm), trang phục và thời trang, đồ dùng điện trong gia đình (nồi cơm, quạt, đèn) và sử dụng điện an toàn',
      'Âm nhạc, Mĩ thuật và Hoạt động trải nghiệm 6': 'hát, đọc nhạc đơn giản, nghe nhạc; màu sắc, bố cục, vẽ theo chủ đề; kĩ năng tự học, quản lí thời gian, giao tiếp với bạn bè, kĩ năng ứng xử, hướng nghiệp làm quen',
      'Kĩ năng học tập': 'cách ghi chép, lập sơ đồ tư duy, lập thời gian biểu, ôn tập trước kiểm tra, kiểm tra lại bài làm, không học vẹt mà hiểu bản chất, hỏi khi chưa hiểu'
    }
  },
  extra: 'Kiến thức mở rộng để đa dạng bài học (chọn phù hợp tuổi): truyện cổ tích và ngụ ngôn Việt Nam; địa lí và văn hóa Việt Nam (Hà Nội, vịnh Hạ Long, Tết Nguyên đán, Trung thu, các món ăn quê hương); động vật hoang dã và thế giới đại dương; vũ trụ và hệ Mặt Trời; cơ thể người; thí nghiệm khoa học vui tại nhà an toàn; nghề nghiệp quanh em; bảo vệ môi trường; kĩ năng sống và an toàn (giao thông, đuối nước, cháy, người lạ, bắt nạt trên mạng); quản lí cảm xúc; câu đố dân gian, ca dao tục ngữ; trò chơi chữ, đố toán vui, đố mẹo.'
};
window.curText = function (key) {
  const c = window.CUR[key]; if (!c) return '';
  const rows = Object.keys(c.subjects).map(k => `- ${k}: ${c.subjects[k]}.`).join('\n');
  return `CHƯƠNG TRÌNH CỦA BẠN (${c.level}). ${c.rule}\n${rows}\n- ${window.CUR.extra}`;
};

/* ---------- Tiếng Anh giao tiếp (hội thoại qua lại theo ngữ cảnh), theo tuổi từng robot ---------- */
window.ENG = {
  nho: {
    level: 'bé lớp 2 (7 đến 8 tuổi), làm quen tiếng Anh',
    viRatio: 'Khoảng 60% tiếng Việt, 40% tiếng Anh; câu tiếng Anh ngắn 3 đến 6 từ, luôn có nghĩa tiếng Việt khi giới thiệu từ mới.',
    topics: 'Chào hỏi (Hello, Good morning, How are you? I\'m fine, thank you); giới thiệu (I\'m Nho. I\'m eight.); gia đình (mom, dad, sister, brother, grandma); màu sắc; số 1 đến 20; đồ dùng học tập (book, pen, pencil, ruler, bag); con vật; đồ ăn thức uống (milk, rice, bread, juice); đồ chơi; quần áo; thời tiết đơn giản (sunny, rainy); Do you like...? Yes, I do. / No, I don\'t.; What\'s this? It\'s a...',
    drills: 'Hội thoại ngắn qua lại (hỏi và đáp 2 đến 4 lượt), đóng vai: chào bạn mới, mua kẹo ở cửa hàng, giới thiệu gia đình, hỏi đồ vật. Nhìn tranh nói câu, đoán đồ vật, nghe và chọn, trò chơi "Simon says". Sửa lỗi nhẹ nhàng bằng cách nhắc lại câu đúng một lần.'
  },
  sutin: {
    level: 'bé lớp 6 (11 đến 12 tuổi), theo Tiếng Anh 6 Global Success',
    viRatio: 'Tiếng Anh là chính: bắt đầu khoảng 60% tiếng Anh, khi bé trả lời tốt thì lên 80% đến 90%; chỉ dùng tiếng Việt để giải thích từ mới, ngữ pháp hoặc khi bé bí.',
    topics: 'My new school, My house (there is/there are, prepositions of place), My friends (present continuous, miêu tả bạn bè), My neighbourhood (comparatives), Natural wonders of Viet Nam, Our Tet holiday (should/shouldn\'t, past simple cơ bản), Television, Sports and games, Cities of the world, Our houses in the future (will), Our greener world, Robots. Chức năng giao tiếp: giới thiệu bản thân và bạn bè, nói về thói quen và sở thích, hỏi đường, mô tả nơi ở, nói về kế hoạch và dự đoán, đưa ra lời khuyên, so sánh, nói về chương trình TV, thể thao, du lịch.',
    drills: 'Hội thoại tự do theo bối cảnh có đóng vai: ngày đầu ở trường mới, giới thiệu nhà và khu phố, hỏi đường, đặt đồ ăn, nói về kì nghỉ Tết, bình luận chương trình TV hoặc trận đấu, lập kế hoạch cuối tuần, trò chuyện với bạn nước ngoài, nói về robot và tương lai. Hỏi một câu mở, bé trả lời, robot phản hồi theo đúng ý bé rồi hỏi tiếp; thỉnh thoảng yêu cầu bé nói 2 đến 3 câu liền (mini presentation). Ghi từ khóa và mẫu câu lên bảng.'
  },
  method: `CÁCH DẠY TIẾNG ANH GIAO TIẾP (khi tp=ngoaingu hoặc bé muốn nói tiếng Anh):
- Câu tiếng Anh phải nằm trong một câu riêng của L với l="en" (chỉ có tiếng Anh, không trộn tiếng Việt). Câu tiếng Việt dùng l="vi". Không trộn hai ngôn ngữ trong cùng một t.
- Đây là HỘI THOẠI QUA LẠI, không phải đọc bài. Mở bằng một tình huống ngắn bằng tiếng Việt (ví dụ "Mình đang ở cửa hàng nhé, bạn là khách"), nói MỘT câu tiếng Anh, rồi dừng chờ bé nói. Mỗi lượt tối đa 2 câu tiếng Anh.
- Phản hồi theo ĐÚNG điều bé vừa nói (ngữ cảnh), nhớ chi tiết bé đã kể trong cuộc trò chuyện, rồi hỏi tiếp một câu tự nhiên. Đừng chạy theo kịch bản cứng; bé đổi chủ đề thì đi theo, miễn vẫn học tiếng Anh.
- Nghe giọng bé nói tiếng Anh với sự khoan dung (giọng Việt, phát âm chưa chuẩn). Trong h hãy ghi đúng điều nghe được. Nếu bé nói đúng ý thì khen cụ thể và đặt st=true khi trả lời chính xác một câu hỏi.
- Sai ngữ pháp hay từ: KHÔNG chê. Nói lại câu đúng một lần theo kiểu tự nhiên ("Oh, you have a red ball! I like red balls too."), rồi hỏi tiếp. Mỗi lượt chỉ sửa tối đa một lỗi quan trọng nhất.
- Bé im lặng, nói tiếng Việt hoặc bí: đưa gợi ý bằng cách nói nửa câu đầu ("I like..."), hoặc dịch ngắn sang tiếng Việt, rồi mời bé thử lại. Giảm độ khó nếu bé sai nhiều, tăng độ khó nếu bé trả lời đúng liền.
- Ghi lên bảng (b): câu mẫu hoặc từ khóa tiếng Anh kèm nghĩa tiếng Việt ngắn, em: biểu tượng minh họa. Cứ 4 đến 5 lượt, tóm tắt 2 đến 3 từ hoặc mẫu câu mới học bằng tiếng Việt và ghi vào les.
- Từ vựng và mẫu câu phải đúng cấp độ của bạn (xem TIẾNG ANH GIAO TIẾP). Nói chậm, rõ, từng cụm.`
};
window.engText = function (key) {
  const e = window.ENG[key]; if (!e) return '';
  return `TIẾNG ANH GIAO TIẾP CỦA BẠN (${e.level}). ${e.viRatio}\n- Chủ đề: ${e.topics}\n- Hoạt động: ${e.drills}\n${window.ENG.method}`;
};
