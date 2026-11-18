export const translations = {
  en: {
    common: {
      back: 'Back',
    },
    tabs: {
      home: 'Home',
      history: 'History',
      settings: 'Settings',
    },
    home: {
      title: 'ByteUR',
      subtitle: 'Real-Time Mobile Data & Wi-Fi Monitoring',
      mobileData: 'Mobile Data',
      wifi: 'Wi-Fi',
      today: 'Today',
      permissionTitle: 'Usage Access Needed',
      permissionBody:
        'ByteUR reads how much mobile data and Wi-Fi each app uses, entirely on your device, so you can quickly spot anything acting unusual. Nothing is ever sent anywhere — grant Usage Access to start monitoring.',
      enableButton: 'Enable Usage Access',
      viewAppUsage: 'View App Usage',
    },
    history: {
      title: 'History',
      noHistoryYet: 'No completed days yet — check back tomorrow.',
      pickDate: 'Pick a Date',
    },
    perApp: {
      title: 'App Usage',
      empty: 'No app usage recorded for this day.',
      flaggedBadge: 'High background usage',
      flaggedBadgeMobile: 'High Mobile background',
      flaggedBadgeWifi: 'High Wi-Fi background',
      foreground: 'Foreground',
      background: 'Background',
    },
    settings: {
      title: 'Settings',
      appearance: 'Appearance',
      colorScheme: 'Color Scheme',
      colorSchemeLight: 'Light',
      colorSchemeDark: 'Dark',
      colorSchemeSystem: 'System',
      gradientVariant: 'Gradient Theme',
      language: 'Language',
      languageEnglish: 'English',
      languageIndonesian: 'Bahasa Indonesia',
    },
  },
  id: {
    common: {
      back: 'Kembali',
    },
    tabs: {
      home: 'Beranda',
      history: 'Riwayat',
      settings: 'Pengaturan',
    },
    home: {
      title: 'ByteUR',
      subtitle: 'Pemantauan Data Seluler dan Wi-Fi\nSecara Real-Time',
      mobileData: 'Data Seluler',
      wifi: 'Wi-Fi',
      today: 'Hari Ini',
      permissionTitle: 'Izin Akses Penggunaan Diperlukan',
      permissionBody:
        'ByteUR membaca seberapa banyak data seluler dan Wi-Fi yang digunakan setiap aplikasi, sepenuhnya di perangkat Anda, agar Anda bisa cepat melihat jika ada yang tidak biasa. Tidak ada data yang pernah dikirim ke mana pun — aktifkan Akses Penggunaan untuk mulai memantau.',
      enableButton: 'Aktifkan Akses Penggunaan',
      viewAppUsage: 'Lihat Penggunaan Aplikasi',
    },
    history: {
      title: 'Riwayat',
      noHistoryYet: 'Belum ada hari yang selesai — cek lagi besok.',
      pickDate: 'Pilih Tanggal',
    },
    perApp: {
      title: 'Penggunaan Aplikasi',
      empty: 'Tidak ada penggunaan aplikasi yang tercatat untuk hari ini.',
      flaggedBadge: 'Penggunaan latar belakang tinggi',
      flaggedBadgeMobile: 'Latar belakang Data Seluler tinggi',
      flaggedBadgeWifi: 'Latar belakang Wi-Fi tinggi',
      foreground: 'Latar depan',
      background: 'Latar belakang',
    },
    settings: {
      title: 'Pengaturan',
      appearance: 'Tampilan',
      colorScheme: 'Skema Warna',
      colorSchemeLight: 'Terang',
      colorSchemeDark: 'Gelap',
      colorSchemeSystem: 'Ikuti Sistem',
      gradientVariant: 'Tema Gradien',
      language: 'Bahasa',
      languageEnglish: 'English',
      languageIndonesian: 'Bahasa Indonesia',
    },
  },
} as const;

export type Locale = keyof typeof translations;
export type TranslationShape = (typeof translations)['en'];
