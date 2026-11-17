export const translations = {
  en: {
    tabs: {
      home: 'Home',
      history: 'History',
      settings: 'Settings',
    },
    home: {
      title: 'Live usage',
      subtitle: 'Real-time mobile data & Wi-Fi monitoring',
      mobileData: 'Mobile data',
      wifi: 'Wi-Fi',
      today: 'Today',
      permissionTitle: 'Usage Access needed',
      permissionBody:
        'ByteUR reads how much mobile data and Wi-Fi each app uses, entirely on your device, so you can quickly spot anything acting unusual. Nothing is ever sent anywhere — grant Usage Access to start monitoring.',
      enableButton: 'Enable Usage Access',
    },
    history: {
      title: 'History',
      placeholder: 'Daily usage history lands in a later build round.',
    },
    settings: {
      title: 'Settings',
      appearance: 'Appearance',
      colorScheme: 'Color scheme',
      colorSchemeLight: 'Light',
      colorSchemeDark: 'Dark',
      colorSchemeSystem: 'System',
      gradientVariant: 'Gradient theme',
      language: 'Language',
      languageEnglish: 'English',
      languageIndonesian: 'Bahasa Indonesia',
    },
  },
  id: {
    tabs: {
      home: 'Beranda',
      history: 'Riwayat',
      settings: 'Pengaturan',
    },
    home: {
      title: 'Penggunaan langsung',
      subtitle: 'Pemantauan data seluler & Wi-Fi secara real-time',
      mobileData: 'Data seluler',
      wifi: 'Wi-Fi',
      today: 'Hari ini',
      permissionTitle: 'Izin Akses Penggunaan diperlukan',
      permissionBody:
        'ByteUR membaca seberapa banyak data seluler dan Wi-Fi yang digunakan setiap aplikasi, sepenuhnya di perangkat Anda, agar Anda bisa cepat melihat jika ada yang tidak biasa. Tidak ada data yang pernah dikirim ke mana pun — aktifkan Akses Penggunaan untuk mulai memantau.',
      enableButton: 'Aktifkan Akses Penggunaan',
    },
    history: {
      title: 'Riwayat',
      placeholder: 'Riwayat penggunaan harian akan hadir di tahap pembangunan berikutnya.',
    },
    settings: {
      title: 'Pengaturan',
      appearance: 'Tampilan',
      colorScheme: 'Skema warna',
      colorSchemeLight: 'Terang',
      colorSchemeDark: 'Gelap',
      colorSchemeSystem: 'Ikuti sistem',
      gradientVariant: 'Tema gradien',
      language: 'Bahasa',
      languageEnglish: 'English',
      languageIndonesian: 'Bahasa Indonesia',
    },
  },
} as const;

export type Locale = keyof typeof translations;
export type TranslationShape = (typeof translations)['en'];
