import React, { useEffect } from 'react';
import { Icon } from '@iconify/react';

const PRIVACY_ITEMS = [
  {
    number: '01',
    icon: 'lucide:database',
    title: 'Data yang kami kumpulkan',
    description:
      'Data akun (nama, email), konten yang kamu kirim, data pemakaian, data perangkat, dan data pembayaran jika ada. Semuanya hanya untuk menjalankan, mengamankan, dan memperbaiki layanan.',
  },
  {
    number: '02',
    icon: 'lucide:brain',
    title: 'Melatih model',
    description:
      'Konten kamu tidak dipakai untuk melatih model kami secara publik, atau hanya dipakai setelah dianonimkan dan bisa ditolak lewat pengaturan.',
  },
  {
    number: '03',
    icon: 'lucide:share-2',
    title: 'Berbagi data',
    description:
      'Kami tidak menjual datamu. Data hanya dibagikan ke penyedia layanan yang membantu kami, ke pihak berwenang jika diwajibkan hukum, atau dengan persetujuanmu.',
  },
  {
    number: '04',
    icon: 'lucide:shield',
    title: 'Keamanan dan penyimpanan',
    description:
      'Kami melindungi data dengan langkah yang wajar. Data disimpan selama akunmu aktif atau selama diperlukan, lalu dihapus atau dianonimkan.',
  },
  {
    number: '05',
    icon: 'lucide:landmark',
    title: 'Hakmu',
    description:
      'Sesuai UU PDP (UU No. 27 Tahun 2022), kamu bisa mengakses, memperbaiki, atau meminta penghapusan datamu, serta menarik persetujuan kapan saja.',
  },
  {
    number: '06',
    icon: 'lucide:cookie',
    title: 'Cookie',
    description:
      'Dipakai agar kamu tetap masuk dan untuk memahami cara layanan dipakai. Bisa diatur lewat browser.',
  },
];

const TERMS_ITEMS = [
  {
    number: '01',
    icon: 'lucide:contact',
    title: 'Usia dan akun',
    description:
      'Minimal berusia 13/17/18 tahun, atau pakai dengan izin orang tua atau wali. Jaga kata sandimu, karena kamu bertanggung jawab atas aktivitas di akunmu.',
  },
  {
    number: '02',
    icon: 'lucide:shield',
    title: 'Pakai dengan wajar',
    description:
      'Jangan dipakai untuk penipuan, hoaks, pelecehan, konten kekerasan atau eksploitasi anak, meniru orang lain, atau mengganggu sistem kami.',
  },
  {
    number: '03',
    icon: 'lucide:power',
    title: 'Akun bisa ditutup',
    description:
      'Kamu boleh berhenti kapan saja. Kami boleh menangguhkan akun yang melanggar ketentuan.',
  },
  {
    number: '04',
    icon: 'lucide:scale',
    title: 'Tanggung jawab',
    description:
      'Layanan diberikan apa adanya. Sejauh diizinkan hukum, kami tidak bertanggung jawab atas kerugian tidak langsung dari pemakaian Hearo AI.',
  },
];

export default function LegalDocumentModal({ activeTab, onChangeTab, onClose }) {
  useEffect(() => {
    if (!activeTab) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTab, onClose]);

  if (activeTab !== 'privacy' && activeTab !== 'terms') return null;

  const isPrivacy = activeTab === 'privacy';
  const items = isPrivacy ? PRIVACY_ITEMS : TERMS_ITEMS;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 overflow-y-auto bg-white text-[#102A43] font-sans selection:bg-[#FCD34D] selection:text-[#102A43]"
    >
      {/* Top Tab Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200/90">
        <div className="max-w-5xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6 sm:gap-8">
            <button
              type="button"
              onClick={() => onChangeTab('privacy')}
              className={`text-xs sm:text-sm pb-1 transition cursor-pointer ${
                isPrivacy
                  ? 'font-extrabold text-[#102A43] border-b-2 border-[#102A43]'
                  : 'font-medium text-slate-600 hover:text-[#102A43]'
              }`}
            >
              Kebijakan Privasi
            </button>
            <button
              type="button"
              onClick={() => onChangeTab('terms')}
              className={`text-xs sm:text-sm pb-1 transition cursor-pointer ${
                !isPrivacy
                  ? 'font-extrabold text-[#102A43] border-b-2 border-[#102A43]'
                  : 'font-medium text-slate-600 hover:text-[#102A43]'
              }`}
            >
              Ketentuan Layanan
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-[#102A43] hover:bg-slate-50 transition cursor-pointer print:hidden"
          >
            <Icon icon="lucide:arrow-left" className="w-3.5 h-3.5" />
            <span>Kembali</span>
          </button>
        </div>
      </header>

      {/* Main Document Content */}
      <main className="max-w-5xl mx-auto px-4 sm:px-8 py-10 sm:py-12 space-y-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-4xl font-extrabold text-[#102A43] tracking-tight">
            {isPrivacy ? 'Kebijakan Privasi' : 'Ketentuan Layanan'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            {isPrivacy
              ? 'Kebijakan Privasi Hearo AI — Komitmen kami dalam melindungi data pribadi Anda.'
              : 'Ketentuan Layanan Hearo AI — Panduan dan kesepakatan penggunaan platform kami.'}
          </p>
        </div>

        <hr className="border-slate-200/80" />

        {/* Statement Banner Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-[#102A43] flex items-center justify-center shrink-0 mt-0.5">
            <Icon icon="lucide:shield-check" className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-sm sm:text-base font-extrabold text-[#102A43]">
              {isPrivacy
                ? 'Pernyataan Komitmen Privasi'
                : 'Pernyataan Kesepakatan Pengguna'}
            </h2>
            <p className="text-xs sm:text-[13px] text-slate-500 leading-relaxed">
              {isPrivacy
                ? 'Privasimu adalah prioritas kami di Hearo AI. Kami berkomitmen menjaga transparansi mengenai bagaimana data kamu dikumpulkan, dikelola, dan dilindungi sesuai standar perundang-undangan Republik Indonesia dan tolok ukur keamanan siber global.'
                : 'Dengan mencentang kotak persetujuan atau memakai Hearo AI, kamu setuju dengan hal-hal berikut. Hearo AI dijalankan oleh Hearo.'}
            </p>
          </div>
        </div>

        {/* Numbered Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {items.map((item) => (
            <div
              key={item.number}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3"
            >
              <div className="flex items-center gap-2.5">
                <span className="text-xl sm:text-2xl font-extrabold text-[#102A43]">
                  {item.number}
                </span>
                <span className="w-7 h-7 rounded-lg bg-slate-100 text-[#102A43] flex items-center justify-center">
                  <Icon icon={item.icon} className="w-4 h-4" />
                </span>
              </div>

              <h3 className="text-base sm:text-lg font-extrabold text-[#102A43]">
                {item.title}
              </h3>

              <p className="text-xs sm:text-[13px] text-slate-500 leading-relaxed">
                {item.description}
              </p>
            </div>
          ))}
        </div>

        {/* Download PDF Action Card */}
        <div className="pt-2 print:hidden">
          <div className="inline-block rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-[#102A43] transition cursor-pointer"
            >
              <Icon icon="lucide:download" className="w-4 h-4" />
              <span>
                {isPrivacy
                  ? 'Unduh Salinan Kebijakan (PDF)'
                  : 'Unduh Salinan Ketentuan (PDF)'}
              </span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}