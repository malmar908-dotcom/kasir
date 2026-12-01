// Bungkus handler async supaya error-nya diteruskan ke handler error Express
// (Express 4 tidak menangkap error dari fungsi async secara otomatis).
module.exports = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
