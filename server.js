require('dotenv').config();
const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const BlobService = require('./services/blobService');

const app = express();
const port = process.env.PORT || 3000;

// Initialize Azure Blob Service
const blobService = new BlobService();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files from public directory
app.use(express.static('public'));

// Configure multer for file uploads (store in memory)
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 10 * 1024 * 1024, // 10MB limit
    },
    fileFilter: (req, file, cb) => {
        // Allow all file types, but you can restrict here if needed
        cb(null, true);
    }
});

// Routes

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({
        status: 'OK',
        message: 'Azure Blob Upload Service is running',
        timestamp: new Date().toISOString()
    });
});

// Upload single file
app.post('/upload', upload.single('file'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                error: 'No file provided'
            });
        }

        console.log('Uploading file:', req.file.originalname);

        // Upload to Azure Blob Storage
        const result = await blobService.uploadFile(req.file, req.body.customFileName);

        if (result.success) {
            res.json({
                success: true,
                message: 'File uploaded successfully',
                file: result
            });
        } else {
            res.status(500).json({
                success: false,
                error: result.error
            });
        }

    } catch (error) {
        console.error('Upload error:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error during upload'
        });
    }
});

// Upload multiple files
app.post('/upload-multiple', upload.array('files', 10), async (req, res) => {
    try {
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({
                success: false,
                error: 'No files provided'
            });
        }

        console.log(`Uploading ${req.files.length} files`);

        const uploadPromises = req.files.map(file => blobService.uploadFile(file));
        const results = await Promise.all(uploadPromises);

        const successful = results.filter(result => result.success);
        const failed = results.filter(result => !result.success);

        res.json({
            success: true,
            message: `Uploaded ${successful.length} files successfully`,
            results: {
                successful: successful,
                failed: failed,
                total: req.files.length
            }
        });

    } catch (error) {
        console.error('Multiple upload error:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error during multiple upload'
        });
    }
});

// List all files
app.get('/files', async (req, res) => {
    try {
        const maxPageSize = parseInt(req.query.limit) || 50;
        const result = await blobService.listFiles(maxPageSize);

        res.json(result);

    } catch (error) {
        console.error('List files error:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error while listing files'
        });
    }
});

// Download file
app.get('/download/:fileName', async (req, res) => {
    try {
        const { fileName } = req.params;
        const downloadResult = await blobService.downloadFile(fileName);

        if (downloadResult.success) {
            // Set appropriate headers for file download
            res.setHeader('Content-Type', downloadResult.contentType || 'application/octet-stream');
            res.setHeader('Content-Disposition', `attachment; filename="${downloadResult.originalName || fileName}"`);
            res.setHeader('Content-Length', downloadResult.contentLength);
            
            // Send the file buffer
            res.send(downloadResult.buffer);
        } else {
            res.status(404).json({
                success: false,
                error: downloadResult.error
            });
        }

    } catch (error) {
        console.error('Download file error:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error while downloading file'
        });
    }
});

// Get file information
app.get('/files/:fileName', async (req, res) => {
    try {
        const { fileName } = req.params;
        const result = await blobService.getFileInfo(fileName);

        if (result.success) {
            res.json(result);
        } else {
            res.status(404).json(result);
        }

    } catch (error) {
        console.error('Get file info error:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error while getting file info'
        });
    }
});

// Delete file
app.delete('/files/:fileName', async (req, res) => {
    try {
        const { fileName } = req.params;
        const result = await blobService.deleteFile(fileName);

        if (result.success) {
            res.json(result);
        } else {
            res.status(404).json(result);
        }

    } catch (error) {
        console.error('Delete file error:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error while deleting file'
        });
    }
});

// Error handling middleware
app.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({
                success: false,
                error: 'File size too large. Maximum size is 10MB.'
            });
        }
        if (error.code === 'LIMIT_FILE_COUNT') {
            return res.status(400).json({
                success: false,
                error: 'Too many files. Maximum is 10 files.'
            });
        }
    }

    console.error('Unhandled error:', error);
    res.status(500).json({
        success: false,
        error: 'Internal server error'
    });
});

// 404 handler
app.use('*', (req, res) => {
    res.status(404).json({
        success: false,
        error: 'Endpoint not found'
    });
});

// Start server
app.listen(port, () => {
    console.log(`\n🚀 Azure Blob Upload Server is running!`);
    console.log(`📍 Server: http://localhost:${port}`);
    console.log(`🔗 Web Interface: http://localhost:${port}`);
    console.log(`📁 Container: ${process.env.AZURE_CONTAINER_NAME || 'uploads'}`);
    console.log(`\n📚 Available endpoints:`);
    console.log(`   GET  /health              - Health check`);
    console.log(`   POST /upload              - Upload single file`);
    console.log(`   POST /upload-multiple     - Upload multiple files`);
    console.log(`   GET  /files               - List all files`);
    console.log(`   GET  /download/:fileName  - Download file`);
    console.log(`   GET  /files/:fileName     - Get file information`);
    console.log(`   DELETE /files/:fileName   - Delete file`);
    console.log(`\n⚠️  Make sure to configure your Azure credentials in .env file`);
});

module.exports = app;
