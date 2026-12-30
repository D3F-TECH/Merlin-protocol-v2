
import fs from 'node:fs';
import path from 'node:path';

const IGNORED_DIRECTORIES = new Set([
    '.git',
    'node_modules'
]);

export function findMarkdownFiles(directory) {
    const files = [];

    for (const entry of fs.readdirSync(directory, {
        withFileTypes: true
    })) {
        if (entry.isDirectory()) {
            if (IGNORED_DIRECTORIES.has(entry.name)) {
                continue;
            }

            files.push(
                ...findMarkdownFiles(
                    path.join(directory, entry.name)
                )
            );

            continue;
        }

        if (
            entry.isFile() &&
            /\.(md|markdown)$/i.test(entry.name)
        ) {
            files.push(path.join(directory, entry.name));
        }
    }

    return files.sort();
}
