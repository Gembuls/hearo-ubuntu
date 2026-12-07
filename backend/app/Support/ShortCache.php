<?php

namespace App\Support;

use Illuminate\Support\Facades\Cache;
use Throwable;

/**
 * Cache berumur pendek yang aman dipakai di shared hosting.
 *
 * Tujuannya menahan lonjakan request polling (mis. banyak siswa membuka
 * dashboard pada jam yang sama) tanpa membebani database. Kalau folder cache
 * tidak bisa ditulis, permintaan tetap dilayani langsung dari database.
 */
class ShortCache
{
    public static function remember(string $key, int $seconds, callable $callback): mixed
    {
        $store = null;

        try {
            $store = Cache::store(config('cache.short_store', 'file'));
            $cached = $store->get($key);

            if ($cached !== null) {
                return $cached;
            }
        } catch (Throwable $exception) {
            report($exception);
            $store = null;
        }

        $value = $callback();

        if ($store !== null) {
            try {
                $store->put($key, $value, $seconds);
            } catch (Throwable $exception) {
                report($exception);
            }
        }

        return $value;
    }
}
