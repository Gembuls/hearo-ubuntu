<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Index untuk endpoint daftar konten dan pengecekan pembaruan (/sync).
     *
     * - (id_kelas, created_at): mempercepat daftar materi/kuis per kelas
     *   yang selalu diurutkan dari yang terbaru.
     * - (id_kelas, updated_at): mempercepat MAX(updated_at) pada /sync.
     */
    public function up(): void
    {
        $this->addIndexIfMissing('materi_pembelajaran', 'materi_kelas_created_index', ['id_kelas', 'created_at']);
        $this->addIndexIfMissing('materi_pembelajaran', 'materi_kelas_updated_index', ['id_kelas', 'updated_at']);
        $this->addIndexIfMissing('kuis', 'kuis_kelas_created_index', ['id_kelas', 'created_at']);
        $this->addIndexIfMissing('kuis', 'kuis_kelas_updated_index', ['id_kelas', 'updated_at']);
    }

    public function down(): void
    {
        $this->dropIndexIfExists('kuis', 'kuis_kelas_updated_index');
        $this->dropIndexIfExists('kuis', 'kuis_kelas_created_index');
        $this->dropIndexIfExists('materi_pembelajaran', 'materi_kelas_updated_index');
        $this->dropIndexIfExists('materi_pembelajaran', 'materi_kelas_created_index');
    }

    private function addIndexIfMissing(string $table, string $name, array $columns): void
    {
        if (Schema::hasIndex($table, $name)) {
            return;
        }

        Schema::table($table, function (Blueprint $blueprint) use ($columns, $name) {
            $blueprint->index($columns, $name);
        });
    }

    private function dropIndexIfExists(string $table, string $name): void
    {
        if (! Schema::hasIndex($table, $name)) {
            return;
        }

        Schema::table($table, function (Blueprint $blueprint) use ($name) {
            $blueprint->dropIndex($name);
        });
    }
};
