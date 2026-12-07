import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';
const UPLOADS_DIR = path.resolve(__dirname, 'uploads');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

interface CertCache {
  certs: Record<string, string>;
  expiresAt: number;
}

let certCache: CertCache | null = null;

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (certCache && now < certCache.expiresAt) {
    return certCache.certs;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) {
    throw new Error('Gagal mengambil sertifikat verifikasi Firebase.');
  }
  const certs = (await resp.json()) as Record<string, string>;
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = /max-age=(\d+)/.exec(cacheControl);
  const maxAgeSec = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;
  certCache = { certs, expiresAt: now + maxAgeSec * 1000 };
  return certs;
}

function base64UrlDecode(segment: string): Buffer {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  return Buffer.from(normalized + '='.repeat(padLen), 'base64');
}

async function verifyFirebaseIdToken(token: string): Promise<{ uid: string; email?: string }> {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Format token tidak valid.');
  }
  const [headerB64, payloadB64, signatureB64] = parts;
  const header = JSON.parse(base64UrlDecode(headerB64).toString('utf8')) as {
    alg?: string;
    kid?: string;
  };
  const payload = JSON.parse(base64UrlDecode(payloadB64).toString('utf8')) as {
    aud?: string;
    iss?: string;
    exp?: number;
    sub?: string;
    email?: string;
    email_verified?: boolean;
  };

  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Algoritma token tidak didukung.');
  }
  const projectId = firebaseConfig.projectId;
  if (
    payload.aud !== projectId ||
    payload.iss !== `https://securetoken.google.com/${projectId}` ||
    !payload.sub
  ) {
    throw new Error('Klaim token tidak sesuai proyek.');
  }
  if (!payload.exp || payload.exp * 1000 < Date.now()) {
    throw new Error('Sesi login telah kedaluwarsa. Silakan muat ulang halaman.');
  }
  if (payload.email_verified !== true) {
    throw new Error('Email akun Google belum terverifikasi.');
  }

  const certs = await getFirebasePublicCerts();
  const cert = certs[header.kid];
  if (!cert) {
    throw new Error('Kunci penandatangan token tidak ditemukan.');
  }

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  const signature = base64UrlDecode(signatureB64);
  const valid = verifier.verify(cert, signature);
  if (!valid) {
    throw new Error('Tanda tangan token tidak valid.');
  }

  return { uid: payload.sub, email: payload.email };
}

function detectImageExtension(buffer: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'png';
  }
  // WEBP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '4mb' }));

  // Endpoint kesehatan layanan untuk Cloud Run & monitoring
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'pinjamin',
      timestamp: new Date().toISOString(),
    });
  });

  // Informasi operasional kampus (non-sensitif)
  app.get('/api/kampus-info', (_req, res) => {
    res.json({
      namaAplikasi: 'Pinjamin',
      jamOperasionalMulai: '07:00',
      jamOperasionalSelesai: '21:00',
      durasiMaksimalJam: 12,
    });
  });

  // Unduh arsip kode sumber lengkap Pinjamin
  app.get('/api/download-kode', (_req, res) => {
    const exportsDir = path.resolve(__dirname, 'exports');
    const zipPath = path.resolve(exportsDir, 'pinjamin-kode-lengkap.zip');
    if (!zipPath.startsWith(exportsDir + path.sep) || !fs.existsSync(zipPath)) {
      res.status(404).json({ error: 'Arsip kode belum tersedia.' });
      return;
    }
    res.download(zipPath, 'pinjamin-kode-lengkap.zip');
  });

  // Upload foto aset terautentikasi
  app.post('/api/upload-foto', async (req, res) => {
    try {
      const authHeader = req.headers.authorization || '';
      if (!authHeader.startsWith('Bearer ')) {
        res.status(401).json({ error: 'Token otorisasi diperlukan.' });
        return;
      }
      const token = authHeader.slice('Bearer '.length).trim();
      await verifyFirebaseIdToken(token);

      const { dataUrl } = req.body as { dataUrl?: unknown };
      if (typeof dataUrl !== 'string') {
        res.status(400).json({ error: 'Format payload gambar tidak valid.' });
        return;
      }

      const match = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
      if (!match) {
        res.status(400).json({ error: 'Gambar harus berformat JPG, PNG, atau WebP.' });
        return;
      }

      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length === 0 || buffer.length > 2 * 1024 * 1024) {
        res.status(400).json({ error: 'Ukuran foto setelah kompresi maksimal 2 MB.' });
        return;
      }

      const detectedExt = detectImageExtension(buffer);
      if (!detectedExt) {
        res.status(400).json({ error: 'Isi file tidak cocok dengan format gambar yang diizinkan.' });
        return;
      }

      const safeFilename = `aset-${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${detectedExt}`;
      const targetPath = path.resolve(UPLOADS_DIR, safeFilename);
      if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Nama file tidak valid.' });
        return;
      }

      await fs.promises.writeFile(targetPath, buffer);
      res.status(201).json({ url: `/uploads/${safeFilename}` });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memproses unggahan foto.';
      res.status(400).json({ error: msg });
    }
  });

  // Sajikan folder uploads dengan header keamanan
  app.use(
    '/uploads',
    express.static(UPLOADS_DIR, {
      fallthrough: true,
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      },
    })
  );

  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    } else {
      app.get('*', (_req, res) => {
        res.status(503).send('Aplikasi belum dibangun. Jalankan npm run build terlebih dahulu.');
      });
    }
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Pinjamin server berjalan di http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Gagal memulai server Pinjamin:', err);
  process.exit(1);
});
