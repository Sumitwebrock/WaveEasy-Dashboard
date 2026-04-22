import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink, FileText, FolderOpen, Link as LinkIcon, Plus } from 'lucide-react';

const defaultFolders = [
  { id: 'folder-1', name: 'Signals Notes' },
  { id: 'folder-2', name: 'Systems Notes' },
];

const extractDriveFileId = (url) => {
  if (!url) return '';
  const directMatch = url.match(/\/file\/d\/([^/]+)/i);
  if (directMatch && directMatch[1]) return directMatch[1];

  const openMatch = url.match(/[?&]id=([^&]+)/i);
  if (openMatch && openMatch[1]) return openMatch[1];

  return '';
};

const normalizeViewerUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('blob:') || url.startsWith('http://') || url.startsWith('https://')) {
    const driveId = extractDriveFileId(url);
    if (driveId) {
      return `https://drive.google.com/file/d/${driveId}/preview`;
    }
    return url;
  }
  return '';
};

export const NotesViewer = () => {
  const [folders, setFolders] = useState(defaultFolders);
  const [folderName, setFolderName] = useState('');
  const [activeFolderId, setActiveFolderId] = useState(defaultFolders[0].id);
  const [files, setFiles] = useState([]);
  const [selectedFileId, setSelectedFileId] = useState('');
  const [driveUrl, setDriveUrl] = useState('');
  const [fileError, setFileError] = useState('');

  const fileInputRef = useRef(null);
  const objectUrlsRef = useRef([]);

  const filteredFiles = useMemo(
    () => files.filter((file) => file.folderId === activeFolderId),
    [files, activeFolderId]
  );

  const selectedFile = useMemo(
    () => files.find((file) => file.id === selectedFileId) || null,
    [files, selectedFileId]
  );

  const activeFolderName = useMemo(
    () => folders.find((folder) => folder.id === activeFolderId)?.name || 'Folder',
    [folders, activeFolderId]
  );

  useEffect(() => {
    return () => {
      objectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      objectUrlsRef.current = [];
    };
  }, []);

  useEffect(() => {
    if (!selectedFile && filteredFiles.length > 0) {
      setSelectedFileId(filteredFiles[0].id);
    }
  }, [filteredFiles, selectedFile]);

  const handleAddFolder = () => {
    const trimmed = folderName.trim();
    if (!trimmed) return;

    const id = `folder-${Date.now()}`;
    setFolders((prev) => [...prev, { id, name: trimmed }]);
    setFolderName('');
    setActiveFolderId(id);
    setFileError('');
  };

  const openFilePicker = () => {
    setFileError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleAddLocalFile = (event) => {
    const picked = event.target.files?.[0];
    if (!picked) return;

    const isPdfByType = picked.type === 'application/pdf';
    const isPdfByName = picked.name.toLowerCase().endsWith('.pdf');
    if (!isPdfByType && !isPdfByName) {
      setFileError('Only PDF files are supported in this viewer.');
      return;
    }

    const objectUrl = URL.createObjectURL(picked);
    objectUrlsRef.current.push(objectUrl);

    const file = {
      id: `file-${Date.now()}`,
      name: picked.name,
      folderId: activeFolderId,
      source: 'local',
      url: objectUrl,
      createdAt: Date.now(),
    };

    setFiles((prev) => [file, ...prev]);
    setSelectedFileId(file.id);
    setFileError('');
  };

  const handleAddDriveLink = () => {
    const trimmed = driveUrl.trim();
    if (!trimmed) return;

    const previewUrl = normalizeViewerUrl(trimmed);
    if (!previewUrl) {
      setFileError('Invalid link. Add a valid Google Drive or direct PDF URL.');
      return;
    }

    const file = {
      id: `file-${Date.now()}`,
      name: `Drive PDF ${files.length + 1}`,
      folderId: activeFolderId,
      source: 'drive',
      url: previewUrl,
      createdAt: Date.now(),
    };

    setFiles((prev) => [file, ...prev]);
    setSelectedFileId(file.id);
    setDriveUrl('');
    setFileError('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in duration-500">
      <div className="lg:col-span-1 space-y-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-3 flex items-center gap-2">
            <FolderOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            Notes Folders
          </h3>

          <div className="mb-3">
            <input
              type="text"
              value={folderName}
              onChange={(event) => setFolderName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  handleAddFolder();
                }
              }}
              placeholder="New folder"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="space-y-2 max-h-52 overflow-y-auto custom-scrollbar">
            {folders.map((folder) => (
              <button
                key={folder.id}
                onClick={() => setActiveFolderId(folder.id)}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                  activeFolderId === folder.id
                    ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300'
                    : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {folder.name}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Add Files to {activeFolderName}</h3>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            onChange={handleAddLocalFile}
            className="hidden"
          />

          <button
            onClick={openFilePicker}
            className="w-full px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Add Local PDF
          </button>

          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
              <LinkIcon className="w-3.5 h-3.5" />
              Google Drive or PDF Link
            </label>
            <input
              type="text"
              value={driveUrl}
              onChange={(event) => setDriveUrl(event.target.value)}
              placeholder="Paste Google Drive file link"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={handleAddDriveLink}
              className="w-full px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold"
            >
              Link Drive File
            </button>
          </div>

          {fileError && <p className="text-sm text-rose-600 dark:text-rose-300">{fileError}</p>}
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-3">Files in {activeFolderName}</h3>
          <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar">
            {filteredFiles.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">No files yet.</p>
            ) : (
              filteredFiles.map((file) => (
                <button
                  key={file.id}
                  onClick={() => setSelectedFileId(file.id)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm flex items-center gap-2 transition-colors ${
                    selectedFileId === file.id
                      ? 'bg-cyan-100 dark:bg-cyan-900/40 text-cyan-700 dark:text-cyan-300'
                      : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <FileText className="w-4 h-4 shrink-0" />
                  <span className="truncate">{file.name}</span>
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm min-h-[760px]">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">PDF Viewer</h3>
          {selectedFile && (
            <a
              href={selectedFile.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open in New Tab
            </a>
          )}
        </div>

        {selectedFile ? (
          <iframe
            title={selectedFile.name}
            src={selectedFile.url}
            className="w-full h-[680px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white"
          />
        ) : (
          <div className="h-[680px] rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
            Add or select a PDF file to preview here.
          </div>
        )}
      </div>
    </div>
  );
};
