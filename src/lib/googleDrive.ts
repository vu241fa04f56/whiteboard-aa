import { NotebookData, SectionData } from '../types';

export interface DriveNotebookFile {
  id: string;
  name: string;
  modifiedTime: string;
  webViewLink?: string;
  pdfWebViewLink?: string;
}

export interface SavedNotebookPayload {
  version: number;
  notebook: NotebookData;
  sections: SectionData[];
  savedAt: number;
  pdfBuffersMap?: {
    [pdfId: string]: {
      filename: string;
      base64: string;
      pageCount: number;
    };
  };
}

const DRIVE_FOLDER_NAME = 'OneNote PDF Studio';

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  const CHUNK_SIZE = 0x8000; // 32KB chunks
  for (let i = 0; i < len; i += CHUNK_SIZE) {
    const chunk = bytes.subarray(i, i + CHUNK_SIZE);
    binary += String.fromCharCode.apply(null, chunk as unknown as number[]);
  }
  return btoa(binary);
}

/**
 * Finds or creates the "OneNote PDF Studio" folder in user's Google Drive root
 */
export async function getOrCreateAppFolder(accessToken: string): Promise<string | null> {
  try {
    // 1. Search for existing folder
    const searchUrl = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(
      `mimeType='application/vnd.google-apps.folder' and name='${DRIVE_FOLDER_NAME}' and trashed=false`
    )}&fields=files(id,name)`;

    const res = await fetch(searchUrl, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!res.ok) {
      console.warn('[GoogleDrive] Search folder failed:', await res.text());
      return null;
    }

    const data = await res.json();
    if (data.files && data.files.length > 0) {
      return data.files[0].id;
    }

    // 2. Create folder in root if not found
    const createRes = await fetch('https://www.googleapis.com/drive/v3/files', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: DRIVE_FOLDER_NAME,
        mimeType: 'application/vnd.google-apps.folder',
        parents: ['root'],
      }),
    });

    if (!createRes.ok) {
      console.warn('[GoogleDrive] Create folder failed:', await createRes.text());
      return null;
    }

    const created = await createRes.json();
    return created.id;
  } catch (err) {
    console.error('[GoogleDrive] Error in getOrCreateAppFolder:', err);
    return null;
  }
}

/**
 * Saves or updates a rendered PDF file in user's Google Drive folder
 */
export async function savePdfToGoogleDrive(
  accessToken: string,
  folderId: string,
  fileName: string,
  pdfBlob: Blob
): Promise<{ fileId: string; webViewLink?: string } | null> {
  try {
    const searchUrl = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(
      `'${folderId}' in parents and name='${fileName}' and trashed=false`
    )}&fields=files(id,name,webViewLink)`;

    const searchRes = await fetch(searchUrl, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    let existingFileId: string | null = null;
    let webViewLink: string | undefined = undefined;

    if (searchRes.ok) {
      const searchData = await searchRes.json();
      if (searchData.files && searchData.files.length > 0) {
        existingFileId = searchData.files[0].id;
        webViewLink = searchData.files[0].webViewLink;
      }
    }

    if (existingFileId) {
      const updateUrl = `https://www.googleapis.com/upload/drive/v3/files/${existingFileId}?uploadType=media&fields=id,name,webViewLink`;
      const updateRes = await fetch(updateUrl, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/pdf',
        },
        body: pdfBlob,
      });

      if (!updateRes.ok) {
        console.error('[GoogleDrive] Failed to update PDF file:', await updateRes.text());
        return null;
      }

      const updated = await updateRes.json();
      return { fileId: existingFileId, webViewLink: updated.webViewLink || webViewLink };
    } else {
      const metadata = {
        name: fileName,
        parents: [folderId],
        mimeType: 'application/pdf',
      };

      const boundary = '-------314159265358979323846';
      const metaHeader =
        `--${boundary}\r\n` +
        'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
        JSON.stringify(metadata) +
        `\r\n--${boundary}\r\n` +
        'Content-Type: application/pdf\r\n\r\n';

      const closeDelimiter = `\r\n--${boundary}--`;

      const multipartBlob = new Blob(
        [metaHeader, pdfBlob, closeDelimiter],
        { type: `multipart/related; boundary=${boundary}` }
      );

      const createRes = await fetch(
        'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          body: multipartBlob,
        }
      );

      if (!createRes.ok) {
        console.error('[GoogleDrive] Failed to create PDF file:', await createRes.text());
        return null;
      }

      const createdFile = await createRes.json();
      return { fileId: createdFile.id, webViewLink: createdFile.webViewLink };
    }
  } catch (err) {
    console.error('[GoogleDrive] Error saving PDF to Google Drive:', err);
    return null;
  }
}

/**
 * Saves a notebook + sections payload AND rendered PDF document directly into Google Drive
 */
export async function saveNotebookToGoogleDrive(
  accessToken: string,
  notebook: NotebookData,
  sections: SectionData[],
  pdfBlob?: Blob,
  getPdfBufferFn?: (id: string) => Promise<{ filename: string; data: ArrayBuffer; pageCount: number } | undefined>
): Promise<{ success: boolean; fileId?: string; pdfFileId?: string; webViewLink?: string; error?: string }> {
  try {
    const folderId = await getOrCreateAppFolder(accessToken);
    if (!folderId) {
      return { success: false, error: 'Could not access Google Drive folder' };
    }

    const cleanTitle = notebook.title.replace(/[/\\?%*:|"<>]/g, '_');

    // 1. Upload/Update visible PDF file with all drawings & progress into Google Drive
    let pdfFileId: string | undefined = undefined;
    let pdfWebViewLink: string | undefined = undefined;

    if (pdfBlob) {
      const pdfFileName = `${cleanTitle}.pdf`;
      const pdfResult = await savePdfToGoogleDrive(accessToken, folderId, pdfFileName, pdfBlob);
      if (pdfResult) {
        pdfFileId = pdfResult.fileId;
        pdfWebViewLink = pdfResult.webViewLink;
      }
    }

    // 2. Gather PDF background buffers if available
    let pdfBuffersMap: SavedNotebookPayload['pdfBuffersMap'] = undefined;
    if (getPdfBufferFn) {
      const map: NonNullable<SavedNotebookPayload['pdfBuffersMap']> = {};
      const pdfIds = new Set<string>();
      for (const sec of sections) {
        if (sec.pages) {
          for (const page of sec.pages) {
            if (page.pdfId) {
              pdfIds.add(page.pdfId);
            }
          }
        }
      }

      for (const pdfId of Array.from(pdfIds)) {
        try {
          const item = await getPdfBufferFn(pdfId);
          if (item && item.data) {
            map[pdfId] = {
              filename: item.filename,
              base64: arrayBufferToBase64(item.data),
              pageCount: item.pageCount,
            };
          }
        } catch (e) {
          console.warn('[GoogleDrive] Could not bundle pdfBuffer for pdfId:', pdfId, e);
        }
      }

      if (Object.keys(map).length > 0) {
        pdfBuffersMap = map;
      }
    }

    // 3. Upload/Update JSON notebook payload
    const fileName = `${cleanTitle}_${notebook.id}.onenote.json`;
    const payload: SavedNotebookPayload = {
      version: 1,
      notebook,
      sections,
      savedAt: Date.now(),
      pdfBuffersMap,
    };
    const contentString = JSON.stringify(payload, null, 2);

    // Check if JSON file already exists in folder
    const searchUrl = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(
      `'${folderId}' in parents and name='${fileName}' and trashed=false`
    )}&fields=files(id,name)`;

    const searchRes = await fetch(searchUrl, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    let existingFileId: string | null = null;
    if (searchRes.ok) {
      const searchData = await searchRes.json();
      if (searchData.files && searchData.files.length > 0) {
        existingFileId = searchData.files[0].id;
      }
    }

    let jsonFileId: string | undefined = undefined;

    if (existingFileId) {
      // Update existing file content via PATCH
      const updateUrl = `https://www.googleapis.com/upload/drive/v3/files/${existingFileId}?uploadType=media`;
      const updateRes = await fetch(updateUrl, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: contentString,
      });

      if (updateRes.ok) {
        jsonFileId = existingFileId;
      }
    } else {
      // Create new file with metadata + body using multipart upload
      const metadata = {
        name: fileName,
        parents: [folderId],
        mimeType: 'application/json',
      };

      const boundary = '-------314159265358979323846';
      const metaHeader =
        `--${boundary}\r\n` +
        'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
        JSON.stringify(metadata) +
        `\r\n--${boundary}\r\n` +
        'Content-Type: application/json\r\n\r\n';

      const closeDelimiter = `\r\n--${boundary}--`;

      const multipartBlob = new Blob([metaHeader, contentString, closeDelimiter], {
        type: `multipart/related; boundary=${boundary}`,
      });

      const createRes = await fetch(
        'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          body: multipartBlob,
        }
      );

      if (createRes.ok) {
        const createdFile = await createRes.json();
        jsonFileId = createdFile.id;
      }
    }

    return { success: true, fileId: jsonFileId, pdfFileId, webViewLink: pdfWebViewLink };
  } catch (err: any) {
    console.error('[GoogleDrive] Error saving notebook:', err);
    return { success: false, error: err.message || 'Drive save failed' };
  }
}

/**
 * Lists notebooks stored in the OneNote PDF Studio Google Drive folder
 */
export async function listNotebooksFromDrive(accessToken: string): Promise<DriveNotebookFile[]> {
  try {
    const folderId = await getOrCreateAppFolder(accessToken);
    if (!folderId) return [];

    const searchUrl = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(
      `'${folderId}' in parents and trashed=false`
    )}&fields=files(id,name,modifiedTime,webViewLink)&orderBy=modifiedTime desc`;

    const res = await fetch(searchUrl, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!res.ok) return [];

    const data = await res.json();
    const allFiles: any[] = data.files || [];

    const jsonFiles = allFiles.filter((f) => f.name.includes('.onenote.json'));
    const pdfMap = new Map<string, string>(); // cleanTitle -> pdf webViewLink

    for (const f of allFiles) {
      if (f.name.endsWith('.pdf')) {
        const titleWithoutPdf = f.name.replace(/\.pdf$/i, '');
        pdfMap.set(titleWithoutPdf, f.webViewLink);
      }
    }

    return jsonFiles.map((f) => {
      const cleanTitle = f.name
        .replace(/_[a-zA-Z0-9_-]+\.onenote\.json$/, '')
        .replace(/\.onenote\.json$/, '');
      return {
        id: f.id,
        name: f.name,
        modifiedTime: f.modifiedTime,
        webViewLink: f.webViewLink,
        pdfWebViewLink: pdfMap.get(cleanTitle),
      };
    });
  } catch (err) {
    console.error('[GoogleDrive] Error listing notebooks:', err);
    return [];
  }
}

/**
 * Loads a notebook payload from Google Drive by fileId
 */
export async function loadNotebookFromDrive(
  accessToken: string,
  fileId: string
): Promise<SavedNotebookPayload | null> {
  try {
    const downloadUrl = `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`;
    const res = await fetch(downloadUrl, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!res.ok) return null;

    const payload: SavedNotebookPayload = await res.json();
    return payload;
  } catch (err) {
    console.error('[GoogleDrive] Error loading notebook from Drive:', err);
    return null;
  }
}

export interface DrivePdfFile {
  id: string;
  name: string;
  modifiedTime: string;
  size?: number;
  webViewLink?: string;
}

/**
 * Searches and lists PDF files from user's Google Drive account
 */
export async function listPdfFilesFromDrive(
  accessToken: string,
  searchQuery?: string
): Promise<DrivePdfFile[]> {
  try {
    let q = "mimeType='application/pdf' and trashed=false";
    if (searchQuery && searchQuery.trim().length > 0) {
      const cleanQuery = searchQuery.trim().replace(/'/g, "\\'");
      q += ` and name contains '${cleanQuery}'`;
    }

    const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(
      q
    )}&fields=files(id,name,modifiedTime,size,webViewLink)&orderBy=modifiedTime desc&pageSize=50`;

    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!res.ok) {
      console.warn('[GoogleDrive] Failed to list PDFs from Drive:', await res.text());
      return [];
    }

    const data = await res.json();
    return (data.files || []).map((f: any) => ({
      id: f.id,
      name: f.name,
      modifiedTime: f.modifiedTime,
      size: f.size ? parseInt(f.size, 10) : undefined,
      webViewLink: f.webViewLink,
    }));
  } catch (err) {
    console.error('[GoogleDrive] Error listing PDF files:', err);
    return [];
  }
}

/**
 * Downloads binary ArrayBuffer of a PDF file from Google Drive by fileId
 */
export async function downloadPdfFromDrive(
  accessToken: string,
  fileId: string
): Promise<ArrayBuffer | null> {
  try {
    const downloadUrl = `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`;
    const res = await fetch(downloadUrl, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!res.ok) {
      console.error('[GoogleDrive] Failed downloading PDF bytes:', await res.text());
      return null;
    }

    return await res.arrayBuffer();
  } catch (err) {
    console.error('[GoogleDrive] Error downloading PDF from Drive:', err);
    return null;
  }
}

