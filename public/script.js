// API base URL
const API_BASE = window.location.origin;

// DOM elements
const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const customFileNameInput = document.getElementById('customFileName');
const singleFileProgress = document.getElementById('singleFileProgress');

const multiUploadArea = document.getElementById('multiUploadArea');
const multiFileInput = document.getElementById('multiFileInput');
const multiFileProgress = document.getElementById('multiFileProgress');

const filesList = document.getElementById('filesList');

// Initialize the app
document.addEventListener('DOMContentLoaded', function() {
    setupEventListeners();
    loadFiles();
});

function setupEventListeners() {
    // Single file upload
    uploadArea.addEventListener('click', () => fileInput.click());
    uploadArea.addEventListener('dragover', handleDragOver);
    uploadArea.addEventListener('dragleave', handleDragLeave);
    uploadArea.addEventListener('drop', handleSingleFileDrop);
    fileInput.addEventListener('change', handleSingleFileSelect);

    // Multiple file upload
    multiUploadArea.addEventListener('click', () => multiFileInput.click());
    multiUploadArea.addEventListener('dragover', handleDragOver);
    multiUploadArea.addEventListener('dragleave', handleDragLeave);
    multiUploadArea.addEventListener('drop', handleMultiFileDrop);
    multiFileInput.addEventListener('change', handleMultiFileSelect);
}

function handleDragOver(e) {
    e.preventDefault();
    e.target.closest('.upload-area').classList.add('dragover');
}

function handleDragLeave(e) {
    e.preventDefault();
    e.target.closest('.upload-area').classList.remove('dragover');
}

function handleSingleFileDrop(e) {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        uploadSingleFile(files[0]);
    }
}

function handleMultiFileDrop(e) {
    e.preventDefault();
    multiUploadArea.classList.remove('dragover');
    const files = Array.from(e.dataTransfer.files);
    uploadMultipleFiles(files);
}

function handleSingleFileSelect(e) {
    const file = e.target.files[0];
    if (file) {
        uploadSingleFile(file);
    }
}

function handleMultiFileSelect(e) {
    const files = Array.from(e.target.files);
    uploadMultipleFiles(files);
}

async function uploadSingleFile(file) {
    const formData = new FormData();
    formData.append('file', file);
    
    const customFileName = customFileNameInput.value.trim();
    if (customFileName) {
        formData.append('customFileName', customFileName);
    }

    showProgress(singleFileProgress, file.name, 0);

    try {
        const response = await fetch(`${API_BASE}/upload`, {
            method: 'POST',
            body: formData
        });

        const result = await response.json();

        if (result.success) {
            showProgress(singleFileProgress, file.name, 100, 'success');
            showAlert('File uploaded successfully!', 'success');
            setTimeout(() => {
                singleFileProgress.innerHTML = '';
                fileInput.value = '';
                customFileNameInput.value = '';
                loadFiles();
            }, 2000);
        } else {
            showProgress(singleFileProgress, file.name, 100, 'danger');
            showAlert(`Upload failed: ${result.error}`, 'danger');
        }
    } catch (error) {
        showProgress(singleFileProgress, file.name, 100, 'danger');
        showAlert(`Upload failed: ${error.message}`, 'danger');
    }
}

async function uploadMultipleFiles(files) {
    const formData = new FormData();
    files.forEach(file => {
        formData.append('files', file);
    });

    // Show progress for each file
    multiFileProgress.innerHTML = '';
    files.forEach(file => {
        showProgress(multiFileProgress, file.name, 0, 'info', true);
    });

    try {
        const response = await fetch(`${API_BASE}/upload-multiple`, {
            method: 'POST',
            body: formData
        });

        const result = await response.json();

        if (result.success) {
            // Update progress for successful uploads
            result.results.successful.forEach(fileResult => {
                updateProgress(multiFileProgress, fileResult.originalName, 100, 'success');
            });

            // Update progress for failed uploads
            result.results.failed.forEach(fileResult => {
                updateProgress(multiFileProgress, fileResult.originalName, 100, 'danger');
            });

            showAlert(`${result.results.successful.length} of ${result.results.total} files uploaded successfully!`, 'success');
            
            setTimeout(() => {
                multiFileProgress.innerHTML = '';
                multiFileInput.value = '';
                loadFiles();
            }, 3000);
        } else {
            showAlert(`Upload failed: ${result.error}`, 'danger');
        }
    } catch (error) {
        showAlert(`Upload failed: ${error.message}`, 'danger');
        // Mark all as failed
        files.forEach(file => {
            updateProgress(multiFileProgress, file.name, 100, 'danger');
        });
    }
}

function showProgress(container, fileName, progress, type = 'primary', append = false) {
    const progressHtml = `
        <div class="progress-item" data-filename="${fileName}">
            <div class="d-flex justify-content-between mb-1">
                <span class="small">${fileName}</span>
                <span class="small">${progress}%</span>
            </div>
            <div class="progress">
                <div class="progress-bar bg-${type}" role="progressbar" 
                     style="width: ${progress}%" aria-valuenow="${progress}" 
                     aria-valuemin="0" aria-valuemax="100"></div>
            </div>
        </div>
    `;

    if (append) {
        container.insertAdjacentHTML('beforeend', progressHtml);
    } else {
        container.innerHTML = progressHtml;
    }
}

function updateProgress(container, fileName, progress, type) {
    const progressItem = container.querySelector(`[data-filename="${fileName}"]`);
    if (progressItem) {
        const progressBar = progressItem.querySelector('.progress-bar');
        const progressText = progressItem.querySelector('.small:last-child');
        
        progressBar.style.width = `${progress}%`;
        progressBar.className = `progress-bar bg-${type}`;
        progressText.textContent = `${progress}%`;
    }
}

async function loadFiles() {
    try {
        const response = await fetch(`${API_BASE}/files`);
        const result = await response.json();

        if (result.success) {
            displayFiles(result.files);
        } else {
            showAlert(`Failed to load files: ${result.error}`, 'danger');
        }
    } catch (error) {
        showAlert(`Failed to load files: ${error.message}`, 'danger');
    }
}

function displayFiles(files) {
    if (files.length === 0) {
        filesList.innerHTML = '<p class="text-muted text-center">No files uploaded yet.</p>';
        return;
    }

    const filesHtml = files.map(file => {
        const fileSize = formatFileSize(file.size);
        const uploadDate = new Date(file.lastModified).toLocaleString();
        const isImage = file.contentType?.startsWith('image/');

        return `
            <div class="file-item">
                <div class="row align-items-center">
                    <div class="col-md-8">
                        <div class="d-flex align-items-center">
                            ${isImage ? 
                                `<i class="fas fa-image fa-2x text-success me-3"></i>` :
                                `<i class="fas fa-file fa-2x text-primary me-3"></i>`
                            }
                            <div>
                                <h6 class="mb-1">${file.name}</h6>
                                <small class="text-muted">
                                    ${fileSize} • ${file.contentType} • ${uploadDate}
                                </small>
                            </div>
                        </div>
                    </div>
                    <div class="col-md-4 text-end">
                        <button class="btn btn-sm btn-outline-primary me-2" onclick="downloadFile('${file.name}')">
                            <i class="fas fa-download"></i> Download
                        </button>
                        <button class="btn btn-sm btn-outline-danger" onclick="deleteFile('${file.name}')">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    filesList.innerHTML = filesHtml;
}

async function downloadFile(fileName) {
    try {
        const response = await fetch(`${API_BASE}/download/${encodeURIComponent(fileName)}`);
        
        if (!response.ok) {
            const errorResult = await response.json();
            showAlert(`Download failed: ${errorResult.error}`, 'danger');
            return;
        }

        // Create a blob from the response
        const blob = await response.blob();
        
        // Create download link
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        
        // Trigger download
        document.body.appendChild(link);
        link.click();
        
        // Cleanup
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        
        showAlert('File downloaded successfully!', 'success');
    } catch (error) {
        showAlert(`Download failed: ${error.message}`, 'danger');
    }
}

async function deleteFile(fileName) {
    if (!confirm(`Are you sure you want to delete "${fileName}"?`)) {
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/files/${encodeURIComponent(fileName)}`, {
            method: 'DELETE'
        });

        const result = await response.json();

        if (result.success) {
            showAlert('File deleted successfully!', 'success');
            loadFiles();
        } else {
            showAlert(`Delete failed: ${result.error}`, 'danger');
        }
    } catch (error) {
        showAlert(`Delete failed: ${error.message}`, 'danger');
    }
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function showAlert(message, type) {
    const alertHtml = `
        <div class="alert alert-${type} alert-dismissible fade show" role="alert">
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        </div>
    `;
    
    // Remove existing alerts
    document.querySelectorAll('.alert').forEach(alert => alert.remove());
    
    // Add new alert at the top of the card body
    const cardBody = document.querySelector('.card-body');
    cardBody.insertAdjacentHTML('afterbegin', alertHtml);
    
    // Auto-dismiss after 5 seconds
    setTimeout(() => {
        const alert = document.querySelector('.alert');
        if (alert) {
            alert.remove();
        }
    }, 5000);
}
