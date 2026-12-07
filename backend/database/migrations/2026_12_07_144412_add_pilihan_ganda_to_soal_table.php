<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('soal', function (Blueprint $table) {
            $table->string('tipe_soal', 20)->default('susun_kata')->after('id_kuis');
            $table->json('opsi_jawaban')->nullable()->after('kalimat_benar');
        });
    }

    public function down(): void
    {
        Schema::table('soal', function (Blueprint $table) {
            $table->dropColumn(['tipe_soal', 'opsi_jawaban']);
        });
    }
};