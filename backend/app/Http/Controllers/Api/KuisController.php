<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Guru;
use App\Models\KataSoal;
use App\Models\Materi;
use App\Models\Kuis;
use App\Models\Soal;
use App\Models\Siswa;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class KuisController extends Controller
{
    // Menampilkan semua daftar kuis
    public function index(Request $request)
    {
        $user = $request->user();
        if ($user instanceof Guru) {
            $kelasIds = $user->kelasMengajar()->pluck('kelas.id_kelas');
        } elseif ($user instanceof Siswa) {
            $kelasIds = $user->kelasBelajar()->pluck('kelas.id_kelas');
        } else {
            return response()->json(['message' => 'Hanya akun guru atau siswa yang dapat mengakses kuis.'], 403);
        }

        // Kolom dipilih seperlunya agar respons kuis tetap ringan. Soal dan
        // bank kata tetap diambil sekaligus (eager load), bukan per baris.
        $kuis = Kuis::query()
            ->select(['id_kuis', 'id_materi', 'id_kelas', 'judul', 'skor_lulus', 'created_at', 'updated_at'])
            ->with([
                'materi:id_materi,judul',
                'kelas:id_kelas,nama',
                'soal' => function ($q) {
                    $q->select([
                        'id_soal',
                        'id_kuis',
                        'tipe_soal',
                        'instruksi',
                        'media_url',
                        'kalimat_benar',
                        'opsi_jawaban',
                        'urutan_soal',
                    ])
                        ->orderBy('urutan_soal')
                        ->with(['kataSoal' => function ($q2) {
                            $q2->select(['id_kata', 'id_soal', 'kata', 'urutan_benar'])
                                ->orderBy('id_kata');
                        }]);
                },
            ])
            ->whereIn('id_kelas', $kelasIds)
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'message' => 'Berhasil mengambil daftar kuis',
            'data' => $kuis,
        ], 200);
    }

    // Menambahkan kuis (khusus Guru)
    public function store(Request $request)
    {
        if (! $request->user() instanceof Guru) {
            return response()->json([
                'message' => 'Hanya akun guru yang dapat menambahkan kuis.'
            ], 403);
        }

        // Default tipe_soal ke 'susun_kata' jika tidak dikirim agar kompatibel dengan format lama
        $input = $request->all();
        if (isset($input['soal']) && is_array($input['soal'])) {
            foreach ($input['soal'] as $idx => $item) {
                if (is_array($item) && empty($item['tipe_soal'])) {
                    $input['soal'][$idx]['tipe_soal'] = 'susun_kata';
                }
            }
        }

        $validator = Validator::make($input, [
            'id_materi'              => 'required|integer|exists:materi_pembelajaran,id_materi',
            'id_kelas'               => 'required|integer|exists:kelas,id_kelas',
            'judul'                  => 'required|string|max:50',
            'skor_lulus'             => 'required|integer|min:0|max:100',
            'soal'                   => 'sometimes|array|min:1',
            'soal.*.tipe_soal'       => 'required|in:susun_kata,pilihan_ganda',
            'soal.*.instruksi'       => 'required_with:soal|string|max:255',
            'soal.*.kalimat_benar'   => 'required_with:soal|string|max:255',
            'soal.*.kata_soal'       => 'required_if:soal.*.tipe_soal,susun_kata|nullable|array|min:2',
            'soal.*.kata_soal.*'     => 'required_with:soal.*.kata_soal|string|max:50',
            'soal.*.opsi_jawaban'    => 'required_if:soal.*.tipe_soal,pilihan_ganda|nullable|array|min:2|max:4',
            'soal.*.opsi_jawaban.*'  => 'required_with:soal.*.opsi_jawaban|string|max:255',
        ]);

        if ($validator->fails()) {
            return response()->json($validator->errors(), 422);
        }

        $guru = $request->user();
        if (! $guru->kelasMengajar()->where('kelas.id_kelas', $input['id_kelas'])->exists()) {
            return response()->json(['message' => 'Pilih kelas yang Anda ajar.'], 403);
        }
        if (! Materi::where('id_materi', $input['id_materi'])
            ->where('id_kelas', $input['id_kelas'])
            ->exists()) {
            return response()->json(['message' => 'Materi harus berasal dari kelas yang dipilih.'], 422);
        }

        $kuis = DB::transaction(function () use ($input) {
            $kuis = Kuis::create([
                'id_materi'  => $input['id_materi'],
                'id_kelas'   => $input['id_kelas'],
                'judul'      => $input['judul'],
                'skor_lulus' => $input['skor_lulus'],
            ]);

            foreach ($input['soal'] ?? [] as $questionIndex => $questionData) {
                $tipeSoal = $questionData['tipe_soal'] ?? 'susun_kata';

                $soal = Soal::create([
                    'id_kuis'       => $kuis->id_kuis,
                    'tipe_soal'     => $tipeSoal,
                    'instruksi'     => $questionData['instruksi'],
                    'kalimat_benar' => $questionData['kalimat_benar'],
                    'opsi_jawaban'  => $tipeSoal === 'pilihan_ganda'
                        ? array_values($questionData['opsi_jawaban'] ?? [])
                        : null,
                    'urutan_soal'   => $questionIndex + 1,
                ]);

                if ($tipeSoal === 'susun_kata') {
                    foreach ($questionData['kata_soal'] as $wordIndex => $word) {
                        KataSoal::create([
                            'id_soal'      => $soal->id_soal,
                            'kata'         => $word,
                            'urutan_benar' => $wordIndex + 1,
                        ]);
                    }
                }
            }

            return $kuis;
        });

        return response()->json([
            'message' => 'Kuis berhasil ditambahkan',
            'data'    => $kuis->load([
                'materi:materi_pembelajaran.id_materi,judul',
                'kelas:kelas.id_kelas,nama',
                'soal.kataSoal',
            ])
        ], 201);
    }

    // Menghapus kuis (khusus Guru)
    public function destroy(Request $request, $id)
    {
        if (! $request->user() instanceof Guru) {
            return response()->json([
                'message' => 'Hanya akun guru yang dapat menghapus kuis.'
            ], 403);
        }

        $kuis = Kuis::with('materi')->find($id);

        if (! $kuis) {
            return response()->json([
                'message' => 'Kuis tidak ditemukan'
            ], 404);
        }

        if (! $request->user()->kelasMengajar()->where('kelas.id_kelas', $kuis->id_kelas)->exists()) {
            return response()->json([
                'message' => 'Anda hanya dapat menghapus kuis di kelas yang Anda ajar.'
            ], 403);
        }

        $kuis->delete();

        return response()->json([
            'message' => 'Kuis berhasil dihapus'
        ], 200);
    }
}