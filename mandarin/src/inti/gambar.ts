import type { Kalimat, Kata } from './tipe';
import { acak, HAN } from './util';
import { makna, type SoalPilih } from './soal';

/* Gambar untuk soal "dengar, lalu pilih gambar". Semuanya dari OpenMoji 17 versi garis hitam (CC BY-SA 4.0), dirapikan dan dipotong pas ke gambarnya,
   disimpan di public/mandarin/gambar/<kode>.svg dengan kode aslinya. Pasangannya ditulis tangan dan dibaca satu per satu.
   Satu gambar hanya untuk satu arti: dua kata boleh berbagi gambar hanya kalau artinya memang sama (mis. 房子 dan 家).
   Tanda * = katanya punya arti lain di dalam kalimat (上 di 上个月), jadi hanya dipakai saat berdiri sendiri. */
type Jenis = 'makan' | 'minum' | 'binatang' | 'kendaraan' | 'orang' | 'wajah' | 'gerak' | 'tubuh' | 'pakaian' | 'tempat' | 'alam' | 'rumah' | 'barang' | 'tanda';
const DAFTAR: [Jenis, [kode: string, kata: string, nama: string][]][] = [
  ['makan', [
    ['1F95F', '饺子', 'pangsit'], ['1F35A', '米饭 饭*', 'nasi semangkuk'], ['1F35C', '面条儿', 'mi semangkuk'], ['1F35E', '面包', 'roti tawar'], ['1F95A', '鸡蛋', 'telur'], ['1F356', '肉', 'daging bertulang'],
    ['1F34E', '苹果', 'apel'], ['1F34C', '香蕉', 'pisang'], ['1F349', '西瓜', 'semangka potong'], ['1F347', '水果', 'buah: setangkai anggur'], ['1F370', '蛋糕', 'sepotong kue tar'], ['1F366', '冰激凌', 'es krim'], ['1F36C', '糖*', 'permen'],
    ['1F962', '筷子', 'sumpit'], ['1F944', '勺子', 'sendok'], ['1F37D', '盘子', 'piring dengan garpu dan pisau'], ['1F963', '碗', 'mangkuk dengan sendok'],
  ]],
  ['minum', [
    ['1F375', '茶', 'secangkir teh celup'], ['2615', '咖啡', 'secangkir kopi'], ['1F9CB', '奶茶', 'teh susu dengan sedotan'], ['1F4A7', '水', 'setetes air'], ['E0CC', '矿泉水', 'air dalam botol plastik'],
    ['1F377', '酒', 'gelas anggur'], ['1F37A', '啤酒', 'segelas besar bir berbusa'], ['1F964', '饮料', 'minuman dalam gelas bersedotan'], ['E0CB', '瓶子', 'botol kaca'],
  ]],
  ['binatang', [
    ['1F415', '狗', 'anjing'], ['1F408', '猫', 'kucing'], ['1F426', '鸟', 'burung'], ['1F41F', '鱼', 'ikan'], ['1F413', '鸡', 'ayam'], ['1F40E', '马', 'kuda'], ['1F404', '牛', 'sapi'], ['1F411', '羊', 'domba'], ['1F43C', '大熊猫', 'panda'], ['1F418', '动物*', 'hewan: gajah'],
  ]],
  ['kendaraan', [
    ['1F697', '汽车 车*', 'mobil'], ['1F695', '出租车', 'taksi'], ['1F68C', '公交车', 'bus'], ['1F682', '火车', 'kereta api'], ['1F684', '高铁', 'kereta cepat'], ['1F6B2', '自行车', 'sepeda'], ['2708', '飞机', 'pesawat terbang'], ['1F6EB', '起飞', 'pesawat lepas landas'], ['26F5', '船', 'perahu layar'],
  ]],
  ['orang', [
    ['1F468', '男人 男', 'pria'], ['1F469', '女人 女', 'wanita'], ['1F474', '爷爷', 'kakek'], ['1F475', '奶奶', 'nenek'], ['1F46A', '家人', 'ayah, ibu, dan anak'], ['1F9CD', '人*', 'orang berdiri'],
    ['1F9D1-200D-1F3EB', '老师', 'guru di depan papan tulis'], ['1F9D1-200D-2695-FE0F', '医生', 'dokter'], ['1F9D1-200D-1F393', '大学生', 'mahasiswa bertopi wisuda'], ['1F9D1-200D-1F3A8', '画家', 'pelukis'], ['1F470', '结婚', 'pengantin'],
  ]],
  ['wajah', [
    ['1F600', '高兴 开心', 'wajah gembira'], ['1F606', '笑', 'wajah tertawa'], ['1F62D', '哭', 'wajah menangis'], ['1F61E', '难过', 'wajah sedih'], ['1F620', '生气', 'wajah marah'], ['1F631', '害怕', 'wajah ketakutan'],
    ['1F976', '冷', 'wajah kedinginan'], ['1F975', '热', 'wajah kepanasan'], ['1F912', '生病', 'wajah sakit dengan termometer'], ['1F927', '感冒', 'wajah bersin karena flu'], ['1F92B', '安静', 'wajah memberi isyarat tenang'],
  ]],
  ['gerak', [
    ['1F9D1-200D-1F3A4', '唱', 'orang bernyanyi'], ['1F5E3', '说话', 'orang berbicara'], ['270D', '写', 'tangan menulis'], ['E0B2', '洗*', 'mencuci tangan'], ['1F6CC', '睡觉', 'orang tidur'], ['1F6B6', '走路', 'orang berjalan'], ['1F3C3', '跑步', 'orang berlari'],
    ['1F6B4', '骑', 'orang naik sepeda'], ['1F3CA', '游泳', 'orang berenang'], ['1F483', '跳舞', 'orang menari'], ['1F9D7', '爬*', 'orang memanjat'], ['1F3CB', '锻炼', 'orang mengangkat beban'], ['1F6C0', '洗澡', 'orang mandi berendam'], ['1F4F8', '拍照', 'kamera dengan lampu kilat'], ['1F9F9', '打扫', 'sapu'], ['E31D', '疼*', 'kepala yang sakit'], ['1F44B', '再见', 'tangan melambai'],
  ]],
  ['tubuh', [
    ['1F441', '眼睛', 'mata'], ['1F442', '耳朵', 'telinga'], ['1F444', '嘴', 'mulut'], ['1F9B7', '牙', 'gigi'], ['270B', '手', 'telapak tangan'], ['1F9B6', '脚', 'telapak kaki'], ['1F9B5', '腿', 'tungkai kaki'],
  ]],
  ['pakaian', [
    ['1F455', '衣服', 'baju kaus'], ['1F454', '衬衫', 'kemeja berdasi'], ['1F9E5', '大衣', 'mantel'], ['1F457', '裙子', 'gaun'], ['1F456', '裤子', 'celana panjang'], ['1FA73', '短裤', 'celana pendek'], ['1F45F', '鞋', 'sepatu'], ['231A', '手表', 'jam tangan'], ['1F392', '书包', 'tas sekolah'], ['1F3A7', '耳机', 'headphone'],
  ]],
  ['tempat', [
    ['1F3EB', '学校', 'gedung sekolah'], ['1F3E5', '医院', 'rumah sakit'], ['1F3EA', '商店', 'toko'], ['1F6D2', '超市', 'troli belanja'], ['1F3E6', '银行', 'bank'], ['1F3E8', '酒店 宾馆', 'hotel'], ['1F3E0', '房子 家*', 'rumah'], ['1F3E2', '楼*', 'gedung bertingkat'], ['1F3D9', '城市', 'kota dengan banyak gedung'], ['1F6BB', '洗手间 卫生间', 'tanda toilet pria dan wanita'],
  ]],
  ['alam', [
    ['2600', '太阳', 'matahari'], ['1F319', '月亮', 'bulan sabit'], ['1F327', '雨', 'awan dan hujan'], ['2744', '雪', 'kepingan salju'], ['2601', '阴', 'awan'], ['1F32C', '风', 'awan meniup angin'], ['1F305', '早上', 'matahari terbit'], ['1F303', '晚上', 'kota di malam hari'], ['2603', '冬天', 'orang-orangan salju'],
    ['26F0', '山', 'gunung'], ['1F30A', '海', 'ombak laut'], ['1F333', '树', 'pohon'], ['1F338', '花*', 'bunga'], ['1F30D', '世界', 'bola dunia'],
  ]],
  ['rumah', [
    ['1F6CF', '床', 'tempat tidur'], ['1FA91', '椅子', 'kursi'], ['1F6CB', '沙发', 'sofa'], ['1F6AA', '门', 'pintu'], ['1F4A1', '灯', 'bola lampu'], ['1F4FA', '电视', 'televisi'], ['E1CF', '洗衣机', 'mesin cuci'], ['1F6D7', '电梯', 'lif'], ['E202', '楼梯', 'tangga'], ['1FAA5', '牙刷', 'sikat gigi'],
  ]],
  ['barang', [
    ['260E', '电话', 'telepon meja'], ['1F4F1', '手机', 'ponsel'], ['1F4BB', '电脑', 'laptop'], ['1F4F7', '相机', 'kamera'], ['1F4D6', '书', 'buku terbuka'], ['1F4D3', '本子', 'buku catatan'], ['1F4F0', '报纸', 'koran'], ['1F4C4', '纸', 'selembar kertas'], ['1F58A', '笔*', 'pulpen'], ['270F', '铅笔', 'pensil'],
    ['1F4B0', '钱', 'sekantong uang'], ['1F4B3', '信用卡', 'kartu kredit'], ['1F3AB', '票', 'tiket'], ['2709', '信', 'surat dalam amplop'], ['1F5FA', '地图', 'peta dunia'], ['1F5BC', '画', 'lukisan berbingkai'], ['1F381', '礼物', 'hadiah berpita'], ['1F4E6', '箱子', 'kotak kardus'], ['1F9F3', '行李', 'koper'], ['2602', '伞', 'payung'], ['1F48A', '药', 'obat'],
    ['1F3AC', '电影', 'papan klap film'], ['1F3B5', '歌', 'not lagu'], ['1F3B6', '音乐', 'beberapa not musik'], ['1F3AE', '游戏', 'gim dengan alat kendali'], ['1F3C0', '篮球', 'bola basket'], ['26BD', '足球', 'bola sepak'], ['1F3F8', '羽毛球', 'raket dan kok bulu tangkis'], ['1F382', '生日', 'kue ulang tahun'],
  ]],
  ['tanda', [
    ['2714', '对*', 'tanda centang'], ['274C', '错*', 'tanda silang'], ['2753', '问题*', 'tanda tanya'], ['2764', '爱*', 'hati'], ['1F50D', '找*', 'kaca pembesar'], ['26A1', '电*', 'kilat listrik'], ['2B06', '上*', 'panah ke atas'], ['2B07', '下*', 'panah ke bawah'], ['2B05', '左边 左', 'panah ke kiri'], ['27A1', '右边 右', 'panah ke kanan'], ['1F6A6', '红绿灯', 'lampu lalu lintas'],
  ]],
];

/* Yang tidak boleh bertemu di satu soal, karena bisa sama-sama dianggap benar. "a b c": ketiganya saling bentrok. "a: b c": hanya a dengan b dan c.
   Kata tanpa gambar juga berlaku: kalau kata itu ada di kalimatnya, gambar yang disebut di sini tidak menjadi pengecoh. */
const BENTROK = `
饭: 面条儿 饺子 面包 鸡蛋 肉 盘子 碗 筷子 勺子 鱼|米饭 面条儿 碗 筷子|盘子 勺子 碗 米饭|鸡蛋 鸡|肉: 鸡 牛 羊 鱼|水果: 苹果 香蕉 西瓜|蛋糕 生日 礼物|冰激凌 冰 雪|蛋糕 冰激凌 糖
饮料: 茶 咖啡 奶茶 水 矿泉水 酒 啤酒 瓶子|茶 咖啡 奶茶|水 矿泉水 瓶子|酒 啤酒 瓶子|水: 雨 海 游泳 洗 洗澡 冰 洗手间 卫生间
动物: 狗 猫 鸟 鱼 鸡 马 牛 羊 大熊猫|猫 大熊猫|鸟 鸡|马 骑|牛 羊
车: 汽车 出租车 公交车 火车 地铁 高铁 自行车 骑|汽车 出租车 公交车|火车 地铁 高铁|自行车 骑 锻炼|飞机 起飞|船 海 水 游泳|鸟 飞机
男 男人: 医生 老师 大学生 画家 爷爷 家人 人 唱 说话 疼 结婚|女 女人: 医生 老师 大学生 画家 奶奶 家人 人 唱 说话 疼 结婚|男人 男 人|女人 女 人|爷爷 家人|奶奶 家人|家人 家 房子 爱 结婚
人: 医生 老师 大学生 画家 爷爷 奶奶 家人 结婚 唱 说话 睡觉 走路 跑步 骑 游泳 跳舞 爬 锻炼 洗澡 疼 洗手间 卫生间 冬天 电梯
老师 大学生 学校 书 书包 本子|医生 医院 药 生病 感冒 疼|画家 画 写|唱 歌 音乐 耳机 耳朵|跳舞 歌 音乐 唱|结婚 爱
高兴 开心 笑|哭 难过 疼 生病|难过: 生气 害怕 感冒|生病 感冒 冷 热|安静 睡觉|笑: 说话 嘴|害怕: 冷 哭|生气: 热
说话 电话 手机 嘴|写: 笔 铅笔 本子 书 纸 手|洗 手 洗澡 洗手间 卫生间|洗 打扫 洗衣机|洗衣机 衣服|洗澡 游泳|睡觉 床 晚上 月亮|走路 跑步 锻炼 脚 腿|锻炼: 游泳 爬 篮球 足球 羽毛球 跳舞|爬 山 楼梯|再见 手|走路: 路|游泳 海
嘴 牙|牙 牙刷|脚 腿 鞋|手 手表|耳朵 耳机
衣服: 衬衫 大衣 裙子 裤子 短裤 鞋|衬衫 大衣|裤子 短裤
楼 学校 医院 商店 超市 银行 酒店 宾馆 房子 家 城市|商店 超市|银行 钱 信用卡|城市 晚上|洗手间 卫生间|酒店 宾馆 床|门 家 房子|商店 超市: 钱
太阳 早上 热|晚上 月亮|雨 伞 阴 风 水|雪 冷 冰 冬天|雪 雨 阴|山 画|树 花|世界 地图|海 风
沙发 灯 椅子|灯 电|电: 电脑 电视 电话 手机 电影 电梯 洗衣机 高铁 地铁|电视 电脑 电影 游戏|楼梯 电梯 上 下|灯 红绿灯
电话 手机|手机 电脑 相机 游戏|相机 拍照 画 电影|书 本子 报纸 纸 信|笔 铅笔|行李 箱子 礼物|行李 书包|票 电影|对 错 问题|找 眼睛 相机|地图 纸 画|信 信用卡 纸|左边 左|右边 右
上课 下课 上学 放学 开学 教室 学生 学习 学 课 课本 考试 小学 中学 大学 班: 学校 老师 大学生 书 书包 本子 写 笔 铅笔|读 读书 看书 图书馆 书店 小说 词典 故事: 书 本子 报纸 纸|作业 字 汉字 名字: 写 笔 铅笔 本子 纸 书
看病 病 病人 住院 出院 发烧 身体 检查 健康 舒服: 医生 医院 药 生病 感冒 疼|吃 早饭 午饭 晚饭 菜 菜单 做饭 饭店 饭馆 饿 饱 好吃: 米饭 面条儿 饺子 面包 鸡蛋 肉 盘子 碗 筷子 勺子|喝 渴: 水 饮料 矿泉水 瓶子 茶 咖啡 啤酒 酒 奶茶|甜: 糖 蛋糕 冰激凌
买 卖 贵 便宜 块 元 花 店 商场 客人: 钱 商店 超市 信用卡|天气 下雨 下雪 刮风 晴 夏天 秋天 春天 季节 凉快: 雨 雪 阴 太阳 风 冷 热 伞 冬天|打电话 打: 电话 手机 说话
开车 打车 坐车 司机 路 马路 路口 车站 站 坐 骑车: 汽车 出租车 公交车 火车 地铁 高铁 自行车 骑 红绿灯|机场 机票 旅游 出国 飞: 飞机 起飞 行李 票 相机 拍照 地图|门票: 票
爸爸 父亲 儿子 弟弟 哥哥 丈夫 先生 男朋友 叔叔 男生 他: 男人 男 家人|妈妈 母亲 女儿 姐姐 妹妹 妻子 女士 女朋友 阿姨 女生 她: 女人 女 家人|孩子 小孩儿 父母 夫妻 我们: 家人|老人: 爷爷 奶奶
睡 休息 累 起床 房间: 床 睡觉|早 上午 起床 早饭: 早上 太阳|晚 晚饭 夜: 晚上 月亮|工作 上班 公司 办公室 房间 住: 楼 房子 酒店 宾馆 城市|北京 上海 市: 城市
上网 网上: 电脑 手机|玩: 游戏|运动 球 比赛 体育 打 踢: 篮球 足球 羽毛球 锻炼 跑步 游泳|看 看见 见: 眼睛|听 听见 听说 声音: 耳朵 耳机 音乐 歌|说 讲 聊天儿 告诉 问 话: 说话 嘴|照片 照相 照: 相机 拍照 画|穿: 衣服
公园 花园 开花 春天: 花 树|中国 国家: 世界 地图|快乐 喜欢 满意: 高兴 开心 笑|担心 着急: 难过 害怕 生气 哭|干净: 打扫 洗|黑: 晚上|住院: 床|出门: 门|高: 山 楼|新年 过年: 礼物
爱人 妻子 丈夫: 结婚 男人 女人 家人|女孩 女孩儿 男孩 男孩儿 小孩: 男人 男 女人 女 家人|唱歌: 唱 歌 音乐 耳机|头疼 牙疼: 生病 感冒 医生 医院 药 疼|饭店: 酒店 宾馆|网球: 羽毛球 足球 篮球|新闻 节目: 报纸 电视 手机 电脑 音乐|考场 校园: 学校 书
河 江 湖: 水 海 游泳 船 鱼|听写: 耳朵 耳机 写 笔 铅笔 本子|刷 刷子: 洗 打扫 牙刷|点 几点 小时 时间 分钟: 手表 手机|白天: 太阳 早上|包子: 饺子 面包|牛奶: 奶茶 水|绿茶: 茶 奶茶
说话 唱|海 早上|门 电梯|楼: 楼梯 电梯|车 超市|游戏: 篮球 足球 羽毛球|男 男人 女 女人 人: 说话 唱 睡觉 走路 跑步 骑 游泳 跳舞 爬 锻炼 洗澡 疼 洗手间 卫生间 结婚 高兴 笑`;

export interface Gambar { kode: string; nama: string; jenis: Jenis; kalimat: boolean }
const perKata = new Map<string, Gambar>(), perKode = new Map<string, string>(), musuh = new Map<string, Set<string>>();
for (const [jenis, isi] of DAFTAR) for (const [kode, kata, nama] of isi) { perKode.set(kode, nama); for (const w of kata.split(' ')) perKata.set(w.replace('*', ''), { kode, nama, jenis, kalimat: !w.endsWith('*') }); }
for (const baris of BENTROK.trim().split(/[|\n]/)) {
  const [kiri, kanan] = baris.split(':').map(x => x.trim().split(' '));
  for (const a of kiri) for (const b of kanan ?? kiri) if (a !== b) { for (const [x, y] of [[a, b], [b, a]]) { let s = musuh.get(x); if (!s) musuh.set(x, s = new Set()); s.add(y); } }
}
export const kataBergambar: ReadonlyMap<string, Gambar> = perKata;
export const alamatGambar = (kode: string) => `./gambar/${kode}.svg`;
/** Ambil dulu semua gambar sebuah tes, supaya tidak ada pilihan yang kosong di tengah jalan. false = ada yang gagal (mis. luring). */
export const siapkanGambar = async (kode: readonly string[]) => (await Promise.all([...new Set(kode)].map(k => fetch(alamatGambar(k)).then(r => r.ok, () => false)))).every(Boolean);
/** Uraian gambarnya dalam bahasa Indonesia, untuk pembaca layar dan pembahasan. Tidak pernah menyebut hanzi atau pinyinnya. */
export const namaGambar = (kode: string) => perKode.get(kode) ?? 'gambar';
/** Kedua kata ini bisa sama-sama dianggap benar. */
export const bentrok = (a: string, b: string) => a === b || perKata.get(a)?.kode === perKata.get(b)?.kode && perKata.has(a) || !!musuh.get(a)?.has(b);

/** Pengecoh bergambar: yang sejenis didahulukan, tidak bentrok dengan kata mana pun di `ada`, dan tidak bentrok satu sama lain. */
function pengecohGambar(h: string, n: number, ada: readonly string[], boleh: (h: string, k: Gambar) => boolean): string[] {
  const g = perKata.get(h)!, o: string[] = [];
  const calon = acak([...perKata].filter(([x, k]) => k.kode !== g.kode && !ada.some(y => bentrok(x, y)) && boleh(x, k))).sort((a, b) => +(b[1].jenis === g.jenis) - +(a[1].jenis === g.jenis));
  for (const [x] of calon) { if (o.length === n) break; if (!o.some(y => bentrok(x, y))) o.push(x); }
  return o;
}
const rakit = (h: string, lain: readonly string[]) => { const isi = acak([h, ...lain]).map(x => ({ g: perKata.get(x)!.kode })); return { isi, kunci: isi.findIndex(x => x.g === perKata.get(h)!.kode) }; };

/** dengar satu kata → pilih gambarnya */
export function soalGambarKata(k: Kata, n: number): SoalPilih | null {
  if (!perKata.has(k.h)) return null;
  const lain = pengecohGambar(k.h, n - 1, [k.h], () => true);
  return lain.length < n - 1 ? null : { j: 'pilih', b: 'dengar', perintah: 'Dengar, lalu pilih gambarnya', suara: { kata: k }, ...rakit(k.h, lain), ref: [k] };
}
/* Kalimat yang memakai katanya dengan arti lain daripada gambarnya: 信 = percaya, 房子 = kamar. */
const LAIN = new Set(['信 他信道教', '房子 这间房子很大']);
/** Kata di kalimat ini yang bisa ditanyakan lewat gambar. Yang diingkari dilewati ("bukan kucing", "tidak senang"): gambarnya jadi menyesatkan. */
export const bisaDigambar = (s: Kalimat) => {
  const teks = s.t.map(t => t.h).join('');
  return [...new Set(s.t.map(t => t.h))].filter(h => { const g = perKata.get(h); return g?.kalimat && !new RegExp(`不是[^，。！？；]*${h}`).test(teks) && !(g.jenis === 'wajah' && /[不没别]/.test(teks)) && !LAIN.has(`${h} ${teks.replace(/[。！？]+$/, '')}`); });
};
/** dengar atau baca satu kalimat → gambar mana yang disebut di situ. Hanya satu yang disebut: pengecohnya tidak ada di kalimat, terjemahannya, maupun suasananya. */
export function soalGambarKalimat(s: Kalimat, h: string, b: 'dengar' | 'baca', n: number, peta: ReadonlyMap<string, Kata>): SoalPilih | null {
  const ada = s.t.map(t => t.h), aksara = new Set([...ada.join('')].filter(c => HAN.test(c))), arti = ` ${s.a.toLowerCase().replace(/[^\p{L}\s-]/gu, ' ')} `;
  const lain = pengecohGambar(h, n - 1, ada, (x, g) => g.kalimat && ![...x].some(c => aksara.has(c)) && !makna(peta.get(x)?.a ?? '').some(m => m.length > 2 && arti.includes(` ${m} `)));
  const k = peta.get(h);
  if (!k || lain.length < n - 1) return null;
  return { j: 'pilih', b, perintah: `${b === 'dengar' ? 'Dengar' : 'Baca'}, lalu pilih gambar yang disebut`, ...(b === 'dengar' ? { suara: { kalimat: s } } : { teks: s.t }), ...rakit(h, lain), ref: [k], bahas: { t: s.t, a: s.a } };
}
