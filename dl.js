const https = require('https');
const fs = require('fs');

const fileUrl = 'https://unpkg.com/open-location-code@1.0.4/openlocationcode.js';
const filePath = __dirname + '/src/react-app/lib/openLocationCode.ts';

https.get(fileUrl, (res) => {
    if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        https.get(res.headers.location, handleResponse);
    } else {
        handleResponse(res);
    }
});

function handleResponse(res) {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
        // Inject export declaration for ES modules
        const esModuleExport = '\nexport default (typeof OpenLocationCode !== "undefined" ? OpenLocationCode : (typeof window !== "undefined" ? window.OpenLocationCode : null));\n';
        fs.writeFileSync(filePath, data + esModuleExport);
        console.log('Successfully wrote openLocationCode.ts');
    });
}
