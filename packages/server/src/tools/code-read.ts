import fs from 'fs';
import path from 'path';
import type { ToolDefinition } from '@deep-research/shared';
import type { ToolHandler } from '../agents/base-agent.js';

const MAX_FILE_SIZE = 4000;

export const readFilesDefinition: ToolDefinition = {
  type: 'function',
  function: {
    name: 'read_files',
    description: 'Read the contents of one or more source code files. Returns the content of each file.',
    parameters: {
      type: 'object',
      properties: {
        paths: {
          type: 'array',
          items: { type: 'string' },
          description: 'Array of file paths to read',
        },
      },
      required: ['paths'],
    },
  },
};

export const readFilesHandler: ToolHandler = async (args) => {
  const paths = args.paths as string[];
  const results: { path: string; content: string; error?: string }[] = [];

  for (const filePath of paths.slice(0, 10)) {
    try {
      if (!fs.existsSync(filePath)) {
        results.push({ path: filePath, content: '', error: 'File not found' });
        continue;
      }

      const stat = fs.statSync(filePath);
      if (stat.isDirectory()) {
        results.push({ path: filePath, content: '', error: 'Path is a directory' });
        continue;
      }

      let content = fs.readFileSync(filePath, 'utf-8');
      if (content.length > MAX_FILE_SIZE) {
        content = content.slice(0, MAX_FILE_SIZE) + '\n... [truncated]';
      }
      results.push({ path: filePath, content });
    } catch (err) {
      results.push({ path: filePath, content: '', error: String(err) });
    }
  }

  return { files: results };
};

export const listDirectoryDefinition: ToolDefinition = {
  type: 'function',
  function: {
    name: 'list_directory',
    description: 'List files and directories in a given path with basic metadata.',
    parameters: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Directory path to list' },
      },
      required: ['path'],
    },
  },
};

export const listDirectoryHandler: ToolHandler = async (args) => {
  const dirPath = args.path as string;

  if (!fs.existsSync(dirPath)) {
    throw new Error(`Directory not found: ${dirPath}`);
  }

  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  const items = entries.slice(0, 100).map((entry) => {
    const fullPath = path.join(dirPath, entry.name);
    const isDir = entry.isDirectory();
    let size = 0;
    if (!isDir) {
      try {
        size = fs.statSync(fullPath).size;
      } catch { /* ignore */ }
    }
    return {
      name: entry.name,
      type: isDir ? 'directory' : 'file',
      extension: isDir ? null : path.extname(entry.name),
      size,
    };
  });

  return { path: dirPath, items, count: items.length };
};

export const analyzeStructureDefinition: ToolDefinition = {
  type: 'function',
  function: {
    name: 'analyze_structure',
    description: 'Get a tree structure overview of a codebase directory, showing files and folders.',
    parameters: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Root directory path to analyze' },
        max_depth: { type: 'number', description: 'Maximum depth to traverse (default: 3)' },
      },
      required: ['path'],
    },
  },
};

export const analyzeStructureHandler: ToolHandler = async (args) => {
  const rootPath = args.path as string;
  const maxDepth = (args.max_depth as number) || 3;

  function walk(dir: string, depth: number): string[] {
    if (depth > maxDepth) return [];
    const lines: string[] = [];
    const indent = '  '.repeat(depth);

    try {
      const entries = fs.readdirSync(dir, { withFileTypes: true })
        .filter((e) => !e.name.startsWith('.') && e.name !== 'node_modules')
        .sort((a, b) => {
          if (a.isDirectory() !== b.isDirectory()) return a.isDirectory() ? -1 : 1;
          return a.name.localeCompare(b.name);
        });

      for (const entry of entries.slice(0, 50)) {
        if (entry.isDirectory()) {
          lines.push(`${indent}${entry.name}/`);
          lines.push(...walk(path.join(dir, entry.name), depth + 1));
        } else {
          lines.push(`${indent}${entry.name}`);
        }
      }
    } catch { /* ignore permission errors */ }

    return lines;
  }

  const tree = walk(rootPath, 0);
  return { tree: tree.join('\n'), root: rootPath };
};
