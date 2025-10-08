const multer = require('multer');
const path = require('path');
const fs = require('fs');
const responses = require("../http/response");

// Upload folder for service images
const UPLOAD_DIR = path.join(__dirname, '../../uploads/services');

// Create folder if it doesn't exist
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

// Storage settings
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + '-' + uniqueSuffix + ext);
  }
});

// Only allow image files
const fileFilter = (req, file, cb) => {
  if (!file.mimetype.startsWith('image/')) {
    return cb(new Error('Only image files are allowed!'), false);
  }
  cb(null, true);
};

// Multer instance
const upload = multer({ storage, fileFilter });

// Middleware function for multiple service images
const serviceImagesUpload = (req, res, next) => {
  const uploadFields = upload.array("images", 5);
  console.log("THis is files in middleware:", req.files);
  uploadFields(req, res, function (err) {
    if (err instanceof multer.MulterError) {
      console.error("Multer Error:", err);
      return responses.badRequest(res, {}, err.message);
    } else if (err) {
      console.error("Error:", err);
      return responses.serverError(res, {}, err.message);
    }

    // ✅ Clean file paths so only `/uploads/...` is stored
    req.files = req.files.map(file => {
      const relativePath = path
        .relative(path.join(__dirname, "../../"), file.path) // make relative to project root
        .replace(/\\/g, "/"); // convert windows \ to /

      return {
        ...file,
        path: "/" + relativePath // overwrite with clean path
      };
    });

    console.log("DB Ready Files:", req.files);

    // Continue to controller
    next();
  });
};

module.exports = serviceImagesUpload;
