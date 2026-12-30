
// node ./scripts/update-mds/update-mds.js

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { cleanHeading } from './clean-heading.js';
import { findMarkdownFiles } from './find-markdown-files.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ROOT = path.resolve(__dirname, '../..');

const START = '<!-- TOC START -->';
const END = '<!-- TOC END -->';


function slugify(text) {
    return cleanHeading(text)
        .toLowerCase()
        .replace(/[^\p{L}\p{N}_\-\s]/gu, '')
        .trim()
        .replace(/\s+/g, '-');
}

function updateMarkdownFile(filePath) {
    const content = fs.readFileSync(filePath, 'utf8');
    const lines = content.split(/\r?\n/);

    const counters = Array(7).fill(0);
    const headings = [];
    const slugs = new Map();

    let inCodeBlock = false;
    let fence = null;
    let inToc = false;

    const output = [];

    for (const line of lines) {
        const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);

        if (fenceMatch) {
            const currentFence = fenceMatch[1][0];

            if (!inCodeBlock) {
                inCodeBlock = true;
                fence = currentFence;
            } else if (currentFence === fence) {
                inCodeBlock = false;
                fence = null;
            }

            output.push(line);
            continue;
        }

        if (inCodeBlock) {
            output.push(line);
            continue;
        }

        if (line.trim() === START) {
            inToc = true;
            output.push(line);
            continue;
        }

        if (line.trim() === END) {
            inToc = false;
            output.push(line);
            continue;
        }

        if (inToc) {
            continue;
        }

        const match = line.match(/^(\s{0,3})(#{1,6})\s+(.+?)\s*$/);

        if (!match) {
            output.push(line);
            continue;
        }

        const [, indent, hashes, rawTitle] = match;
        const level = hashes.length;
        const title = cleanHeading(rawTitle);

        counters[level] += 1;

        for (let i = level + 1; i <= 6; i++) {
            counters[i] = 0;
        }

        const numbers = counters
            .slice(1, level + 1)
            .filter(number => number > 0);

        const number = numbers.join('.');
        const numberedTitle = `${number}. ${title}`;

        const baseSlug = slugify(title);
        const duplicateCount = slugs.get(baseSlug) || 0;

        slugs.set(baseSlug, duplicateCount + 1);

        const slug = duplicateCount === 0
            ? baseSlug
            : `${baseSlug}-${duplicateCount}`;

        headings.push({
            level,
            number,
            title,
            slug
        });

        output.push(`${indent}${hashes} ${numberedTitle}`);
    }

    const toc = [
        START,
        '',
        ...headings.map(({ level, number, title, slug }) => {
            const indent = '  '.repeat(level - 1);

            return `${indent}- [${number}. ${title}](#${slug})`;
        }),
        '',
        END
    ];

    let updated = output.join('\n');

    if (updated.includes(START) && updated.includes(END)) {
        const tocRegex = new RegExp(
            `${START}[\\s\\S]*?${END}`
        );

        updated = updated.replace(
            tocRegex,
            toc.join('\n')
        );
    } else {
        const firstHeading = updated.match(/^# .+$/m);

        if (firstHeading) {
            updated = updated.replace(
                firstHeading[0],
                `${firstHeading[0]}\n\n${toc.join('\n')}`
            );
        } else {
            updated = `${toc.join('\n')}\n\n${updated}`;
        }
    }

    const normalized = updated.trimEnd() + '\n';

    if (normalized === content) {
        return {
            changed: false,
            headings: headings.length
        };
    }

    fs.writeFileSync(
        filePath,
        normalized,
        'utf8'
    );

    return {
        changed: true,
        headings: headings.length
    };
}

function updateAllMarkdownFiles() {
    console.log('===== Markdown TOC updater =====');
    console.log(`Juuri: ${ROOT}`);
    console.log('');

    const markdownFiles = findMarkdownFiles(ROOT);

    console.log(
        `✓ Markdown-tiedostoja löytyi: ${markdownFiles.length}`
    );
    console.log('');

    let updatedCount = 0;
    let unchangedCount = 0;

    for (const filePath of markdownFiles) {
        const relativePath = path.relative(ROOT, filePath);

        const result = updateMarkdownFile(filePath);

        if (result.changed) {
            updatedCount += 1;

            console.log(
                `✓ Päivitetty: ${relativePath} (${result.headings} otsikkoa)`
            );
        } else {
            unchangedCount += 1;

            console.log(
                `= Ei muutoksia: ${relativePath} (${result.headings} otsikkoa)`
            );
        }
    }

    console.log('');
    console.log('===== Yhteenveto =====');
    console.log(
        `Löydetty:     ${markdownFiles.length}`
    );
    console.log(
        `Päivitetty:   ${updatedCount}`
    );
    console.log(
        `Muuttumaton:  ${unchangedCount}`
    );
    console.log('');
    console.log('✓ Markdown-tiedostojen päivitys valmis.');
}

updateAllMarkdownFiles();