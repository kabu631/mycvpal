// eslint-disable-next-line @typescript-eslint/no-require-imports
const pdf = require('pdf-parse/lib/pdf-parse.js');
import mammoth from 'mammoth';

/**
 * Helper to estimate/retrieve text item width.
 */
function getItemWidth(item: any): number {
  if (item.width && item.width > 0) {
    return item.width;
  }
  const fontSize = Math.abs(item.transform[0]) || Math.abs(item.transform[3]) || 10;
  return item.str.length * fontSize * 0.5;
}

/**
 * Formats an array of text items on a single horizontal line.
 */
function formatLineItems(items: any[]): string {
  const sorted = [...items].sort((a, b) => a.transform[4] - b.transform[4]);
  let lineText = '';
  let lastX = 0;
  let lastWidth = 0;

  for (let i = 0; i < sorted.length; i++) {
    const item = sorted[i];
    const str = item.str;
    const x = item.transform[4];
    const width = getItemWidth(item);

    if (i > 0) {
      const gap = x - (lastX + lastWidth);
      if (gap > 40) {
        // Column boundary detected! Insert column separator
        lineText += '   |   ' + str;
      } else if (gap > 3) {
        // Standard word spacing gap
        if (!lineText.endsWith(' ') && !str.startsWith(' ')) {
          lineText += ' ' + str;
        } else {
          lineText += str;
        }
      } else {
        lineText += str;
      }
    } else {
      lineText += str;
    }

    lastX = x;
    lastWidth = width;
  }
  return lineText;
}

/**
 * Extracts raw text from a PDF Buffer.
 */
export async function parsePDF(buffer: Buffer): Promise<string> {
  try {
    const options = {
      pagerender: function (pageData: any) {
        return pageData.getTextContent()
          .then(function (textContent: any) {
            if (!textContent || !textContent.items) return '';

            // Group text items by y coordinate within a small line threshold (4 points)
            const lines: { y: number; items: any[] }[] = [];
            const threshold = 4;

            for (const item of textContent.items) {
              const y = item.transform[5];
              const foundLine = lines.find(line => Math.abs(line.y - y) <= threshold);
              if (foundLine) {
                foundLine.items.push(item);
              } else {
                lines.push({ y, items: [item] });
              }
            }

            // Sort lines from top of the page to the bottom (y descending)
            lines.sort((a, b) => b.y - a.y);

            // Classify each line to analyze layout
            const lineTypes: ('DOUBLE' | 'CROSSING' | 'LEFT_ONLY' | 'RIGHT_ONLY' | 'EMPTY')[] = [];
            let doubleCount = 0;

            for (const line of lines) {
              if (line.items.length === 0) {
                lineTypes.push('EMPTY');
                continue;
              }

              const leftItems = line.items.filter((item: any) => item.transform[4] < 295);
              const rightItems = line.items.filter((item: any) => item.transform[4] >= 295);

              if (leftItems.length > 0 && rightItems.length > 0) {
                leftItems.sort((a: any, b: any) => a.transform[4] - b.transform[4]);
                rightItems.sort((a: any, b: any) => a.transform[4] - b.transform[4]);

                const leftLast = leftItems[leftItems.length - 1];
                const rightFirst = rightItems[0];
                const leftLastWidth = getItemWidth(leftLast);
                const gap = rightFirst.transform[4] - (leftLast.transform[4] + leftLastWidth);

                if (gap > 40) {
                  lineTypes.push('DOUBLE');
                  doubleCount++;
                } else {
                  lineTypes.push('CROSSING');
                }
              } else if (leftItems.length > 0) {
                lineTypes.push('LEFT_ONLY');
              } else {
                lineTypes.push('RIGHT_ONLY');
              }
            }

            // If the page has at least 3 DOUBLE lines, we parse it using our sequential two-column block algorithm
            if (doubleCount >= 3) {
              const blocks: { type: 'single' | 'double'; start: number; end: number }[] = [];
              let i = 0;
              while (i < lines.length) {
                if (lineTypes[i] === 'CROSSING') {
                  const start = i;
                  let end = i;
                  while (end + 1 < lines.length && lineTypes[end + 1] === 'CROSSING') {
                    end++;
                  }
                  blocks.push({ type: 'single', start, end });
                  i = end + 1;
                } else {
                  const start = i;
                  let end = i;
                  let hasDouble = (lineTypes[i] === 'DOUBLE');

                  while (end + 1 < lines.length && lineTypes[end + 1] !== 'CROSSING') {
                    // Lookahead: check if there is at least one DOUBLE line within the next 2 lines.
                    // If not, we stop expanding to avoid bridging across separate sections.
                    let foundDoubleAhead = false;
                    for (let dist = 1; dist <= 2 && end + dist < lines.length; dist++) {
                      if (lineTypes[end + dist] === 'CROSSING') break;
                      if (lineTypes[end + dist] === 'DOUBLE') {
                        foundDoubleAhead = true;
                        break;
                      }
                    }
                    if (!foundDoubleAhead) {
                      break;
                    }
                    end++;
                    if (lineTypes[end] === 'DOUBLE') {
                      hasDouble = true;
                    }
                  }

                  if (hasDouble) {
                    blocks.push({ type: 'double', start, end });
                  } else {
                    blocks.push({ type: 'single', start, end });
                  }
                  i = end + 1;
                }
              }

              // Reconstruct text block by block
              let pageText = '';
              for (const block of blocks) {
                let blockText = '';
                if (block.type === 'single') {
                  const blockLines: string[] = [];
                  for (let k = block.start; k <= block.end; k++) {
                    blockLines.push(formatLineItems(lines[k].items));
                  }
                  blockText = blockLines.map(s => s.trim()).filter(s => s.length > 0).join('\n');
                } else {
                  // Determine if the block should be parsed vertically (column-by-column)
                  // or kept horizontal (e.g. for short education/experience tables).
                  let parseVertically = false;
                  if (block.end - block.start > 12) {
                    parseVertically = true;
                  } else {
                    const textContent: string[] = [];
                    const checkStart = Math.max(0, block.start - 2);
                    for (let k = checkStart; k <= block.end; k++) {
                      for (const item of lines[k].items) {
                        if (item.str) textContent.push(item.str.toLowerCase());
                      }
                    }
                    const mergedText = textContent.join(' ');
                    if (mergedText.includes('reference') || mergedText.includes('references')) {
                      parseVertically = true;
                    }
                  }

                  if (parseVertically) {
                    const leftLines: string[] = [];
                    const rightLines: string[] = [];

                    for (let k = block.start; k <= block.end; k++) {
                      const line = lines[k];
                      const leftItems = line.items.filter((item: any) => item.transform[4] < 295);
                      const rightItems = line.items.filter((item: any) => item.transform[4] >= 295);

                      leftLines.push(formatLineItems(leftItems));
                      rightLines.push(formatLineItems(rightItems));
                    }

                    const cleanLeft = leftLines.map(s => s.trim()).filter(s => s.length > 0);
                    const cleanRight = rightLines.map(s => s.trim()).filter(s => s.length > 0);

                    if (cleanLeft.length > 0 && cleanRight.length > 0) {
                      blockText = cleanLeft.join('\n') + '\n\n' + cleanRight.join('\n');
                    } else if (cleanLeft.length > 0) {
                      blockText = cleanLeft.join('\n');
                    } else {
                      blockText = cleanRight.join('\n');
                    }
                  } else {
                    // If not vertical, format horizontally line-by-line (like a table)
                    const blockLines: string[] = [];
                    for (let k = block.start; k <= block.end; k++) {
                      blockLines.push(formatLineItems(lines[k].items));
                    }
                    blockText = blockLines.map(s => s.trim()).filter(s => s.length > 0).join('\n');
                  }
                }

                if (blockText.trim()) {
                  pageText += (pageText ? '\n\n' : '') + blockText;
                }
              }
              return pageText;
            } else {
              // Standard horizontal line-by-line fallback
              let pageText = '';
              for (const line of lines) {
                const lineText = formatLineItems(line.items);
                if (lineText.trim()) {
                  pageText += (pageText ? '\n' : '') + lineText;
                }
              }
              return pageText;
            }
          });
      }
    };

    const data = await pdf(buffer, options);
    return data.text || '';
  } catch (error: unknown) {
    throw new Error(`Failed to parse PDF: ${(error as Error).message}`);
  }
}

/**
 * Extracts raw text from a Word Document (.docx) Buffer.
 */
export async function parseDOCX(buffer: Buffer): Promise<string> {
  try {
    const result = await mammoth.extractRawText({ buffer });
    return result.value || '';
  } catch (error: unknown) {
    throw new Error(`Failed to parse DOCX: ${(error as Error).message}`);
  }
}

/**
 * Extracts text from a document based on its mime type.
 */
export async function parseDocument(buffer: Buffer, mimeType: string): Promise<string> {
  if (mimeType === 'application/pdf') {
    return parsePDF(buffer);
  } else if (
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    mimeType === 'application/msword'
  ) {
    return parseDOCX(buffer);
  } else if (mimeType === 'text/plain') {
    return buffer.toString('utf-8');
  } else {
    throw new Error(`Unsupported file type: ${mimeType}`);
  }
}
