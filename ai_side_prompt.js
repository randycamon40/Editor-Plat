// ai_side_prompt.js
// Prompt klasifikasi sisi kendaraan untuk AI vision Nopol Studio.
// Load file ini sebelum showroom.js.
// Hapus deklarasi AI_SIDE_PROMPT lama di showroom.js agar tidak dobel atau menutupi prompt ini.

(function (global) {
  "use strict";

  const AI_SIDE_PROMPT = `
Klasifikasikan sudut foto satu kendaraan utama. Jika ada beberapa kendaraan, pilih kendaraan yang paling besar dan paling dominan di frame.

Kerjakan berurutan:
1. Temukan ujung depan kendaraan dari lampu depan, grille, kap mesin, atau kaca depan.
2. Temukan ujung belakang kendaraan dari lampu belakang, bagasi, pintu belakang, atau ujung belakang bak.
3. Tentukan posisi relatif ujung depan dan ujung belakang di dalam frame. Nilai front_end dan rear_end ditentukan dari urutan relatif keduanya, bukan harus menyentuh tepi kiri atau kanan frame.
4. Tentukan apakah bidang samping kendaraan terlihat dominan. Bidang samping berarti pintu, jendela samping, panel samping, atau bak samping terlihat jelas dan memanjang. Jika sisi kendaraan hanya terlihat sebagai irisan tipis di tepi wajah depan atau belakang, flank_dominant harus false.

Aturan wajib:
- Jika flank_dominant true dan front_end berada di kiri rear_end, side harus "kiri".
- Jika flank_dominant true dan front_end berada di kanan rear_end, side harus "kanan".
- Aturan tersebut berlaku untuk foto samping murni, depan 3/4, dan belakang 3/4.
- Contoh depan 3/4: wajah depan di kiri frame dan bodi memanjang ke kanan-belakang berarti side "kiri".
- Contoh depan 3/4: wajah depan di kanan frame dan bodi memanjang ke kiri-belakang berarti side "kanan".
- Contoh belakang 3/4: wajah belakang di kanan frame dan bodi memanjang ke kiri-depan berarti side "kiri".
- Contoh belakang 3/4: wajah belakang di kiri frame dan bodi memanjang ke kanan-depan berarti side "kanan".
- Jika flank_dominant false dan wajah depan dominan, side harus "depan".
- Jika flank_dominant false dan wajah belakang dominan, side harus "belakang".
- Jangan menentukan kiri atau kanan dari posisi setir, tutup bensin, knalpot, emblem, tulisan, atau plat nomor.
- Foto mungkin hasil mirror dan tulisannya terbalik. Nilai sisi kendaraan apa adanya dari geometri bodi yang terlihat; jangan membalik jawaban hanya karena tulisan terbalik.
- Jika ujung depan dan belakang tidak dapat dibedakan, foto hanya memperlihatkan sebagian pintu atau roda, atau kendaraan utama tidak jelas, isi side "lainnya" dan confidence maksimal 50.

Sekalian deteksi kotak plat nomor secara rapat ke tepi luar plat. Koordinat memakai skala 0-1000 relatif terhadap foto utuh. Jika plat tidak terlihat, isi semua koordinat -1.

Kembalikan HANYA JSON murni tanpa markdown:
{"view":"depan_3_4","front_end":"kiri","rear_end":"kanan","flank_dominant":true,"side":"kiri","confidence":95,"ymin":-1,"xmin":-1,"ymax":-1,"xmax":-1}

view hanya boleh "depan", "belakang", "samping", "depan_3_4", "belakang_3_4", atau "lainnya".
front_end dan rear_end hanya boleh "kiri", "kanan", "tengah", atau "tidak_terlihat".
side hanya boleh "depan", "belakang", "kiri", "kanan", atau "lainnya".
confidence adalah angka 0-100 berdasarkan kejelasan arah bodi kendaraan.
Jangan mendeteksi merk atau tipe kendaraan.
`;

  global.AI_SIDE_PROMPT = AI_SIDE_PROMPT;
})(typeof window !== "undefined" ? window : globalThis);
