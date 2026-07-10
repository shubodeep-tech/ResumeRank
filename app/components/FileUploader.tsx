import {useCallback} from 'react'
import {useDropzone} from 'react-dropzone'
import { formatSize } from '../lib/utils'

interface FileUploaderProps {
    onFilesSelect?: (files: File[]) => void;
}

const FileUploader = ({ onFilesSelect }: FileUploaderProps) => {
    const onDrop = useCallback((acceptedFiles: File[]) => {
        if (acceptedFiles.length > 0) {
            onFilesSelect?.(acceptedFiles);
        }
    }, [onFilesSelect]);

    const maxFileSize = 20 * 1024 * 1024; // 20MB in bytes

    const {getRootProps, getInputProps} = useDropzone({
        onDrop,
        multiple: true,
        accept: { 'application/pdf': ['.pdf']},
        maxSize: maxFileSize,
    })

    return (
        <div className="w-full gradient-border">
            <div {...getRootProps()}>
                <input {...getInputProps()} />

                <div className="uploader-drag-area flex flex-col justify-center items-center space-y-4 cursor-pointer">
                    <div className="mx-auto w-16 h-16 flex items-center justify-center mb-2">
                        <img src="/icons/info.svg" alt="upload" className="size-20" />
                    </div>
                    <p className="text-lg text-gray-500">
                        <span className="font-semibold">
                            Click to upload
                        </span> or drag and drop multiple resumes
                    </p>
                    <p className="text-lg text-gray-500">PDFs only (max {formatSize(maxFileSize)} each)</p>
                </div>
            </div>
        </div>
    )
}
export default FileUploader
