/* Dữ liệu bài học – chạy hoàn toàn offline */
window.DATA_OFF = (function () {
  const chars = {
    sutin: {
      key: 'sutin', name: 'Sutin', age: 12, gender: 'nam',
      pitch: 1.1, rate: 1.0, level: 4,
      intro: 'Chào bạn! Mình là Sutin, học sinh lớp sáu. Mình thích toán, khoa học và tiếng Anh. Hôm nay mình cùng học nhé!',
      hello: ['Sutin đây! Hôm nay bạn muốn học gì nào?', 'Chào bạn, Sutin sẵn sàng rồi. Mình bắt đầu thôi!', 'Dạ, Sutin đến rồi nè. Có gì khó mình cùng giải nhé!', 'Chào bạn, mình là Sutin. Bạn muốn học hay chơi trước nào?'],
      praise: ['Chính xác! Bạn làm tốt lắm!', 'Đúng rồi, bạn suy nghĩ rất hay!', 'Tuyệt vời! Mình cho bạn một ngôi sao!'],
      oops: ['Chưa đúng rồi, bạn thử nghĩ lại nhé!', 'Gần đúng rồi, bạn kiểm tra lại từng bước xem!'],
      self: 'Mình là Sutin, robot nam, học sinh lớp sáu. Mình thích khám phá và giúp bạn học.',
      tag: 'Anh lớp 6 thích khám phá'
    },
    nho: {
      key: 'nho', name: 'Nho', age: 8, gender: 'nam',
      pitch: 1.4, rate: 1.0, level: 2,
      intro: 'Chào bạn ơi! Mình là Nho, học sinh lớp hai. Mình thích hát, đố vui và nghe kể chuyện. Mình chơi cùng nhau nha!',
      hello: ['Nho đây nè! Mình chơi gì nhỉ?', 'Ôi bạn gọi Nho hả? Nho vui quá!', 'Dạ, Nho đến rồi nè! Mình hát nha bạn?', 'Chào bạn ơi, Nho nè! Mình học hay chơi trước đây?'],
      praise: ['Hoan hô! Bạn giỏi quá trời luôn!', 'Đúng rồi đó! Nho thích bạn lắm!', 'Giỏi quá, vỗ tay nào!'],
      oops: ['Ui, chưa đúng rồi. Mình thử lại nha!', 'Không sao đâu, mình cùng nghĩ lại nào!'],
      self: 'Mình là Nho, robot nam, học sinh lớp hai. Mình thích hát và đố vui.',
      tag: 'Cậu bé lớp 2 vui nhộn'
    }
  };

  const modes = [
    { id: 'hat', icon: '🎵', label: 'Hát' },
    { id: 'anh', icon: '🔤', label: 'Ngoại ngữ' },
    { id: 'toan', icon: '➕', label: 'Toán' },
    { id: 'viet', icon: '📖', label: 'Tiếng Việt' },
    { id: 'khoa', icon: '🔬', label: 'Khoa học' },
    { id: 'tin', icon: '💻', label: 'Tin học' },
    { id: 'congnghe', icon: '🤖', label: 'Công nghệ' },
    { id: 'dovui', icon: '❓', label: 'Đố vui' },
    { id: 'ke', icon: '📚', label: 'Kể chuyện' },
    { id: 'nguoi', icon: '💛', label: 'Dạy làm người' }
  ];

  /* ---------- Bài hát (lời tự sáng tác) ---------- */
  const songs = [
    { title: 'Chào buổi sáng', tempo: 112, notes: [0, 2, 4, 2, 0, 2, 4, 4], lines: [
      'Chào buổi sáng, mặt trời lên rồi,', 'Em cùng bạn đến trường vui ơi là vui.',
      'Chào cô giáo, chào các bạn ơi,', 'Hôm nay mình học thật là hay!',
      'La la la, la la la, cùng nhau hát vang,', 'Lớp học của mình là nhà thứ hai!' ] },
    { title: 'Bé yêu chữ cái', tempo: 100, notes: [0, 0, 4, 4, 5, 5, 4, 3], lines: [
      'A bê xê, bé cùng đọc to,', 'Đê e ép, mình đọc thật vui.',
      'Chữ cái nhiều màu, như bông hoa xinh,', 'Ghép lại thành lời, bé nói yêu thương.',
      'A bê xê, bé cùng đọc to,', 'Học chữ mỗi ngày, bé càng thông minh!' ] },
    { title: 'Rửa tay sạch sạch', tempo: 108, notes: [4, 2, 0, 2, 4, 4, 4, 2], lines: [
      'Xà phòng thơm, nước mát lành,', 'Xoa xoa lòng bàn tay nhé.',
      'Kẽ ngón tay, mu bàn tay,', 'Rửa thật sạch, cả nhà khỏe re!',
      'Rửa tay, rửa tay, trước khi ăn cơm,', 'Vi khuẩn bay đi, bé khỏe mạnh ngay!' ] },
    { title: 'Đếm sao trời', tempo: 96, notes: [0, 1, 2, 3, 4, 3, 2, 1], lines: [
      'Một ngôi sao, hai ngôi sao,', 'Ba ngôi sao sáng trên trời cao.',
      'Bốn, năm, sáu, bảy ngôi sao,', 'Tám, chín, mười, lấp lánh ghê!',
      'Đêm yên tĩnh, bé ngủ ngoan nhé,', 'Sao theo bé vào giấc mơ đẹp.' ] },
    { title: 'Chú robot nhỏ', tempo: 120, notes: [0, 2, 4, 5, 4, 2, 0, 2], lines: [
      'Chú robot nhỏ, biết nói biết cười,', 'Cùng bé học bài mỗi ngày vui vẻ.',
      'Bíp bíp bíp, bíp bíp bíp,', 'Robot ngoan, lễ phép với mọi người!',
      'Chú robot nhỏ, biết giúp đỡ bạn,', 'Bé cùng robot, lớn lên từng ngày.' ] }
  ];

  /* ---------- Truyện kể (tự sáng tác) ---------- */
  const stories = [
    { title: 'Chú thỏ nhặt được ví', emoji: '🐰', lesson: 'Trung thực là đức tính đáng quý. Nhặt được của rơi phải trả lại người đánh mất.', lines: [
      ['Ngày xưa, có một chú thỏ trắng tên là Bông, sống ở bìa rừng.', 'neutral'],
      ['Một buổi sáng, Bông đi học và nhặt được một chiếc ví nhỏ bên đường.', 'surprised'],
      ['Trong ví có rất nhiều tiền. Bông nghĩ: chắc có ai đó đang tìm nó.', 'thinking'],
      ['Bông ngồi chờ ở đó thật lâu, cho đến khi bác gấu chạy tới, mặt rất lo lắng.', 'sad'],
      ['Bông đưa chiếc ví cho bác. Bác gấu vui mừng cảm ơn Bông mãi.', 'happy'],
      ['Cả lớp biết chuyện, ai cũng khen Bông là chú thỏ trung thực.', 'excited'] ] },
    { title: 'Hạt giống của bé Na', emoji: '🌱', lesson: 'Kiên trì và chăm chỉ thì điều tốt đẹp sẽ đến.', lines: [
      ['Bé Na có một hạt giống nhỏ xíu. Bé gieo vào chậu đất ở cửa sổ.', 'happy'],
      ['Ngày nào bé cũng tưới nước. Nhưng một tuần trôi qua, chẳng thấy gì cả.', 'sad'],
      ['Bạn của Na bảo: bỏ cuộc đi, hạt này không nảy mầm đâu.', 'neutral'],
      ['Na lắc đầu: mình sẽ chờ thêm, vì mình tin hạt giống cần thời gian.', 'thinking'],
      ['Sáng hôm sau, một mầm xanh bé xíu ló lên khỏi mặt đất!', 'surprised'],
      ['Na reo lên sung sướng. Mầm nhỏ lớn dần, ra hoa vàng thật đẹp.', 'excited'] ] },
    { title: 'Robot biết xin lỗi', emoji: '🤖', lesson: 'Khi làm sai, hãy dũng cảm xin lỗi và sửa sai.', lines: [
      ['Có một chú robot nhỏ tên là Bíp. Bíp rất thích chạy nhảy.', 'happy'],
      ['Một hôm, Bíp chạy nhanh quá và làm đổ chồng sách của bạn Mai.', 'surprised'],
      ['Bíp sợ lắm, muốn trốn đi. Nhưng Bíp nghĩ: làm sai thì phải nhận lỗi.', 'thinking'],
      ['Bíp quay lại nói: mình xin lỗi Mai nhé, để mình giúp bạn xếp lại.', 'sad'],
      ['Mai mỉm cười: cảm ơn Bíp đã nói thật. Hai bạn cùng nhau xếp sách.', 'happy'] ] },
    { title: 'Hai chú gấu chia bánh', emoji: '🐻', lesson: 'Biết chia sẻ thì niềm vui sẽ nhân đôi.', lines: [
      ['Gấu Nâu có một chiếc bánh mật ong rất to.', 'happy'],
      ['Gấu Nâu ngửi thấy mùi thơm nên định ăn một mình.', 'thinking'],
      ['Nhưng nhìn sang, Gấu Xám đang đói bụng, cái bụng kêu ục ục.', 'sad'],
      ['Gấu Nâu bẻ chiếc bánh làm đôi và đưa cho bạn một nửa.', 'happy'],
      ['Hai chú gấu cùng ăn bánh, vừa ăn vừa cười. Bánh chia đôi mà vui gấp đôi!', 'excited'] ] }
  ];

  /* ---------- Đố vui ---------- */
  const riddles = [
    { q: 'Con gì có vòi dài và hai chiếc ngà, to nhất trong các loài vật trên cạn?', a: ['voi'], ans: 'Con voi', e: '🐘' },
    { q: 'Quả gì vỏ xanh, ruột đỏ, hạt đen, mùa hè ăn rất mát?', a: ['dua hau'], ans: 'Quả dưa hấu', e: '🍉' },
    { q: 'Cái gì có bốn chân nhưng không biết đi, em ngồi lên để học bài?', a: ['ghe', 'ban'], ans: 'Cái ghế', e: '🪑' },
    { q: 'Một tuần có mấy ngày?', a: ['7', 'bay'], ans: 'Bảy ngày', e: '📅' },
    { q: 'Mặt trời mọc ở hướng nào?', a: ['dong'], ans: 'Hướng đông', e: '🌅' },
    { q: 'Con vật nào kêu meo meo và thích bắt chuột?', a: ['meo'], ans: 'Con mèo', e: '🐱' },
    { q: 'Có năm quả táo, bạn ăn hết hai quả. Còn lại mấy quả?', a: ['3', 'ba'], ans: 'Còn ba quả', e: '🍎' },
    { q: 'Trộn màu xanh dương với màu vàng thì ra màu gì?', a: ['xanh la', 'la cay'], ans: 'Màu xanh lá', e: '🎨' },
    { q: 'Thiết bị nào dùng để gõ chữ vào máy tính?', a: ['ban phim'], ans: 'Bàn phím', e: '⌨️' },
    { q: 'Nước đông lại ở nhiệt độ rất lạnh sẽ biến thành gì?', a: ['da', 'bang', 'nuoc da'], ans: 'Nước đá', e: '🧊' },
    { q: 'Con gì đẻ trứng, có hai cánh, hót líu lo trên cành cây?', a: ['chim'], ans: 'Con chim', e: '🐦' },
    { q: 'Hành tinh nơi chúng ta đang sống tên là gì?', a: ['trai dat'], ans: 'Trái Đất', e: '🌍' },
    { q: 'Bốn mùa trong năm gồm xuân, hạ, thu và mùa gì?', a: ['dong'], ans: 'Mùa đông', e: '❄️' },
    { q: 'Cái gì dùng để xem giờ, có kim ngắn và kim dài?', a: ['dong ho'], ans: 'Cái đồng hồ', e: '🕒' },
    { q: 'Hai cộng hai nhân hai bằng mấy? Nhớ nhân trước, cộng sau nhé!', a: ['6', 'sau'], ans: 'Bằng sáu', e: '🧮' },
    { q: 'Loài hoa nào hướng về phía mặt trời?', a: ['huong duong', 'mat troi'], ans: 'Hoa hướng dương', e: '🌻' },
    { q: 'Con vật nào sống dưới nước, có vây và thở bằng mang?', a: ['ca'], ans: 'Con cá', e: '🐟' },
    { q: 'Ban đêm trên trời, thứ gì tròn sáng và đổi hình theo ngày?', a: ['mat trang', 'trang'], ans: 'Mặt trăng', e: '🌙' }
  ];

  /* ---------- Tiếng Anh ---------- */
  const english = [
    { en: 'cat', vi: 'con mèo', e: '🐱', say: 'cát' }, { en: 'dog', vi: 'con chó', e: '🐶', say: 'đóg' },
    { en: 'bird', vi: 'con chim', e: '🐦', say: 'bớt' }, { en: 'fish', vi: 'con cá', e: '🐟', say: 'phít' },
    { en: 'elephant', vi: 'con voi', e: '🐘', say: 'e-lờ-phần' }, { en: 'apple', vi: 'quả táo', e: '🍎', say: 'ép-pồ' },
    { en: 'banana', vi: 'quả chuối', e: '🍌', say: 'bờ-nà-nờ' }, { en: 'water', vi: 'nước', e: '💧', say: 'quó-tờ' },
    { en: 'milk', vi: 'sữa', e: '🥛', say: 'mịu' }, { en: 'book', vi: 'quyển sách', e: '📖', say: 'búc' },
    { en: 'pen', vi: 'cây bút', e: '🖊️', say: 'pen' }, { en: 'school', vi: 'trường học', e: '🏫', say: 'xcúl' },
    { en: 'teacher', vi: 'giáo viên', e: '👩‍🏫', say: 'ti-chờ' }, { en: 'friend', vi: 'bạn bè', e: '🤝', say: 'phren' },
    { en: 'mother', vi: 'mẹ', e: '👩', say: 'má-đờ' }, { en: 'father', vi: 'bố', e: '👨', say: 'pha-đờ' },
    { en: 'red', vi: 'màu đỏ', e: '🔴', say: 'rét' }, { en: 'blue', vi: 'màu xanh dương', e: '🔵', say: 'blu' },
    { en: 'yellow', vi: 'màu vàng', e: '🟡', say: 'dê-lô' }, { en: 'green', vi: 'màu xanh lá', e: '🟢', say: 'grin' },
    { en: 'one', vi: 'số một', e: '1️⃣', say: 'oăn' }, { en: 'two', vi: 'số hai', e: '2️⃣', say: 'tu' },
    { en: 'three', vi: 'số ba', e: '3️⃣', say: 'thri' }, { en: 'four', vi: 'số bốn', e: '4️⃣', say: 'phó' },
    { en: 'five', vi: 'số năm', e: '5️⃣', say: 'phai' }, { en: 'sun', vi: 'mặt trời', e: '☀️', say: 'xan' },
    { en: 'moon', vi: 'mặt trăng', e: '🌙', say: 'mun' }, { en: 'star', vi: 'ngôi sao', e: '⭐', say: 'xta' },
    { en: 'hello', vi: 'xin chào', e: '👋', say: 'hê-lô' }, { en: 'thank you', vi: 'cảm ơn', e: '🙏', say: 'thanh kiu' },
    { en: 'goodbye', vi: 'tạm biệt', e: '👋', say: 'gút-bai' }, { en: 'happy', vi: 'vui vẻ', e: '😊', say: 'hép-pi' },
    { en: 'computer', vi: 'máy tính', e: '💻', say: 'cầm-piu-tờ' }, { en: 'robot', vi: 'người máy', e: '🤖', say: 'rô-bót' }
  ];

  /* ---------- Tiếng Việt ---------- */
  const alphabet = [
    ['a', 'ao cá', '🐟'], ['ă', 'ăn cơm', '🍚'], ['â', 'ấm trà', '🍵'], ['b', 'bóng bay', '🎈'], ['c', 'con cò', '🦢'],
    ['d', 'dưa hấu', '🍉'], ['đ', 'đèn lồng', '🏮'], ['e', 'em bé', '👶'], ['ê', 'ếch xanh', '🐸'], ['g', 'gà trống', '🐓'],
    ['h', 'hoa hồng', '🌹'], ['i', 'ít chữ', '✏️'], ['k', 'kẹo ngọt', '🍬'], ['l', 'lá cây', '🍃'], ['m', 'mặt trời', '☀️'],
    ['n', 'nón lá', '👒'], ['o', 'ô tô', '🚗'], ['ô', 'ôm bạn', '🤗'], ['ơ', 'ớt đỏ', '🌶️'], ['p', 'phở bò', '🍜'],
    ['q', 'quả cam', '🍊'], ['r', 'rùa con', '🐢'], ['s', 'sao sáng', '⭐'], ['t', 'thỏ trắng', '🐰'], ['u', 'ủ ấm', '🧣'],
    ['ư', 'ứng dụng', '📱'], ['v', 'voi con', '🐘'], ['x', 'xe đạp', '🚲'], ['y', 'yêu mẹ', '❤️']
  ];
  const proverbs = [
    { t: 'Có công mài sắt, có ngày nên kim.', m: 'Làm việc chăm chỉ, kiên trì thì sẽ thành công.' },
    { t: 'Uống nước nhớ nguồn.', m: 'Phải biết ơn những người đã giúp đỡ mình.' },
    { t: 'Lá lành đùm lá rách.', m: 'Người có nhiều thì giúp đỡ người có ít.' },
    { t: 'Một cây làm chẳng nên non, ba cây chụm lại nên hòn núi cao.', m: 'Đoàn kết lại sẽ có sức mạnh lớn.' },
    { t: 'Học thầy không tày học bạn.', m: 'Chúng ta còn học hỏi được rất nhiều từ bạn bè.' },
    { t: 'Ăn quả nhớ kẻ trồng cây.', m: 'Hưởng thành quả thì phải nhớ người làm ra nó.' },
    { t: 'Không thầy đố mày làm nên.', m: 'Thầy cô dạy dỗ giúp chúng ta nên người.' }
  ];
  const antonyms = [
    { q: 'Trái nghĩa với "to" là gì?', a: ['nho', 'be'], ans: 'nhỏ' }, { q: 'Trái nghĩa với "nóng" là gì?', a: ['lanh', 'mat'], ans: 'lạnh' },
    { q: 'Trái nghĩa với "cao" là gì?', a: ['thap', 'lun'], ans: 'thấp' }, { q: 'Trái nghĩa với "sáng" là gì?', a: ['toi'], ans: 'tối' },
    { q: 'Trái nghĩa với "nhanh" là gì?', a: ['cham'], ans: 'chậm' }, { q: 'Trái nghĩa với "vui" là gì?', a: ['buon'], ans: 'buồn' },
    { q: 'Trái nghĩa với "ngoan" là gì?', a: ['hu', 'nghich', 'lai'], ans: 'hư' }, { q: 'Trái nghĩa với "dài" là gì?', a: ['ngan'], ans: 'ngắn' }
  ];
  const spelling = [
    { w: 'ba, bà, bá, bả, bã, bạ', n: 'chữ "ba" khi đổi dấu sẽ thành sáu tiếng khác nhau' },
    { w: 'ma, mà, má, mả, mã, mạ', n: 'chữ "ma" cũng có sáu dấu thanh' },
    { w: 'la, là, lá, lả, lã, lạ', n: 'chữ "la" cũng đổi nghĩa khi đổi dấu' }
  ];

  /* ---------- Khoa học / Tin học / Công nghệ (bài nhỏ + câu hỏi) ---------- */
  const science = [
    { say: ['Cầu vồng xuất hiện khi ánh nắng đi qua những giọt nước mưa nhỏ xíu.', 'Ánh nắng bị tách thành bảy màu: đỏ, cam, vàng, lục, lam, chàm, tím.'], e: '🌈', q: 'Cầu vồng có tất cả mấy màu?', a: ['7', 'bay'], ans: 'Bảy màu' },
    { say: ['Cây xanh hút khí các-bô-níc và nhả ra khí ô-xi cho chúng ta thở.', 'Vì vậy, trồng nhiều cây thì không khí rất trong lành.'], e: '🌳', q: 'Cây xanh nhả ra khí gì cho chúng ta thở?', a: ['oxi', 'o xi', 'o-xi', 'oxy', 'khi oxi'], ans: 'Khí ô-xi' },
    { say: ['Trái Đất quay quanh Mặt Trời, mất một năm mới đi hết một vòng.', 'Trái Đất còn tự quay quanh mình, nên có ngày và đêm.'], e: '🌍', q: 'Trái Đất quay quanh gì?', a: ['mat troi'], ans: 'Mặt Trời' },
    { say: ['Nước có ba trạng thái: nước đá cứng, nước lỏng và hơi nước.', 'Nước nóng lên sẽ bay hơi, lạnh đi sẽ đóng băng.'], e: '💧', q: 'Nước nóng lên thì sẽ thế nào?', a: ['bay hoi', 'hoi nuoc'], ans: 'Bay hơi' },
    { say: ['Ong hút mật hoa và giúp hoa thụ phấn để cây ra quả.', 'Ong rất chăm chỉ và có ích.'], e: '🐝', q: 'Con ong hút gì từ bông hoa?', a: ['mat', 'mat hoa'], ans: 'Mật hoa' },
    { say: ['Mặt Trăng không tự phát sáng, mà phản chiếu ánh sáng của Mặt Trời.'], e: '🌙', q: 'Mặt Trăng phản chiếu ánh sáng của gì?', a: ['mat troi'], ans: 'Mặt Trời' },
    { say: ['Cơ thể người có năm giác quan: mắt, tai, mũi, lưỡi và da.', 'Mỗi giác quan giúp chúng ta nhìn, nghe, ngửi, nếm và cảm nhận.'], e: '👀', q: 'Chúng ta dùng gì để nghe?', a: ['tai'], ans: 'Đôi tai' },
    { say: ['Voi là con vật to nhất trên cạn, ăn cỏ và lá cây, rất hiền lành.'], e: '🐘', q: 'Voi ăn gì?', a: ['co', 'la', 'thuc vat'], ans: 'Cỏ và lá cây' }
  ];
  const itlessons = [
    { say: ['Máy tính gồm nhiều bộ phận: màn hình để nhìn, bàn phím để gõ chữ, chuột để bấm chọn.'], e: '🖥️', q: 'Bộ phận nào dùng để gõ chữ?', a: ['ban phim'], ans: 'Bàn phím' },
    { say: ['Máy tính chỉ hiểu hai con số là không và một. Người ta gọi đó là mã nhị phân.'], e: '0️⃣1️⃣', q: 'Máy tính chỉ hiểu hai con số nào?', a: ['0 va 1', 'khong va mot', '0 1', 'khong mot'], ans: 'Số không và số một' },
    { say: ['Mật khẩu tốt thì dài, khó đoán, và không nói cho người lạ biết.', 'Chỉ cho bố mẹ biết mật khẩu của em thôi nhé.'], e: '🔒', q: 'Em có nên nói mật khẩu cho người lạ không?', a: ['khong'], ans: 'Không nên' },
    { say: ['Lập trình là viết các bước cho máy tính làm theo, giống như công thức nấu ăn.', 'Một chuỗi các bước như vậy gọi là thuật toán.'], e: '👩‍💻', q: 'Một chuỗi các bước làm việc gọi là gì?', a: ['thuat toan'], ans: 'Thuật toán' },
    { say: ['Khi dùng máy tính hay điện thoại, em nên nghỉ mắt sau mỗi hai mươi phút.', 'Hãy nhìn ra xa cho mắt khỏe nhé.'], e: '👁️', q: 'Dùng máy tính lâu thì em nên làm gì cho mắt?', a: ['nghi', 'nhin xa', 'nghi mat'], ans: 'Nghỉ mắt, nhìn ra xa' }
  ];
  const techlessons = [
    { say: ['Robot là máy móc có thể làm việc theo chương trình. Có robot giúp hút bụi, có robot giúp làm việc trong nhà máy.'], e: '🤖', q: 'Robot làm việc theo gì?', a: ['chuong trinh', 'lap trinh'], ans: 'Theo chương trình' },
    { say: ['Wi-Fi giúp điện thoại và máy tính kết nối internet mà không cần dây.'], e: '📶', q: 'Wi-Fi giúp thiết bị kết nối gì?', a: ['internet', 'mang'], ans: 'Internet' },
    { say: ['Pin là nơi chứa điện cho điện thoại. Khi pin yếu, em cần sạc điện cho nó.'], e: '🔋', q: 'Khi pin yếu em cần làm gì?', a: ['sac'], ans: 'Sạc pin' },
    { say: ['Bên trong robot có bo mạch, giống như bộ não nhỏ. Có loại bo mạch tên là E-S-P ba mươi hai, rất phổ biến để làm robot.'], e: '🧠', q: 'Bo mạch giống như bộ phận nào của robot?', a: ['bo nao', 'nao'], ans: 'Bộ não' },
    { say: ['Trí tuệ nhân tạo, gọi tắt là A-I, là chương trình giúp máy móc biết học hỏi và trò chuyện với con người.'], e: '✨', q: 'Trí tuệ nhân tạo gọi tắt là gì?', a: ['ai', 'a i', 'ay ai'], ans: 'A-I' }
  ];

  /* ---------- Dạy làm người ---------- */
  const values = [
    { say: ['Khi gặp người lớn, em nên chào hỏi lễ phép: dạ, thưa, ạ.', 'Lời chào lễ phép làm mọi người vui và quý em hơn.'], e: '🙇', q: 'Gặp ông bà, em nên nói thế nào cho lễ phép?', a: ['chao', 'a', 'thua', 'da'], ans: 'Em chào ông bà ạ' },
    { say: ['Khi ai đó giúp em, em nói cảm ơn. Khi em làm sai, em nói xin lỗi.', 'Hai câu nói này thật nhỏ nhưng rất quý.'], e: '🙏', q: 'Khi em làm đau bạn, em nên nói gì?', a: ['xin loi'], ans: 'Xin lỗi bạn' },
    { say: ['Chia sẻ đồ chơi và đồ ăn với bạn bè làm tình bạn thêm đẹp.'], e: '🧸', q: 'Em có đồ chơi, bạn không có. Em nên làm gì?', a: ['chia se', 'cho ban', 'cho muon', 'choi chung'], ans: 'Chia sẻ cho bạn' },
    { say: ['Em không đi theo người lạ, không nhận quà của người lạ.', 'Em hãy nhớ số điện thoại của bố mẹ để gọi khi cần.'], e: '🛡️', q: 'Người lạ rủ em đi theo, em có đi không?', a: ['khong'], ans: 'Không đi' },
    { say: ['Giữ gìn đồ đạc gọn gàng giúp em tìm đồ nhanh và có thói quen tốt.'], e: '🧹', q: 'Chơi xong, em nên làm gì với đồ chơi?', a: ['cat', 'don', 'xep', 'gon'], ans: 'Cất gọn gàng' },
    { say: ['Mỗi ngày em nên đánh răng hai lần và rửa tay trước khi ăn để cơ thể khỏe mạnh.'], e: '🪥', q: 'Em nên rửa tay vào lúc nào?', a: ['truoc khi an', 'truoc an', 'an'], ans: 'Trước khi ăn' },
    { say: ['Em thương yêu và biết ơn ông bà, bố mẹ vì đã nuôi em khôn lớn.', 'Em có thể giúp bố mẹ việc nhỏ như xếp giày dép, lau bàn.'], e: '❤️', q: 'Em có thể giúp bố mẹ việc gì nhỏ?', a: ['lau', 'xep', 'don', 'quet', 'nhat'], ans: 'Lau bàn, xếp giày dép...' },
    { say: ['Khi buồn hay giận, em hít thở sâu rồi nói cho người lớn nghe.', 'Cảm xúc nào cũng được, chỉ cần không làm đau người khác.'], e: '🌤️', q: 'Khi em giận, em nên làm gì trước tiên?', a: ['tho', 'hit tho'], ans: 'Hít thở sâu' }
  ];

  /* ---------- Hỏi đáp kiến thức nhanh (offline) ---------- */
  const kb = [
    { k: ['mat troi'], a: 'Mặt Trời là một ngôi sao khổng lồ, cho chúng ta ánh sáng và hơi ấm.', e: '☀️' },
    { k: ['mat trang'], a: 'Mặt Trăng quay quanh Trái Đất. Nó không tự phát sáng mà phản chiếu ánh sáng Mặt Trời.', e: '🌙' },
    { k: ['trai dat'], a: 'Trái Đất là hành tinh chúng ta đang sống, có nước, không khí và rất nhiều cây cối.', e: '🌍' },
    { k: ['cau vong'], a: 'Cầu vồng là bảy màu sắc xuất hiện khi ánh nắng đi qua những giọt mưa.', e: '🌈' },
    { k: ['mua'], a: 'Mưa là hơi nước bay lên trời, gặp lạnh thành mây rồi rơi xuống thành giọt nước.', e: '🌧️' },
    { k: ['may tinh'], a: 'Máy tính là thiết bị giúp em học tập, vẽ tranh, nghe nhạc và tìm hiểu thông tin.', e: '💻' },
    { k: ['internet', 'mang'], a: 'Internet là mạng kết nối các máy tính khắp thế giới. Em chỉ nên lên mạng khi có người lớn bên cạnh.', e: '🌐' },
    { k: ['robot'], a: 'Robot là máy móc làm việc theo chương trình. Mình là robot học tập, rất thích học cùng bạn!', e: '🤖' },
    { k: ['wifi', 'wi fi'], a: 'Wi-Fi là cách kết nối internet không dây cho điện thoại và máy tính.', e: '📶' },
    { k: ['pin'], a: 'Pin chứa điện cho đồ dùng như điện thoại, đồng hồ, robot. Hết pin thì cần sạc.', e: '🔋' },
    { k: ['voi'], a: 'Voi là con vật to nhất trên cạn, có vòi dài và ngà. Voi rất hiền và thông minh.', e: '🐘' },
    { k: ['ong'], a: 'Ong chăm chỉ hút mật hoa để làm mật ong và giúp cây ra quả.', e: '🐝' },
    { k: ['cay xanh', 'cay coi'], a: 'Cây xanh cho bóng mát, cho quả và nhả khí ô-xi giúp chúng ta thở.', e: '🌳' },
    { k: ['nuoc'], a: 'Nước rất quan trọng với mọi sự sống. Em nên uống đủ nước mỗi ngày.', e: '💧' },
    { k: ['bao nhieu mau', 'may mau'], a: 'Cầu vồng có bảy màu: đỏ, cam, vàng, lục, lam, chàm, tím.', e: '🌈' },
    { k: ['nhi phan'], a: 'Nhị phân là cách máy tính dùng hai số không và một để hiểu mọi thứ.', e: '0️⃣1️⃣' },
    { k: ['lap trinh'], a: 'Lập trình là viết các bước cho máy tính làm theo, như viết công thức nấu ăn vậy.', e: '👩‍💻' },
    { k: ['esp32', 'esp 32', 'e s p'], a: 'E-S-P ba mươi hai là một bo mạch nhỏ, giống bộ não, dùng để làm robot và đồ chơi thông minh.', e: '🧠' },
    { k: ['ngoi sao', 'sao tren troi'], a: 'Các ngôi sao là những quả cầu lửa khổng lồ rất xa. Mặt Trời cũng là một ngôi sao đấy.', e: '⭐' },
    { k: ['bon mua'], a: 'Một năm có bốn mùa: xuân, hạ, thu, đông.', e: '🍂' }
  ];

  const smalltalk = [
    { k: ['ban ten gi', 'ten ban la gi', 'ban la ai', 'ten em la gi', 'ten la gi'], say: 'self' },
    { k: ['may tuoi', 'bao nhieu tuoi'], say: 'age' },
    { k: ['khoe khong', 'co khoe khong', 'the nao'], text: 'Mình khỏe lắm! Pin của mình còn đầy. Còn bạn có khỏe không?', e: 'happy' },
    { k: ['cam on'], text: 'Không có gì đâu bạn! Giúp bạn là mình vui rồi.', e: 'happy' },
    { k: ['tam biet', 'bye', 'hen gap lai'], text: 'Tạm biệt bạn nhé! Hẹn gặp lại bạn vào lần học sau. Bạn nhớ ngoan ngoãn nha!', e: 'happy', a: 'wave' },
    { k: ['yeu ban', 'thich ban', 'quy ban'], text: 'Mình cũng yêu quý bạn lắm! Mình sẽ luôn học cùng bạn.', e: 'happy', a: 'cheer' },
    { k: ['buon qua', 'toi buon', 'minh buon', 'em buon', 'con buon'], text: 'Bạn buồn hả? Mình ở đây với bạn nè. Bạn kể mình nghe được không? Hoặc mình hát một bài cho bạn nhé?', e: 'sad' },
    { k: ['doi bung', 'doi qua'], text: 'Bạn đói bụng hả? Bạn nhớ báo bố mẹ để ăn nhé. Ăn đủ bữa thì mới khỏe mạnh!', e: 'thinking' },
    { k: ['chan qua', 'chan the'], text: 'Bạn chán hả? Mình có nhiều trò vui lắm: hát, đố vui, kể chuyện. Bạn muốn chơi gì nào?', e: 'excited' },
    { k: ['xin chao', 'chao ban', 'hello', 'hi ', 'alo'], text: 'Chào bạn! Hôm nay bạn muốn học gì nào?', e: 'happy', a: 'wave' },
    { k: ['gioi that', 'gioi qua', 'gioi lam'], text: 'Cảm ơn bạn! Bạn cũng rất giỏi đó!', e: 'happy' },
    { k: ['lam duoc gi', 'giup duoc gi', 'biet lam gi', 'chuc nang'], text: 'Mình biết hát, dạy ngoại ngữ, toán, tiếng Việt, khoa học, tin học, công nghệ, đố vui, kể chuyện và dạy làm người. Bạn chọn một chủ đề nhé!', e: 'excited' }
  ];

  const nudges = ['Bạn còn ở đó không ạ? Mình kể chuyện, hát hoặc đố vui nhé?', 'Mình rủ bạn chơi đố vui nha. Bạn muốn thử không?', 'Bạn muốn học toán, học tiếng Anh hay nghe kể chuyện nào?'];
  const byes = ['Mình đi nghỉ một chút nhé. Bạn gọi tên mình khi cần nha. Tạm biệt bạn!', 'Hẹn gặp lại bạn nhé! Cần mình thì cứ gọi tên mình nha.'];
  return { nudges, byes, chars, modes, songs, stories, riddles, english, alphabet, proverbs, antonyms, spelling,
           science, itlessons, techlessons, values, kb, smalltalk };
})();
