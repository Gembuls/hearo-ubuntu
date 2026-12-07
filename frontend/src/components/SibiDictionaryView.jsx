import React, { useEffect, useMemo, useState } from 'react';
import { Icon } from '@iconify/react';
import { apiRequest } from '../services/api';

// Otomatis memuat seluruh gambar kamus dari src/assets/sibi/
const sibiModules = import.meta.glob(
  '../assets/sibi/*.{png,jpg,jpeg,webp,svg,PNG,JPG,JPEG,WEBP,SVG}',
  { eager: true, import: 'default' }
);

const SIBI_IMAGE_MAP = Object.entries(sibiModules).reduce((acc, [path, url]) => {
  const filename = path.split('/').pop() || '';
  const stem = filename.replace(/\.[^/.]+$/, '').trim().toUpperCase();
  acc[stem] = url;

  const cleaned = stem.replace(/^(HURUF|ANGKA|SIBI)[-_ ]+/i, '');
  if (cleaned) {
    acc[cleaned] = url;
  }
  return acc;
}, {});

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const NUMBERS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

const SIBI_DETAILS = {
  A: {
    view: 'Tampak Depan',
    instruction:
      'Kepalkan keempat jari rapat ke telapak tangan dengan ibu jari menempel tegak di sisi luar jari telunjuk.',
  },
  B: {
    view: 'Tampak Depan',
    instruction:
      'Rapatkan keempat jari lurus ke atas dan lipat ibu jari melintang di depan telapak tangan.',
  },
  C: {
    view: 'Tampak Depan',
    instruction:
      'Lengkungkan ibu jari dan keempat jari lainnya membentuk setengah lingkaran seperti huruf C.',
  },
  D: {
    view: 'Tampak Depan',
    instruction:
      'Acungkan jari telunjuk lurus ke atas, sementara ibu jari menyentuh ujung jari tengah, manis, dan kelingking membentuk lingkaran.',
  },
  E: {
    view: 'Tampak Depan',
    instruction:
      'Tekuk keempat jari ke arah telapak tangan dan lipat ibu jari di bawah ujung jari-jari tersebut.',
  },
  F: {
    view: 'Tampak Depan',
    instruction:
      'Temukan ujung ibu jari dan jari telunjuk membentuk lingkaran, lalu rentangkan jari tengah, manis, dan kelingking lurus ke atas.',
  },
  G: {
    view: 'Tampak Samping',
    instruction:
      'Arahkan jari telunjuk dan ibu jari sejajar secara horizontal ke samping, sementara jari lainnya mengepal.',
  },
  H: {
    view: 'Tampak Samping',
    instruction:
      'Rentangkan jari telunjuk dan jari tengah rapat secara horizontal ke samping, dengan jari manis dan kelingking terlipat.',
  },
  I: {
    view: 'Tampak Depan',
    instruction:
      'Acungkan jari kelingking lurus ke atas, sedangkan jari lainnya mengepal rapat dan ibu jari menahan di depan.',
  },
  J: {
    view: 'Tampak Depan',
    instruction:
      'Mulai dari posisi huruf I (kelingking tegak), lalu gerakkan kelingking melengkung ke bawah membentuk kait huruf J.',
  },
  K: {
    view: 'Tampak Depan',
    instruction:
      'Acungkan jari telunjuk dan jari tengah membentuk huruf V, lalu tempelkan ujung ibu jari di pangkal jari tengah.',
  },
  L: {
    view: 'Tampak Depan',
    instruction:
      'Rentangkan jari telunjuk lurus ke atas dan ibu jari lurus ke samping membentuk sudut siku-siku seperti huruf L.',
  },
  M: {
    view: 'Tampak Depan',
    instruction:
      'Selipkan ibu jari di bawah tiga jari (telunjuk, tengah, dan manis) yang ditekuk ke depan telapak tangan.',
  },
  N: {
    view: 'Tampak Depan',
    instruction:
      'Selipkan ibu jari di bawah dua jari (telunjuk dan tengah) yang ditekuk ke depan telapak tangan.',
  },
  O: {
    view: 'Tampak Depan',
    instruction:
      'Pertemukan ujung ibu jari dengan ujung keempat jari lainnya membentuk bulatan menyerupai huruf O.',
  },
  P: {
    view: 'Tampak Samping',
    instruction:
      'Bentuk posisi jari seperti huruf K, namun arahkan pergelangan tangan menunduk sehingga jari telunjuk mengarah ke bawah.',
  },
  Q: {
    view: 'Tampak Samping',
    instruction:
      'Bentuk posisi jari seperti huruf G, lalu arahkan ibu jari dan jari telunjuk menunjuk lurus ke bawah.',
  },
  R: {
    view: 'Tampak Depan',
    instruction:
      'Acungkan jari telunjuk dan jari tengah lurus ke atas dengan posisi jari tengah menyilang di belakang jari telunjuk.',
  },
  S: {
    view: 'Tampak Depan',
    instruction:
      'Kepalkan seluruh jari dengan erat dan letakkan ibu jari melintang di bagian depan jari-jari yang mengepal.',
  },
  T: {
    view: 'Tampak Depan',
    instruction:
      'Kepalkan jari-jari tangan dan selipkan ujung ibu jari di antara jari telunjuk dan jari tengah.',
  },
  U: {
    view: 'Tampak Depan',
    instruction:
      'Acungkan jari telunjuk dan jari tengah lurus serta rapat ke atas, sementara jari lainnya terlipat.',
  },
  V: {
    view: 'Tampak Depan',
    instruction:
      'Acungkan jari telunjuk dan jari tengah lurus ke atas sambil direnggangkan membentuk huruf V.',
  },
  W: {
    view: 'Tampak Depan',
    instruction:
      'Acungkan jari telunjuk, tengah, dan manis lurus ke atas dengan renggang membentuk huruf W, sementara ibu jari menahan kelingking.',
  },
  X: {
    view: 'Tampak Samping',
    instruction:
      'Kepalkan tangan lalu angkat jari telunjuk dalam posisi tertekuk setengah menyerupai kait.',
  },
  Y: {
    view: 'Tampak Depan',
    instruction:
      'Rentangkan ibu jari dan jari kelingking ke luar, sementara jari telunjuk, tengah, dan manis terlipat ke telapak tangan.',
  },
  Z: {
    view: 'Tampak Depan',
    instruction:
      'Acungkan jari telunjuk lurus lalu gerakkan di udara mengikuti pola garis zig-zag huruf Z.',
  },
  0: {
    view: 'Tampak Depan',
    instruction:
      'Temukan seluruh ujung jari dengan ibu jari membentuk lingkaran bulat seperti angka 0.',
  },
  1: {
    view: 'Tampak Depan',
    instruction:
      'Acungkan satu jari telunjuk lurus ke atas, sementara jari lainnya mengepal rapat di telapak tangan.',
  },
  2: {
    view: 'Tampak Depan',
    instruction:
      'Acungkan jari telunjuk dan jari tengah lurus ke atas membentuk huruf V, dengan jari lainnya terlipat.',
  },
  3: {
    view: 'Tampak Depan',
    instruction:
      'Rentangkan ibu jari, jari telunjuk, dan jari tengah lurus ke atas, sementara jari manis dan kelingking terlipat.',
  },
  4: {
    view: 'Tampak Depan',
    instruction:
      'Rentangkan keempat jari (telunjuk, tengah, manis, kelingking) lurus ke atas dan lipat ibu jari ke telapak tangan.',
  },
  5: {
    view: 'Tampak Depan',
    instruction:
      'Buka dan rentangkan kelima jari tangan secara terbuka menghadap ke depan.',
  },
  6: {
    view: 'Tampak Depan',
    instruction:
      'Sentuhkan ujung ibu jari dengan ujung jari kelingking, lalu rentangkan ketiga jari lainnya lurus ke atas.',
  },
  7: {
    view: 'Tampak Depan',
    instruction:
      'Sentuhkan ujung ibu jari dengan ujung jari manis, sementara jari telunjuk, tengah, dan kelingking lurus ke atas.',
  },
  8: {
    view: 'Tampak Depan',
    instruction:
      'Sentuhkan ujung ibu jari dengan ujung jari tengah, sementara jari telunjuk, manis, dan kelingking lurus ke atas.',
  },
  9: {
    view: 'Tampak Depan',
    instruction:
      'Sentuhkan ujung ibu jari dengan ujung jari telunjuk membentuk lingkaran, lalu rentangkan ketiga jari lainnya lurus ke atas.',
  },
};

export default function SibiDictionaryView() {
  const [selectedItem, setSelectedItem] = useState(null); // { type: 'Huruf' | 'Angka', value: 'A' | '0' }
  const [dictionaryEntries, setDictionaryEntries] = useState([]);
  const [apiError, setApiError] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest('/kamus')
      .then((response) => {
        if (active) setDictionaryEntries(response.data || []);
      })
      .catch((error) => {
        if (active) setApiError(`Gagal memuat data kamus: ${error.message}`);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setSelectedItem(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const selectedDetail = useMemo(() => {
    if (!selectedItem) return null;
    const matchedEntry = dictionaryEntries.find(
      (entry) =>
        entry.karakter?.toUpperCase() === selectedItem.value.toUpperCase() &&
        entry.jenis_bahasa === 'SIBI'
    );
    const info = SIBI_DETAILS[selectedItem.value] || {
      view: 'Tampak Depan',
      instruction: `Peragakan gerakan tangan untuk ${selectedItem.type.toLowerCase()} ${selectedItem.value} sesuai standar SIBI.`,
    };
    return {
      ...selectedItem,
      view: info.view,
      instruction: matchedEntry?.deskripsi || info.instruction,
      image: matchedEntry?.media_url || SIBI_IMAGE_MAP[selectedItem.value] || null,
    };
  }, [selectedItem, dictionaryEntries]);

  return (
    <div className="space-y-6 pb-6">
      {apiError && (
        <p
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          {apiError}
        </p>
      )}

      {/* Header Banner Kamus SIBI */}
      <section className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between md:p-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF4FF] px-3 py-1 text-[11px] font-extrabold text-[#007EDA]">
            <Icon icon="lucide:hand" className="h-3.5 w-3.5" />
            Sistem Isyarat Bahasa Indonesia
          </span>
          <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#102A43] md:text-[28px]">
            Kamus SIBI
          </h2>
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-500 md:text-sm">
            Pilih huruf atau angka untuk melihat ilustrasi dan petunjuk gerakannya.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-slate-200/60 bg-[#EEF4FF] px-4 py-3 text-xs text-slate-600">
          <Icon icon="lucide:lightbulb" className="h-4 w-4 shrink-0 text-[#007EDA]" />
          <span>SIBI cocok untuk ejaan formal dan ujian sekolah.</span>
        </div>
      </section>

      {/* Grid 2 Card: Huruf A-Z & Angka 0-9 (Persis seperti Landing Page) */}
      <section className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        {/* Card Huruf A-Z */}
        <div className="flex flex-col rounded-[24px] border border-[#DCE7F9] bg-white p-6 shadow-[0_12px_30px_rgba(16,42,67,0.08)] transition-shadow hover:shadow-[0_16px_36px_rgba(16,42,67,0.12)] sm:p-8 lg:col-span-7">
          <div className="mb-6 flex items-center gap-2 text-sm font-bold text-[#102A43] sm:text-base">
            <Icon icon="lucide:layout-grid" className="h-4 w-4 text-[#007EDA]" />
            <span>Huruf A–Z</span>
          </div>

          <div className="grid grid-cols-7 gap-2.5 sm:gap-3.5">
            {LETTERS.map((letter) => {
              const isSelected =
                selectedItem?.type === 'Huruf' && selectedItem?.value === letter;
              return (
                <button
                  key={letter}
                  type="button"
                  onClick={() => setSelectedItem({ type: 'Huruf', value: letter })}
                  aria-label={`Pelajari huruf ${letter}`}
                  className={`flex aspect-square items-center justify-center rounded-2xl text-sm font-extrabold text-[#102A43] shadow-[0_4px_10px_rgba(16,42,67,0.12)] transition hover:-translate-y-0.5 hover:bg-[#FBBF24] hover:shadow-[0_6px_14px_rgba(16,42,67,0.18)] active:scale-95 cursor-pointer sm:text-lg ${
                    isSelected
                      ? 'bg-[#FBBF24] ring-2 ring-[#007EDA]'
                      : 'bg-[#FCD34D]'
                  } ${letter === 'V' ? 'col-start-2' : ''}`}
                >
                  {letter}
                </button>
              );
            })}
          </div>
        </div>

        {/* Card Angka 0-9 (Tinggi disamakan dengan Huruf A-Z) */}
        <div className="flex flex-col rounded-[24px] border border-[#DCE7F9] bg-white p-6 shadow-[0_12px_30px_rgba(16,42,67,0.08)] transition-shadow hover:shadow-[0_16px_36px_rgba(16,42,67,0.12)] sm:p-8 lg:col-span-5">
          <div className="mb-6 flex items-center gap-2 text-sm font-bold text-[#102A43] sm:text-base">
            <Icon icon="lucide:layout-grid" className="h-4 w-4 text-[#007EDA]" />
            <span>Angka 0–9</span>
          </div>

          <div className="flex flex-1 flex-col justify-center">
            <div className="grid grid-cols-4 gap-2.5 sm:gap-3.5">
              {NUMBERS.map((num) => {
                const isSelected =
                  selectedItem?.type === 'Angka' && selectedItem?.value === num;
                return (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setSelectedItem({ type: 'Angka', value: num })}
                    aria-label={`Pelajari angka ${num}`}
                    className={`flex aspect-square items-center justify-center rounded-2xl text-sm font-extrabold text-[#102A43] shadow-[0_4px_10px_rgba(16,42,67,0.12)] transition hover:-translate-y-0.5 hover:bg-[#FBBF24] hover:shadow-[0_6px_14px_rgba(16,42,67,0.18)] active:scale-95 cursor-pointer sm:text-lg ${
                      isSelected
                        ? 'bg-[#FBBF24] ring-2 ring-[#007EDA]'
                        : 'bg-[#FCD34D]'
                    } ${num === '8' ? 'col-start-2' : ''}`}
                  >
                    {num}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Popup Modal Kamus SIBI */}
      {selectedDetail && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sibi-modal-title"
          onClick={() => setSelectedItem(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#102A43]/60 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[440px] rounded-[28px] border border-slate-100 bg-white p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150"
          >
            {/* Modal Header */}
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="h-3.5 w-3.5 shrink-0 rounded-full bg-[#FCD34D]" />
                <h3
                  id="sibi-modal-title"
                  className="text-xl font-extrabold text-[#102A43]"
                >
                  {selectedDetail.type} {selectedDetail.value} – SIBI
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Tutup modal"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition hover:bg-slate-100 hover:text-[#102A43] cursor-pointer"
              >
                <Icon icon="lucide:x" className="h-4 w-4" />
              </button>
            </div>

            {/* Visual Hand Sign Card */}
            <div className="relative mb-4 flex min-h-[250px] items-center justify-center rounded-2xl bg-[#EEF4FF] p-6">
              {selectedDetail.image ? (
                <img
                  src={selectedDetail.image}
                  alt={`Gerakan SIBI ${selectedDetail.type} ${selectedDetail.value}`}
                  className="max-h-[205px] w-auto object-contain select-none"
                />
              ) : (
                <div className="space-y-2 text-center text-slate-400">
                  <Icon
                    icon="lucide:hand"
                    className="mx-auto h-16 w-16 text-[#007EDA]/50"
                  />
                  <p className="text-xs font-medium">
                    Gambar {selectedDetail.value} belum ditemukan di{' '}
                    <code>src/assets/sibi/</code>
                  </p>
                </div>
              )}

              {/* Bottom-left View Angle Pill */}
              <span className="absolute bottom-3.5 left-3.5 rounded-full bg-[#475569] px-3.5 py-1.5 text-xs font-bold text-white shadow-xs">
                {selectedDetail.view}
              </span>
            </div>

            {/* Visual Movement Instruction Box */}
            <div className="space-y-1.5 rounded-2xl bg-[#EEF4FF] p-4">
              <p className="text-[11px] font-extrabold uppercase tracking-wide text-[#007EDA]">
                PETUNJUK GERAKAN VISUAL:
              </p>
              <p className="text-xs leading-relaxed text-[#102A43] sm:text-sm">
                {selectedDetail.instruction}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}