import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { NotebookData, SectionData, PageData, ToolSettings } from '../types';

interface OneNoteDB extends DBSchema {
  notebooks: {
    key: string;
    value: NotebookData;
  };
  sections: {
    key: string;
    value: SectionData;
    indexes: { 'by-notebook': string };
  };
  pages: {
    key: string;
    value: PageData;
    indexes: { 'by-section': string };
  };
  pdfBuffers: {
    key: string;
    value: {
      id: string;
      filename: string;
      data: ArrayBuffer;
      pageCount: number;
      createdAt: number;
    };
  };
  settings: {
    key: string;
    value: {
      id: string;
      data: any;
    };
  };
}

const DB_NAME = 'onenote_pdf_studio_db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<OneNoteDB>> | null = null;

export function getDB(): Promise<IDBPDatabase<OneNoteDB>> {
  if (!dbPromise) {
    dbPromise = openDB<OneNoteDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('notebooks')) {
          db.createObjectStore('notebooks', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('sections')) {
          const sectionStore = db.createObjectStore('sections', { keyPath: 'id' });
          sectionStore.createIndex('by-notebook', 'notebookId');
        }
        if (!db.objectStoreNames.contains('pages')) {
          const pageStore = db.createObjectStore('pages', { keyPath: 'id' });
          pageStore.createIndex('by-section', 'sectionId');
        }
        if (!db.objectStoreNames.contains('pdfBuffers')) {
          db.createObjectStore('pdfBuffers', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'id' });
        }
      },
    });
  }
  return dbPromise;
}

// Default initial seed data if DB is completely empty
export async function seedInitialDataIfNeeded(): Promise<{
  notebooks: NotebookData[];
  sections: SectionData[];
}> {
  const db = await getDB();
  const existingNotebooks = await db.getAll('notebooks');
  
  if (existingNotebooks.length > 0) {
    const sections = await db.getAll('sections');
    return { notebooks: existingNotebooks, sections };
  }

  // Create default welcome notebook
  const defaultNotebook: NotebookData = {
    id: 'nb_welcome',
    title: 'My Notebook',
    color: '#7C3AED', // OneNote Purple
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  const defaultSection1: SectionData = {
    id: 'sec_quick_notes',
    notebookId: 'nb_welcome',
    title: 'Quick Notes & Annotations',
    color: '#8B5CF6',
    order: 0,
    pages: [
      {
        id: 'pg_welcome_1',
        title: 'Welcome to OneNote PDF Studio',
        order: 0,
        paperTemplate: 'grid',
        annotations: [
          {
            id: 'anno_1',
            type: 'text',
            x: 60,
            y: 80,
            text: 'Welcome to OneNote PDF Studio! 📝',
            color: '#6D28D9',
            fontSize: 28,
            fontFamily: 'sans-serif',
          },
          {
            id: 'anno_2',
            type: 'text',
            x: 60,
            y: 130,
            text: '• Import PDFs of ANY size and annotate with freehand stylus or pen',
            color: '#374151',
            fontSize: 18,
            fontFamily: 'sans-serif',
          },
          {
            id: 'anno_3',
            type: 'text',
            x: 60,
            y: 165,
            text: '• Use Highlighter, Eraser, Shapes, Text tools & Custom Papers (Grid, Ruled, Dotted)',
            color: '#374151',
            fontSize: 18,
            fontFamily: 'sans-serif',
          },
          {
            id: 'anno_4',
            type: 'text',
            x: 60,
            y: 200,
            text: '• Insert blank notebook pages BETWEEN existing PDF pages anytime',
            color: '#374151',
            fontSize: 18,
            fontFamily: 'sans-serif',
          },
          {
            id: 'anno_5',
            type: 'text',
            x: 60,
            y: 235,
            text: '• Export fully annotated documents as vector PDF or backup JSON',
            color: '#374151',
            fontSize: 18,
            fontFamily: 'sans-serif',
          },
          {
            id: 'anno_highlight_demo',
            type: 'stroke',
            tool: 'highlighter',
            color: '#FDE047',
            width: 24,
            opacity: 0.5,
            points: [
              { x: 55, y: 92 },
              { x: 530, y: 92 },
            ],
            isStraightLine: true,
          },
          {
            id: 'anno_pen_demo',
            type: 'stroke',
            tool: 'pen',
            color: '#2563EB',
            width: 3,
            opacity: 1,
            points: [
              { x: 60, y: 290 },
              { x: 120, y: 320 },
              { x: 180, y: 280 },
              { x: 240, y: 310 },
              { x: 300, y: 290 },
            ],
          },
          {
            id: 'anno_shape_demo',
            type: 'shape',
            shapeType: 'arrow',
            color: '#10B981',
            width: 3,
            opacity: 1,
            startPoint: { x: 350, y: 300 },
            endPoint: { x: 520, y: 300 },
          },
          {
            id: 'anno_text_demo',
            type: 'text',
            x: 540,
            y: 290,
            text: 'Try drawing here!',
            color: '#059669',
            fontSize: 16,
            fontFamily: 'sans-serif',
          }
        ],
        width: 850,
        height: 1100,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      },
      {
        id: 'pg_welcome_2',
        title: 'Ruled Paper Practice Page',
        order: 1,
        paperTemplate: 'ruled',
        annotations: [],
        width: 850,
        height: 1100,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }
    ],
  };

  const tx = db.transaction(['notebooks', 'sections'], 'readwrite');
  await tx.objectStore('notebooks').put(defaultNotebook);
  await tx.objectStore('sections').put(defaultSection1);
  await tx.done;

  return {
    notebooks: [defaultNotebook],
    sections: [defaultSection1],
  };
}

// PDF Buffer management
export async function savePdfBuffer(id: string, filename: string, data: ArrayBuffer, pageCount: number) {
  const db = await getDB();
  await db.put('pdfBuffers', {
    id,
    filename,
    data,
    pageCount,
    createdAt: Date.now(),
  });
}

export async function getPdfBuffer(id: string) {
  const db = await getDB();
  return await db.get('pdfBuffers', id);
}

export async function deletePdfBuffer(id: string) {
  const db = await getDB();
  await db.delete('pdfBuffers', id);
}

// Notebook Operations
export async function saveNotebook(notebook: NotebookData) {
  const db = await getDB();
  await db.put('notebooks', notebook);
}

export async function deleteNotebookFromDB(notebookId: string) {
  const db = await getDB();
  const tx = db.transaction(['notebooks', 'sections'], 'readwrite');
  await tx.objectStore('notebooks').delete(notebookId);
  
  const sections = await tx.objectStore('sections').getAll();
  for (const sec of sections) {
    if (sec.notebookId === notebookId) {
      await tx.objectStore('sections').delete(sec.id);
    }
  }
  await tx.done;
}

// Section Operations
export async function saveSection(section: SectionData) {
  const db = await getDB();
  await db.put('sections', section);
}

export async function deleteSectionFromDB(sectionId: string) {
  const db = await getDB();
  await db.delete('sections', sectionId);
}

// Settings Operations
export async function saveSettings(settings: ToolSettings) {
  const db = await getDB();
  await db.put('settings', { id: 'user_tool_settings', data: settings });
}

export async function loadSettings(): Promise<ToolSettings | null> {
  const db = await getDB();
  const item = await db.get('settings', 'user_tool_settings');
  return item ? item.data : null;
}
