const fs = require('fs');
const iconv = require('iconv-lite');

function rtfToPlainText(rawBuffer) {
  // rawBuffer is binary Buffer of the RTF file
  // Let's parse tokens:
  // RTF consists of:
  // { and } group delimiters
  // \word followed by optional signed integer and optional space delimiter
  // \'hh hex byte
  // \uNNNN? unicode code point
  // plain characters
  
  let pos = 0;
  const len = rawBuffer.length;
  let text = '';
  
  // Track groups to ignore metadata headers
  let groupStack = []; // stores whether current group is ignored
  let currentIgnored = false;
  
  const byteChars = [];
  
  function flushBytes() {
    if (byteChars.length > 0) {
      if (!currentIgnored) {
        const buf = Buffer.from(byteChars);
        text += iconv.decode(buf, 'win1251');
      }
      byteChars.length = 0;
    }
  }

  while (pos < len) {
    const b = rawBuffer[pos];

    if (b === 0x7B) { // '{'
      flushBytes();
      // check if next is \*
      let isSpecial = false;
      if (pos + 2 < len && rawBuffer[pos+1] === 0x5C && rawBuffer[pos+2] === 0x2A) { // '{\*'
        isSpecial = true;
      }
      groupStack.push(currentIgnored);
      if (isSpecial) {
        currentIgnored = true;
      }
      pos++;
    } else if (b === 0x7D) { // '}'
      flushBytes();
      if (groupStack.length > 0) {
        currentIgnored = groupStack.pop();
      }
      pos++;
    } else if (b === 0x5C) { // '\'
      pos++;
      if (pos >= len) break;
      const nextB = rawBuffer[pos];
      
      if (nextB === 0x27) { // \'hh
        pos++;
        if (pos + 1 < len) {
          const hex = String.fromCharCode(rawBuffer[pos], rawBuffer[pos+1]);
          const byteVal = parseInt(hex, 16);
          if (!currentIgnored) {
            byteChars.push(byteVal);
          }
          pos += 2;
        }
      } else if (nextB === 0x7B || nextB === 0x7D || nextB === 0x5C) { // escaped '{', '}', '\'
        if (!currentIgnored) {
          byteChars.push(nextB);
        }
        pos++;
      } else {
        // Control word: \[a-zA-Z]+(-?\d+)? ?
        let word = '';
        while (pos < len && ((rawBuffer[pos] >= 0x61 && rawBuffer[pos] <= 0x7A) || (rawBuffer[pos] >= 0x41 && rawBuffer[pos] <= 0x5A))) {
          word += String.fromCharCode(rawBuffer[pos]);
          pos++;
        }
        // optional number
        let numStr = '';
        if (pos < len && (rawBuffer[pos] === 0x2D || (rawBuffer[pos] >= 0x30 && rawBuffer[pos] <= 0x39))) {
          if (rawBuffer[pos] === 0x2D) {
            numStr += '-';
            pos++;
          }
          while (pos < len && rawBuffer[pos] >= 0x30 && rawBuffer[pos] <= 0x39) {
            numStr += String.fromCharCode(rawBuffer[pos]);
            pos++;
          }
        }
        // optional space delimiter
        if (pos < len && rawBuffer[pos] === 0x20) {
          pos++;
        }
        
        // Handle specific control words
        if (word === 'fonttbl' || word === 'colortbl' || word === 'stylesheet' || word === 'listtable' || word === 'listoverridetable' || word === 'expandedcolortbl') {
          currentIgnored = true;
        } else if (word === 'u') {
          flushBytes();
          let code = parseInt(numStr, 10);
          if (code < 0) code += 65536;
          if (!currentIgnored) {
            text += String.fromCharCode(code);
          }
          // if followed by ? skip it
          if (pos < len && rawBuffer[pos] === 0x3F) {
            pos++;
          }
        } else if (word === 'par' || word === 'line') {
          flushBytes();
          if (!currentIgnored) {
            text += '\n';
          }
        } else if (word === 'tab') {
          flushBytes();
          if (!currentIgnored) {
            text += '\t';
          }
        }
      }
    } else {
      if (b === 0x0D || b === 0x0A) {
        // raw newlines inside RTF are usually formatting and ignored, but can flush
        pos++;
      } else {
        if (!currentIgnored) {
          byteChars.push(b);
        }
        pos++;
      }
    }
  }
  flushBytes();
  
  return text;
}

const raw01 = fs.readFileSync('public/assets/aistudio/01_33091c75.rtf');
console.log('Decoded text for 01:');
console.log(rtfToPlainText(raw01).slice(0, 1000));
