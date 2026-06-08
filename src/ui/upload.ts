/**
 * Image upload handler with drag-and-drop and file picker support.
 */
export class UploadHandler {
  private dropZone: HTMLElement;
  private fileInput: HTMLInputElement;
  private onImageLoad: (file: File) => void;

  constructor(
    dropZone: HTMLElement,
    fileInput: HTMLInputElement,
    onImageLoad: (file: File) => void
  ) {
    this.dropZone = dropZone;
    this.fileInput = fileInput;
    this.onImageLoad = onImageLoad;

    this.setupDragDrop();
    this.setupFileInput();
  }

  private setupDragDrop(): void {
    this.dropZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.dropZone.classList.add('drag-over');
    });

    this.dropZone.addEventListener('dragleave', () => {
      this.dropZone.classList.remove('drag-over');
    });

    this.dropZone.addEventListener('drop', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.dropZone.classList.remove('drag-over');

      const files = e.dataTransfer?.files;
      if (files && files.length > 0) {
        this.handleFile(files[0]);
      }
    });

    // Click on drop zone triggers file picker
    this.dropZone.addEventListener('click', () => {
      this.fileInput.click();
    });
  }

  private setupFileInput(): void {
    this.fileInput.addEventListener('change', () => {
      const files = this.fileInput.files;
      if (files && files.length > 0) {
        this.handleFile(files[0]);
      }
    });
  }

  private handleFile(file: File): void {
    // Validate it's an image
    if (!file.type.startsWith('image/')) {
      this.showError('Please upload an image file.');
      return;
    }

    // Validate size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      this.showError('Image too large. Maximum 10MB.');
      return;
    }

    this.onImageLoad(file);
  }

  private showError(message: string): void {
    const existing = this.dropZone.querySelector('.upload-error');
    if (existing) existing.remove();

    const error = document.createElement('div');
    error.className = 'upload-error';
    error.textContent = message;
    this.dropZone.appendChild(error);

    setTimeout(() => error.remove(), 3000);
  }
}
