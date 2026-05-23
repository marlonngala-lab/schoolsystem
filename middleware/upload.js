const multer = require('multer');
const path = require('path');
const fs = require('fs');

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    let folder = 'public/uploads/';
    if (req.originalUrl.includes('logo')) folder += 'logos/';
    else if (req.originalUrl.includes('sliding')) folder += 'schools/';
    else if (req.originalUrl.includes('event')) folder += 'events/';
    else if (req.originalUrl.includes('import-excel')) folder += 'temp/';   // ✅ for Excel imports
    else if (req.originalUrl.includes('signature')) folder += 'signatures/';
    else folder += 'misc/';
    if (!fs.existsSync(folder)) fs.mkdirSync(folder, { recursive: true });
    cb(null, folder);
  },
  filename: function (req, file, cb) {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, unique + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/') || file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') {
    cb(null, true);
  } else {
    cb(new Error('Only images and Excel files allowed'), false);
  }
};

const upload = multer({ storage, fileFilter });
module.exports = upload;