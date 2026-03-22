import { Router } from 'express';
import { upload } from '../middleware/upload.js';
import { v4 as uuid } from 'uuid';
import type { UploadedFile } from '@deep-research/shared';

const router = Router();

router.post('/upload', upload.array('files', 10), (req, res) => {
  const multerFiles = req.files as Express.Multer.File[];
  if (!multerFiles || multerFiles.length === 0) {
    res.status(400).json({ error: 'No files uploaded' });
    return;
  }

  const files: UploadedFile[] = multerFiles.map((f) => ({
    id: uuid(),
    originalName: f.originalname,
    mimeType: f.mimetype,
    path: f.path,
    size: f.size,
  }));

  res.json({ files });
});

export { router as filesRouter };
