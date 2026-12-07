<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Guru;
use App\Models\Kuis;
use App\Models\Materi;
use App\Models\Siswa;
use App\Support\ShortCache;
use Illuminate\Http\Request;

class SyncController extends Controller
{
    /**
     * Cache sangat pendek untuk meredam polling serentak dari banyak siswa.
     * Keterlambatan maksimal hanya beberapa detik dan tidak ada pembaruan
     * yang terlewat karena versi tetap berubah setelah cache kedaluwarsa.
     */
    private const CACHE_TTL_SECONDS = 5;

    /**
     * Endpoint ringan untuk mengecek apakah ada materi/kuis baru.
     *
     * Tidak mengembalikan isi konten, hanya versi + jumlah + id terakhir.
     * Frontend baru memanggil /materi dan /kuis kalau versi berubah.
     */
    public function index(Request $request)
    {
        $user = $request->user();

        if ($user instanceof Guru) {
            $role = 'guru';
            $kelasIds = $user->kelasMengajar()->pluck('kelas.id_kelas');
        } elseif ($user instanceof Siswa) {
            $role = 'siswa';
            $kelasIds = $user->kelasBelajar()->pluck('kelas.id_kelas');
        } else {
            return response()->json([
                'message' => 'Hanya akun guru atau siswa yang dapat memeriksa pembaruan.',
            ], 403);
        }

        $kelasIds = $kelasIds
            ->map(fn ($id) => (int) $id)
            ->sort()
            ->values();

        $cacheKey = 'sync:v1:'.$role.':'.md5($kelasIds->implode(','));

        $data = ShortCache::remember($cacheKey, self::CACHE_TTL_SECONDS, function () use ($kelasIds) {
            $materi = $this->aggregate(Materi::class, 'id_materi', $kelasIds->all());
            $kuis = $this->aggregate(Kuis::class, 'id_kuis', $kelasIds->all());

            return [
                'version' => 'm:'.$materi['count'].':'.$materi['updated_at']
                    .'|k:'.$kuis['count'].':'.$kuis['updated_at'],
                'materi' => $materi,
                'kuis' => $kuis,
            ];
        });

        $response = response()->json([
            'message' => 'Status pembaruan konten',
            'data' => $data,
        ], 200);

        // ETag membuat polling berikutnya hanya mengembalikan 304 (tanpa body)
        // selama konten belum berubah.
        $response->setEtag(md5($data['version']));
        $response->headers->set('Cache-Control', 'no-cache, private');

        if ($response->isNotModified($request)) {
            return $response->setNotModified();
        }

        return $response;
    }

    /**
     * Hitung jumlah + waktu update terakhir dalam satu query agregat.
     *
     * @return array{count:int, latest_id:int, updated_at:?string}
     */
    private function aggregate(string $model, string $primaryKey, array $kelasIds): array
    {
        if ($kelasIds === []) {
            return ['count' => 0, 'latest_id' => 0, 'updated_at' => null];
        }

        $row = $model::query()
            ->whereIn('id_kelas', $kelasIds)
            ->selectRaw("COUNT(*) as total, MAX({$primaryKey}) as latest_id, MAX(updated_at) as last_update")
            ->first();

        return [
            'count' => (int) ($row->total ?? 0),
            'latest_id' => (int) ($row->latest_id ?? 0),
            'updated_at' => $row->last_update,
        ];
    }
}
