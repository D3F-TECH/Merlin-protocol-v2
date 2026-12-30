export function cleanHeading(text) {
    let cleaned = text
        .replace(/`([^`]+)`/g, '$1')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/[\*\_\~]/g, '')
        .replace(/<[^>]+>/g, '')
        .trim();

    const oldNumberPrefix = /^\d+(?:\.\d+)*\.?\s+/;

    while (oldNumberPrefix.test(cleaned)) {
        cleaned = cleaned.replace(oldNumberPrefix, '').trim();
    }

    return cleaned;
}