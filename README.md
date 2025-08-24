# Azure Blob Storage File Upload - Node.js

A complete Node.js application for uploading files to Azure Blob Storage with a beautiful web interface.

## Features

- ✅ Single file upload
- ✅ Multiple files upload
- ✅ Drag and drop interface
- ✅ File listing with preview
- ✅ File deletion
- ✅ Progress indicators
- ✅ Image previews
- ✅ File size formatting
- ✅ Responsive design
- ✅ RESTful API endpoints

## Prerequisites

- Node.js (v14 or higher)
- Azure Storage Account
- Azure Blob Storage Container

## Quick Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Azure Storage

1. Copy the environment template:
   ```bash
   cp config.example.env .env
   ```

2. Edit `.env` file with your Azure Storage credentials:
   ```env
   # Azure Storage Account Configuration
   AZURE_STORAGE_ACCOUNT_NAME=your_storage_account_name
   AZURE_STORAGE_ACCOUNT_KEY=your_storage_account_key
   AZURE_STORAGE_CONNECTION_STRING=your_connection_string

   # Container Configuration
   AZURE_CONTAINER_NAME=uploads

   # Server Configuration
   PORT=3000
   ```

### 3. Get Azure Storage Credentials

#### Option A: Using Connection String (Recommended)
1. Go to Azure Portal
2. Navigate to your Storage Account
3. Go to "Access Keys" under Security + networking
4. Copy the "Connection string" from Key1 or Key2
5. Set `AZURE_STORAGE_CONNECTION_STRING` in your `.env` file

#### Option B: Using Account Name and Key
1. Go to Azure Portal
2. Navigate to your Storage Account
3. Go to "Access Keys" under Security + networking
4. Copy the "Storage account name" and "Key" (Key1 or Key2)
5. Set `AZURE_STORAGE_ACCOUNT_NAME` and `AZURE_STORAGE_ACCOUNT_KEY` in your `.env` file

### 4. Create Blob Container (Optional)

The application will automatically create the container if it doesn't exist. Default container name is "uploads".

### 5. Start the Server

```bash
# Development mode (with auto-restart)
npm run dev

# Production mode
npm start
```

The server will start at `http://localhost:3000`

## API Endpoints

### File Upload

#### Upload Single File
```http
POST /upload
Content-Type: multipart/form-data

Parameters:
- file: File to upload
- customFileName (optional): Custom name for the file
```

#### Upload Multiple Files
```http
POST /upload-multiple
Content-Type: multipart/form-data

Parameters:
- files: Array of files to upload (max 10 files)
```

### File Management

#### List All Files
```http
GET /files?limit=50
```

#### Get File Information
```http
GET /files/:fileName
```

#### Delete File
```http
DELETE /files/:fileName
```

### Health Check
```http
GET /health
```

## Usage Examples

### Using the Web Interface

1. Open your browser and go to `http://localhost:3000`
2. Use the drag-and-drop areas or click to select files
3. Upload single or multiple files
4. View uploaded files with previews
5. Delete files as needed

### Using cURL

#### Upload a file:
```bash
curl -X POST -F "file=@/path/to/your/file.jpg" http://localhost:3000/upload
```

#### Upload with custom name:
```bash
curl -X POST -F "file=@/path/to/your/file.jpg" -F "customFileName=my-custom-name.jpg" http://localhost:3000/upload
```

#### List files:
```bash
curl http://localhost:3000/files
```

#### Delete a file:
```bash
curl -X DELETE http://localhost:3000/files/filename.jpg
```

### Using JavaScript/Fetch

```javascript
// Upload a file
const formData = new FormData();
formData.append('file', fileInput.files[0]);

const response = await fetch('/upload', {
    method: 'POST',
    body: formData
});

const result = await response.json();
console.log(result);
```

## Configuration Options

### File Upload Limits

- Maximum file size: 10MB (configurable in `server.js`)
- Maximum files per request: 10 (configurable in `server.js`)

### Supported File Types

- All file types are supported by default
- You can restrict file types in the `multer` configuration in `server.js`

### Container Settings

- Container access level is set to private (no public access)
- Files are accessible via the application's API endpoints or Azure portal
- If you need public access, you can modify the container creation in `services/blobService.js`

## Project Structure

```
├── public/
│   ├── index.html      # Web interface
│   └── script.js       # Frontend JavaScript
├── services/
│   └── blobService.js  # Azure Blob Storage service
├── server.js           # Express server
├── package.json        # Dependencies and scripts
├── .env               # Environment variables (create this)
├── config.example.env # Environment template
└── README.md          # This file
```

## Error Handling

The application includes comprehensive error handling for:

- Invalid file uploads
- Azure connection issues
- File size limits
- Missing files
- Network errors

## Security Considerations

- Store your Azure credentials securely
- Consider implementing authentication for production use
- Validate file types and sizes based on your requirements
- Monitor blob storage usage and costs

## Troubleshooting

### Common Issues

1. **"Azure Storage credentials not provided"**
   - Ensure `.env` file exists and contains valid Azure credentials
   - Check that environment variables are properly set

2. **"Container creation failed"**
   - Verify your Azure Storage Account permissions
   - Check that the storage account exists and is accessible

3. **"File upload failed"**
   - Check file size (must be under 10MB by default)
   - Verify Azure Blob Storage quotas and limits
   - Check network connectivity

4. **"CORS errors in browser"**
   - The server includes CORS middleware
   - Ensure you're accessing the correct server URL

### Enable Debug Logging

Add this to your `.env` file to see detailed logs:
```env
DEBUG=*
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.
