import { useEffect, useRef } from 'react';
import { checkForUpdates } from '../services/api';

const DEFAULT_INTERVAL_MS = 15000;
const FIRST_CHECK_DELAY_MS = 1500;
const MAX_JITTER_MS = 4000;

/**
 * Polling ringan untuk konten kelas (materi & kuis).
 *
 * Kenapa polling, bukan WebSocket/SSE?
 * Server produksi berjalan di cPanel dengan RAM kecil. WebSocket atau SSE
 * menahan satu proses PHP per siswa sehingga RAM cepat habis. Polling ke
 * endpoint /sync hanya mengembalikan beberapa byte dan berhenti otomatis
 * saat tab tidak aktif, jadi jauh lebih hemat.
 *
 * Callback hanya dipanggil ketika versi konten benar-benar berubah. Frontend
 * tetap harus memuat ulang data beratnya sendiri di dalam callback tersebut.
 */
export default function useRealtimeContent({
  enabled = true,
  onContentChange,
  getSnapshot,
  intervalMs = DEFAULT_INTERVAL_MS,
} = {}) {
  const onContentChangeRef = useRef(onContentChange);
  const getSnapshotRef = useRef(getSnapshot);

  useEffect(() => {
    onContentChangeRef.current = onContentChange;
  }, [onContentChange]);

  useEffect(() => {
    getSnapshotRef.current = getSnapshot;
  }, [getSnapshot]);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return undefined;

    let cancelled = false;
    let timer = null;
    let inFlight = false;
    let etag = null;
    let meta = null;

    const clearTimer = () => {
      if (timer !== null) {
        window.clearTimeout(timer);
        timer = null;
      }
    };

    const schedule = (delay) => {
      clearTimer();
      timer = window.setTimeout(poll, delay);
    };

    const notify = async (changes, data, reason) => {
      try {
        const result = await onContentChangeRef.current?.(changes, data, reason);
        return result !== false;
      } catch {
        return false;
      }
    };

    const poll = async () => {
      if (cancelled) return;

      if (
        document.visibilityState === 'hidden' ||
        (typeof navigator !== 'undefined' && navigator.onLine === false)
      ) {
        schedule(intervalMs);
        return;
      }

      if (inFlight) return;
      inFlight = true;

      try {
        const result = await checkForUpdates({ etag });
        if (cancelled) return;

        if (result.unchanged) {
          if (result.etag) etag = result.etag;
          return;
        }

        if (result.etag) etag = result.etag;

        const next = result.data;
        if (!next) return;

        if (meta === null) {
          // Baseline pertama. Bandingkan dengan jumlah data yang sedang
          // tampil supaya perubahan yang terjadi saat halaman baru dibuka
          // tetap terdeteksi.
          const snapshot = getSnapshotRef.current?.() || {};
          const changes = {
            materi: Number(snapshot.materi) !== Number(next.materi?.count ?? 0),
            kuis: Number(snapshot.kuis) !== Number(next.kuis?.count ?? 0),
          };

          if (changes.materi || changes.kuis) {
            const handled = await notify(changes, next, 'baseline');
            if (handled) meta = next;
          } else {
            meta = next;
          }
          return;
        }

        const changes = {
          materi:
            meta.materi?.count !== next.materi?.count ||
            meta.materi?.updated_at !== next.materi?.updated_at,
          kuis:
            meta.kuis?.count !== next.kuis?.count ||
            meta.kuis?.updated_at !== next.kuis?.updated_at,
        };

        if (changes.materi || changes.kuis) {
          const handled = await notify(changes, next, 'change');
          if (handled) meta = next;
        } else {
          meta = next;
        }
      } catch {
        // Abaikan gangguan jaringan sesaat; polling berikutnya akan mencoba lagi.
      } finally {
        inFlight = false;
        if (!cancelled) {
          schedule(intervalMs + Math.random() * MAX_JITTER_MS);
        }
      }
    };

    schedule(FIRST_CHECK_DELAY_MS);

    const handleWake = () => {
      if (document.visibilityState === 'hidden') return;
      poll();
    };

    document.addEventListener('visibilitychange', handleWake);
    window.addEventListener('online', handleWake);
    window.addEventListener('focus', handleWake);

    return () => {
      cancelled = true;
      clearTimer();
      document.removeEventListener('visibilitychange', handleWake);
      window.removeEventListener('online', handleWake);
      window.removeEventListener('focus', handleWake);
    };
  }, [enabled, intervalMs]);
}
