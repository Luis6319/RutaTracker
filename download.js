const fs = require('fs');

async function downloadOLC() {
    try {
        const response = await fetch('https://cdn.jsdelivr.net/npm/open-location-code@1.0.4/openlocationcode.js');
        let text = await response.text();
        text += '\nexport default OpenLocationCode;';
        fs.writeFileSync('src/react-app/lib/openLocationCode.ts', text);
        console.log('Success');
    } catch (err) {
        console.error(err);
    }
}

downloadOLC();
