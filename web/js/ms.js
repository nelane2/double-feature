// Malay (Bahasa Melayu). Written with AI help; a native speaker has not checked it yet.
import { tr } from './i18n.js';
const low = s => s.charAt(0).toLowerCase() + s.slice(1);
const exact = {
  'Skip to content': 'Terus ke kandungan',
  Studio: 'Studio',
  'Now showing': 'Sedang ditayangkan',
  'For rescuers': 'Untuk penyelamat',
  'For sponsors': 'Untuk penaja',
  'Behind the scenes': 'Di sebalik tabir',
  Main: 'Utama',
  Close: 'Tutup',
  'Double Feature: your pet’s movie trailer helps a rescue': 'Double Feature: treler filem haiwan anda membantu haiwan terbiar',
  'Demo: payments, sponsors and rescue profiles are made up. No real money moves.':
    'Demo: bayaran, penaja dan profil haiwan adalah rekaan. Tiada wang sebenar terlibat.',
  'Your browser is not saving this demo, so it will be gone after a reload.':
    'Pelayar anda tidak menyimpan demo ini, jadi ia akan hilang selepas halaman dimuat semula.',
  'Your pet gets a movie trailer. Your ticket helps pay a rescue’s vet bill.':
    'Haiwan anda dapat treler filem. Tiket anda bantu bayar bil klinik haiwan terbiar.',
  'Choose your pet’s photo': 'Pilih foto haiwan anda',
  'Choose another photo': 'Pilih foto lain',
  'or try': 'atau cuba',
  'Best is one pet with the whole head and body in view. Your photo stays on this device.':
    'Paling sesuai: seekor haiwan, seluruh kepala dan badan kelihatan. Foto anda kekal dalam peranti ini.',
  'Loading the photo model': 'Memuatkan model foto',
  'Loading the photo model. This happens once.': 'Memuatkan model foto. Ini berlaku sekali sahaja.',
  'Opening the photo…': 'Membuka foto…',
  'Finding your pet…': 'Mencari haiwan anda…',
  'Pet’s name': 'Nama haiwan',
  'Known for': 'Terkenal kerana',
  'Always being hungry': 'Sentiasa lapar',
  '3 a.m. zoomies': 'Berlari pukul 3 pagi',
  'Champion naps': 'Juara tidur',
  'Hating the vacuum': 'Benci penyedut hampagas',
  'Stealing socks': 'Mencuri stoking',
  Movie: 'Filem',
  'Monster movie': 'Filem raksasa',
  'Space opera': 'Opera angkasa',
  'Detective noir': 'Kisah detektif',
  'Friendship weepie': 'Drama air mata',
  Recast: 'Tukar',
  Meet: 'Kenali',
  'Your pick.': 'Pilihan anda.',
  'Also near the front of the line.': 'Juga antara yang terawal dalam giliran.',
  'From the trailer you just watched.': 'Daripada treler yang anda baru tonton.',
  'Next in line.': 'Seterusnya dalam giliran.',
  'Every vet bill is paid': 'Semua bil klinik sudah dibayar',
  'Tickets open again with the next bill.': 'Tiket dibuka semula apabila ada bil baharu.',
  'No open bills, so there is nothing to pay for right now.': 'Tiada bil terbuka, jadi tiada apa yang perlu dibayar sekarang.',
  'Get it in HD for RM 9.90': 'Dapatkan HD, RM 9.90',
  'Save the free version': 'Simpan versi percuma',
  'Buy another ticket': 'Beli tiket lagi',
  'Film the HD trailer': 'Rakam treler HD',
  'Trailer preview': 'Pratonton treler',
  Play: 'Main',
  Pause: 'Jeda',
  'Play again': 'Main semula',
  'Turn sound on': 'Buka bunyi',
  'Turn sound off': 'Tutup bunyi',
  'Position in trailer': 'Kedudukan dalam treler',
  'Filming stopped. Your ticket still works.': 'Rakaman dihentikan. Tiket anda masih sah.',
  'Filming stopped.': 'Rakaman dihentikan.',
  'Your ticket': 'Tiket anda',
  'Choose an amount': 'Pilih jumlah',
  'one ticket': 'satu tiket',
  'more for vet bills': 'lebih untuk bil klinik',
  Total: 'Jumlah',
  'Running PetFinder.my': 'Operasi PetFinder.my',
  'QR payment fee': 'Caj bayaran QR',
  'Demo QR code': 'Kod QR demo',
  'A real launch shows a DuitNow QR here. This one only contains the words “demo only”.':
    'Versi sebenar akan memaparkan QR DuitNow di sini. Yang ini hanya mengandungi perkataan “demo only”.',
  'Paid in full': 'Selesai dibayar',
  Ticket: 'Tiket',
  'Simulated, no money moved': 'Simulasi, tiada wang dipindahkan',
  'Save the poster': 'Simpan poster',
  'Save the poster instead': 'Simpan poster sahaja',
  Filming: 'Sedang merakam',
  'The trailer being filmed': 'Treler yang sedang dirakam',
  'Rolling. Keep this tab open until the end.': 'Kamera berjalan. Biarkan tab ini terbuka hingga tamat.',
  'That’s a wrap': 'Siap dirakam',
  Share: 'Kongsi',
  'Copy the link': 'Salin pautan',
  Copied: 'Disalin',
  'The camera stopped': 'Kamera terhenti',
  'Film again': 'Rakam semula',
  'This browser records WebM. Some apps only accept MP4: Chrome, Edge and Safari record that.':
    'Pelayar ini merakam WebM. Sesetengah aplikasi hanya menerima MP4, iaitu format Chrome, Edge dan Safari.',
  Age: 'Umur',
  Sex: 'Jantina',
  'Adult size': 'Saiz dewasa',
  Vaccinated: 'Divaksin',
  Neutered: 'Dimandulkan',
  'Vet bill': 'Bil klinik',
  Female: 'Betina',
  Male: 'Jantan',
  Small: 'Kecil',
  Medium: 'Sederhana',
  Large: 'Besar',
  'Extra Large': 'Sangat besar',
  Yes: 'Ya',
  No: 'Tidak',
  'Not Sure': 'Tidak pasti',
  'These animals need help with a vet bill. The studio casts the first in line, and you can also pick your own co-star.':
    'Haiwan ini memerlukan bantuan untuk bil klinik. Studio memilih yang pertama dalam giliran, dan anda juga boleh memilih sendiri.',
  'First in line': 'Giliran pertama',
  'Thank you': 'Terima kasih',
  'Box office': 'Kutipan',
  'Every payment to a vet bill is listed: who it helped and which ticket or sponsor it came from.':
    'Setiap bayaran untuk bil klinik disenaraikan: siapa yang dibantu dan tiket atau penaja mana yang membayar.',
  When: 'Bila',
  From: 'Daripada',
  For: 'Untuk',
  Amount: 'Jumlah',
  'Show more': 'Tunjuk lagi',
  'just now': 'sebentar tadi',
  'Closed listing': 'Iklan ditutup',
  'for vet bills': 'untuk bil klinik',
  'of it from opening gifts': 'daripadanya sumbangan pembukaan',
  'to run PetFinder.my': 'untuk operasi PetFinder.my',
  'payment fees': 'caj bayaran',
  'Cast your rescue': 'Beri watak kepada haiwan anda',
  'A photo and a vet bill. We make the poster, pet owners bring the audience, and the clinic gets paid.':
    'Satu foto dan satu bil klinik. Kami buat poster, pemilik haiwan bawa penonton, dan klinik dibayar.',
  'Choose photos of the animal': 'Pilih foto haiwan',
  Or: 'Atau',
  'fill in an example': 'isi dengan contoh',
  Name: 'Nama',
  'Age in months': 'Umur (bulan)',
  Animal: 'Haiwan',
  Cat: 'Kucing',
  Dog: 'Anjing',
  Fur: 'Bulu',
  Short: 'Pendek',
  Long: 'Panjang',
  'Main colour': 'Warna utama',
  Black: 'Hitam',
  Brown: 'Coklat',
  Cream: 'Krim',
  Golden: 'Keemasan',
  Gray: 'Kelabu',
  White: 'Putih',
  Yellow: 'Kuning',
  Health: 'Kesihatan',
  Healthy: 'Sihat',
  'Minor injury': 'Cedera ringan',
  'Serious injury': 'Cedera teruk',
  'Minor Injury': 'Cedera ringan',
  'Serious Injury': 'Cedera teruk',
  'What the bill is for': 'Bil ini untuk apa',
  'Bill in RM (20 to 5,000)': 'Bil dalam RM (20 hingga 5,000)',
  Clinic: 'Klinik',
  'Invoice number': 'Nombor invois',
  'One line about them': 'Satu ayat tentang haiwan ini',
  'Send for review': 'Hantar untuk semakan',
  'Poster preview': 'Pratonton poster',
  'Loading an example…': 'Memuatkan contoh…',
  'Before money moves': 'Sebelum wang dihantar',
  'A person checks the listing.': 'Seorang petugas menyemak iklan.',
  'They call the clinic to confirm the animal and the invoice.': 'Petugas menelefon klinik untuk mengesahkan haiwan dan invois.',
  'The photo is compared with every listing.': 'Foto dibandingkan dengan semua iklan.',
  'A reused photo, even mirrored or cropped, is flagged for the reviewer.':
    'Foto yang diguna semula, walaupun diterbalikkan atau dipotong, akan ditandakan untuk penyemak.',
  'The clinic is paid, not the lister.': 'Wang dibayar kepada klinik, bukan kepada pengiklan.',
  'That removes the easiest fraud. A dishonest clinic is still possible, so clinics are checked too.':
    'Ini menghalang penipuan yang paling mudah. Klinik yang tidak jujur masih mungkin ada, jadi klinik juga disemak.',
  'Waiting for review': 'Menunggu semakan',
  'Please add a photo first.': 'Sila tambah foto dahulu.',
  'Add a name.': 'Isi nama.',
  'Use a whole number from 0 to 240.': 'Guna nombor bulat dari 0 hingga 240.',
  'The photo is still being checked. Please wait a moment.': 'Foto masih disemak. Sila tunggu sebentar.',
  'Part of this movie did not load. Check your connection, then pick a movie to try again.':
    'Sebahagian filem ini gagal dimuatkan. Semak sambungan anda, kemudian pilih filem untuk cuba lagi.',
  'This photo may show more than one pet. One pet per photo works best.':
    'Foto ini mungkin ada lebih daripada seekor haiwan. Seekor haiwan bagi setiap foto paling sesuai.',
  'Say what the bill is for.': 'Nyatakan bil ini untuk apa.',
  'Use an amount from 20 to 5,000.': 'Guna jumlah dari 20 hingga 5,000.',
  'Add the clinic.': 'Isi nama klinik.',
  'Add the invoice number.': 'Isi nombor invois.',
  'The end of every trailer with your animal': 'Penutup setiap treler dengan haiwan anda',
  'We found no match with other open bills.': 'Kami tidak menemui padanan dengan bil terbuka lain.',
  'Sent. The listing waits for a reviewer. In this demo, that is you.': 'Dihantar. Iklan menunggu penyemak. Dalam demo ini, penyemaknya ialah anda.',
  'See it in Now showing': 'Lihat di Sedang ditayangkan',
  Approve: 'Luluskan',
  Reject: 'Tolak',
  'Different animal, approve': 'Haiwan berbeza, luluskan',
  'Same animal, reject': 'Haiwan sama, tolak',
  'Give the opening gift': 'Beri sumbangan pembukaan',
  'You put RM 50 on a vet bill that has no sponsor yet. Every free trailer with that animal ends with your name, and you get a poster for your counter so customers can star with it too.':
    'Anda menyumbang RM 50 untuk bil klinik yang belum ada penaja. Setiap treler percuma dengan haiwan itu berakhir dengan nama anda, dan anda dapat poster kaunter supaya pelanggan boleh berlakon bersamanya.',
  'How many animals': 'Berapa ekor haiwan',
  'one animal': 'seekor haiwan',
  'Business name': 'Nama perniagaan',
  'One short line': 'Satu ayat pendek',
  'Card colour': 'Warna kad',
  'Powder blue': 'Biru lembut',
  Butter: 'Kuning mentega',
  Teal: 'Hijau kebiruan',
  Plum: 'Ungu',
  'Simulate the gift': 'Simulasikan sumbangan',
  'Give another gift': 'Beri sumbangan lagi',
  'Please add a business name.': 'Sila isi nama perniagaan.',
  'The last two seconds of the free trailer': 'Dua saat terakhir treler percuma',
  'Sponsor card preview': 'Pratonton kad penaja',
  'Every open bill already has a gift or needs less than RM 50. New listings appear here first.':
    'Setiap bil terbuka sudah ada sumbangan atau memerlukan kurang daripada RM 50. Iklan baharu akan muncul di sini dahulu.',
  'Why an opening gift, and not a payment per view': 'Kenapa sumbangan pembukaan, bukan bayaran setiap tontonan',
  'In a field test with 22,512 opera-goers in Munich, naming a donor who had already given raised the average gift from €74 to €132. Offering to match each gift one to one raised it to €92.':
    'Dalam satu ujian lapangan dengan 22,512 penonton opera di Munich, menyebut penderma yang sudah menyumbang menaikkan purata derma daripada €74 kepada €132. Tawaran memadankan setiap derma satu dengan satu menaikkannya kepada €92.',
  '. Opera-goers are not pet owners, so we treat this as a reason to test, not a promise.':
    '. Penonton opera bukan pemilik haiwan, jadi kami anggap ini sebab untuk menguji, bukan janji.',
  'Use my pet': 'Guna haiwan saya',
  'Your own pet is back on set.': 'Haiwan anda kembali ke set.',
  'Repeat every month until I stop': 'Ulang setiap bulan sehingga saya berhenti',
  'Save your counter poster': 'Simpan poster kaunter',
  'See what your customers see': 'Lihat apa yang pelanggan nampak',
  'Put your pet in a movie': 'Jadikan haiwan anda bintang filem',
  'Scan, add a photo, and get a movie trailer in about a minute.': 'Imbas, tambah foto, dan dapatkan treler filem dalam kira-kira seminit.',
  'Demo: this animal, bill and shop are made up': 'Demo: haiwan, bil dan kedai ini rekaan',
  LICENCE: 'LESEN',
  'TO SNIFF': 'MENGHIDU',
  neutering: 'pemandulan',
  'tick fever tests and medicine': 'ujian dan ubat demam kutu',
  'puppy vaccinations': 'vaksin anak anjing',
  'skin treatment': 'rawatan kulit',
  'dental surgery': 'pembedahan gigi',
  'vaccination and check-up': 'vaksin dan pemeriksaan',
  'eye treatment': 'rawatan mata',
  'Lived behind a car workshop. Greets every visitor, then steals their chair.':
    'Dahulu tinggal di belakang bengkel kereta. Menyambut setiap tetamu, kemudian mencuri kerusi mereka.',
  'Village dog, professional sunbather. Walks nicely until she smells satay.':
    'Anjing kampung, pakar berjemur. Berjalan elok sampai terhidu bau satay.',
  'Shy for ten minutes, then your shadow for life.': 'Malu sepuluh minit, kemudian jadi bayang-bayang anda seumur hidup.',
  'Found in a drain with a tennis ball. Kept the tennis ball.': 'Ditemui dalam longkang bersama bola tenis. Bola tenis itu masih disimpan.',
  'Hair by monsoon. Personality by golden hour.': 'Rambut macam lepas ribut. Perangai manis macam senja.',
  'Can open one kind of door. We are not telling you which.': 'Pandai buka sejenis pintu. Kami tak akan beritahu yang mana.',
  'Orange. That explains most of it. Three bad teeth explain the rest.':
    'Oyen. Itu sudah menjelaskan segalanya. Tiga batang gigi rosak menjelaskan selebihnya.',
  'Patrols the garden every evening. No incidents so far.': 'Meronda taman setiap petang. Setakat ini tiada kejadian.',
  'Tilts his head at every word you say. Understands four of them.': 'Menyengetkan kepala pada setiap perkataan anda. Faham empat daripadanya.',
  'Mostly fluff. Sticky when wet, hence the name.': 'Kebanyakannya bulu. Melekit bila basah, sebab itu namanya Dodol.',
  'Senior lady. One cloudy eye, two very good ears.': 'Warga emas. Sebelah mata kabur, dua telinga sangat tajam.',
  'Thinks every shoe is a gift.': 'Fikir setiap kasut ialah hadiah.',
  'Pet food and grooming': 'Makanan dan dandanan haiwan',
  'Open late for worried humans': 'Buka hingga lewat untuk manusia yang risau',
  // drawn inside the movies
  'The following preview has been approved for': 'Treler berikut telah diluluskan untuk',
  'All cats and the humans they own': 'Semua kucing dan manusia milik mereka',
  'All good dogs and their humans': 'Semua anjing baik dan manusia mereka',
  'Rated PAW: may contain zoomies, treats and one vet bill': 'Penarafan TAPAK: ada larian gila, snek dan satu bil klinik',
  'Put your pet in a trailer. Your ticket helps the next animal.': 'Buat treler haiwan anda. Tiket anda bantu haiwan seterusnya.',
  'Put your pet in a trailer. Your ticket helps pay the vet.': 'Buat treler haiwan anda. Tiket anda bantu bayar klinik.',
  'Demo: this animal and bill are made up': 'Demo: haiwan dan bil ini rekaan',
  'Demo: this sponsor is made up': 'Demo: penaja ini rekaan',
  'and introducing': 'dan memperkenalkan',
  'PRIVATE EYE': 'PENYIASAT',
  'DO NOT FEED THE SUSPECTS': 'JANGAN BERI SUSPEK MAKAN',
  'A GEORGE TOWN MYSTERY': 'MISTERI GEORGE TOWN',
  SUSPECT: 'SUSPEK',
  EVIDENCE: 'BUKTI',
  'Your pet': 'Haiwan anda',
  // behind the scenes and the ticket scene
  Urgent: 'Segera',
  'Approve as urgent': 'Luluskan sebagai segera',
  'If it cannot wait': 'Jika tidak boleh menunggu',
  'Choose urgent only if the clinic says the treatment cannot wait. The animal then goes first in line for 14 days.':
    'Pilih segera hanya jika klinik mengatakan rawatan tidak boleh menunggu. Haiwan itu akan berada di hadapan giliran selama 14 hari.',
  'Trailers bring money slowly, so do not wait for them in an emergency. Take the animal to a clinic and ask for help from the PetFinder.my medical fund first. A reviewer can mark the bill as urgent. It then goes first in line for 14 days.':
    'Treler membawa wang secara perlahan, jadi jangan tunggu treler dalam kecemasan. Bawa haiwan itu ke klinik dan minta bantuan dana perubatan PetFinder.my dahulu. Penyemak boleh menandakan bil itu sebagai segera. Bil itu kemudian berada di hadapan giliran selama 14 hari.',
  'It is too slow for emergencies. A reviewer can put an urgent bill first in line for 14 days, but the simulation above has no urgent cases.':
    'Ia terlalu perlahan untuk kecemasan. Penyemak boleh meletakkan bil segera di hadapan giliran selama 14 hari, tetapi simulasi di atas tiada kes segera.',
  'We have not tried it on a real phone, or in Safari or Firefox. An older phone may film slowly.':
    'Kami belum mencubanya pada telefon sebenar, atau dalam Safari atau Firefox. Telefon lama mungkin merakam dengan perlahan.',
  'Our rule without the sales rate': 'Peraturan kami tanpa kadar jualan',
  'Launch: days open': 'Pelancaran: hari terbuka',
  'Launch: raised': 'Pelancaran: kutipan',
  'Busy site: days open': 'Laman sibuk: hari terbuka',
  'Busy site: raised': 'Laman sibuk: kutipan',
  'Save the poster of this movie': 'Simpan poster filem ini',
  'It also removes the reason to cheat. No money moves when a trailer is watched, shared or remade, so a bot that makes a million trailers earns nobody a single sen. Fake trailers could still move an animal down the line, so only one free trailer per visitor and day counts, and we':
    'Ini juga menghapuskan sebab untuk menipu. Tiada wang bergerak apabila treler ditonton, dikongsi atau dibuat semula, jadi bot yang membuat sejuta treler tidak menghasilkan satu sen pun. Treler palsu masih boleh menurunkan giliran haiwan, jadi hanya satu treler percuma bagi setiap pelawat sehari dikira, dan kami',
  'tested what a bot can win': 'menguji apa yang boleh diperoleh bot',
  '. A person also checks every business name before it is shown.': '. Setiap nama perniagaan juga disemak oleh manusia sebelum dipaparkan.',
  'What a bot can win': 'Apa yang boleh diperoleh bot',
  'Someone could film thousands of trailers without buying, so that every rival looks unpopular. We simulated it at launch size. Days until the cheater’s own bill is paid, or until the year ends:':
    'Seseorang boleh merakam beribu-ribu treler tanpa membeli supaya semua pesaing kelihatan tidak popular. Kami mensimulasikannya pada saiz pelancaran. Bilangan hari sehingga bil si penipu sendiri dibayar, atau sehingga tahun berakhir:',
  'Money moves only when someone pays. Views, shares and remakes earn nothing.':
    'Wang bergerak hanya apabila seseorang membayar. Tontonan, perkongsian dan treler semula tidak menghasilkan apa-apa.',
  'Only one free trailer per visitor and day counts. This demo checks it in the browser; a launch must check it on the server.':
    'Hanya satu treler percuma bagi setiap pelawat sehari dikira. Demo ini menyemaknya dalam pelayar; laman sebenar mesti menyemaknya di pelayan.',
  'An animal’s sales rate never counts as less than half the average. That is the limit in the table.':
    'Kadar jualan haiwan tidak pernah dikira kurang daripada separuh purata. Itulah had dalam jadual.',
  'A photo already used in another listing is flagged, and “not sure” answers never raise an animal’s place.':
    'Foto yang sudah digunakan dalam iklan lain ditandakan, dan jawapan “tidak pasti” tidak pernah menaikkan giliran haiwan.',
  'A person checks every bill with the clinic before the listing opens.': 'Setiap bil disemak oleh manusia dengan klinik sebelum iklan dibuka.',
  'Fake trailers': 'Treler palsu',
  'Most watched first': 'Paling banyak ditonton dahulu',
  'Our rule without its limit': 'Peraturan kami tanpa had',
  'No bot': 'Tiada bot',
  'Your films': 'Filem anda',
  'The animals you starred with. Come back to see how their bills are doing.':
    'Haiwan yang berlakon dengan haiwan anda. Kembali lagi untuk melihat perkembangan bil mereka.',
  'The vet bills': 'Bil klinik',
  'Film a sequel': 'Rakam sekuel',
  'Nothing new since your film.': 'Tiada perubahan sejak filem anda.',
  'The bill is paid. Thank you for helping.': 'Bilnya sudah dibayar. Terima kasih kerana membantu.',
  'Photos: Oxford-IIIT Pet Dataset, CC BY-SA 4.0': 'Foto: Oxford-IIIT Pet Dataset, CC BY-SA 4.0',
  'about 10 minutes to review each listing and call the clinic (our guess). Trailers need no staff and no server.':
    'kira-kira 10 minit untuk menyemak setiap iklan dan menelefon klinik (tekaan kami). Treler tidak memerlukan kakitangan atau pelayan.',
  'Buyers who pay RM 25:': 'Pembeli yang membayar RM 25:',
  'Shared trailers that bring a new one:': 'Treler dikongsi yang membawa treler baharu:',
  'The number of gifts is a guess, so slide it to 0 to see tickets alone. RM 25 tickets and trailers that bring new ones start at 0, because we have no data for them. Staff time assumes one new listing for each RM 150 raised, 10 minutes each, at RM 20 an hour. Refunds, support and bookkeeping are not counted. “Left over” is the money to run PetFinder.my minus hosting and staff time. We found no benchmark for selling a pet video to help an animal. The closest figures are app installs that turn into a purchase within 35 days: 0.7% in India and Southeast Asia, 2.0% overall. We start about halfway, at 1.4%, and only real visitors can tell. Sources:':
    'Bilangan hadiah ialah tekaan, jadi gerakkan ke 0 untuk melihat tiket sahaja. Tiket RM 25 dan treler yang membawa treler baharu bermula pada 0 kerana kami tiada data tentangnya. Masa kakitangan mengandaikan satu iklan baharu bagi setiap RM 150 yang dikutip, 10 minit setiap satu, pada RM 20 sejam. Bayaran balik, sokongan dan simpan kira tidak dikira. “Baki” ialah wang operasi PetFinder.my ditolak pengehosan dan masa kakitangan. Kami tidak menemui penanda aras bagi jualan video haiwan peliharaan untuk membantu haiwan. Angka terdekat ialah pemasangan aplikasi yang menjadi pembelian dalam 35 hari: 0.7% di India dan Asia Tenggara, 2.0% keseluruhan. Kami bermula di tengah-tengah, pada 1.4%, dan hanya pelawat sebenar boleh menentukannya. Sumber:',
  'times how well this animal’s trailers sell, softened by a square root,':
    'didarab dengan jualan treler haiwan ini, dilembutkan dengan punca kuasa dua,',
  'divided by the money still needed.': 'dibahagi dengan wang yang masih diperlukan.',
  'The sales rate starts at the average and is learned from real trailers, with some luck, so new animals get a try. Most trailers go to the first in line until that bill is paid.':
    'Kadar jualan bermula pada purata dan dipelajari daripada treler sebenar, dengan sedikit unsur tuah, supaya haiwan baharu mendapat peluang. Kebanyakan treler diberikan kepada haiwan pertama dalam giliran sehingga bilnya dibayar.',
  'We compared rules in a simulated year: 400 runs at launch size, 60 for a busy site. “Long waiters” are animals that really were still listed after 100 days in past PetFinder.my data. The rule does not know who they are; it only sees the model’s estimate. How strongly looks drive sales is our assumption, not a measurement. We chose the details of our rule on other simulated runs than the ones shown here.':
    'Kami membandingkan peraturan dalam simulasi setahun: 400 ulangan pada saiz pelancaran, 60 untuk laman sibuk. “Penunggu lama” ialah haiwan yang benar-benar masih disenaraikan selepas 100 hari dalam data lama PetFinder.my. Peraturan tidak tahu siapa mereka; ia hanya melihat anggaran model. Sejauh mana rupa mempengaruhi jualan ialah andaian kami, bukan ukuran. Butiran peraturan kami dipilih pada ulangan simulasi lain, bukan yang ditunjukkan di sini.',
  'Animals with plain photos wait longer': 'Haiwan dengan foto yang biasa menunggu lebih lama',
  'The simulation uses these same listings. Our photo score sees only part of what people see, so the real link may be stronger. Days a long waiter’s bill stays open, if the link is absent, as measured, or stronger:':
    'Simulasi menggunakan iklan yang sama. Skor foto kami hanya melihat sebahagian daripada apa yang dilihat orang, jadi kaitan sebenar mungkin lebih kuat. Bilangan hari bil penunggu lama kekal terbuka, jika kaitan itu tiada, seperti yang diukur, atau lebih kuat:',
  'Lowest photo scores': 'Skor foto terendah',
  'Second fifth': 'Satu perlima kedua',
  'Middle fifth': 'Satu perlima tengah',
  'Fourth fifth': 'Satu perlima keempat',
  'Highest photo scores': 'Skor foto tertinggi',
  'Which photo will get the most looks': 'Foto mana yang paling menarik perhatian',
  'The first network also scores the whole photo from 0 to 100, learned from page views on PetFinder.my. Rescuers can compare up to six photos of one animal. The score never changes an animal’s place in line.':
    'Rangkaian pertama juga memberi skor 0 hingga 100 kepada seluruh foto, dipelajari daripada paparan halaman di PetFinder.my. Penyelamat boleh membandingkan hingga enam foto seekor haiwan. Skor ini tidak pernah mengubah giliran haiwan.',
  'real average score of the photos it rates lowest and highest (a fifth each)':
    'purata skor sebenar bagi foto yang dinilai terendah dan tertinggi (satu perlima setiap satu)',
  'more to download, because the network that cuts out the pet does the scoring too':
    'tambahan muat turun, kerana rangkaian yang memotong gambar haiwan juga memberi skor',
  'Which photo should be on the poster?': 'Foto mana untuk poster?',
  'Most looks': 'Paling menarik',
  'Our model rates the best two about the same, so pick the one you like.':
    'Model kami menilai dua foto terbaik hampir sama, jadi pilih yang anda suka.',
  'Photos like this usually get fewer looks than most. If you have others, choose several at once and we compare them.':
    'Foto begini biasanya kurang menarik perhatian. Jika ada foto lain, pilih beberapa sekali gus dan kami akan membandingkannya.',
  'Show the numbers': 'Tunjukkan angka',
  'Staff time': 'Masa kakitangan',
  'Link between plain looks and a long wait': 'Kaitan rupa biasa dengan penantian lama',
  'Launch, none': 'Pelancaran, tiada',
  'Launch, measured': 'Pelancaran, diukur',
  'Launch, stronger': 'Pelancaran, lebih kuat',
  'Busy site, none': 'Laman sibuk, tiada',
  'Busy site, measured': 'Laman sibuk, diukur',
  'Busy site, stronger': 'Laman sibuk, lebih kuat',
  '“Smallest bill first” pays the most bills.': '“Bil terkecil dahulu” membayar paling banyak bil.',
  'Large bills wait longest.': 'Bil besar menunggu paling lama.',
  'to download once, plus a runtime of 15 MB (3.8 MB if the host compresses it)':
    'untuk dimuat turun sekali, serta enjin 15 MB (3.8 MB jika pelayan memampatkannya)',
  'Tenth of listings': 'Kumpulan sepersepuluh iklan',
  'The model said': 'Kata model',
  'Really waited': 'Benar-benar menunggu',
  'Predicted and actual share of long waits': 'Bahagian penantian lama yang diramal dan sebenar',
  'This photo may show more than one animal. Please use a photo of this one only, or a reviewer may reject it.':
    'Foto ini mungkin menunjukkan lebih daripada seekor haiwan. Sila gunakan foto haiwan ini sahaja, atau penyemak mungkin menolaknya.',
  'This photo may show more than one animal.': 'Foto ini mungkin menunjukkan lebih daripada seekor haiwan.',
  'The page reloads in the other language. A photo that is still being checked and a trailer you have not saved will be lost. Go on?':
    'Halaman akan dimuat semula dalam bahasa lain. Foto yang masih disemak dan treler yang belum disimpan akan hilang. Teruskan?',
  'Curtain call': 'Tunduk hormat',
  'Catering was gone before filming began': 'Makanan habis sebelum penggambaran',
  'Shaky camera caused by zoomies': 'Kamera bergegar kerana lari pecut',
  'Filmed between naps': 'Dirakam antara waktu tidur',
  'The vacuum cleaner was not invited back': 'Penyedut habuk tidak dijemput lagi',
  'Missing props may be under the sofa': 'Barang hilang mungkin di bawah sofa',
  'Demo: no real money moved': 'Demo: tiada wang sebenar dipindahkan',
  'Your shop could be here': 'Kedai anda boleh berada di sini',
  'Demo: sponsorship is simulated': 'Demo: tajaan ini simulasi',
  'Only with a ticket: the curtain call.': 'Hanya dengan tiket: babak tunduk hormat.',
  'Plus HD video of all four movies for 24 hours, no advert at the end, and every poster.':
    'Serta video HD untuk keempat-empat filem selama 24 jam, tanpa iklan di hujung, dan semua poster.',
  'Both pets bow on a stage': 'Kedua-dua haiwan tunduk hormat di pentas',
  'A ticket adds the curtain call scene, HD, all posters, and no advert at the end.':
    'Tiket menambah babak tunduk hormat, video HD, semua poster, dan tiada iklan di hujung.',
  'Open your last trailer': 'Buka treler terakhir anda',
  'Your photo is still here.': 'Foto anda masih ada.',
  '“Put your pet in a movie”. Our rule picks the co-star, not the page the visitor came from. Each shared trailer brings its own link back.':
    '“Jadikan haiwan anda bintang filem”. Peraturan kami memilih rakan lakonan, bukan halaman asal pelawat. Setiap treler yang dikongsi membawa pautannya sendiri.',
  'Where would 50,000 trailers a month come from? PetFinder.my had': 'Dari mana datangnya 50,000 treler sebulan? PetFinder.my ada',
  'more than 22,000 pets up for adoption': 'lebih 22,000 haiwan untuk diambil sebagai haiwan angkat',
  'when SAYS wrote about it, so that is about two trailers for each listing. We found no public visitor numbers, so only a trial can tell if that is realistic.':
    'semasa SAYS menulis tentangnya, iaitu kira-kira dua treler bagi setiap iklan. Kami tidak menemui angka pelawat awam, jadi hanya percubaan boleh menunjukkan sama ada ia realistik.',
  'What if visitors choose the animal themselves?': 'Bagaimana jika pelawat memilih sendiri haiwan itu?',
  'Links from friends, shop posters and the “Star with” button do that. Days are for long waiters.':
    'Pautan daripada rakan, poster kedai dan butang “Berlakon dengan” berbuat begitu. Bilangan hari ialah untuk penunggu lama.',
  'Visitors who choose the animal': 'Pelawat yang memilih haiwan',
  'Days open, long waiters': 'Hari terbuka, penunggu lama',
  'Highest risk first': 'Risiko tertinggi dahulu',
  'At launch size the help is small.': 'Pada saiz pelancaran, bantuannya kecil.',
  'How to read the days.': 'Cara membaca bilangan hari.',
  'It starts small, and we do not know yet if people will buy.': 'Ia bermula kecil, dan kami belum tahu sama ada orang akan membeli.',
  'Left over': 'Baki',
  '1,000 trailers a month would bring vets about RM 197: RM 97 from tickets, if 1.4% buy one, and RM 100 if two shops give RM 50. Both are guesses. No real visitor has tried this yet.':
    '1,000 treler sebulan akan membawa kira-kira RM 197 kepada klinik: RM 97 daripada tiket, jika 1.4% membelinya, dan RM 100 jika dua kedai memberi RM 50. Kedua-duanya tekaan. Belum ada pelawat sebenar yang mencubanya.',
  Breed: 'Baka',
  'Mixed or village': 'Campuran atau kampung',
  Pedigree: 'Baka tulen',
  'Every open bill is paid.': 'Semua bil terbuka sudah dibayar.',
  'In this demo the monthly choice is only stored. Nothing repeats.': 'Dalam demo ini, pilihan bulanan hanya disimpan. Tiada apa-apa diulang.',
  'We have no usual price for this, so ask the clinic what it covers.': 'Kami tiada harga biasa untuk ini, jadi tanya klinik apa yang termasuk.',
  'We have no usual price for this. It is a large bill, so ask the clinic what it covers.':
    'Kami tiada harga biasa untuk ini. Bil ini besar, jadi tanya klinik apa yang termasuk.',
  vaccination: 'vaksin',
  'parasite and skin treatment': 'rawatan kutu dan kulit',
  surgery: 'pembedahan',
  'Delete my demo tickets and listings?': 'Padam tiket dan iklan demo saya?',
  'Reset the demo': 'Set semula demo',
  'Demo reset': 'Demo sudah diset semula',
  'What the models do, how well they do it, and what we do not know yet.':
    'Apa yang dibuat oleh model, sebaik mana hasilnya, dan apa yang kami belum tahu.',
  'A rule casts the rescue, not looks.': 'Peraturan memilih haiwan, bukan rupa.',
  'The movie is made on the visitor’s device.': 'Filem dibuat dalam peranti pelawat.',
  'How it would run on PetFinder.my': 'Bagaimana ia berjalan di PetFinder.my',
  'One button on each listing page:': 'Satu butang pada setiap halaman iklan:',
  'Money goes into the medical fund PetFinder.my already runs,': 'Wang masuk ke tabung perubatan yang sudah diurus oleh PetFinder.my,',
  'marked for one animal, and is released to the clinic against its invoice.':
    'ditandakan untuk seekor haiwan, dan dibayar kepada klinik berdasarkan invois.',
  'Work for the team:': 'Kerja untuk pasukan:',
  'What the trailers could raise': 'Berapa yang boleh dikumpul',
  'Trailers that end in a ticket:': 'Treler yang berakhir dengan tiket:',
  'RM 50 gifts from shops a month:': 'Sumbangan RM 50 daripada kedai sebulan:',
  'Trailers a month:': 'Treler sebulan:',
  'The same shares at three sizes': 'Peratusan yang sama pada tiga saiz',
  'Trailers a month': 'Treler sebulan',
  'For vet bills': 'Untuk bil klinik',
  'To run PetFinder.my': 'Untuk operasi PetFinder.my',
  Hosting: 'Pengehosan',
  ', QR fee 1.5%': ', caj QR 1.5%',
  '. Hosting: static files are free on Cloudflare Pages; $5 a month covers the shared ledger if it outgrows the free plan.':
    '. Pengehosan: fail statik percuma di Cloudflare Pages; $5 sebulan menampung lejar bersama jika melebihi pelan percuma.',
  'Who gets the second lead': 'Siapa dapat watak kedua',
  'If visitors pick, the cutest animals win and the rest wait. So the studio casts by a rule:':
    'Jika pelawat memilih, haiwan paling comel menang dan yang lain menunggu. Jadi studio memilih dengan peraturan:',
  'chance of a long wait for a home,': 'kemungkinan lama menunggu rumah,',
  'Busy site: 1,500 trailers a day': 'Laman sibuk: 1,500 treler sehari',
  'Launch: 1,000 trailers a month': 'Pelancaran: 1,000 treler sebulan',
  'What this means': 'Maksudnya',
  Rule: 'Peraturan',
  'Days open, everyone else': 'Hari terbuka, haiwan lain',
  'Bills paid': 'Bil dibayar',
  'Raised for vets': 'Kutipan untuk klinik',
  'Visitors pick the cutest': 'Pelawat pilih yang paling comel',
  Random: 'Rawak',
  'Oldest bill first': 'Bil paling lama dahulu',
  'Smallest bill first': 'Bil paling kecil dahulu',
  'Our rule': 'Peraturan kami',
  'Our rule has a price.': 'Peraturan kami ada harganya.',
  'The risk score does the work.': 'Skor risiko memainkan peranan utama.',
  'Two small networks look at your photo': 'Dua rangkaian kecil melihat foto anda',
  'The first cuts out the pet, checks that there is a cat or dog, and makes a fingerprint that catches reused photos in rescue listings. The second finds the head, so the movies can keep it in view. Both run in your browser, so a trailer costs us nothing to make.':
    'Yang pertama memotong gambar haiwan, menyemak sama ada ia kucing atau anjing, dan membuat cap jari yang mengesan foto diguna semula dalam iklan. Yang kedua mencari kepala, supaya filem dapat memastikan muka kelihatan. Kedua-duanya berjalan dalam pelayar anda, jadi kami tidak menanggung kos untuk membuat treler.',
  'The outline score leaves out the thin border the annotators left undecided. We watched it while tuning the last step, which repairs collars; that step adds less than half a point.':
    'Skor garis bentuk tidak mengira sempadan nipis yang tidak ditentukan oleh penanda. Kami melihat skor ini semasa melaras langkah terakhir, iaitu membaiki kolar; langkah itu menambah kurang daripada setengah mata.',
  'Reused photos it catches, compared with a standard image hash': 'Foto diguna semula yang dikesan, berbanding cincangan imej biasa',
  'of cats and dogs told apart': 'kucing dan anjing dibezakan dengan betul',
  'Chance of a long wait': 'Kemungkinan menunggu lama',
  'What this version cannot do': 'Apa yang versi ini tidak boleh buat',
  'It knows cats and dogs only. Rabbits, toys and people were not tested as “no pet” photos.':
    'Ia hanya mengenali kucing dan anjing. Arnab, anak patung dan orang tidak diuji sebagai foto “tiada haiwan”.',
  'The cut-out can miss thin tails and whiskers, include a hand that holds the pet, or lose the part a hand covers. Your cut-out appears next to the samples, so look before you pay.':
    'Potongan gambar mungkin tertinggal ekor nipis dan misai, termasuk tangan yang memegang haiwan, atau hilang bahagian yang ditutup tangan. Potongan anda muncul di sebelah contoh, jadi lihat dahulu sebelum membayar.',
  'The box office lives in this browser. A real launch needs a shared ledger on a server.':
    'Rekod kutipan hanya disimpan dalam pelayar ini. Pelancaran sebenar memerlukan lejar bersama pada pelayan.',
  'The effect of the opening gift, the ticket price and the share of buyers all need a real test in Malaysia.':
    'Kesan sumbangan pembukaan, harga tiket dan peratusan pembeli semuanya perlu diuji di Malaysia.',
  'We measured the cut-out on one public photo collection. On PetFinder.my photos we could only check that it finds the animal, not how clean the edge is.':
    'Kami mengukur potongan gambar pada satu koleksi foto awam. Pada foto PetFinder.my kami hanya dapat menyemak bahawa ia menemui haiwan, bukan sekemas mana tepinya.',
  'The usual price ranges a reviewer sees are our own rough guide, not clinic data.':
    'Julat harga biasa yang dilihat penyemak ialah panduan kasar kami sendiri, bukan data klinik.',
  'The Malay text was written with AI help. No native speaker has checked it yet.':
    'Teks bahasa Melayu ditulis dengan bantuan AI. Belum ada penutur jati yang menyemaknya.',
  Credits: 'Penghargaan',
  'Demo animals (all from photos the networks never saw in training) and training photos:':
    'Haiwan demo (semua daripada foto yang tidak pernah dilihat rangkaian semasa latihan) dan foto latihan:',
  ', Parkhi, Vedaldi, Zisserman and Jawahar, CC BY-SA 4.0, cut out and given invented names and stories. Long-wait model, photo score and simulation: data from PetFinder.my (Adoption Prediction and Pawpularity, on Kaggle). None of its photos or listings are on this site. Neutering prices follow the':
    ', Parkhi, Vedaldi, Zisserman dan Jawahar, CC BY-SA 4.0, dipotong serta diberi nama dan kisah rekaan. Model tempoh menunggu, skor foto dan simulasi: data daripada PetFinder.my (Adoption Prediction dan Pawpularity, di Kaggle). Tiada foto atau iklannya di laman ini. Harga pemandulan mengikut senarai',
  'SPCA Selangor clinic': 'klinik SPCA Selangor',
  'list; other bills are examples. Fonts: Limelight, Instrument Sans, Bangers, Michroma, Special Elite, Lobster (SIL OFL). Runtime: ONNX Runtime Web (MIT), qrcode-generator (MIT). Music is synthesised in your browser.':
    '; bil lain ialah contoh. Fon: Limelight, Instrument Sans, Bangers, Michroma, Special Elite, Lobster (SIL OFL). Perisian: ONNX Runtime Web (MIT), qrcode-generator (MIT). Muzik disintesis dalam pelayar anda.',
  Resaved: 'Disimpan semula',
  Mirrored: 'Dicerminkan',
  'Cropped 10%': 'Dipotong 10%',
  'Cropped 25%': 'Dipotong 25%',
  'Cropped 40%': 'Dipotong 40%',
  Recoloured: 'Warna diubah',
  'Tilted 8°': 'Disengetkan 8°',
  // problems
  'A picture could not be loaded. Please reload the page.': 'Satu gambar gagal dimuatkan. Sila muat semula halaman.',
  'This browser did not start the sound. Please press “Film again”.': 'Pelayar ini tidak memulakan bunyi. Sila tekan “Rakam semula”.',
  'This browser cannot record video. The poster still works.': 'Pelayar ini tidak boleh merakam video. Poster masih boleh disimpan.',
  'Recording stopped because the tab was hidden. Keep it open and try again.':
    'Rakaman terhenti kerana tab disembunyikan. Biarkan ia terbuka dan cuba lagi.',
  'Recording was stopped.': 'Rakaman dihentikan.',
  'The photo model did not download. Check your connection, then choose the photo again.':
    'Model foto gagal dimuat turun. Semak sambungan anda, kemudian pilih foto itu semula.',
  'That file is over 40 MB. Please pick a smaller photo.': 'Fail itu melebihi 40 MB. Sila pilih foto yang lebih kecil.',
  'This browser cannot open that file. Please use a JPG, PNG or WebP photo.':
    'Pelayar ini tidak boleh membuka fail itu. Sila guna foto JPG, PNG atau WebP.',
  'That photo is too small. Please use one at least 120 pixels wide.':
    'Foto itu terlalu kecil. Sila guna foto selebar sekurang-kurangnya 120 piksel.',
  'We could not find a cat or dog in this photo. Try one where your pet fills most of the picture.':
    'Kami tidak menemui kucing atau anjing dalam foto ini. Cuba foto yang hampir penuh dengan haiwan anda.',
  'Your pet is very small in this photo. Try a closer one.': 'Haiwan anda terlalu kecil dalam foto ini. Cuba foto yang lebih dekat.',
  'We could not separate your pet from the background. Try a photo with a plainer background.':
    'Kami tidak dapat memisahkan haiwan anda daripada latar. Cuba foto dengan latar yang lebih kosong.',
  'The studio could not start. Please reload the page.': 'Studio gagal dimulakan. Sila muat semula halaman.',
};
const sp = s => ({ cat: 'kucing', dog: 'anjing' })[s] || s,
  P = (a, f) => [a, f];
const reason = s => s.split(', and ').map(tr).join(', dan ');
const patterns = [
  P(
    /^To reach RM 5,000 a month at this share of buyers, people must start ([\d,]+) trailers\.$/,
    n => `Untuk mencapai RM 5,000 sebulan pada peratusan pembeli ini, orang ramai perlu memulakan ${n} treler.`,
  ),
  P(
    /^This already counts that our casting rule sells ([\d.]+%) less than showing every animal equally often, .+$/,
    p =>
      `Ini sudah mengambil kira bahawa peraturan kami menjual ${p} kurang berbanding menunjukkan setiap haiwan sama kerap, seperti dalam simulasi pada saiz pelancaran.`,
  ),
  P(
    /^On the same runs, bills of long waiters stay open ([\d,]+) days less \(give or take ([\d,]+)\) than if visitors pick, and ([\d,]+) days less \(give or take ([\d,]+)\) than with “smallest bill first”\.$/,
    (a, b, c, d) =>
      `Pada ulangan yang sama, bil penunggu lama terbuka ${a} hari kurang (lebih kurang ${b}) berbanding jika pelawat memilih, dan ${c} hari kurang (lebih kurang ${d}) berbanding “bil terkecil dahulu”.`,
  ),
  P(
    /^At launch size it raises ([\d.]+%) less than letting visitors pick, and ([\d.]+%) less on a busy site\. If looks matter less or more than we assume, the gap is ([\d.]+%) to ([\d.]+%) at launch and ([\d.]+%) to ([\d.]+%) on a busy site\.$/,
    (a, b, c, d, e, f) =>
      `Pada saiz pelancaran, kutipannya ${a} kurang berbanding pelawat memilih sendiri, dan ${b} kurang di laman sibuk. Jika rupa kurang atau lebih penting daripada andaian kami, jurangnya ${c} hingga ${d} semasa pelancaran dan ${e} hingga ${f} di laman sibuk.`,
  ),
  P(
    /^It pays about ([\d,]+) bills at launch against ([\d,]+) with ours, and everyone else waits ([\d,]+) days instead of ([\d,]+)\. Our rule gives that up .+$/,
    (a, b, c, d) =>
      `Ia membayar kira-kira ${a} bil semasa pelancaran berbanding ${b} dengan peraturan kami, dan haiwan lain menunggu ${c} hari, bukan ${d}. Peraturan kami melepaskan kelebihan itu untuk membantu penunggu lama dahulu. Itu satu pilihan, bukan bukti.`,
  ),
  P(
    /^At launch size the dearest fifth of bills stay open ([\d,]+) days, about as long as if nobody paid anything, and ([\d,]+) if visitors pick\. .+$/,
    (a, b) =>
      `Pada saiz pelancaran, satu perlima bil termahal terbuka ${a} hari, hampir sama seperti tiada sesiapa membayar, dan ${b} jika pelawat memilih. Hadiah kedai dan tiket “bayar baki” adalah untuk bil ini.`,
  ),
  P(
    /^Without it, our rule would raise (RM [\d.,]+) instead of (RM [\d.,]+) at launch, but long waiters would stay open ([\d,]+) days\. Without the sales rate, they would stay open ([\d,]+) days, .+: ([\d.]+%) more at launch and ([\d.]+%) more on a busy site\. Which model .+ stay open ([\d,]+) days, with age alone ([\d,]+)\.$/,
    (a, b, d, e, f, g, h, i) =>
      `Tanpanya, peraturan kami akan mengutip ${a}, bukan ${b}, semasa pelancaran, tetapi bil penunggu lama akan terbuka selama ${d} hari. Tanpa kadar jualan, bil itu terbuka selama ${e} hari, hampir sama seperti sekarang. Kadar jualan terutamanya menambah wang: ${f} lebih semasa pelancaran dan ${g} lebih di laman sibuk. Jenis model hampir tidak penting: dengan regresi logistik bil terbuka ${h} hari, dengan umur sahaja ${i} hari.`,
  ),
  P(
    /^Simulated first year with 1,000 trailers a month: .+ home, ([\d.]+%) have their bill paid by the end of the year\. With the smallest bill first it is ([\d.]+%), and if visitors picked, ([\d.]+%)\. The price: ([\d.]+%) less money than letting visitors pick\.$/,
    (a, b, c, d) =>
      `Simulasi tahun pertama dengan 1,000 treler sebulan: daripada haiwan yang lama menunggu rumah, ${a} mendapat bilnya dibayar menjelang hujung tahun. Dengan bil terkecil dahulu ${b}, dan jika pelawat memilih ${c}. Harganya: kutipan ${d} kurang berbanding pelawat memilih sendiri.`,
  ),
  P(
    /^The photo looks like a (cat|dog), but the form says (Cat|Dog)\.$/,
    (a, b) => `Foto ini kelihatan seperti ${a === 'cat' ? 'kucing' : 'anjing'}, tetapi borang menyatakan ${b === 'Cat' ? 'kucing' : 'anjing'}.`,
  ),
  P(/^the clinic says this treatment cannot wait$/, () => 'klinik mengatakan rawatan ini tidak boleh menunggu'),
  P(/^little is left to pay$/, () => 'baki bilnya tinggal sedikit'),
  P(/^This ticket paid (RM [\d.,]+) of (.+)’s vet bill$/, (a, n) => `Tiket ini membayar ${a} daripada bil klinik ${n}`),
  P(/^This ticket paid (RM [\d.,]+) for vet bills$/, a => `Tiket ini membayar ${a} untuk bil klinik`),
  P(
    /^RM 50 opens a vet bill like (.+)’s and puts your name on every free trailer\.$/,
    n => `RM 50 membuka bil klinik seperti bil ${n} dan meletakkan nama anda pada setiap treler percuma.`,
  ),
  P(/^An extra scene where (.+) and (.+) take a bow\.$/, (a, b) => `Babak tambahan: ${a === 'your pet' ? 'haiwan anda' : a} dan ${b} tunduk hormat.`),
  P(/^(.+) is no longer waiting\. Another tab rejected the listing\.$/, n => `${n} tidak lagi menunggu. Iklan itu ditolak dalam tab lain.`),
  P(
    /^Bills of long waiters stay open (\d+) days on average, against (\d+) if visitors pick\. By the end of the year ([\d.]+%) of them are paid, against ([\d.]+%)\. All together about ([\d,]+) of ([\d,]+) bills are paid\. If only 0\.7% buy, the lead over “smallest bill first” is ([\d,]+) days \(give or take ([\d,]+)\)\.$/,
    (a, b, c, d, e, f, g, h) =>
      `Bil penunggu lama terbuka selama purata ${a} hari, berbanding ${b} jika pelawat memilih. Menjelang hujung tahun ${c} daripadanya dibayar, berbanding ${d}. Secara keseluruhan kira-kira ${e} daripada ${f} bil dibayar. Jika hanya 0.7% membeli, kelebihan berbanding “bil terkecil dahulu” ialah ${g} hari (lebih kurang ${h}).`,
  ),
  P(
    /^Days are counted to the end of the year.+most at risk, ([\d.]+%) really waited over 100 days\.$/,
    p =>
      `Hari dikira hingga hujung tahun, termasuk bil yang masih terbuka ketika itu. Model hanya tepat pada sebahagian masa: daripada satu perlima yang dianggap paling berisiko, ${p} benar-benar menunggu lebih 100 hari.`,
  ),
  P(
    /^of heads found on ([\d,]+) photos kept aside: .+ In ([\d,]+) frames of the movies, ([\d.]+%) of the hand-drawn head box was visible on average, and at least 60% in ([\d.]+%) of frames\. In the worst frame only ([\d.]+%) was visible$/,
    (n, f, m, o, w) =>
      `kepala ditemui pada ${n} foto yang diasingkan: titik tengahnya berada dalam kotak kepala yang dilukis tangan. Dalam ${f} bingkai filem, purata ${m} daripada kotak kepala itu kelihatan, dan sekurang-kurangnya 60% dalam ${o} daripada bingkai. Dalam bingkai paling teruk hanya ${w} kelihatan`,
  ),
  P(/^Simulate giving (RM [\d.,]+)$/, t => `Simulasikan sumbangan ${t}`),
  P(
    /^Only (\d+) open bills? still needs? a gift, so you would pay (RM [\d.,]+)\.$/,
    (n, t) => `Hanya ${n} bil terbuka masih memerlukan sumbangan, jadi anda akan bayar ${t}.`,
  ),
  P(
    /^This shop’s gift is saved only on the device that made it \(demo\)\. (.+)$/,
    r => `Sumbangan kedai ini hanya disimpan dalam peranti yang membuatnya (demo). ${tr(r)}`,
  ),
  P(/^(.+) is waiting for a co-star\.$/, n => `${n} menunggu rakan lakonan.`),
  P(/^((?:(?!\. ).)+) is next in line\.$/, n => `Giliran seterusnya ${n}.`),
  P(/^Every bill (.+) helped with is paid\. (.+)$/, (s, r) => `Semua bil yang dibantu oleh ${s} sudah dibayar. ${tr(r)}`),
  P(/^That animal is no longer listed\. (.+)$/, r => `Haiwan itu tidak lagi disenaraikan. ${tr(r)}`),
  P(/^([\d,]+) a day$/, n => `${n} sehari`),
  P(/^With (.+?), (\d+) films\. (.+)$/, (a, n, r) => `Bersama ${a}, ${n} filem. ${tr(r)}`),
  P(/^With (.+?)\. (RM .+|The bill is paid.+)$/, (a, r) => `Bersama ${a}. ${tr(r)}`),
  P(/^(RM [\d.,]+) for (.+) is paid\. Thank you\.$/, (x, n) => `${x} untuk ${tr(n)} sudah dibayar. Terima kasih.`),
  P(/^(RM [\d.,]+) of it came from you\.$/, x => `${x} daripadanya daripada anda.`),
  P(/^(RM [\d.,]+ of it came from you\.) (.+)$/, (x, r) => `${tr(x)} ${tr(r)}`),
  P(
    /^(.+) And (\d+) more of your co-stars got help: see “Now showing”\.$/,
    (r, n) => `${tr(r)} Dan ${n} lagi rakan lakonan anda dibantu: lihat “Sedang ditayangkan”.`,
  ),
  P(/^Film a sequel with (.+)$/, a => `Rakam sekuel bersama ${a}`),
  P(/^(RM [\d.,]+) came in from others since your film\.$/, x => `${x} diterima daripada orang lain sejak filem anda.`),
  P(
    /^(.+) got (RM [\d.,]+) since your last visit\. (RM [\d.,]+) to go\.$/,
    (a, x, l) => `${a} menerima ${x} sejak lawatan terakhir anda. Perlu ${l} lagi.`,
  ),
  P(
    /^With 10,000 fake trailers a day, a cheater’s bill is paid (\d+) days earlier if .+, and (-?\d+) days earlier under our rule\. .+$/,
    (a, b) =>
      `Dengan 10,000 treler palsu sehari, bil si penipu dibayar ${a} hari lebih awal jika haiwan paling banyak ditonton didahulukan, dan ${b} hari lebih awal dengan peraturan kami. Bagi bot, satu treler sehari sudah mencukupi dalam kes pertama.`,
  ),
  P(/^Good news: (.+)’s bill is paid\.(?: (.+))?$/, (a, r) => `Berita baik: bil ${a} sudah dibayar.${r ? ` ${tr(r)}` : ''}`),
  P(/^Opening gift: (.+)\.$/, n => `Sumbangan pembukaan: ${n}.`),
  P(
    /^This bill is higher than usual for (.+) \((RM [\d.,]+) to (RM [\d.,]+)\)\. Ask the clinic why\.$/,
    (n, a, b) => `Bil ini lebih tinggi daripada biasa untuk ${tr(n)} (${a} hingga ${b}). Tanya klinik sebabnya.`,
  ),
  P(
    /^This bill is (below|within) the usual range for (.+) \((RM [\d.,]+) to (RM [\d.,]+)\)\.$/,
    (w, n, a, b) => `Bil ini ${w === 'below' ? 'di bawah' : 'dalam'} julat biasa untuk ${tr(n)} (${a} hingga ${b}).`,
  ),
  P(
    /^(.+)\. Co-starring (.+), who needs help with a vet bill \(demo\): (\S+)$/,
    (t, n, l) => `${t}. Bersama ${n}, yang memerlukan bantuan untuk bil klinik (demo): ${l}`,
  ),
  P(
    /^a month for vet bills: (RM [\d.,]+) from ([\d,]+) tickets, (RM [\d.,]+) from opening gifts$/,
    (a, n, b) => `sebulan untuk bil klinik: ${a} daripada ${n} tiket, ${b} daripada sumbangan pembukaan`,
  ),
  P(
    /^(RM [\d.,]+) more to run PetFinder\.my\. Hosting (about )?(RM [\d.,]+), making the videos RM 0\.$/,
    (a, x, b) => `${a} lagi untuk operasi PetFinder.my. Pengehosan ${x ? 'kira-kira ' : ''}${b}, membuat video RM 0.`,
  ),
  P(/^Enough to neuter ([\d,]+) animals? at an average of RM 150\.$/, n => `Cukup untuk memandulkan ${n} ekor haiwan pada purata RM 150.`),
  P(
    /^Two small networks cut out the pet \(([\d.]+%) overlap\) and find its head\. A trailer costs us RM 0 to make\.$/,
    p => `Dua rangkaian kecil memotong gambar haiwan (pertindihan ${p}) dan mencari kepalanya. Kos membuat treler ialah RM 0.`,
  ),
  P(
    /^overlap with hand-drawn outlines on ([\d,]+) photos the network never saw, measured on the finished cut-out in the browser\. If the ([\d,]+) refused photos count as zero, it is ([\d.]+%)\. A plain oval gets ([\d.]+%)$/,
    (n, r, p, o) =>
      `pertindihan dengan garis bentuk lukisan tangan pada ${n} foto yang tidak pernah dilihat rangkaian, diukur pada potongan siap dalam pelayar. Jika ${r} foto yang ditolak dikira sifar, ia ${p}. Bujur biasa mendapat ${o}`,
  ),
  P(
    /^of ([\d,]+) pet-free crops refused, and ([\d,]+) of ([\d,]+) real pets, mostly ones that were tiny in the picture\. The crops come from the same photo collection$/,
    (n, r, a) =>
      `daripada ${n} keratan tanpa haiwan ditolak, dan ${r} daripada ${a} haiwan sebenar, kebanyakannya yang sangat kecil dalam gambar. Keratan itu daripada koleksi foto yang sama`,
  ),
  P(/^([\d.]+%) (ours|image hash)$/, (p, w) => `${p} ${w === 'ours' ? 'kami' : 'cincangan imej'}`),
  P(/^predicted ([\d.]+%), actual ([\d.]+%)$/, (a, b) => `ramalan ${a}, sebenar ${b}`),
  P(
    /^1,200 unseen photos\. Both methods.+ in 1 of ([\d,]+) pairs, the hash in 1 of ([\d,]+)\. So a match.+$/,
    (a, b) =>
      `1,200 foto yang belum pernah dilihat. Kedua-dua kaedah dilaras pada foto lain supaya paling banyak 1 amaran palsu bagi 10,000 pasangan, dan cincangan juga menyemak imej cermin. Haiwan yang serupa ialah kes sukar: antara dua foto berbeza daripada baka yang sama, kaedah kami memberi amaran palsu dalam 1 daripada ${a} pasangan, cincangan dalam 1 daripada ${b}. Jadi padanan tidak pernah menolak iklan. Ia meminta petugas melihatnya. Rangkaian dilatih dengan suntingan yang serupa, dan cincangan mudah memang lemah terhadap foto yang dipotong. Kami menguji salinan satu foto yang diubah, bukan foto baharu haiwan yang sama.`,
  ),
  P(
    /^Trained on ([\d,]+) past PetFinder\.my listings, ([\d.]+%) of which.+ \(AUC\) ([\d.]+), against ([\d.]+) for a simple model with the same facts and ([\d.]+) for age alone\. .+ \(([\d,]+) in all\)\. .+$/,
    (n, b, x, y, z, k) =>
      `Dilatih dengan ${n} iklan lama PetFinder.my; ${b} daripadanya masih menunggu selepas 100 hari. Ia hanya menggunakan fakta tentang haiwan. Bilangan foto, panjang teks dan bayaran tidak digunakan kerana pengiklan boleh mengubahnya untuk memotong giliran. Skor susunan (AUC) ${x}, berbanding ${y} untuk model mudah dan ${z} untuk umur sahaja. Ia sentiasa diuji pada penyelamat yang belum pernah dilihatnya (${k} semuanya). Bar: berapa yang benar-benar menunggu dalam setiap sepersepuluh iklan. Garis hitam: ramalan model.`,
  ),
  P(
    /^We scored the first photo of ([\d,]+) past PetFinder\.my listings\. In the fifth with the lowest scores, ([\d.]+%) of .+ In the fifth with the highest, ([\d.]+%)\. .+$/,
    (n, a, b) =>
      `Kami memberi skor kepada foto pertama ${n} iklan lama PetFinder.my. Dalam satu perlima dengan skor terendah, ${a} haiwan masih menunggu selepas 100 hari. Dalam satu perlima dengan skor tertinggi, ${b}. Foto mungkin bukan puncanya: umur dan kesihatan juga kelihatan padanya. Apabila fakta dalam borang disamakan, kaitan itu lebih lemah tetapi masih ada.`,
  ),
  P(
    /^of photo pairs put in the right order .+ on ([\d,]+) photos set aside\. Guessing gets 50%$/,
    n =>
      `pasangan foto disusun dengan betul apabila skor sebenarnya berbeza sekurang-kurangnya 20 mata, pada ${n} foto yang diasingkan. Meneka mendapat 50%`,
  ),
  P(/^(\d+) and (\d+)$/, (a, b) => `${a} dan ${b}`),
  P(
    /^of cats and dogs told apart on ([\d,]+) real PetFinder\.my listing photos, after refusing ([\d.]+%) of them as “no pet”$/,
    (n, r) => `kucing dan anjing dibezakan dengan betul pada ${n} foto iklan sebenar PetFinder.my, selepas ${r} ditolak sebagai “tiada haiwan”`,
  ),
  P(
    /^Trained on ([\d,]+) photos\. It is a hint, not a judge: rank correlation is ([\d.]+)\. .+ right only ([\d.]+%) of the time, .+ In ([\d,]+) listings with several photos, .+ the others ([\d.]+%) of the time, .+$/,
    (n, s, c, k, f) =>
      `Dilatih dengan ${n} foto. Ia petunjuk, bukan hakim: korelasi susunan ialah ${s}. Jika dua skor berbeza kurang daripada 6 mata, ia betul hanya ${c} daripada masa, jadi laman ini menganggapnya seri. Dalam ${k} iklan dengan beberapa foto, foto yang diletakkan dahulu oleh penyelamat mengalahkan yang lain ${f} daripada masa, hampir sama seperti nasib. Mungkin penyelamat jarang memilih berdasarkan rupa, atau skor ini lemah untuk membandingkan foto haiwan yang sama. Kami tidak dapat memastikannya tanpa ujian sebenar.`,
  ),
  P(/^Checking photo (\d+) of (\d+)…$/, (a, b) => `Menyemak foto ${a} daripada ${b}…`),
  P(/^Photo (\d+)$/, n => `Foto ${n}`),
  P(
    /^Photo (\d+) will probably get the most looks\. .+$/,
    n => `Foto ${n} mungkin paling menarik perhatian. Model ini kerap silap, jadi pilih foto lain jika anda lebih tahu.`,
  ),
  P(
    /^This photo will probably get more looks than about (\d) in 10 photos on PetFinder\.my\.$/,
    n => `Foto ini mungkin lebih menarik perhatian daripada kira-kira ${n} dalam 10 foto di PetFinder.my.`,
  ),
  P(/^We could not use photo ([\d, ]+)\.$/, n => `Kami tidak dapat menggunakan foto ${n}.`),
  P(
    /^We compare (\d+) photos at a time and left the rest out\.$/,
    n => `Kami membandingkan ${n} foto setiap kali, jadi yang selebihnya tidak digunakan.`,
  ),
  P(/^there is a (\d+)% chance of waiting over 100 days for a home$/, n => `ada ${n}% kemungkinan menunggu lebih 100 hari untuk dapat rumah`),
  P(/^visitors buy tickets for them often$/, () => 'ramai pelawat membeli tiket untuknya'),
  P(/^Cast because (.+)\.$/, s => `Dipilih kerana ${reason(s)}.`),
  P(/^Co-starring (.+)$/, n => `Bersama ${n}`),
  P(/^(.+) says thank you\. Free trailers still work\.$/, n => `${n} mengucapkan terima kasih. Treler percuma masih boleh dibuat.`),
  P(
    /^(RM [\d.,]+) to go for (.+?)\. (.+) gave the opening (RM [\d.,]+)\.$/,
    (l, n, s, g) => `Perlu ${l} lagi untuk ${tr(n)}. ${s} memberi ${g} yang pertama.`,
  ),
  P(/^(RM [\d.,]+) to go for (.+?)(\.?)$/, (l, n, d) => `Perlu ${l} lagi untuk ${tr(n)}${d}`),
  P(/^(RM [\d.,]+) to go$/, l => `Perlu ${l} lagi`),
  P(/^paid, (.+)$/, n => `selesai, ${tr(n)}`),
  P(/^of (RM [\d.,]+) for (.+)$/, (b, n) => `daripada ${b} untuk ${tr(n)}`),
  P(
    /^Your ticket: (RM [\d.,]+) for vet bills, starting with (.+)’s, (RM [\d.,]+) to run PetFinder\.my, (RM [\d.,]+) payment fee\.$/,
    (a, n, b, c) => `Tiket anda: ${a} untuk bil klinik bermula dengan ${n}, ${b} untuk operasi PetFinder.my, ${c} caj bayaran.`,
  ),
  P(
    /^Ticket (\S+) covers HD trailers of all four movies until (.+) (today|tomorrow)\.$/,
    (i, t, d) => `Tiket ${i} sah untuk treler HD keempat-empat filem hingga ${t} ${d === 'today' ? 'hari ini' : 'esok'}.`,
  ),
  P(
    /^Found a (cat|dog)\. Your photo stayed on this device\.( Now give them a name\.)?$/,
    (s, n) => `${s === 'cat' ? 'Kucing' : 'Anjing'} ditemui. Foto anda kekal dalam peranti ini.${n ? ' Sekarang beri nama.' : ''}`,
  ),
  P(
    /^Found a (cat|dog)\. We found no match with other open bills\.$/,
    s => `${s === 'cat' ? 'Kucing' : 'Anjing'} ditemui. Kami tidak menemui padanan dengan bil terbuka lain.`,
  ),
  P(
    /^(.+) is a sample (cat|dog)\. Your own photo will stay on this device\.$/,
    (n, s) => `${n} ialah ${sp(s)} contoh. Foto anda sendiri akan kekal dalam peranti ini.`,
  ),
  P(/^(\d+) of (\d+) MB$/, (a, b) => `${a} daripada ${b} MB`),
  P(/^(\d+) of (\d+) seconds$/, (a, b) => `${a} daripada ${b} saat`),
  P(/^(.+) takes the part\.$/, n => `${n} mengambil watak ini.`),
  P(/^(.+)’s bill is paid\. (.+) is next in line\.$/, (a, b) =>
    a.startsWith('Good news: ')
      ? `Berita baik: bil ${a.slice(11)} sudah dibayar. Giliran seterusnya ${b}.`
      : `Bil ${a} sudah dibayar. Giliran seterusnya ${b}.`,
  ),
  P(/^That animal is no longer listed\. (.+) is next in line\.$/, b => `Haiwan itu tidak lagi disenaraikan. Giliran seterusnya ${b}.`),
  P(
    /^(.+) is waiting for a co-star\. Add your pet’s photo to join\.$/,
    n => `${n} menunggu rakan lakonan. Tambah foto haiwan anda untuk menyertainya.`,
  ),
  P(/^Use sample pet (.+)$/, n => `Guna haiwan contoh ${n}`),
  P(/^Trailer: (.+), starring (.+) with (.+)$/, (t, a, b) => `Treler: ${t}, lakonan ${a} bersama ${b}`),
  P(/^Starring (.+) with (.+)$/, (a, b) => `Lakonan ${a} bersama ${b}`),
  P(/^Your trailer: (.+)$/, t => `Treler anda: ${t}`),
  P(/^(.+) already gave (RM [\d.,]+)\.$/, (s, g) => `${s} sudah memberi ${g}.`),
  P(/^pays the rest of (.+)’s bill$/, n => `melunaskan baki bil ${n}`),
  P(/^Simulate paying (RM [\d.,]+)$/, t => `Simulasikan bayaran ${t}`),
  P(/^You finished (.+)’s vet bill$/, n => `Anda melunaskan bil klinik ${n}`),
  P(/^(.+) just helped (.+)$/, (a, b) => `${a} baru membantu ${b}`),
  P(
    /^Filming takes (\d+) seconds because it happens live on your device\. Your ticket works until tomorrow, for all four movies\.$/,
    n => `Rakaman mengambil ${n} saat kerana ia dibuat terus dalam peranti anda. Tiket anda sah hingga esok untuk keempat-empat filem.`,
  ),
  P(/^Save video \((.+) MB\)$/, n => `Simpan video (${n} MB)`),
  P(/^Like it\? (.+) still needs (RM [\d.,]+)\.$/, (n, l) => `Suka? ${n} masih memerlukan ${l}.`),
  P(/^Meet (.+)$/, n => `Kenali ${n}`),
  P(/^(\d+) months$/, n => `${n} bulan`),
  P(/^(\d+) years$/, n => `${n} tahun`),
  P(
    /^(.+) is a made-up demo animal\. On PetFinder\.my this button opens the adoption page\.$/,
    n => `${n} ialah haiwan rekaan untuk demo. Di PetFinder.my, butang ini akan membuka halaman ambil haiwan angkat.`,
  ),
  P(/^Star with (.+)$/, n => `Berlakon dengan ${n}`),
  P(/^(.+), a rescue (cat|dog)$/, (n, s) => `${n}, ${sp(s)} yang diselamatkan`),
  P(
    /^Bill open for (\d+) days\. (\d+)% chance of a long wait for a home\.(?: Opening gift: (.+)\.)?$/,
    (d, p, s) => `Bil terbuka ${d} hari. ${p}% kemungkinan lama menunggu rumah.${s ? ` Sumbangan pembukaan: ${s}.` : ''}`,
  ),
  P(/^of it from (.+) tickets$/, n => `daripadanya ${n} tiket`),
  P(/^(\d+) min ago$/, n => `${n} minit lalu`),
  P(/^(\d+) h ago$/, n => `${n} jam lalu`),
  P(/^(\d+) days ago$/, n => `${n} hari lalu`),
  P(/^Gift from (.+)$/, n => `Sumbangan ${n}`),
  P(/^Ticket (DF-\S+)$/, n => `Tiket ${n}`),
  P(/^Ticket (DF-[^,]+), (.+)$/, (n, s) => `Tiket ${n}, ${s}`),
  P(
    /^(.+), (neutering|tick fever tests and medicine|puppy vaccinations|skin treatment|dental surgery|vaccination and check-up|eye treatment)$/,
    (n, d) => `${n}, ${tr(d)}`,
  ),
  P(
    /^(.+): (neutering|tick fever tests and medicine|puppy vaccinations|skin treatment|dental surgery|vaccination and check-up|eye treatment)$/,
    (n, d) => `${n}: ${tr(d)}`,
  ),
  P(/^(.+): (RM [\d.,]+) for (.+)$/, (n, b, d) => `${n}: ${b} untuk ${tr(d)}`),
  P(/^(.+), invoice (.+)$/, (c, i) => `${c}, invois ${i}`),
  P(/^“(.+)”$/, s => `“${tr(s)}”`),
  P(/^Photo of (.+)$/, n => `Foto ${n}`),
  P(/^Example with (.+)\. Add a photo to see your own animal\.$/, n => `Contoh dengan ${n}. Tambah foto untuk melihat haiwan anda sendiri.`),
  P(
    /^This photo looks the same as (.+)’s listing\. You can still send it; a reviewer will compare them\.$/,
    n => `Foto ini kelihatan sama dengan iklan ${n}. Anda masih boleh menghantarnya; penyemak akan membandingkannya.`,
  ),
  P(/^This photo looks the same as (.+)’s listing\.$/, n => `Foto ini kelihatan sama dengan iklan ${n}.`),
  P(
    /^(Cat|Dog), (mixed or village breed|pedigree), (female|male), (\d+) months, adult size (.+), (\w+) fur, (\w+)\. Health: (.+)\. Vaccinated: (.+)\. Neutered: (.+)\. Check these: they set the place in line\.$/,
    (t, b, g, a, z, f, c, h, v, n) => {
      const q = s => low(exact[Object.keys(exact).find(k => k.toLowerCase() === s)] || s);
      return `${tr(t)}, ${b === 'pedigree' ? 'baka tulen' : 'baka campuran atau kampung'}, ${q(g)}, ${a} bulan, saiz dewasa ${q(z)}, bulu ${q(f)}, ${q(c)}. Kesihatan: ${q(h)}. Divaksin: ${q(v)}. Dimandulkan: ${q(n)}. Semak semua ini kerana ia menentukan giliran.`;
    },
  ),
  P(
    /^Chance of still waiting for a home after 100 days: (\d+)%\. The average listing: (\d+)%\. Photo count and text length do not change it\.$/,
    (a, b) => `Kemungkinan masih menunggu rumah selepas 100 hari: ${a}%. Purata iklan: ${b}%. Bilangan foto dan panjang teks tidak mengubahnya.`,
  ),
  P(/^(.+) is approved\.$/, n => `${n} diluluskan.`),
  P(/^(.+) was rejected and removed\.$/, n => `${n} ditolak dan dibuang.`),
  P(/^up to (\d+) animals$/, n => `hingga ${n} ekor haiwan`),
  P(
    /^Simulated, (RM [\d.,]+) in total: (.+?)\.( Only these still need a gift, so you pay for these only\.)? Their free trailers now end with your card\.( Next month the same amount goes to the next bills in line\.)?$/,
    (t, l, o, q) =>
      `Simulasi, jumlah ${t}: ${l}.${o ? ' Hanya haiwan ini masih memerlukan sumbangan, jadi anda bayar untuk ini sahaja.' : ''} Treler percuma mereka kini berakhir dengan kad anda.${q ? ' Bulan depan, jumlah yang sama pergi kepada bil seterusnya dalam giliran.' : ''}`,
  ),
  P(
    /^(.+) sent you\. Add your pet’s photo to star with (.+)\.$/,
    (s, n) => `${s} menghantar anda ke sini. Tambah foto haiwan anda untuk berlakon dengan ${n}.`,
  ),
  P(/^(.+) helped with this bill\.$/, s => `${s} membantu bil ini.`),
  P(/^(.+) helped (.+) with a vet bill\. Your ticket helps too\.$/, (s, n) => `${s} membantu bil klinik ${n}. Tiket anda pun membantu.`),
  P(/^(.+) \| Double Feature$/, s => `${tr(s)} | Double Feature`),
  P(/^Help pay (.+)’s vet bill$/, n => `Bantu bayar bil klinik ${n}`),
  P(/^(.+)’s vet bill is paid$/, n => `Bil klinik ${n} sudah dibayar`),
  P(/^Thank you, (.+)$/, n => `Terima kasih, ${n}`),
  P(/^(RM [\d.,]+) of (.+)’s vet bill came from$/, (g, n) => `${g} daripada bil klinik ${n} datang daripada`),
];
const K = {
    hungry: 'Lebih besar. Lebih gebu. Lebih lapar.',
    zoomies: 'Tiada brek. Tiada waktu tidur.',
    naps: 'Lima minit lagi. Kalau tidak...',
    vacuum: 'Tolong cabut plag itu.',
    thief: 'Tiada laci yang selamat.',
  },
  S = 'Dua juruterbang. Satu titik merah. Tiada brek.',
  R = 'Satu monsun. Dua sahabat. Habis semua tisu.';
const movies = {
  kaiju: {
    hungry: (a, b, s) => [
      'Selera ' + a,
      K.hungry,
      [
        'Kuala Lumpur tutup awal untuk makan tengah hari.',
        `${a} tak dapat apa-apa.`,
        'Hanya satu makhluk tahu tempat snek disimpan.',
        s === 'dog' ? 'Kini satu bandar kehabisan tulang.' : 'Kini satu bandar berbau tuna.',
      ],
    ],
    zoomies: (a, b) => [
      '3 Pagi: ' + a,
      K.zoomies,
      ['Kuala Lumpur sedang tidur lena.', `${a} tidak.`, 'Mesti ada yang boleh perlahankan dia.', 'Keadaan jadi lebih teruk.'],
    ],
    naps: (a, b) => [
      'Jangan Kejut ' + a,
      K.naps,
      ['Waktu sibuk. Lapan juta hon kereta.', `${a} sedang tidur.`, 'Seekor wira tahu lagu tidurnya.', 'Lagu itu penuh dengan ngauman.'],
    ],
    vacuum: (a, b, s) => [
      a + ' Lawan Penyedut Hampagas',
      K.vacuum,
      [
        'Ia datang dari almari bawah tangga.',
        `Hanya ${a} berani ${s === 'cat' ? 'mendesis' : 'menyalak'} balik.`,
        'Tiada wira berjuang seorang diri.',
        'Malam ini, bising itu berakhir.',
      ],
    ],
    thief: (a, b) => [
      'Raksasa Stoking: ' + a,
      K.thief,
      ['Semua stoking kiri di bandar ini hilang.', `${a} buat muka tak bersalah.`, 'Tetapi ada saksi.', `${b} mahu bahagian stokingnya.`],
    ],
  },
  space: {
    hungry: (a, b) => [
      'Makan Malam Kedua ' + a,
      S,
      [
        'Di angkasa, tiada siapa dengar bunyi bungkusan snek.',
        `${a} dengar.`,
        'Dua galaksi jauhnya, ada lagi yang dengar.',
        'Anggaran baki makanan: sifar.',
      ],
    ],
    zoomies: (a, b, s) => [
      a + ' Lebih Laju daripada Cahaya',
      S,
      [
        'Kelajuan cahaya hanyalah teori.',
        s === 'cat' ? `Kemudian ${a} keluar dari kotak pasir.` : `Kemudian ${a} lepas mandi.`,
        'Hanya seorang juruterbang mampu mengejar.',
        'Kedua-duanya tak tahu kenapa.',
      ],
    ],
    naps: (a, b) => [
      'Tidur Panjang ' + a,
      S,
      [
        'Perjalanan pulang ke Ipoh: 900 tahun.',
        `${a} hanya bawa bantal.`,
        'Mesti ada yang berjaga dan memandu.',
        `Kemudian ${b} nampak titik merah.`,
      ],
    ],
    vacuum: (a, b, s) => [
      a + ' Lawan Hampagas Angkasa',
      S,
      [
        'Angkasa ialah hampagas yang paling besar.',
        `${a} ambil hati.`,
        'Tiba masa memanggil bantuan.',
        `Rancangannya: ${s === 'cat' ? 'desis' : 'salak'} semuanya.`,
      ],
    ],
    thief: (a, b) => [
      a + ' Mencuri Bulan',
      S,
      [
        'Sebiji bulan hilang. Ia sangat melantun.',
        `Kata ${a}, ia bergolek ke bawah sofa.`,
        'Pusat kawalan di Klang menghantar detektif.',
        'Kini dua biji bulan hilang.',
      ],
    ],
  },
  noir: {
    hungry: a => [
      'Selamat Tinggal, Karipapku',
      'Ada yang menjilat bahan bukti.',
      [
        'Hujan di George Town. Sebiji karipap, lesap.',
        `${a} ambil kes ini. Dan serbuknya.`,
        'Seekor saksi. Bau sardin yang kuat.',
        'Dua-dua bersalah. Dua-dua mahu tambah.',
      ],
    ],
    zoomies: (a, b) => [
      'Selamat Tinggal, Pecut',
      'Tiada brek. Tiada motif. Tiada kesal.',
      [
        '3 pagi. Ada yang berlari. Dalam rumah.',
        `${a} ada alibi. Penuh kesan brek.`,
        'Saksi nampak semuanya. Sebelas kali.',
        `Saya kata berhenti. ${a} dan ${b} tambah satu pusingan.`,
      ],
    ],
    naps: a => [
      'Tidur Besar',
      'Siapa kejut, dia tanggung.',
      [
        'Bandar ini tak pernah tidur. Suspek ini, ya.',
        `${a} siasat kes ini sambil baring.`,
        'Rakannya datang berjaga. Sekejap sahaja.',
        'Kes ditutup. Begitu juga empat biji mata.',
      ],
    ],
    vacuum: a => [
      'Sentuhan Habuk',
      'Ketakutan datang bersama hos.',
      [
        'Setiap Sabtu, ia datang mencari serbuk.',
        `${a} ada rancangan: sorok bawah meja.`,
        'Kemudian seekor haiwan asing menyebut plag.',
        'Satu tarikan. Paling sunyi di Pulau Pinang.',
      ],
    ],
    thief: a => [
      'Stoking yang Tahu Segalanya',
      'Setiap stoking kiri ada kisahnya.',
      [
        'Empat belas stoking hilang. Semuanya kiri.',
        `${a} menyoal siasat. Sambil duduk atas satu.`,
        'Saksi bercakap. Mulut penuh kapas.',
        'Dua suspek. Satu stoking. Tiada malu.',
      ],
    ],
  },
  romance: {
    hungry: (a, b) => [
      `${a} dan Kuih Terakhir`,
      R,
      [
        'Di tepi laut, ada hati yang pilu.',
        `Pembetulan: itu bunyi perut ${a}.`,
        'Kemudian seekor haiwan asing muncul dari hujan.',
        `Semuanya dikongsi. ${b} kongsi sikit saja.`,
      ],
    ],
    zoomies: (a, b) => [
      `${a} Berlari Tengah Malam`,
      R,
      [
        'Kata orang, monsun tak boleh dikejar.',
        `${a} cuba. Dalam rumah. Pukul 3 pagi.`,
        'Takdir menghantar sahabat berkaki lumpur.',
        `Kini ${a} ada sahabat. Pasu sudah tiada.`,
      ],
    ],
    naps: (a, b) => [
      `Ketika ${a} Tidur`,
      R,
      [
        'Tahun berlalu bagai ombak.',
        `${a} tidur sepanjang masa itu.`,
        'Hingga seekor haiwan asing yang letih mencari teduh.',
        `${b} ambil bantal empuk. ${a} izinkan.`,
      ],
    ],
    vacuum: (a, b) => [
      `${a} dan Angin yang Menderu`,
      R,
      [
        'Setiap Ahad, ada bunyi yang menakutkan.',
        `${a} salahkan laut. Rupanya penyedut hampagas.`,
        'Satu jiwa berani meredah ribut.',
        `${b} pun takut juga. Sahabat sejati.`,
      ],
    ],
    thief: (a, b) => [
      `${a} dan Selipar yang Hilang`,
      R,
      [
        'Rumah di tepi laut. Sebelah selipar hilang.',
        `${a} menangis. ${a} juga sedang mengunyahnya.`,
        'Tetapi seekor haiwan asing nampak segalanya.',
        `${b} simpan rahsia. ${b} dapat yang kiri.`,
      ],
    ],
  },
};
export default { exact, patterns, movies };
