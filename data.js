/* Dữ liệu nhẹ: thông tin 2 robot và lời chào. Bài học do AI dạy theo curriculum.js (chỉ chạy khi có Internet). */
window.DATA = (function () {
  const chars = {
    sutin: {
      key: 'sutin', name: 'Sutin', age: 12, gender: 'nam', grade: 'lớp 6', tag: 'Anh lớp 6 thích khám phá',
      intro: 'Chào bạn! Mình là Sutin, học sinh lớp sáu. Mình thích toán, khoa học và tiếng Anh. Hôm nay mình cùng học và khám phá nhé!',
      hello: ['Sutin đây! Hôm nay bạn muốn học gì nào?', 'Chào bạn, Sutin sẵn sàng rồi. Mình bắt đầu thôi!', 'Dạ, Sutin đến rồi nè. Có gì khó mình cùng giải nhé!', 'Chào bạn, mình là Sutin. Bạn muốn học hay chơi trước nào?']
    },
    nho: {
      key: 'nho', name: 'Nho', age: 8, gender: 'nam', grade: 'lớp 2', tag: 'Cậu bé lớp 2 vui nhộn',
      intro: 'Chào bạn ơi! Mình là Nho, học sinh lớp hai. Mình thích hát, đố vui và nghe kể chuyện. Mình chơi cùng nhau nha!',
      hello: ['Nho đây nè! Mình chơi gì nhỉ?', 'Ôi bạn gọi Nho hả? Nho vui quá!', 'Dạ, Nho đến rồi nè! Mình hát nha bạn?', 'Chào bạn ơi, Nho nè! Mình học hay chơi trước đây?']
    }
  };
  const modes = [
    { id: 'hat', icon: '🎵', label: 'Hát', say: 'Hát cho mình nghe đi' },
    { id: 'anh', icon: '🔤', label: 'Ngoại ngữ', say: 'Dạy mình tiếng Anh nhé' },
    { id: 'toan', icon: '➕', label: 'Toán', say: 'Dạy mình học toán nhé' },
    { id: 'viet', icon: '📖', label: 'Tiếng Việt', say: 'Dạy mình tiếng Việt nhé' },
    { id: 'khoa', icon: '🔬', label: 'Khoa học', say: 'Dạy mình khoa học nhé' },
    { id: 'tin', icon: '💻', label: 'Tin học', say: 'Dạy mình tin học nhé' },
    { id: 'congnghe', icon: '🤖', label: 'Công nghệ', say: 'Dạy mình về công nghệ nhé' },
    { id: 'dovui', icon: '❓', label: 'Đố vui', say: 'Đố vui mình đi' },
    { id: 'ke', icon: '📚', label: 'Kể chuyện', say: 'Kể chuyện cho mình nghe đi' },
    { id: 'sudia', icon: '🌏', label: 'Sử & Địa', say: 'Kể cho mình nghe về lịch sử và địa lí nhé' },
    { id: 'nguoi', icon: '💛', label: 'Dạy làm người', say: 'Dạy mình làm người tốt nhé' }
  ];
  const nudges = ['Bạn còn ở đó không ạ? Mình kể chuyện, hát hoặc đố vui nhé?', 'Mình rủ bạn chơi đố vui nha. Bạn muốn thử không?', 'Bạn muốn học toán, học tiếng Anh hay nghe kể chuyện nào?'];
  const byes = ['Mình đi nghỉ một chút nhé. Bạn gọi tên mình khi cần nha. Tạm biệt bạn!', 'Hẹn gặp lại bạn nhé! Cần mình thì cứ gọi tên mình nha.'];
  return { chars, modes, nudges, byes };
})();
