const { BlobServiceClient } = require('@azure/storage-blob');
const { v4: uuidv4 } = require('uuid');

class BlobService {
    constructor() {
        // Initialize the Blob service client
        this.blobServiceClient = null;
        this.containerName = process.env.AZURE_CONTAINER_NAME || 'uploads';
        this.init();
    }

    async init() {
        try {
            // Create BlobServiceClient using connection string
            if (process.env.AZURE_STORAGE_CONNECTION_STRING) {
                this.blobServiceClient = BlobServiceClient.fromConnectionString(
                    process.env.AZURE_STORAGE_CONNECTION_STRING
                );
            } else if (process.env.AZURE_STORAGE_ACCOUNT_NAME && process.env.AZURE_STORAGE_ACCOUNT_KEY) {
                // Alternative: Create using account name and key
                const credential = {
                    accountName: process.env.AZURE_STORAGE_ACCOUNT_NAME,
                    accountKey: process.env.AZURE_STORAGE_ACCOUNT_KEY
                };
                this.blobServiceClient = new BlobServiceClient(
                    `https://${process.env.AZURE_STORAGE_ACCOUNT_NAME}.blob.core.windows.net`,
                    credential
                );
            } else {
                throw new Error('Azure Storage credentials not provided');
            }

            // Ensure container exists
            await this.ensureContainerExists();
        } catch (error) {
            console.error('Error initializing Blob Service:', error);
            throw error;
        }
    }

    async ensureContainerExists() {
        try {
            const containerClient = this.blobServiceClient.getContainerClient(this.containerName);
            
            // Create container if it doesn't exist (without public access)
            const createContainerResponse = await containerClient.createIfNotExists();

            if (createContainerResponse.succeeded) {
                console.log(`Container "${this.containerName}" created successfully`);
            } else {
                console.log(`Container "${this.containerName}" already exists`);
            }
        } catch (error) {
            console.error('Error ensuring container exists:', error);
            throw error;
        }
    }

    async uploadFile(file, customFileName = null) {
        try {
            if (!this.blobServiceClient) {
                throw new Error('Blob service not initialized');
            }

            // Generate unique filename
            const fileExtension = file.originalname.split('.').pop();
            const fileName = customFileName || `${uuidv4()}.${fileExtension}`;
            
            // Get container client
            const containerClient = this.blobServiceClient.getContainerClient(this.containerName);
            
            // Get block blob client
            const blockBlobClient = containerClient.getBlockBlobClient(fileName);

            // Set content type based on file type
            const contentType = file.mimetype || 'application/octet-stream';

            // Upload file
            const uploadResponse = await blockBlobClient.uploadData(file.buffer, {
                blobHTTPHeaders: {
                    blobContentType: contentType
                },
                metadata: {
                    originalName: file.originalname,
                    uploadDate: new Date().toISOString(),
                    size: file.size.toString()
                }
            });

            // Return file information
            return {
                success: true,
                fileName: fileName,
                originalName: file.originalname,
                url: blockBlobClient.url,
                size: file.size,
                contentType: contentType,
                etag: uploadResponse.etag,
                lastModified: uploadResponse.lastModified,
                uploadDate: new Date().toISOString()
            };

        } catch (error) {
            console.error('Error uploading file:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async downloadFile(fileName) {
        try {
            if (!this.blobServiceClient) {
                throw new Error('Blob service not initialized');
            }

            const containerClient = this.blobServiceClient.getContainerClient(this.containerName);
            const blockBlobClient = containerClient.getBlockBlobClient(fileName);

            // Check if file exists and get properties
            const properties = await blockBlobClient.getProperties();
            
            // Download the file
            const downloadResponse = await blockBlobClient.download();
            const buffer = await streamToBuffer(downloadResponse.readableStreamBody);

            return {
                success: true,
                fileName: fileName,
                buffer: buffer,
                contentType: properties.contentType,
                contentLength: properties.contentLength,
                originalName: properties.metadata?.originalName || fileName,
                metadata: properties.metadata || {}
            };

        } catch (error) {
            console.error('Error downloading file:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async deleteFile(fileName) {
        try {
            if (!this.blobServiceClient) {
                throw new Error('Blob service not initialized');
            }

            const containerClient = this.blobServiceClient.getContainerClient(this.containerName);
            const blockBlobClient = containerClient.getBlockBlobClient(fileName);

            const deleteResponse = await blockBlobClient.deleteIfExists();

            return {
                success: deleteResponse.succeeded,
                fileName: fileName,
                message: deleteResponse.succeeded ? 'File deleted successfully' : 'File not found'
            };

        } catch (error) {
            console.error('Error deleting file:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    async listFiles(maxPageSize = 50) {
        try {
            if (!this.blobServiceClient) {
                throw new Error('Blob service not initialized');
            }

            const containerClient = this.blobServiceClient.getContainerClient(this.containerName);
            const files = [];

            // List blobs in the container
            for await (const blob of containerClient.listBlobsFlat({ 
                includeTags: true, 
                includeMetadata: true 
            })) {
                files.push({
                    name: blob.name,
                    url: `${containerClient.url}/${blob.name}`,
                    size: blob.properties.contentLength,
                    contentType: blob.properties.contentType,
                    lastModified: blob.properties.lastModified,
                    etag: blob.properties.etag,
                    metadata: blob.metadata || {}
                });

                if (files.length >= maxPageSize) break;
            }

            return {
                success: true,
                files: files,
                count: files.length
            };

        } catch (error) {
            console.error('Error listing files:', error);
            return {
                success: false,
                error: error.message,
                files: []
            };
        }
    }

    async getFileInfo(fileName) {
        try {
            if (!this.blobServiceClient) {
                throw new Error('Blob service not initialized');
            }

            const containerClient = this.blobServiceClient.getContainerClient(this.containerName);
            const blockBlobClient = containerClient.getBlockBlobClient(fileName);

            const properties = await blockBlobClient.getProperties();

            return {
                success: true,
                fileName: fileName,
                url: blockBlobClient.url,
                size: properties.contentLength,
                contentType: properties.contentType,
                lastModified: properties.lastModified,
                etag: properties.etag,
                metadata: properties.metadata || {}
            };

        } catch (error) {
            console.error('Error getting file info:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }
}

// Helper function to convert stream to buffer
async function streamToBuffer(readableStream) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        readableStream.on('data', (data) => {
            chunks.push(data instanceof Buffer ? data : Buffer.from(data));
        });
        readableStream.on('end', () => {
            resolve(Buffer.concat(chunks));
        });
        readableStream.on('error', reject);
    });
}

module.exports = BlobService;
