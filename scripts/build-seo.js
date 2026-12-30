const fs = require('fs');
const path = require('path');

// 1. ตั้งค่า URL หลักของเว็บนี้
const SITE_URL = 'https://banjonk.github.io/LNY-Movie-Radar/';

// 2. อ่านข้อมูลจากไฟล์ archives.json (ถ้ามี movies.json ด้วยจะดึงมาเสริมอัตโนมัติ)
const rootDir = path.join(__dirname, '..');
const archivesPath = path.join(rootDir, 'archives.json');
let items = [];

if (fs.existsSync(archivesPath)) {
  const raw = JSON.parse(fs.readFileSync(archivesPath, 'utf8'));
  items = Array.isArray(raw) ? raw : (raw.items || raw.movies || Object.values(raw).flat());
}

// ฟังก์ชันกันตัวอักษรพิเศษทำให้ HTML พัง
function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// 3. แปลงข้อมูลจาก archives.json เป็น HTML นิ่ง ๆ ให้ Googlebot อ่านเจอทันที (สูงสุด 40 รายการ)
const htmlList = items.slice(0, 40).map(item => {
  const title = escapeHtml(item.title || item.name || 'สื่อบันเทิงแนะนำ');
  const category = escapeHtml(item.category || item.type || 'ทั่วไป');
  const desc = escapeHtml(item.description || item.summary || item.note || `รับชม${title} ในหมวด${category} ผ่านช่องทางถูกลิขสิทธิ์`);
  return `    <article class="seo-item">
      <h3>${title}</h3>
      <p>หมวดหมู่: ${category} — ${desc}</p>
    </article>`;
}).join('\n');

// 4. ฉีด HTML ลงใน index.html ตรงระหว่าง <!-- SEO_DATA_START --> และ <!-- SEO_DATA_END -->
const indexPath = path.join(rootDir, 'index.html');
if (fs.existsSync(indexPath)) {
  let indexHtml = fs.readFileSync(indexPath, 'utf8');
  const regex = /<!-- SEO_DATA_START -->[\s\S]*?<!-- SEO_DATA_END -->/;

  if (regex.test(indexHtml)) {
    const replacement = `<!-- SEO_DATA_START -->\n${htmlList}\n    <!-- SEO_DATA_END -->`;
    indexHtml = indexHtml.replace(regex, replacement);
    fs.writeFileSync(indexPath, indexHtml, 'utf8');
    console.log(`✅ อัปเดตเนื้อหา SEO (${Math.min(items.length, 40)} รายการ) ลงใน index.html เรียบร้อยแล้ว`);
  } else {
    console.log('⚠️ ไม่พบแท็ก <!-- SEO_DATA_START --> ใน index.html');
  }
}

// 5. สร้าง/อัปเดตไฟล์ sitemap.xml พร้อมวันที่ปัจจุบัน
const today = new Date().toISOString().split('T')[0];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${SITE_URL}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${SITE_URL}about.html</loc>
    <lastmod>${today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.5</priority>
  </url>
  <url>
    <loc>${SITE_URL}privacy.html</loc>
    <lastmod>${today}</lastmod>
    <changefreq>yearly</changefreq>
    <priority>0.3</priority>
  </url>
</urlset>`;

fs.writeFileSync(path.join(rootDir, 'sitemap.xml'), sitemap, 'utf8');
console.log(`✅ อัปเดต sitemap.xml (lastmod: ${today}) เรียบร้อยแล้ว`);