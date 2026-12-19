// Vite ayarları. Vite, oyunu geliştirirken bilgisayarında çalıştıran ve yayın için paketleyen araçtır.
import { defineConfig } from 'vite';

export default defineConfig({
  // './' sayesinde oyun hangi adreste yayınlanırsa yayınlansın (GitHub Pages alt klasörü, itch.io) dosyalarını bulur.
  base: './',
});
