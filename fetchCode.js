const https = require('https');
const fs = require('fs');
const path = require('path');

const dest = path.join(__dirname, 'src', 'react-app', 'lib', 'openLocationCode.ts');

https.get('https://raw.githubusercontent.com/google/open-location-code/master/js/src/openlocationcode.js', (res) => {
    // Check for HTTP 301/302 Redirect
    if (res.statusCode === 301 || res.statusCode === 302) {
        https.get(res.headers.location, (res2) => {
            let data = '';
            res2.on('data', chunk => data += chunk);
            res2.on('end', () => {
                data += '\nexport default OpenLocationCode;\n';
                fs.writeFileSync(dest, data);
                console.log('Success download redirects');
            });
        });
    } else {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
            data += '\nexport default OpenLocationCode;\n';
            fs.writeFileSync(dest, data);
            console.log('Success download');
        });
    }
}).on('error', (err) => {
    console.error(err);
});
