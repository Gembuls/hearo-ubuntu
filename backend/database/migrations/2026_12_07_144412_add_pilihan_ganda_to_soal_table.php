<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Idempoten: aman dijalankan di server yang kolomnya sudah ditambahkan
        // manual sebelum migrasi ini tercatat.
        if (! Schema::hasColumn('soal', 'tipe_soal')) {
            Schema::table('soal', function (Blueprint $table) {
                $table->string('tipe_soal', 20)->default('susun_kata')->after('id_kuis');
            });
        }

        if (! Schema::hasColumn('soal', 'opsi_jawaban')) {
            Schema::table('soal', function (Blueprint $table) {
                $table->json('opsi_jawaban')->nullable()->after('kalimat_benar');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('soal', 'tipe_soal')) {
            Schema::table('soal', function (Blueprint $table) {
                $table->dropColumn('tipe_soal');
            });
        }

        if (Schema::hasColumn('soal', 'opsi_jawaban')) {
            Schema::table('soal', function (Blueprint $table) {
                $table->dropColumn('opsi_jawaban');
            });
        }
    }
};
