export const escapeCsvValue = (val) => {
  if (val === null || val === undefined) return '';
  const str = String(val);
  if (str.includes('"') || str.includes(',') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

export const parseCsv = (csvString) => {
  const rows = [];
  let currentRow = [];
  let currentField = '';
  let inQuotes = false;
  let i = 0;

  while (i < csvString.length) {
    const char = csvString[i];
    const nextChar = csvString[i + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        currentField += '"';
        i += 2;
        continue;
      }
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      currentRow.push(currentField);
      currentField = '';
    } else if ((char === '\n' || char === '\r') && !inQuotes) {
      if (char === '\r' && nextChar === '\n') {
        i++;
      }
      currentRow.push(currentField);
      if (currentRow.length > 0 && currentRow.some(f => f.trim() !== '')) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = '';
    } else {
      currentField += char;
    }
    i++;
  }

  if (currentField !== '' || currentRow.length > 0) {
    currentRow.push(currentField);
    if (currentRow.some(f => f.trim() !== '')) {
      rows.push(currentRow);
    }
  }

  return rows;
};

export const parseCsvToObjects = (csvString) => {
  // Strip UTF-8 BOM (\uFEFF) that Excel adds to CSV files
  if (csvString.charCodeAt(0) === 0xFEFF) {
    csvString = csvString.slice(1);
  }
  const rows = parseCsv(csvString);
  if (rows.length === 0) return [];

  const headers = rows[0].map(h => h.trim().toLowerCase());
  const results = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (row.length === 0 || row.every(f => f.trim() === '')) continue;

    const obj = {};
    headers.forEach((header, idx) => {
      obj[header] = row[idx]?.trim() ?? '';
    });
    results.push(obj);
  }

  return results;
};

export const generateCsv = (data, headers) => {
  const headerRow = headers.map(escapeCsvValue).join(',');
  const rows = data.map(item =>
    headers.map(h => escapeCsvValue(item[h] ?? '')).join(',')
  );
  return [headerRow, ...rows].join('\r\n');
};