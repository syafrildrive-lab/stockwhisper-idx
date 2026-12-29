module.exports = {
  experimental: {
    // Pastikan public/historical/*.json ikut ke bundle function Vercel (dibaca pakai fs).
    outputFileTracingIncludes: { '/api/saham/**': ['./public/historical/*.json'] }
  }
}
